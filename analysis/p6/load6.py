import sys; sys.path.insert(0,'/home/claude/stm32f7-edge-ai-climate-chamber/analysis')
from plot_run import load
import numpy as np, pandas as pd
files=['P6_20261219_1456.txt','P6_20261219_1456_2.txt','P6_20261219_1456_3.txt']
df,_=load(files); df=df.sort_values('ts').reset_index(drop=True)
for c in ['T_air_dht','T_heatsink','T_ambient','RH_dht','T_wall']: df[c]=df[c].interpolate(limit_direction='both')
df['e']=df.T_air_dht-df.setpoint
