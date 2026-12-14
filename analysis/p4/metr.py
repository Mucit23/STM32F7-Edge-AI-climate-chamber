exec(open('load4.py').read())
for c in ['T_air_dht','T_heatsink','T_ambient','RH_dht']: df[c]=df[c].interpolate(limit_direction='both')
t0=pd.Timestamp('2026-12-05 17:06:07')
df['t']=(df.ts-t0).dt.total_seconds(); df['day']=(df.t//86400).astype(int)
df['e']=df.T_air_dht-df.setpoint
ctrl={0:'PID',1:'PID',2:'PID',3:'ON/OFF',4:'ON/OFF',5:'ON/OFF',6:'PID'}
prof={0:'basamak',1:'rampa',2:'gun/gece',3:'basamak',4:'rampa',5:'gun/gece',6:'basamak'}
rows=[]
for d,s in df.groupby('day'):
    u=s.u_cmd; sw=(np.sign(u).diff().abs()>0).sum()
    rows.append(dict(gun=d,profil=prof[d],kontrol=ctrl[d],RMSE=np.sqrt((s.e**2).mean()),MAE=s.e.abs().mean(),
        ici05=100*(s.e.abs()<=0.5).mean(), ort_u=u.abs().mean()/10, isareti_degisme_saat=sw/(len(s)/3600), ortam=s.T_ambient.mean()))
r=pd.DataFrame(rows).round(2); pd.set_option('display.width',200); print(r.to_string(index=False))
# basamak segmentleri
seg=[]
for d in (0,3,6):
    s=df[df.day==d]
    for k,g in s.groupby(s.phase):
        if len(g)<9000: continue
        sp=g.setpoint.iloc[0]; prev=df[(df.ts<g.ts.iloc[0])].tail(600); y0=prev.T_air_dht.mean() if len(prev) else np.nan
        y=g.T_air_dht.values; tt=g.t.values-g.t.values[0]; up=sp>y0
        os_=(y.max()-sp) if up else (sp-y.min())
        bad=np.where(np.abs(y-sp)>0.5)[0]; ts=(tt[bad[-1]]/60 if len(bad) else 0)
        last=g.tail(3600); seg.append(dict(gun=d,kontrol=ctrl[d],sp=sp,bas=round(y0,1),asim=round(max(os_,0),2),oturma_dk=round(ts,0),
            son1sa_ort=round(last.e.mean(),2),son1sa_std=round(last.e.std(),2),son1sa_pp=round(last.T_air_dht.max()-last.T_air_dht.min(),2),ort_u=round(g.u_cmd.abs().mean()/10,1)))
sg=pd.DataFrame(seg); print(sg.to_string(index=False))
print(sg.groupby('kontrol')[['asim','oturma_dk','son1sa_std','son1sa_pp','ort_u']].mean().round(2))
# rampa: rampa sirasinda gecikme / hata
for d in (1,4):
    s=df[df.day==d]; ramp=s[s.setpoint.diff().abs().rolling(120).sum()>0]
    print('rampa gunu',d,ctrl[d],'rampa sirasi RMSE %.2f ort hata %.2f'%(np.sqrt((ramp.e**2).mean()),ramp.e.mean()), 'sabit bolum RMSE %.2f'%np.sqrt((s.drop(ramp.index).e**2).mean()))
df.to_pickle('p4.pkl'); r.to_csv('gun.csv',index=False); sg.to_csv('seg.csv',index=False)
