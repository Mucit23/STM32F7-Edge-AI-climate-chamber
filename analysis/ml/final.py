# Karta gidecek hibrit model: tum veriyle (P1-P6) egitim, 3 tohum
import sys,pickle,numpy as np,jax
import nn2
from common import ds
seed=int(sys.argv[1])
nn2.ds=ds.copy(); nn2.ds['split']='egitim'          # train() 'egitim' satirlarini kullanir
p=nn2.train('HIBRIT',seed)
pickle.dump({'params':jax.tree_util.tree_map(np.array,p)},open(f'final_HIBRIT_{seed}.pkl','wb'))
print('bitti',seed)
