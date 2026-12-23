import numpy as np, pandas as pd, ctypes
from scipy.optimize import least_squares
L=ctypes.CDLL('/home/claude/ml/libgb.so'); D=ctypes.POINTER(ctypes.c_double); I=ctypes.POINTER(ctypes.c_int)
def gbsim(p,order,d):
    d=d.reset_index(drop=False)
    T=d.T_air.values.astype(float); A=d.T_amb.values.astype(float); u=d.u.values.astype(float)
    up=np.clip(u,0,None).copy(); un=np.clip(-u,0,None).copy()
    ss=np.flatnonzero(np.r_[True,d.seg.values[1:]!=d.seg.values[:-1]]).astype(np.int32)
    out=np.zeros(len(d)); pp=np.asarray(p,float)
    L.gb_sim(pp.ctypes.data_as(D),order,T.ctypes.data_as(D),A.ctypes.data_as(D),up.ctypes.data_as(D),un.ctypes.data_as(D),ss.ctypes.data_as(I),len(ss),len(d),out.ctypes.data_as(D))
    return out
if __name__=='__main__':
    ds=pd.read_pickle('dataset_1dk.pkl'); tr=ds[ds.split=='egitim']
    P={}
    for order in (1,2):
        p0=[19,0.7,0,0.15,0,2,300,0.3]; lb=[3,0,-0.01,0,-0.01,-5,60,0]; ub=[60,2,0.01,1,0.01,8,3000,0.9]
        r=least_squares(lambda p: gbsim(p,order,tr)-tr.T_air.values,p0,bounds=(lb,ub)); P[order]=r.x
        print(order,np.round(r.x,4))
    np.save('gb_params.npy',np.vstack([P[1],P[2]]))
