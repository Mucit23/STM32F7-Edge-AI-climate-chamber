import numpy as np, pandas as pd
from scipy.optimize import least_squares
def prep(d):
    m=d.set_index('ts')[['T_air_dht','T_ambient','u']].resample('60s').mean().interpolate()
    return m.T_air_dht.values, m.T_ambient.values, m.u.clip(lower=0).values, (-m.u).clip(lower=0).values, m.index
def sim(p,y0,amb,up,un,order):
    tau,Kp1,Kp2,Kn1,Kn2,c,tau2,f=p; x=y0-amb[0]; w=x; out=np.empty(len(amb))
    for k in range(len(amb)):
        j=max(k-1,0); s=Kp1*up[j]+Kp2*up[j]**2-Kn1*un[j]-Kn2*un[j]**2+c
        if order==2: w+=(s-w)/tau2; tg=(1-f)*s+f*w
        else: tg=s
        x+=(tg-x)/tau; out[k]=x+amb[k]
    return out
p3=pd.read_pickle('/home/claude/p3/p3.pkl'); p3['u']=p3.u_cmd/10
exec(open('load6.py').read()); df['u']=df.u_cmd/10
ap=df[df.phase<1000]; cl=df[df.phase>=1000]
Y3,A3,U3,N3,_=prep(p3); Y6,A6,U6,N6,I6=prep(ap)
res={}
for order in (1,2):
    p0=[19,0.7,0,0.15,0,2,300,0.3]; lb=[3,0,-0.01,0,-0.01,-5,60,0]; ub=[60,2,0.01,1,0.01,8,3000,0.9]
    r=least_squares(lambda p: sim(p,Y3[0],A3,U3,N3,order)-Y3,p0,bounds=(lb,ub)); p=r.x
    yv=sim(p,Y6[0],A6,U6,N6,order); e=yv-Y6
    res[order]=yv
    print('gri kutu',order,'durumlu (P3 10 gun egitim) P6 APRBS: RMSE %.2f MAE %.2f max %.2f bias %.2f'%(np.sqrt((e**2).mean()),np.abs(e).mean(),np.abs(e).max(),e.mean()),'tau %.1f'%p[0],np.round(p,4))
    # hata nerede
    big=np.abs(e)>1.5; print('   |hata|>1.5 K sure %.1f%%; hava>35C iken RMSE %.2f, <15C iken %.2f'%(100*big.mean(),np.sqrt((e[Y6>35]**2).mean()) if (Y6>35).any() else np.nan,np.sqrt((e[Y6<15]**2).mean())))
print('P6 APRBS kapsama: hava %.1f..%.1f, %%5-95 %s, ortam %.1f..%.1f (P3: %.1f..%.1f)'%(Y6.min(),Y6.max(),np.percentile(Y6,[5,95]).round(1),A6.min(),A6.max(),A3.min(),A3.max()))
for h in (10,30): e=Y6[h:]-Y6[:-h]; print('persistans',h,'dk RMSE %.2f'%np.sqrt((e**2).mean()))
np.save('p6_val.npy',np.vstack([Y6,res[1],res[2],A6])); pd.Series(I6).to_csv('p6_idx.csv',index=False)
