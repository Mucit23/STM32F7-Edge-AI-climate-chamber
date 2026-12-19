exec(open('load5.py').read())
print(len(df), df.ts.iloc[0], df.ts.iloc[-1])
d=df.ts.diff().dt.total_seconds(); big=df[d>1.5]
print(pd.DataFrame({'bitis':big.ts,'once':df.ts.shift()[d>1.5],'bosluk_dk':(d[d>1.5]/60).round(1)}).to_string())
print('safety',df.safety.value_counts().to_dict(),'sinirli',(df.u_req!=df.u_cmd).sum(),'pel0',(df.peltier_ok==0).sum())
print('event',df.event.value_counts().to_dict())
print('ortam', df.T_ambient.min(), df.T_ambient.max())
# donmadan once son AG satirlari
