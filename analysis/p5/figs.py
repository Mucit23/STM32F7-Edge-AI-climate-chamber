import numpy as np, pandas as pd, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.dates as md
plt.rcParams.update({'font.size':10,'axes.spines.top':False,'axes.spines.right':False,'axes.grid':True,'grid.color':'#e5e5e5','grid.linewidth':0.6})
C1,C2,C3,C4,TX='#257de0','#f47230','#8a8a8a','#2a9d6f','#333333'
df=pd.read_pickle('p5.pkl').set_index('ts')
m=df[['T_air_dht','T_ambient','u_cmd']].resample('60s').mean()
fig,(a1,a2)=plt.subplots(2,1,figsize=(12,6),sharex=True,gridspec_kw={'height_ratios':[2,1]})
a1.axhline(25,color=TX,lw=1,ls='--',label='Ayar noktası 25 °C')
a1.plot(m.index,m.T_air_dht,color=C1,lw=1,label='Kabin havası'); a1.plot(m.index,m.T_ambient,color=C3,lw=1.1,label='Ortam')
g0,g1=pd.Timestamp('2026-12-15 19:47'),pd.Timestamp('2026-12-17 10:53')
for a in (a1,a2): a.axvspan(g0,g1,color='#eeeeee',lw=0)
a1.text(g0+(g1-g0)/2,29,'MCU dondu\n(39 sa kayıt yok)',ha='center',fontsize=9,color=TX)
ev=df[df.event>0]
mk={1:('v',C3,'Kapak açıldı'),2:('s',C2,'Isıl yük'),3:('o',C4,'Dış ortam')}
for k,(sym,c,lab) in mk.items():
    x=ev[ev.event==k].index; a1.scatter(x,np.full(len(x),31.5),marker=sym,color=c,s=40,label=lab,zorder=3)
a1.set_ylim(5,33); a1.set_ylabel('Sıcaklık (°C)'); a1.legend(loc='lower left',frameon=False,ncol=3,fontsize=9)
a2.plot(m.index,m.u_cmd/10,color=C2,lw=0.7); a2.axhline(0,color='#999',lw=0.8); a2.set_ylabel('Peltier komutu (%)')
a2.xaxis.set_major_formatter(md.DateFormatter('%d.%m %H:%M'))
fig.tight_layout(); fig.savefig('P5_genel.png',dpi=150)
# bozucu tepkileri
P=lambda s: pd.Timestamp('2026-'+s[3:5]+'-'+s[0:2]+' '+s[6:])
fig,(b1,b2)=plt.subplots(1,2,figsize=(12,4.2),sharey=True)
for t,nm,c in [('14.12 17:28:57','26 s',C3),('15.12 15:47:54','55 s',C1),('15.12 18:22:42','3 dk 24 s',C2)]:
    w=df.loc[P(t)-pd.Timedelta(minutes=5):P(t)+pd.Timedelta(minutes=60)]; x=(w.index-P(t)).total_seconds()/60
    b1.plot(x,w.e,color=c,lw=1.3,label='Kapak '+nm)
b1.set_title('Kapak açma',color=TX); b1.set_xlabel('Olaydan sonra (dk)'); b1.set_ylabel('Hata: hava − ayar (K)'); b1.legend(frameon=False,fontsize=9)
for t,nm,c in [('17.12 11:54:40','Soğuk su 0.5 L (1.)',C1),('18.12 15:38:59','Soğuk su 0.5 L (2.)',C4),('18.12 10:37:53','Sıcak su 0.5 L',C2)]:
    w=df.loc[P(t)-pd.Timedelta(minutes=5):P(t)+pd.Timedelta(minutes=75)]; x=(w.index-P(t)).total_seconds()/60
    b2.plot(x,w.e,color=c,lw=1.3,label=nm)
b2.set_title('Isıl yük (şişe konduğu an)',color=TX); b2.set_xlabel('Olaydan sonra (dk)'); b2.legend(frameon=False,fontsize=9)
for a in (b1,b2): a.axhline(0,color='#999',lw=0.8)
fig.tight_layout(); fig.savefig('P5_bozucular.png',dpi=150)
