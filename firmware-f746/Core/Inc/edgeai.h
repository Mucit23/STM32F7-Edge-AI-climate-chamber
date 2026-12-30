/* edgeai.h - hibrit modelin kart uzerinde calistirilmasi (H2/H3 testleri)
 *
 * 1) Acilista (EA_Init, UART acildiktan sonra, LCD'den once; ilerleme seri porta yazilir):
 *    - oz-test: 8 sabit pencerede kartin sonucu PC'deki sonucla karsilastirilir
 *    - sure olcumu (DWT cevrim sayaci): float32 adim, int8 adim, 30 adimlik
 *      tahmin (MPC icin), onbellek kapali / I-cache, agirliklar Flash / RAM.
 *      Olcum sonrasi I-cache yine kapatilir (P1-P6 ile ayni yapilandirma).
 * 2) Calisirken (EA_Task1Hz, 1 Hz ornekleme blogundan):
 *    - 1 dk ortalamalari (egitimdeki veri hazirlama ile ayni) hesaplanir
 *    - golge mod: model Peltier'i kontrol etmez, yalnizca tahmin eder:
 *        x1_*  : bir dakika sonrasi tahmini (olculen 30 dk pencereden)
 *        xfr_* : serbest calisma; model kendi tahminini geri besler,
 *                yalnizca olculen ortam ve Peltier komutunu kullanir,
 *                EA_FR_RESET_MIN dakikada bir olcumle yeniden baslatilir
 *    - her dakika HM_Step ve HM8_Step suresi (kesmeler acik, gercek kosul)
 * SD kayit satirina eklenen sutunlar (yalnizca dakika satirinda dolu):
 *    x_meas,x1_f32,x1_q8,xfr_f32,xfr_q8,fr_age,cyc_f32,cyc_q8
 *    Tum x degerleri ayni dakikaya aittir: x1_* bu dakika icin bir onceki
 *    dakikada yapilan tahmindir; dogrudan x_meas ile karsilastirilabilir.
 */
#ifndef EDGEAI_H
#define EDGEAI_H
#include <stdint.h>
#include <stddef.h>
#include "ds3231.h"

#define EA_FR_RESET_MIN   360U   /* serbest calisma kac dakikada bir yeniden baslar (6 sa) */
#define EA_MIN_SAMPLES    50U    /* gecerli dakika icin en az ornek (egitimle ayni)       */
#define EA_BENCH_N        20U    /* acilis olcumunde tekrar sayisi                        */
#define EA_BENCH_ENABLE   1      /* 0: acilis sure olcumu yapilmaz (oz-test ve golge mod calisir) */

#define EA_COLUMNS  ",x_meas,x1_f32,x1_q8,xfr_f32,xfr_q8,fr_age,cyc_f32,cyc_q8"

typedef struct
{
  uint8_t  air_valid;     /* DHT22 son okuma gecerli       */
  int16_t  air_x10;       /* kabin havasi [0.1 C]          */
  uint8_t  amb_valid;     /* ortam DS18B20 gecerli         */
  int32_t  amb_x100;      /* ortam [0.01 C]                */
  int16_t  u_cmd;         /* Peltier komutu -1000..+1000   */
  uint8_t  pel_ok;        /* surucu baglantisi             */
} EA_Inputs;

/* Acilis olcum sonuclari (ortalama cevrim / cagri). [islev][onbellek][agirlik yeri]
 * islev: 0 float32 adim, 1 int8 adim, 2 30 adimlik float32 tahmin
 * onbellek: 0 kapali, 1 I-cache ; agirlik: 0 Flash, 1 RAM */
extern uint32_t ea_bench[3][2][2];
extern uint8_t  ea_init_step;      /* 1 oz-test, 2-3 sure olcumu, 4 bitti */
extern float    ea_selftest_err_f32, ea_selftest_err_q8;   /* maks |kart - PC| [K] */

void EA_Init(void);                 /* Debug_UART_Init'ten sonra, LCD'den once      */
void EA_PrintReport(void);          /* UART acildiktan sonra seri porta rapor      */
void EA_Task1Hz(const EA_Inputs *in, const DS3231_TimeDate *rtc, uint8_t rtc_ok);
/* Bu saniyenin satirina eklenecek alanlar (EA_COLUMNS sirasinda, basinda virgul) */
void EA_Fields(char *buf, size_t n);

#endif
