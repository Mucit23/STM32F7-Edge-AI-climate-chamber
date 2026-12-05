exec(open('load3.py').read())
for c in ['T_air_dht','RH_dht','T_heatsink','T_wall','T_ambient']: df[c]=df[c].interpolate(limit_direction='both')
df['u']=df.u_cmd/10
seg=df.groupby('phase').agg(u=('u','median'),n=('u','size'),t0=('ts','first'))
print('segment sayisi',len(seg),'tutma dk: min %.1f ort %.1f max %.1f'%(seg.n.min()/60,seg.n.mean()/60,seg.n.max()/60))
print('seviye sayisi', seg.u.nunique(), 'u araligi', seg.u.min(), seg.u.max())
print('zaman agirlikli u ortalama %.1f, isitma payi %.1f%%, sogutma %.1f%%, sifir %.1f%%'%(df.u.mean(),100*(df.u>0).mean(),100*(df.u<0).mean(),100*(df.u==0).mean()))
T=df.T_air_dht
for a,b in [(-99,5),(5,10),(10,20),(20,30),(30,40),(40,50),(50,99)]: print(f'hava {a}..{b}: %.1f%%'%(100*((T>=a)&(T<b)).mean()))
print('10-40 %.1f%%'%(100*((T>=10)&(T<40)).mean()))
print('hava pct', T.quantile([.01,.05,.5,.95,.99]).round(1).to_dict())
print('ortam pct', df.T_ambient.quantile([0,.05,.5,.95,1]).round(2).to_dict())
d=df.set_index('ts').T_ambient.resample('1D').agg(['min','max','mean']).round(1); print(d)
a,b=17.62,243.12; g=np.log(df.RH_dht.clip(1)/100)+a*T/(b+T); df['dew']=b*g/(a-g)
print('yuzey<ciy noktasi sure %.2f%%'%(100*(df.T_heatsink<df.dew).mean()), 'RH>85 %.2f%%'%(100*(df.RH_dht>85).mean()))
print('yuzey max',df.T_heatsink.max(),'min',df.T_heatsink.min())
# ortam sensoru etkisi: guclu sogutma segmentlerinde ortamdaki degisim
r=[]
for ph,s in df.groupby('phase'):
    if len(s)<900: continue
    r.append((s.u.median(), s.T_ambient.iloc[-120:].mean()-s.T_ambient.iloc[:120].mean()))
r=pd.DataFrame(r,columns=['u','dA'])
print(r.groupby(pd.cut(r.u,[-101,-75,-25,25,61])).dA.agg(['mean','count']).round(2))
lim=df[df.u_req!=df.u_cmd]; print('sinirli an', lim.ts.dt.floor('h').value_counts().head().to_dict(), 'u_req',lim.u_req.unique()[:10])
df.to_pickle('p3.pkl'); seg.to_csv('seg.csv')
