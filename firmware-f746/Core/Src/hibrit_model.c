/* hibrit_model.c - hibrit kabin modeli, float32 ve int8 surum (sade C, CMSIS gerektirmez)
 * Agirliklar PC'de egitilen son modelden otomatik uretildi (analysis/ml/export.py, export_q8.py).
 */
#include <math.h>
#include <string.h>
#include "hibrit_model.h"
#include "hibrit_model_w.h"      /* float32 agirliklar + fiziksel parametreler */
#include "hibrit_model_q8_w.h"   /* int8 agirliklar + olcekler                 */

/* ---------------- Keil'de izlenebilen degiskenler ---------------- */
float hm_h1[HM_NH];             /* float32: 1. gizli katman            */
float hm_h2[HM_NH];             /* float32: 2. gizli katman            */
float hm_dx_fiz, hm_dx_ysa;     /* son adimin fiziksel / YSA payi      */
int8_t hm8_xq[HM_NIN];          /* int8: nicemlenmis girdi             */
int8_t hm8_h1q[HM_NH];          /* int8: 1. gizli katman (nicemli)     */
int8_t hm8_h2q[HM_NH];          /* int8: 2. gizli katman (nicemli)     */
float hm8_dx_ysa;

/* ---------------- RAM kopyalari (HM_InitRam ile doldurulur) ---------------- */
float  hm_W1_ram[HM_NIN * HM_NH], hm_W2_ram[HM_NH * HM_NH], hm_W3_ram[HM_NH];
int8_t hm8_W1_ram[HM_NIN * HM_NH], hm8_W2_ram[HM_NH * HM_NH], hm8_W3_ram[HM_NH];

void HM_InitRam(void)
{
  memcpy(hm_W1_ram, hm_W1, sizeof(hm_W1_ram));
  memcpy(hm_W2_ram, hm_W2, sizeof(hm_W2_ram));
  memcpy(hm_W3_ram, hm_W3, sizeof(hm_W3_ram));
  memcpy(hm8_W1_ram, hm8_W1, sizeof(hm8_W1_ram));
  memcpy(hm8_W2_ram, hm8_W2, sizeof(hm8_W2_ram));
  memcpy(hm8_W3_ram, hm8_W3, sizeof(hm8_W3_ram));
}

/* Fiziksel (gri kutu) pay: (s(u) - x) / tau  [K/dk] */
static float PhysStep(const float pen[HM_W][4])
{
  float x  = pen[HM_W - 1][0] * 10.0f;
  float up = pen[HM_W - 1][2] * 100.0f;
  float un = pen[HM_W - 1][3] * 100.0f;
  float src = HM_KP1 * up + HM_KP2 * up * up - HM_KN1 * un - HM_KN2 * un * un + HM_C0;
  return (src - x) / HM_TAU;
}

/* float32 surum. Donus: x(k+1) - x(k) [K] */
float HM_Step(uint8_t where, const float pen[HM_W][4])
{
  const float *W1 = (where == HM_RAM) ? hm_W1_ram : hm_W1;
  const float *W2 = (where == HM_RAM) ? hm_W2_ram : hm_W2;
  const float *W3 = (where == HM_RAM) ? hm_W3_ram : hm_W3;
  const float *in = &pen[0][0];

  for (int j = 0; j < HM_NH; j++) {
    float s = hm_b1[j];
    for (int i = 0; i < HM_NIN; i++) s += in[i] * W1[i * HM_NH + j];
    hm_h1[j] = tanhf(s);
  }
  for (int j = 0; j < HM_NH; j++) {
    float s = hm_b2[j];
    for (int i = 0; i < HM_NH; i++) s += hm_h1[i] * W2[i * HM_NH + j];
    hm_h2[j] = tanhf(s);
  }
  float o = hm_b3[0];
  for (int i = 0; i < HM_NH; i++) o += hm_h2[i] * W3[i];

  hm_dx_fiz = PhysStep(pen);
  hm_dx_ysa = HM_YSA_K * o;
  return hm_dx_fiz + hm_dx_ysa;
}

/* float -> int8, en yakin tamsayiya yuvarla (esitlikte cifte), +-127 ile sinirla */
static int8_t Q8(float v)
{
  long q = lrintf(v);
  if (q > 127) q = 127;
  if (q < -127) q = -127;
  return (int8_t)q;
}

/* int8 surum (PC'deki nicemleme benzetimiyle ayni sema). Donus: x(k+1) - x(k) [K] */
float HM8_Step(uint8_t where, const float pen[HM_W][4])
{
  const int8_t *W1 = (where == HM_RAM) ? hm8_W1_ram : hm8_W1;
  const int8_t *W2 = (where == HM_RAM) ? hm8_W2_ram : hm8_W2;
  const int8_t *W3 = (where == HM_RAM) ? hm8_W3_ram : hm8_W3;
  const float *in = &pen[0][0];

  for (int i = 0; i < HM_NIN; i++) hm8_xq[i] = Q8(in[i] / HM8_SX);

  for (int j = 0; j < HM_NH; j++) {
    int32_t acc = 0;
    for (int i = 0; i < HM_NIN; i++) acc += (int32_t)hm8_xq[i] * W1[i * HM_NH + j];
    hm8_h1q[j] = Q8(tanhf((float)acc * hm8_M1[j] + hm8_b1[j]) / HM8_SH);
  }
  for (int j = 0; j < HM_NH; j++) {
    int32_t acc = 0;
    for (int i = 0; i < HM_NH; i++) acc += (int32_t)hm8_h1q[i] * W2[i * HM_NH + j];
    hm8_h2q[j] = Q8(tanhf((float)acc * hm8_M2[j] + hm8_b2[j]) / HM8_SH);
  }
  int32_t acc = 0;
  for (int i = 0; i < HM_NH; i++) acc += (int32_t)hm8_h2q[i] * W3[i];
  float o = (float)acc * hm8_M3[0] + hm8_b3[0];

  hm8_dx_ysa = HM_YSA_K * o;
  return PhysStep(pen) + hm8_dx_ysa;
}
