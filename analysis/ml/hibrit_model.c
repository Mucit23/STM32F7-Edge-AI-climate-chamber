/* hibrit_model.c - hibrit kabin modeli, 1 dk adim (sade C, CMSIS gerektirmez) */
#include <math.h>
#include "hibrit_model.h"

float hm_h1[16];            /* Keil'de izlenebilsin diye global */
float hm_h2[16];
float hm_dx_fiz, hm_dx_ysa;

/* pen: son 30 dk, satir basina [x/10, (T_ortam-15)/5, u+/100, u-/100], pen[29] en yeni.
 * Donus: x(k+1) - x(k) [K] */
float HM_Step(const float pen[HM_W][4])
{
  const float *in = &pen[0][0];
  for (int j = 0; j < 16; j++) {
    float s = hm_b1[j];
    for (int i = 0; i < HM_W * 4; i++) s += in[i] * hm_W1[i * 16 + j];
    hm_h1[j] = tanhf(s);
  }
  for (int j = 0; j < 16; j++) {
    float s = hm_b2[j];
    for (int i = 0; i < 16; i++) s += hm_h1[i] * hm_W2[i * 16 + j];
    hm_h2[j] = tanhf(s);
  }
  float o = hm_b3[0];
  for (int i = 0; i < 16; i++) o += hm_h2[i] * hm_W3[i];

  float x  = pen[HM_W - 1][0] * 10.0f;
  float up = pen[HM_W - 1][2] * 100.0f, un = pen[HM_W - 1][3] * 100.0f;
  float src = HM_KP1 * up + HM_KP2 * up * up - HM_KN1 * un - HM_KN2 * un * un + HM_C0;
  hm_dx_fiz = (src - x) / HM_TAU;
  hm_dx_ysa = HM_YSA_K * o;
  return hm_dx_fiz + hm_dx_ysa;
}
