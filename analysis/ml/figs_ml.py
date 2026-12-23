import pickle,numpy as np,pandas as pd,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.dates as md
from common import evalsets
plt.rcParams.update({'font.size':10,'font.family':'serif','axes.spines.top':False,'axes.spines.right':False,'axes.grid':True,'grid.color':'#e5e5e5','grid.linewidth':0.6})
t=pd.read_csv('sonuc_tum.csv'); preds=pickle.load(open('preds.pkl','rb')); S=evalsets()
cols=['dogrulama P3 son 2 gun','dogrulama P5','test P6 APRBS','test P6 PID']
t['grp']=t.model.where(t.tohum=='-',t.model)
g=t.groupby('grp',sort=False)[cols].agg(['mean','min','max'])
order=['Gri kutu 1 durumlu','Gri kutu 2 durumlu','MLP','CNN','LSTM','HIBRIT']; order=[o for o in order if o in g.index]
lab={'Gri kutu 1 durumlu':'Gri kutu\n1 durum','Gri kutu 2 durumlu':'Gri kutu\n2 durum','MLP':'MLP','CNN':'1D-CNN','LSTM':'LSTM','HIBRIT':'Hibrit\n(gri kutu+YSA)'}
fig,ax=plt.subplots(figsize=(11,4.2)); x=np.arange(len(order)); wdt=0.2
greys=['#d9d9d9','#a6a6a6','#595959','#1a1a1a']
names=['Doğrulama P3','Doğrulama P5 (sakin)','Test P6 APRBS','Test P6 PID']
for i,(c,gc,nm) in enumerate(zip(cols,greys,names)):
    m=g.loc[order,(c,'mean')]; lo=m-g.loc[order,(c,'min')]; hi=g.loc[order,(c,'max')]-m
    ax.bar(x+(i-1.5)*wdt,m,wdt,color=gc,edgecolor='black',linewidth=0.5,yerr=[lo,hi],capsize=2,label=nm)
ax.set_xticks(x); ax.set_xticklabels([lab[o] for o in order]); ax.set_ylabel('Serbest benzetim RMSE (K)'); ax.legend(frameon=False,ncol=4,fontsize=9,loc='upper right')
fig.tight_layout(); fig.savefig('ML_karsilastirma.png',dpi=200)
# P6 APRBS izleri
d=S['test P6 APRBS']; y=d.T_air.values
best={k:min([c for c in preds if c.startswith(k+'_')],key=lambda c: preds[c]['dogrulama P3 son 2 gun']['RMSE']+preds[c]['dogrulama P5']['RMSE']) for k in ('LSTM','HIBRIT')}
fig,(a1,a2)=plt.subplots(2,1,figsize=(11,5.5),sharex=True,gridspec_kw={'height_ratios':[2,1]})
a1.plot(d.index,y,color='black',lw=1.6,label='Ölçüm')
sty={'GRI2':('--','#7f7f7f','Gri kutu 2 durum'),best['LSTM']:('-','#4d4d4d','LSTM'),best['HIBRIT']:(':','#000000','Hibrit')}
for k,(ls,c,nm) in sty.items():
    yh=preds[k]['test P6 APRBS_pred']; a1.plot(d.index,yh,ls=ls,color=c,lw=1.1,label=nm); a2.plot(d.index,yh-y,ls=ls,color=c,lw=0.9)
a1.set_ylabel('Kabin havası (°C)'); a1.legend(frameon=False,ncol=4,fontsize=9,loc='upper center'); a2.axhline(0,color='#999',lw=0.8); a2.set_ylabel('Tahmin − ölçüm (K)')
a2.xaxis.set_major_formatter(md.DateFormatter('%d.%m %H:%M')); fig.tight_layout(); fig.savefig('ML_P6_iz.png',dpi=200)
print(best)
