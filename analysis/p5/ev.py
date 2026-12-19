exec(open('load5.py').read())
df=df.set_index('ts')
ev=[('14.12 17:28:57','Kapak 26 s',None),('15.12 09:29:54','Kapak 48 s (ısıtıcı açıldıktan 30 s sonra)',None),('15.12 15:47:54','Kapak 55 s',None),
    ('15.12 18:22:42','Kapak 3 dk 24 s',None),('17.12 11:54:40','Yük koy (soğuk) + kapak 3 s','17.12 13:11:22'),('17.12 13:11:22','Yük çıkar + kapak 6 s','17.12 13:12:30'),
    ('18.12 10:37:53','Yük koy (sıcak) + kapak 8 s','18.12 13:04:45'),('18.12 13:04:45','Yük çıkar + kapak 4 s','18.12 15:38:59'),('18.12 15:38:59','Yük koy (soğuk) + kapak 4 s','18.12 17:17:01'),('18.12 17:17:01','Yük çıkar + kapak 4 s','18.12 17:18:29')]
P=lambda s: pd.Timestamp('2026-'+s[3:5]+'-'+s[0:2]+' '+s[6:])
rows=[]
for t,nm,end in ev:
    t0=P(t); t1=P(end) if end else t0+pd.Timedelta(minutes=150)
    t1=min(t1,t0+pd.Timedelta(minutes=150))
    pre=df.loc[t0-pd.Timedelta(minutes=10):t0-pd.Timedelta(seconds=1)]
    w=df.loc[t0:t1]
    e=w.e; i=np.argmax(np.abs(e.values)); pk=e.values[i]
    after=w.loc[w.index[i]:]; ok=after[(after.e.abs()>0.3)]
    rec=(ok.index[-1]-t0).total_seconds()/60 if len(ok) else (w.index[i]-t0).total_seconds()/60
    rec_note='' if (len(ok)==0 or ok.index[-1]<w.index[-1]-pd.Timedelta(seconds=60)) else '>'
    rows.append(dict(olay=nm,zaman=t,sure_dk=round((t1-t0).total_seconds()/60),tepe_K=round(pk,2),tepe_dk=round((w.index[i]-t0).total_seconds()/60,1),
        donus03_dk=rec_note+str(round(rec)),IAE_Kdk=round(e.abs().sum()/60,1),u_once=round(pre.u_cmd.mean()/10,1),u_maks=round(w.u_cmd.max()/10,1),u_min=round(w.u_cmd.min()/10,1),ortam=round(w.T_ambient.mean(),1)))
r=pd.DataFrame(rows); pd.set_option('display.width',250); print(r.to_string(index=False)); r.to_csv('olaylar.csv',index=False)
# sakin donemler
q=df.copy(); q['sakin']=True
for t,nm,end in ev:
    t0=P(t); q.loc[t0:t0+pd.Timedelta(minutes=150),'sakin']=False
for t in ['17.12 10:53:23','17.12 11:27:21','17.12 13:12:37','17.12 13:19:53','17.12 13:22:03']:
    t0=P(t); q.loc[t0:t0+pd.Timedelta(minutes=120),'sakin']=False
q.loc[:P('14.12 14:30:00'),'sakin']=False
s=q[q.sakin]; print('sakin sure sa %.1f, e ort %.3f std %.3f, |e|max %.2f, %%±0.3: %.1f'%(len(s)/3600,s.e.mean(),s.e.std(),s.e.abs().max(),100*(s.e.abs()<=0.3).mean()))
# ortam olaylari
for t in ['14.12 17:33:15','15.12 18:26:16','17.12 17:36:23','18.12 10:10:14','18.12 17:18:30']:
    t0=P(t); w=df.loc[t0-pd.Timedelta(minutes=30):t0+pd.Timedelta(hours=3)]
    print(t,'ortam %.1f -> %.1f (3 sa), dT/dt maks %.2f K/sa'%(w.T_ambient.iloc[0],w.T_ambient.iloc[-1],(w.T_ambient.rolling(600).mean().diff(600)*6).abs().max()),'e min %.2f max %.2f'%(w.e.min(),w.e.max()),'u %.0f->%.0f'%(w.u_cmd.iloc[:600].mean()/10,w.u_cmd.iloc[-600:].mean()/10))
# donma sonrasi toparlanma
for t in ['17.12 10:53:23','17.12 11:27:21']:
    t0=P(t); w=df.loc[t0:t0+pd.Timedelta(minutes=60)]; ok=w[w.e.abs()>0.3]
    print('reset',t,'bas %.1f C, ortam %.1f, ±0.3e donus %.0f dk, asim %.2f'%(w.T_air_dht.iloc[0],w.T_ambient.iloc[0],(ok.index[-1]-t0).total_seconds()/60 if len(ok) else 0,w.e.max()))
df.reset_index().to_pickle('p5.pkl')
