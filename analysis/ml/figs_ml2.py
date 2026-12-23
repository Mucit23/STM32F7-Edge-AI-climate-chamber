import numpy as np,pandas as pd,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.dates as md
from matplotlib.patches import Rectangle, FancyArrowPatch
plt.rcParams.update({'font.size':10,'font.family':'serif','axes.spines.top':False,'axes.spines.right':False})
ds=pd.read_pickle('dataset_1dk.pkl')
# 1) veri bolmesi zaman cizelgesi
fig,ax=plt.subplots(figsize=(11,2.6))
fill={'egitim':'#4d4d4d','dogrulama':'#a6a6a6','test':'white'}
hat={'egitim':None,'dogrulama':None,'test':'////'}
tests=['P1','P2','P3','P4','P5','P6']
for i,t in enumerate(tests):
    g=ds[ds.test==t]
    for (sp,seg),s in g.groupby(['split','seg'],sort=False):
        x0=md.date2num(s.index[0]); x1=md.date2num(s.index[-1])
        ax.add_patch(Rectangle((x0,i-0.35),x1-x0,0.7,facecolor=fill[sp],edgecolor='black',lw=0.5,hatch=hat[sp]))
ax.set_yticks(range(6)); ax.set_yticklabels(tests); ax.invert_yaxis()
ax.set_xlim(md.date2num(ds.index.min())-0.5,md.date2num(ds.index.max())+0.5); ax.set_ylim(5.6,-0.6)
ax.xaxis_date(); ax.xaxis.set_major_formatter(md.DateFormatter('%d.%m'))
from matplotlib.patches import Patch
ax.legend(handles=[Patch(facecolor='#4d4d4d',edgecolor='black',label='Eğitim'),Patch(facecolor='#a6a6a6',edgecolor='black',label='Doğrulama'),Patch(facecolor='white',edgecolor='black',hatch='////',label='Test (yalnızca son değerlendirme)')],frameon=False,ncol=3,loc='upper center',bbox_to_anchor=(0.5,1.25))
ax.grid(axis='x',color='#e5e5e5'); fig.tight_layout(); fig.savefig('ML_veri_bolmesi.png',dpi=200)
# 2) kuantizasyon
mod=['MLP','Hibrit','LSTM*']
f32=[(0.371,0.733),(0.393,0.685),(0.347,0.736)]; pt=[(0.530,0.878),(0.579,1.158),(0.445,0.746)]; pc=[(0.434,0.690),(0.461,0.822),(0.366,0.739)]
fig,axs=plt.subplots(1,2,figsize=(11,3.6),sharey=True); x=np.arange(3); w=0.26
for j,(ax,ttl) in enumerate(zip(axs,['Doğrulama P3','Doğrulama P5 (bozucusuz)'])):
    for k,(v,c,h,lb) in enumerate([(f32,'white',None,'32 bit kayan nokta'),(pt,'#a6a6a6',None,'8 bit, tensör başına ölçek'),(pc,'#4d4d4d',None,'8 bit, kanal başına ölçek')]):
        ax.bar(x+(k-1)*w,[a[j] for a in v],w,color=c,edgecolor='black',lw=0.6,label=lb)
    ax.set_xticks(x); ax.set_xticklabels(mod); ax.set_title(ttl); ax.grid(axis='y',color='#e5e5e5')
axs[0].set_ylabel('Serbest benzetim RMSE (K)'); axs[1].legend(frameon=False,fontsize=9)
fig.text(0.01,0.01,'* LSTM: yalnızca ağırlıklar 8 bit; diğerlerinde ağırlık ve aktivasyonlar 8 bit. Üç tohumun ortalaması.',fontsize=8)
fig.tight_layout(rect=(0,0.05,1,1)); fig.savefig('ML_kuantizasyon.png',dpi=200)
# 3) hibrit model blok semasi
fig,ax=plt.subplots(figsize=(10,3.4)); ax.axis('off'); ax.set_xlim(0,10); ax.set_ylim(-0.1,3.2)
def box(x,y,w,h,t): ax.add_patch(Rectangle((x,y),w,h,facecolor='white',edgecolor='black',lw=1)); ax.text(x+w/2,y+h/2,t,ha='center',va='center',fontsize=9)
def arr(a,b): ax.add_patch(FancyArrowPatch(a,b,arrowstyle='-|>',mutation_scale=10,lw=1,color='black'))
box(0.1,1.2,1.9,1.0,'Son 30 dk pencere\nx = T$_{hava}$ − T$_{ortam}$\nT$_{ortam}$, u$^+$, u$^-$')
box(3.0,2.1,2.4,0.9,'Fiziksel adım (1. derece)\nΔx$_f$ = (s(u) − x) / τ'); box(3.0,0.3,2.4,0.9,'YSA düzeltmesi\nMLP 120–16–16–1 (tanh)')
ax.add_patch(plt.Circle((6.4,1.65),0.22,facecolor='white',edgecolor='black')); ax.text(6.4,1.65,'+',ha='center',va='center',fontsize=12)
box(7.2,1.2,1.3,0.9,'x(k+1)'); box(8.8,1.2,1.1,0.9,'T$_{hava}$\n= x + T$_{ortam}$')
arr((2.0,1.9),(3.0,2.5)); arr((2.0,1.5),(3.0,0.8)); arr((5.4,2.5),(6.25,1.8)); arr((5.4,0.8),(6.25,1.5)); arr((6.62,1.65),(7.2,1.65)); arr((8.5,1.65),(8.8,1.65))
ax.text(5.9,2.6,'Δx$_f$',fontsize=9); ax.text(5.9,0.75,'Δx$_{YSA}$',fontsize=9)
ax.plot([7.85,7.85,6.0],[1.2,0.05,0.05],ls='--',color='black',lw=0.8); ax.plot([1.05,1.05,2.4],[1.2,0.05,0.05],ls='--',color='black',lw=0.8)
ax.add_patch(FancyArrowPatch((1.05,0.3),(1.05,1.2),arrowstyle='-|>',mutation_scale=9,lw=0.8,ls='--',color='black'))
ax.text(4.2,0.05,'tahmin pencereye geri beslenir (serbest benzetim)',ha='center',va='center',fontsize=8,backgroundcolor='white')
fig.tight_layout(); fig.savefig('ML_hibrit_model.png',dpi=200)
