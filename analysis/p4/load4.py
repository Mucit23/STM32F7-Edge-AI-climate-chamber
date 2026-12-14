import sys; sys.path.insert(0,'/home/claude/stm32f7-edge-ai-climate-chamber/analysis')
from plot_run import load
import numpy as np, pandas as pd
files=['P4_20261205_1706.txt']+[f'P4_20261205_1706_{i}.txt' for i in range(2,8)]
df,_=load(files); df=df.sort_values('ts').reset_index(drop=True)
