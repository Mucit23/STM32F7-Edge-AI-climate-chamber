import numpy as np, pandas as pd, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.dates as md
plt.rcParams.update({'font.size':10,'axes.spines.top':False,'axes.spines.right':False,'axes.grid':True,'grid.color':'#e5e5e5','grid.linewidth':0.6})
C1,C2,C3,TX='#257de0','#f47230','#8a8a8a','#333333'
df=pd.read_pickle('p4.pkl'); m=df.set_index('ts')[['T_air_dht','setpoint','T_ambient','u_cmd']].resample('60s').mean()
fig,(a1,a2)=plt.subplots(2,1,figsize=(12,6),sharex=True,gridspec_kw={'height_ratios':[2,1]})
a1.plot(m.index,m.setpoint,color=TX,lw=1.2,ls='--',label='Ayar noktası')
a1.plot(m.index,m.T_air_dht,color=C1,lw=1,label='Kabin havası')
a1.plot(m.index,m.T_ambient,color=C3,lw=1,label='Ortam')
a1.set_ylabel('Sıcaklık (°C)'); a1.legend(loc='lower left',frameon=False,ncol=3,fontsize=9)
t0=pd.Timestamp('2026-12-05 17:06:07'); names=['PID basamak','PID rampa','PID gün/gece','ON/OFF basamak','ON/OFF rampa','ON/OFF gün/gece','PID basamak']
for d,nm in enumerate(names):
    x=t0+pd.Timedelta(days=d); a1.axvline(x,color='#bbb',lw=0.8); a2.axvline(x,color='#bbb',lw=0.8)
    a1.text(x+pd.Timedelta(hours=12),47,nm,ha='center',fontsize=9,color=TX)
a1.set_ylim(3,49)
a2.plot(m.index,m.u_cmd/10,color=C2,lw=0.6); a2.set_ylabel('Peltier komutu (%)\n1 dk ortalama'); a2.axhline(0,color='#999',lw=0.8)
a2.xaxis.set_major_formatter(md.DateFormatter('%d.%m'))
fig.tight_layout(); fig.savefig('P4_genel.png',dpi=150)
# PID vs ON/OFF ayni basamaklar
fig,axs=plt.subplots(2,1,figsize=(12,6),sharex=True)
for ax,d,c,nm in [(axs[0],0,C1,'PID (06.12)'),(axs[1],3,C2,'ON/OFF (09.12)')]:
    s=df[(df.day==d)]; s=s[(s.t%86400>=3*3600)&(s.t%86400<12*3600)]
    h=(s.t%86400)/3600
    ax.plot(h,s.setpoint,color=TX,lw=1.2,ls='--',label='Ayar noktası'); ax.plot(h,s.T_air_dht,color=c,lw=1,label=nm)
    ax.set_ylabel('Kabin havası (°C)'); ax.legend(loc='upper right',frameon=False)
axs[1].set_xlabel('Gün başından itibaren saat'); fig.tight_layout(); fig.savefig('P4_pid_onoff.png',dpi=150)
