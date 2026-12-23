# H3: 8 bit kuantizasyon benzetimi (agirlik: tensor basina simetrik int8; MLP/HIBRIT ve CNN dense katman girisleri int8 aktivasyon)
import pickle,glob,numpy as np,jax,jax.numpy as jnp,sys
import nn2
from common import evalsets
def qw(w):
    s=np.max(np.abs(w))/127.0; return np.round(w/s).clip(-127,127)*s if s>0 else w
def fq(x,amax): s=amax/127.0; return jnp.clip(jnp.round(x/s),-127,127)*s
# aktivasyon olcekleri: girdi ozellikleri |x|<=3 (normlu), tanh ciktilari |h|<=1
def mlp_q(p,x):
    x=fq(x,3.0); h=jnp.tanh(x.reshape(-1)@p['W1']+p['b1']); h=fq(h,1.0)
    h=jnp.tanh(h@p['W2']+p['b2']); h=fq(h,1.0); return (h@p['W3']+p['b3'])[0]
nn2.WIN['MLP_Q']=(nn2.init_mlp,lambda p,w: 0.1*mlp_q(p,w))
nn2.WIN['HIBRIT_Q']=(nn2.init_hyb,lambda p,w: nn2.gbstep(w)+0.02*mlp_q(p,w))
sets={k:v for k,v in evalsets().items() if k.startswith('dogrulama')}
for f in sorted(glob.glob('m2_*.pkl')):
    _,name,seed=f[:-4].split('_')
    if name=='CNN': continue
    p=pickle.load(open(f,'rb'))['params']; pq={k:(qw(v) if v.ndim==2 else v) for k,v in p.items()}
    if name in ('MLP','HIBRIT'): qn=name+'_Q'
    else: qn=name    # LSTM: yalniz agirlik int8, durum float
    r0=nn2.evaluate(name,p,sets); r1=nn2.evaluate(qn,pq,sets)
    print(name,seed,' | '.join(f"{k}: f32 {r0[k]['RMSE']:.3f} -> int8 {r1[k]['RMSE']:.3f}" for k in sets),flush=True)
