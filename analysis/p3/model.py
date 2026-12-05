import numpy as np, pandas as pd
from scipy.optimize import least_squares
df=pd.read_pickle('p3.pkl').set_index('ts')
m=df[['T_air_dht','T_ambient','u','T_heatsink','RH_dht']].resample('60s').mean().interpolate()
m['up']=m.u.clip(lower=0); m['un']=(-m.u).clip(lower=0)
n=len(m); t0=m.index[0]; split=t0+pd.Timedelta(days=7)
tr=m.index<split; va=~tr
y=m.T_air_dht.values; amb=m.T_ambient.values; up=m.up.values; un=m.un.values
def sim(p, idx0, idx1, delay=1, order=1):
    # model: dx/dt = (-(x-amb) + Kp1*up + Kp2*up^2 - Kn1*un - Kn2*un^2 + c)/tau  ; optional slow state
    tau,Kp1,Kp2,Kn1,Kn2,c,tau2,f = p
    x=y[idx0]-amb[idx0]; w=x; out=[]
    for k in range(idx0, idx1):
        j=max(k-delay,0)
        s=Kp1*up[j]+Kp2*up[j]**2-Kn1*un[j]-Kn2*un[j]**2+c
        if order==2:
            w+= (s - w)/tau2          # yavas durum (duvar)
            target=(1-f)*s+f*w
        else: target=s
        x+= (target-x)/tau
        out.append(x+amb[k])
    return np.array(out)
i_tr=np.where(tr)[0]; i_va=np.where(va)[0]
res={}
for order in (1,2):
    p0=[19,0.7,0,0.15,0,2,300,0.3]
    lb=[3,0,-0.01,0,-0.01,-5,60,0]; ub=[60,2,0.01,1,0.01,8,3000,0.9]
    f=lambda p: sim(p,0,i_tr[-1]+1,order=order)-y[:i_tr[-1]+1]
    r=least_squares(f,p0,bounds=(lb,ub))
    p=r.x; yv=sim(p,i_va[0],n,order=order)
    e_tr=np.sqrt(np.mean(f(p)**2)); e_va=np.sqrt(np.mean((yv-y[i_va])**2)); mae=np.mean(np.abs(yv-y[i_va])); mx=np.max(np.abs(yv-y[i_va]))
    res[order]=(p,e_tr,e_va,mae,mx,yv)
    print('derece',order,'param',np.round(p,4),'RMSE egitim %.2f dogrulama %.2f MAE %.2f max %.2f K'%(e_tr,e_va,mae,mx))
# P2 modeli (ayar yapmadan)
U=np.array([-100,-75,-50,-25,0,15,30,50,75,100.]); Yv=np.array([-12.6,-9.2,-4.3,0.3,2.0,11.5,20.4,30.1,42,44])
x=y[i_va[0]]-amb[i_va[0]]; out=[]
for k in i_va:
    x+=(np.interp(m.u.values[k-1],U,Yv)-x)/19; out.append(x+amb[k])
out=np.array(out); print('P2 modeli (degistirmeden) dogrulama RMSE %.2f MAE %.2f max %.2f'%(np.sqrt(np.mean((out-y[i_va])**2)),np.mean(np.abs(out-y[i_va])),np.max(np.abs(out-y[i_va]))))
# 1 adim (1 dk) ve 30 dk ileri tahmin persistans referansi
for h in (1,10,30):
    e=y[i_va][h:]-y[i_va][:-h]; print(f'persistans {h} dk RMSE %.2f'%np.sqrt(np.mean(e**2)))
np.save('val_pred.npy',np.vstack([y[i_va],res[1][5],res[2][5],out])); m.iloc[i_va].index.to_series().to_csv('val_idx.csv')
