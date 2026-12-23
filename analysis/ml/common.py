import numpy as np, pandas as pd
from gbfit import gbsim
ds=pd.read_pickle('/home/claude/ml/dataset_1dk.pkl')
GBP=np.load('/home/claude/ml/gb_params.npy')
ds['gb1']=gbsim(GBP[0],1,ds); ds['gb2']=gbsim(GBP[1],2,ds)
def norm(d):
    return np.stack([(d.T_air.values-20)/10,(d.T_amb.values-15)/5,np.clip(d.u.values,0,None)/100,np.clip(-d.u.values,0,None)/100,(d.gb2.values-20)/10],1).astype(np.float32)
def segments(d):
    out=[]
    for s,g in d.groupby('seg',sort=False): out.append(g)
    return out
def metrics(y,yh,mask=None):
    e=yh-y
    if mask is not None: e=e[mask]
    return dict(RMSE=float(np.sqrt(np.mean(e**2))),MAE=float(np.mean(np.abs(e))),MAX=float(np.max(np.abs(e))))
def evalsets():
    return {'dogrulama P3 son 2 gun':ds[(ds.split=='dogrulama')&(ds.test=='P3')],'dogrulama P5':ds[(ds.split=='dogrulama')&(ds.test=='P5')],'test P6 APRBS':ds[(ds.split=='test')&(ds.p6part=='APRBS')],'test P6 PID':ds[(ds.split=='test')&(ds.p6part=='PID')]}
