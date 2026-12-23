# P1-P6 -> 1 dk veri seti, temiz segmentler
import sys, numpy as np, pandas as pd, glob, os
sys.path.insert(0,'/home/claude/stm32f7-edge-ai-climate-chamber/analysis')
from plot_run import load
D='/mnt/user-data/uploads/Yuksek Lisans/Test Datası/'
tests={'P1':['P1_20261123_0958.txt'],'P2':['P2_20261124_0938.txt','P2_20261124_0938_2.txt'],
 'P3':['P3_20261125_1637.txt']+[f'P3_20261125_1637_{i}.txt' for i in range(2,11)],
 'P4':['P4_20261205_1706.txt']+[f'P4_20261205_1706_{i}.txt' for i in range(2,8)],
 'P5':['P5_20261214_1317.txt']+[f'P5_20261214_1317_{i}.txt' for i in range(2,5)],
 'P6':['P6_20261219_1456.txt','P6_20261219_1456_2.txt','P6_20261219_1456_3.txt']}
# disari birakilacak araliklar (gercek u kayittan farkli / sistem donmus)
excl=[('2026-12-03 15:20:30','2026-12-03 15:22:00'),   # P3 SD hatasi, ana dongu durdu
      ('2026-12-17 10:50:00','2026-12-17 13:40:00')]   # P5 reset/donma tekrarlari
rows=[]; info=[]
for t,fs in tests.items():
    df,_=load([D+f for f in fs]); df=df.sort_values('ts').drop_duplicates('ts')
    for a,b in excl: df=df[(df.ts<a)|(df.ts>b)]
    df['peltier_ok']=df.peltier_ok.fillna(1)
    df=df.set_index('ts')
    m=pd.DataFrame({'T_air':df.T_air_dht.resample('60s').mean(),'T_amb':df.T_ambient.resample('60s').mean(),
        'u':(df.u_cmd/10).resample('60s').mean(),'T_pel':df.T_heatsink.resample('60s').mean(),'RH':df.RH_dht.resample('60s').mean(),
        'n':df.u_cmd.resample('60s').count(),'sp':df.setpoint.resample('60s').mean(),'phase':df.phase.resample('60s').first(),'ok':df.peltier_ok.resample('60s').min()})
    m['test']=t
    good=(m.n>=50)&(m.ok>0)
    # segment kimligi: kotu dakika ya da bosluk segmenti boler
    seg=(~good).cumsum(); m['seg']=t+'_'+seg.astype(str); m=m[good].copy()
    for c in ['T_air','T_amb','T_pel','RH']: m[c]=m[c].interpolate(limit=3)
    m=m.dropna(subset=['T_air','T_amb','u'])
    sl=m.groupby('seg').size(); m=m[m.seg.isin(sl[sl>=90].index)]   # en az 90 dk segment
    info.append((t,len(m),m.seg.nunique(),m.index[0],m.index[-1]))
    rows.append(m)
d=pd.concat(rows)
# bolme
p3_end=d[d.test=='P3'].index.max(); val_start=p3_end-pd.Timedelta(days=2)
d['split']='egitim'
d.loc[(d.test=='P3')&(d.index>=val_start),'split']='dogrulama'
d.loc[d.test=='P6','split']='test'
# P6 APRBS / PID etiketi
d['p6part']=np.where(d.test=='P6',np.where(d.phase>=1000,'PID','APRBS'),'')
# dogrulama sinirinda segment bol
d.loc[d.split=='dogrulama','seg']=d.loc[d.split=='dogrulama','seg']+'v'
d.to_pickle('dataset_1dk.pkl')
for x in info: print(x)
print(d.groupby(['split','test']).agg(dk=('T_air','size'),seg=('seg','nunique'),hava_min=('T_air','min'),hava_max=('T_air','max'),ortam_min=('T_amb','min'),ortam_max=('T_amb','max'),u_min=('u','min'),u_max=('u','max')).round(1))
