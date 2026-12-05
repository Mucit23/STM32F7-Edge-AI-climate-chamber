import sys; sys.path.insert(0,'/home/claude/stm32f7-edge-ai-climate-chamber/analysis')
from plot_run import load
import numpy as np, pandas as pd, glob
files=['P3_20261125_1637.txt']+[f'P3_20261125_1637_{i}.txt' for i in range(2,11)]
df,_=load(files)
df=df.sort_values('ts').reset_index(drop=True)
