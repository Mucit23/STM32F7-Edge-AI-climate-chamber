import jax, jax.numpy as jnp, numpy as np, optax, time, pickle, sys
from common import ds, metrics, evalsets, GBP
W=30; SC=10.0
TAU,KP1,KP2,KN1,KN2,C0=[float(v) for v in GBP[0][:6]]     # 1. derece gri kutu (egitim kumesiyle)
def feats(d):   # [x=(T-A)/10, A_n, up, un]
    T=d.T_air.values; A=d.T_amb.values; u=d.u.values
    return np.stack([(T-A)/SC,(A-15)/5,np.clip(u,0,None)/100,np.clip(-u,0,None)/100],1).astype(np.float32)
def glorot(k,shape): return jax.random.normal(k,shape)*np.sqrt(2.0/(shape[0]+shape[-1]))
def gbstep(w):   # w [W,4]: son satirdan 1 adim gri kutu artisi (normlu x)
    x=w[-1,0]*SC; up=w[-1,2]*100; un=w[-1,3]*100
    src=KP1*up+KP2*up*up-KN1*un-KN2*un*un+C0
    return (src-x)/TAU/SC
# --- pencere modelleri ---
def init_mlp(k,F=4,H=32):
    k1,k2,k3=jax.random.split(k,3)
    return {'W1':glorot(k1,(W*F,H)),'b1':jnp.zeros(H),'W2':glorot(k2,(H,H)),'b2':jnp.zeros(H),'W3':glorot(k3,(H,1))*0.1,'b3':jnp.zeros(1)}
def mlp(p,x):
    h=jnp.tanh(x.reshape(-1)@p['W1']+p['b1']); h=jnp.tanh(h@p['W2']+p['b2']); return (h@p['W3']+p['b3'])[0]
def init_cnn(k,F=4,C=16,H=32):
    k1,k2,k3,k4=jax.random.split(k,4)
    return {'c1':glorot(k1,(5,F,C)),'cb1':jnp.zeros(C),'c2':glorot(k2,(5,C,C)),'cb2':jnp.zeros(C),
            'W1':glorot(k3,((W-4-8)*C,H)),'b1':jnp.zeros(H),'W2':glorot(k4,(H,1))*0.1,'b2':jnp.zeros(1)}
def conv(x,w,b,dil):
    y=jax.lax.conv_general_dilated(x[None],w,(1,),'VALID',rhs_dilation=(dil,),dimension_numbers=('NWC','WIO','NWC'))[0]
    return jax.nn.relu(y+b)
def cnn(p,x):
    h=conv(x,p['c1'],p['cb1'],1); h=conv(h,p['c2'],p['cb2'],2)
    h=jnp.tanh(h.reshape(-1)@p['W1']+p['b1']); return (h@p['W2']+p['b2'])[0]
def init_hyb(k): return init_mlp(k,4,16)
WIN={'MLP':(init_mlp,lambda p,w: 0.1*mlp(p,w)),
     'CNN':(init_cnn,lambda p,w: 0.1*cnn(p,w)),
     'HIBRIT':(init_hyb,lambda p,w: gbstep(w)+0.02*mlp(p,w))}   # gri kutu + YSA duzeltmesi
def rollout_win(f,p,win,exo):
    def step(w,e):
        xn=w[-1,0]+f(p,w); row=jnp.concatenate([xn[None],e]); return jnp.concatenate([w[1:],row[None]]),xn
    _,xs=jax.lax.scan(step,win,exo); return xs
# --- durumlu LSTM ---
def init_lstm(k,F=4,H=24):
    k1,k2,k3=jax.random.split(k,3)
    return {'Wx':glorot(k1,(F,4*H)),'Wh':glorot(k2,(H,4*H)),'b':jnp.zeros(4*H).at[H:2*H].set(1.0),'Wo':glorot(k3,(H,1))*0.1,'bo':jnp.zeros(1)}
def cell(p,c,xt):
    H=p['Wh'].shape[0]; h,cc=c; z=xt@p['Wx']+h@p['Wh']+p['b']
    i,f,g,o=jax.nn.sigmoid(z[:H]),jax.nn.sigmoid(z[H:2*H]),jnp.tanh(z[2*H:3*H]),jax.nn.sigmoid(z[3*H:])
    cc=f*cc+i*g; h=o*jnp.tanh(cc); return (h,cc)
def rollout_lstm(p,win,exo):
    H=p['Wh'].shape[0]
    c=(jnp.zeros(H),jnp.zeros(H))
    c,_=jax.lax.scan(lambda c,xt:(cell(p,c,xt),None),c,win)       # olcumle isinma
    def step(s,e):
        c,x=s; xn=x+0.1*(c[0]@p['Wo']+p['bo'])[0]
        row=jnp.concatenate([xn[None],e]); c=cell(p,c,row); return (c,xn),xn
    _,xs=jax.lax.scan(step,(c,win[-1,0]),exo); return xs
def get_roll(name):
    if name=='LSTM': return init_lstm, rollout_lstm
    init,f=WIN[name]; return init,(lambda p,w,e: rollout_win(f,p,w,e))
def seg_list(d): return [feats(g) for _,g in d.groupby('seg',sort=False)]
def train(name,seed=0,steps=(1500,4000),H2=90,B=96,log=True):
    init,roll=get_roll(name); segs=seg_list(ds[ds.split=='egitim'])
    p=init(jax.random.PRNGKey(seed)); rng=np.random.default_rng(seed); t0=time.time()
    for stage,(H,n) in enumerate([(5,steps[0]),(H2,steps[1])]):
        sched=optax.cosine_decay_schedule(2e-3 if stage==0 else 1e-3,n)
        opt=optax.chain(optax.clip_by_global_norm(1.0),optax.adamw(sched,weight_decay=1e-4)); st=opt.init(p)
        idx=[(si,a) for si,s in enumerate(segs) for a in range(0,len(s)-W-H)]
        def loss(p,w,e,t): return jnp.mean((jax.vmap(lambda a,b: roll(p,a,b))(w,e)-t)**2)
        @jax.jit
        def upd(p,st,w,e,t):
            l,g=jax.value_and_grad(loss)(p,w,e,t); u,st=opt.update(g,st,p); return optax.apply_updates(p,u),st,l
        for i in range(n):
            sel=rng.choice(len(idx),B)
            w=np.stack([segs[idx[j][0]][idx[j][1]:idx[j][1]+W] for j in sel])
            e=np.stack([segs[idx[j][0]][idx[j][1]+W:idx[j][1]+W+H,1:] for j in sel])
            t=np.stack([segs[idx[j][0]][idx[j][1]+W:idx[j][1]+W+H,0] for j in sel])
            p,st,l=upd(p,st,jnp.array(w),jnp.array(e),jnp.array(t))
            if log and i%1000==0: print(f'{name} asama{stage} adim{i} kayip(K^2) {float(l)*SC*SC:.3f} {time.time()-t0:.0f}s',flush=True)
    return p
def nparams(p): return int(sum(np.size(v) for v in jax.tree_util.tree_leaves(p)))
def predict_free(name,p,d):
    _,roll=get_roll(name); rj=jax.jit(lambda w,e: roll(p,w,e)); out=[]
    for _,g in d.groupby('seg',sort=False):
        X=feats(g); xs=np.array(rj(jnp.array(X[:W]),jnp.array(X[W:,1:])))
        x=np.r_[X[:W,0],xs]*SC; out.append(x+g.T_amb.values)
    return np.concatenate(out)
def ahead30(name,p,d):
    _,roll=get_roll(name); P=[];Y=[]
    vr=jax.jit(jax.vmap(lambda w,e: roll(p,w,e)))
    for _,g in d.groupby('seg',sort=False):
        X=feats(g); st=np.arange(0,len(X)-W-30,10)
        if len(st)==0: continue
        xs=np.array(vr(jnp.array(np.stack([X[s:s+W] for s in st])),jnp.array(np.stack([X[s+W:s+W+30,1:] for s in st]))))[:,-1]
        P.append(xs*SC+g.T_amb.values[st+W+29]); Y.append(g.T_air.values[st+W+29])
    P=np.concatenate(P);Y=np.concatenate(Y); return float(np.sqrt(np.mean((P-Y)**2)))
def first_mask(d):   # her segmentin ilk W dakikasi (olcum) haric
    m=np.ones(len(d),bool); i=0
    for _,g in d.groupby('seg',sort=False): m[i:i+W]=False; i+=len(g)
    return m
def evaluate(name,p,sets=None):
    res={}
    for nm,d in (sets or evalsets()).items():
        y=d.T_air.values; yh=predict_free(name,p,d); mk=first_mask(d)
        m={k:round(v,3) for k,v in metrics(y,yh,mk).items()}
        hot=mk&(y>35); m['RMSE>35C']=round(metrics(y,yh,hot)['RMSE'],2) if hot.any() else None
        m['RMSE_30dk']=round(ahead30(name,p,d),3); res[nm]=m; res[nm+'_pred']=yh
    return res
if __name__=='__main__':
    name=sys.argv[1]; seed=int(sys.argv[2]) if len(sys.argv)>2 else 0
    kw={}
    if name=='CNN': kw=dict(steps=(1500,2500),H2=60,B=64)
    p=train(name,seed,**kw); 
    pickle.dump({'params':jax.tree_util.tree_map(np.array,p)},open(f'm2_{name}_{seed}.pkl','wb'))
    r=evaluate(name,p,{k:v for k,v in evalsets().items() if k.startswith('dogrulama')})   # model secimi: yalnizca dogrulama
    print(name,seed,'parametre',nparams(p))
    for k,v in r.items():
        if not k.endswith('_pred'): print('  ',k,v)
