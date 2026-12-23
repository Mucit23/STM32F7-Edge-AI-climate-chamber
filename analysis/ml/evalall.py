import pickle,glob,numpy as np,pandas as pd,jax
import nn2
from common import ds,metrics,evalsets,GBP
from gbfit import gbsim
sets=evalsets()
def gb_eval(order):
    out={}
    for nm,d in sets.items():
        y=d.T_air.values; yh=gbsim(GBP[order-1],order,d); mk=nn2.first_mask(d)
        m={k:round(v,3) for k,v in metrics(y,yh,mk).items()}; hot=mk&(y>35)
        m['RMSE>35C']=round(metrics(y,yh,hot)['RMSE'],2) if hot.any() else None
        out[nm]=m; out[nm+'_pred']=yh
    return out
rows=[]; preds={}
for o in (1,2):
    r=gb_eval(o); preds[f'GRI{o}']=r
    rows.append(dict(model=f'Gri kutu {o} durumlu',tohum='-',param=6 if o==1 else 8,**{k:v['RMSE'] for k,v in r.items() if not k.endswith('_pred')}, **{k+' >35':v['RMSE>35C'] for k,v in r.items() if not k.endswith('_pred')}))
for f in sorted(glob.glob('m2_*.pkl')):
    _,name,seed=f[:-4].split('_'); p=pickle.load(open(f,'rb'))['params']
    r=nn2.evaluate(name,p,sets); preds[f'{name}_{seed}']=r
    rows.append(dict(model=name,tohum=seed,param=nn2.nparams(p),**{k:v['RMSE'] for k,v in r.items() if not k.endswith('_pred')},
        **{k+' 30dk':v['RMSE_30dk'] for k,v in r.items() if not k.endswith('_pred')},**{k+' >35':v['RMSE>35C'] for k,v in r.items() if not k.endswith('_pred')}))
    print(f,flush=True)
t=pd.DataFrame(rows); t.to_csv('sonuc_tum.csv',index=False); pickle.dump(preds,open('preds.pkl','wb'))
pd.set_option('display.width',250); pd.set_option('display.max_columns',30)
print(t.round(3).to_string(index=False))
