# hibrit_model_q8.h (int8, kanal basina simetrik agirlik) ve ea_testvec.h (oz-test vektorleri) uretir.
# Nicemleme semasi quant.py / quant3.py benzetimiyle ayni:
#   agirlik: cikis kanali basina simetrik int8, olcek = max|w|/127
#   girdi  : tensor basina int8, aralik +-3.0  (s = 3/127)
#   gizli  : tanh cikisi int8, aralik +-1.0    (s = 1/127)
#   bias ve tanh kayan noktada; birikim int32.
import pickle, numpy as np
seed = 2
p = {k: np.asarray(v, np.float32) for k, v in pickle.load(open(f'final_HIBRIT_{seed}.pkl', 'rb'))['params'].items()}
GBP = np.load('gb_params.npy', allow_pickle=True)
TAU, KP1, KP2, KN1, KN2, C0 = [np.float32(v) for v in GBP[0][:6]]
SX = np.float32(3.0) / np.float32(127.0); SH = np.float32(1.0) / np.float32(127.0)

def qcol(w):
    s = (np.max(np.abs(w), axis=0) / np.float32(127.0)).astype(np.float32); s[s == 0] = 1
    q = np.clip(np.rint(w / s), -127, 127).astype(np.int8); return q, s
W1q, s1 = qcol(p['W1']); W2q, s2 = qcol(p['W2']); W3q, s3 = qcol(p['W3'])
M1 = (SX * s1).astype(np.float32); M2 = (SH * s2).astype(np.float32); M3 = (SH * s3).astype(np.float32)

def phys(pen):
    x = pen[-1, 0] * np.float32(10); up = pen[-1, 2] * np.float32(100); un = pen[-1, 3] * np.float32(100)
    src = KP1 * up + KP2 * up * up - KN1 * un - KN2 * un * un + C0
    return (src - x) / TAU
def step_f(pen):
    x = pen.reshape(-1).astype(np.float32)
    h1 = np.tanh(x @ p['W1'] + p['b1']); h2 = np.tanh(h1 @ p['W2'] + p['b2']); o = (h2 @ p['W3'] + p['b3'])[0]
    return phys(pen) + np.float32(0.2) * o
def step_q(pen):
    x = pen.reshape(-1).astype(np.float32)
    xq = np.clip(np.rint(x / SX), -127, 127).astype(np.int32)
    h1 = np.tanh((xq @ W1q.astype(np.int32)).astype(np.float32) * M1 + p['b1']).astype(np.float32)
    h1q = np.clip(np.rint(h1 / SH), -127, 127).astype(np.int32)
    h2 = np.tanh((h1q @ W2q.astype(np.int32)).astype(np.float32) * M2 + p['b2']).astype(np.float32)
    h2q = np.clip(np.rint(h2 / SH), -127, 127).astype(np.int32)
    o = (h2q @ W3q.astype(np.int32)).astype(np.float32)[0] * M3[0] + p['b3'][0]
    return phys(pen) + np.float32(0.2) * o

cal = np.load('kalibrasyon_girdileri.npy').astype(np.float32)
idx = np.linspace(0, len(cal) - 1, 8).astype(int)
vec = cal[idx].reshape(8, 30, 4)
ef = [float(step_f(v)) for v in vec]; eq = [float(step_q(v)) for v in vec]
allf = np.array([step_f(v.reshape(30, 4)) for v in cal]); allq = np.array([step_q(v.reshape(30, 4)) for v in cal])
print('kalibrasyon kumesi: |dx_q8 - dx_f32| ort %.4f maks %.4f K/dk' % (np.mean(np.abs(allq - allf)), np.max(np.abs(allq - allf))))

def arr(name, a, ctype, fmt, per=12):
    a = np.asarray(a).reshape(-1); s = f'static const {ctype} {name}[{len(a)}] = {{\n'
    for i in range(0, len(a), per): s += '  ' + ', '.join(fmt(v) for v in a[i:i + per]) + ',\n'
    return s + '};\n'
ff = lambda v: '%.8ef' % v; fi = lambda v: '%d' % v
h = f'''/* hibrit_model_q8.h - otomatik uretildi (analysis/ml/export_q8.py), tohum {seed}
 * hibrit_model.h ile ayni model; YSA agirliklari int8 (cikis kanali basina simetrik).
 * Girdi int8 (+-3.0), gizli katman int8 (+-1.0), birikim int32, bias ve tanh float.
 * hm8_M* = girdi_olcegi x kanal_olcegi (int32 birikimi float'a ceviren carpan).
 */
#ifndef HIBRIT_MODEL_Q8_H
#define HIBRIT_MODEL_Q8_H
#include <stdint.h>
#define HM8_SX  ({SX:.9e}f)   /* 3/127 */
#define HM8_SH  ({SH:.9e}f)   /* 1/127 */
'''
h += arr('hm8_W1', W1q, 'int8_t', fi, 24) + arr('hm8_M1', M1, 'float', ff, 6) + arr('hm8_b1', p['b1'], 'float', ff, 6)
h += arr('hm8_W2', W2q, 'int8_t', fi, 24) + arr('hm8_M2', M2, 'float', ff, 6) + arr('hm8_b2', p['b2'], 'float', ff, 6)
h += arr('hm8_W3', W3q, 'int8_t', fi, 24) + arr('hm8_M3', M3, 'float', ff, 6) + arr('hm8_b3', p['b3'], 'float', ff, 6)
h += '#endif\n'
open('hibrit_model_q8.h', 'w').write(h)
t = '''/* ea_testvec.h - otomatik uretildi (analysis/ml/export_q8.py)
 * Oz-test: kalibrasyon kumesinden 8 pencere ve PC'de hesaplanan beklenen x(k+1)-x(k) [K]. */
#ifndef EA_TESTVEC_H
#define EA_TESTVEC_H
#define EA_NVEC 8
'''
t += arr('ea_tv_in', vec, 'float', ff, 6) + arr('ea_tv_f32', ef, 'float', ff, 4) + arr('ea_tv_q8', eq, 'float', ff, 4) + '#endif\n'
open('ea_testvec.h', 'w').write(t)
print('W1q', W1q.shape, 'bayt: int8 agirlik', W1q.size + W2q.size + W3q.size, ' float olcek+bias', 4 * (M1.size + M2.size + M3.size + 33))
print('beklenen f32', np.round(ef, 5)); print('beklenen q8 ', np.round(eq, 5))
