# Karta aktarim: hibrit modelin C basligi (float32) + YSA kisminin ONNX'i (STM32Cube.AI icin) + kalibrasyon verisi
import pickle,numpy as np,onnx,onnxruntime as ort,sys
from onnx import helper,TensorProto,numpy_helper
import nn2
from common import ds,GBP
seed=int(sys.argv[1]) if len(sys.argv)>1 else 0
p=pickle.load(open(f'final_HIBRIT_{seed}.pkl','rb'))['params']
W1,b1,W2,b2,W3,b3=[np.asarray(p[k],np.float32) for k in ('W1','b1','W2','b2','W3','b3')]
TAU,KP1,KP2,KN1,KN2,C0=[float(v) for v in GBP[0][:6]]
# --- ONNX: girdi [1,120] (30x4 pencere, satir sirasi en eski -> en yeni; [x, A_n, up, un]) -> cikti [1,1] (YSA ham cikisi)
init=[numpy_helper.from_array(a,n) for a,n in [(W1,'W1'),(b1,'b1'),(W2,'W2'),(b2,'b2'),(W3,'W3'),(b3,'b3')]]
nodes=[helper.make_node('Gemm',['in','W1','b1'],['z1']),helper.make_node('Tanh',['z1'],['h1']),
       helper.make_node('Gemm',['h1','W2','b2'],['z2']),helper.make_node('Tanh',['z2'],['h2']),
       helper.make_node('Gemm',['h2','W3','b3'],['out'])]
g=helper.make_graph(nodes,'hibrit_ysa',[helper.make_tensor_value_info('in',TensorProto.FLOAT,[1,120])],[helper.make_tensor_value_info('out',TensorProto.FLOAT,[1,1])],init)
m=helper.make_model(g,opset_imports=[helper.make_opsetid('',13)]); m.ir_version=8; onnx.checker.check_model(m); onnx.save(m,'hibrit_ysa.onnx')
# dogrulama: ONNX == JAX
X=nn2.feats(ds[ds.test=='P3'].iloc[:2000]); wins=np.stack([X[i:i+30] for i in range(0,1900,50)]).astype(np.float32)
s=ort.InferenceSession('hibrit_ysa.onnx'); o=np.array([s.run(None,{'in':w.reshape(1,-1)})[0][0,0] for w in wins])
j=np.array([float(nn2.mlp(p,w)) for w in wins]); print('ONNX-JAX en buyuk fark',np.abs(o-j).max())
np.save('kalibrasyon_girdileri.npy',np.stack([X[i:i+30].reshape(-1) for i in range(0,len(X)-30,7)]).astype(np.float32))
# --- C basligi
def arr(n,a): 
    a=a.reshape(-1); return f'static const float {n}[{a.size}] = {{\n  '+',\n  '.join(', '.join(f'{v:.8e}f' for v in a[i:i+6]) for i in range(0,a.size,6))+'\n};\n'
h=f'''/* hibrit_model.h - otomatik uretildi (analysis/ml/export.py), tohum {seed}
 * Hibrit kabin modeli: x = T_hava - T_ortam, 1 dk adim.
 * x(k+1) = x(k) + (s(u)-x(k))/TAU  +  0.02*10*YSA(pencere)   [K]
 * s(u) = KP1*u+ + KP2*u+^2 - KN1*u- - KN2*u-^2 + C0   (u+, u- : %0..100)
 * YSA girdisi: son 30 dk, her satir [x/10, (T_ortam-15)/5, u+/100, u-/100], en eski satir once.
 */
#ifndef HIBRIT_MODEL_H
#define HIBRIT_MODEL_H
#define HM_W      30
#define HM_TAU    {TAU:.6f}f
#define HM_KP1    {KP1:.6e}f
#define HM_KP2    {KP2:.6e}f
#define HM_KN1    {KN1:.6e}f
#define HM_KN2    {KN2:.6e}f
#define HM_C0     {C0:.6f}f
#define HM_YSA_K  0.2f      /* 0.02 (normlu) x 10 K */
{arr('hm_W1',W1)}{arr('hm_b1',b1)}{arr('hm_W2',W2)}{arr('hm_b2',b2)}{arr('hm_W3',W3)}{arr('hm_b3',b3)}
#endif
'''
open('hibrit_model.h','w').write(h); print('tamam', W1.shape, W2.shape, W3.shape)
