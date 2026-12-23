import pickle,numpy as np
import nn2, quant as Q
from common import evalsets
sets={k:v for k,v in evalsets().items() if k.startswith('dogrulama')}
def qwc(w):  # cikis kanali basina simetrik int8 (TFLite/STM32Cube.AI varsayilani)
    s=np.max(np.abs(w),axis=0,keepdims=True)/127.0; s[s==0]=1; return np.round(w/s).clip(-127,127)*s
rows=[]
for name in ('MLP','HIBRIT','LSTM'):
  for sd in (0,1,2):
    p=pickle.load(open(f'm2_{name}_{sd}.pkl','rb'))['params']; pq={k:(qwc(v) if v.ndim==2 else v) for k,v in p.items()}
    qn={'MLP':'MLP_Q','HIBRIT':'HIBRIT_Q','LSTM':'LSTM'}[name]
    r0=nn2.evaluate(name,p,sets); r1=nn2.evaluate(qn,pq,sets)
    print(name,sd,' | '.join(f"{k[10:]}: f32 {r0[k]['RMSE']:.3f} -> int8(kanal) {r1[k]['RMSE']:.3f}" for k in sets),flush=True)
