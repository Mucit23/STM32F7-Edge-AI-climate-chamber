exec(open('load6.py').read())
cl=df[df.phase>=1000].copy()
rows=[]
for ph,g in cl.groupby('phase'):
    sp=g.setpoint.iloc[0]; prev=df[df.ts<g.ts.iloc[0]].tail(300); y0=prev.T_air_dht.mean()
    y=g.T_air_dht.values; t=np.arange(len(y)); up=sp>y0
    os_=(y.max()-sp) if up else (sp-y.min())
    bad=np.where(np.abs(y-sp)>0.5)[0]; ts=(bad[-1]+1)/60 if len(bad) else 0
    last=g.tail(3600)
    sat=(g.u_cmd.abs()>=999).sum()/60
    rows.append(dict(faz=ph,sp=sp,bas=round(y0,1),yon='isit' if up else 'sogut',asim=round(max(os_,0),2),oturma_dk=round(ts),doyum_dk=round(sat),
        son1sa_ort=round(last.e.mean(),3),son1sa_std=round(last.e.std(),3),son1sa_pp=round(last.T_air_dht.max()-last.T_air_dht.min(),2),ort_u=round(g.u_cmd.abs().mean()/10,1),ortam=round(g.T_ambient.mean(),1)))
r=pd.DataFrame(rows); pd.set_option('display.width',220); print(r.to_string(index=False))
ok=r[r.faz>1000]
print('\nilk faz haric ort: asim %.2f, oturma %.0f dk, son1sa std %.3f, |ort| %.3f'%(ok.asim.mean(),ok.oturma_dk.mean(),ok.son1sa_std.mean(),ok.son1sa_ort.abs().mean()))
print(ok.groupby('yon')[['asim','oturma_dk','doyum_dk']].mean().round(2))
print('kapali cevrim RMSE %.2f, ±0.5 icinde %.1f%%'%(np.sqrt((cl.e**2).mean()),100*(cl.e.abs()<=0.5).mean()))
r.to_csv('pid6.csv',index=False)
