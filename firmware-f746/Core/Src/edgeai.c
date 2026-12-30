/* edgeai.c - hibrit modelin kart uzerinde calistirilmasi: oz-test, sure olcumu,
 * golge mod tahmin kaydi. Aciklama icin edgeai.h'ye bakiniz.
 */
#include <string.h>
#include <stdio.h>
#include <math.h>
#include "stm32f7xx_hal.h"
#include "edgeai.h"
#include "hibrit_model.h"
#include "ea_testvec.h"
#include "sdlog.h"
#include "logctrl.h"

/* ---------------- Keil'de izlenebilen degiskenler ---------------- */
uint32_t ea_bench[3][2][2];              /* acilis sure olcumu [cevrim]            */
uint8_t  ea_init_step;                   /* acilista hangi adimda (takilirsa Keil'de bakilir) */
float    ea_selftest_err_f32;            /* oz-test maks |kart - PC| [K]           */
float    ea_selftest_err_q8;
uint8_t  ea_selftest_ram_ok;             /* Flash ve RAM kopyasi ayni sonucu verdi */
volatile float ea_sink;                  /* derleyici olcum dongusunu silmesin     */

/* 1 dk ortalama */
uint8_t  ea_cur_min = 0xFFU;             /* toplanan dakika (RTC)                  */
uint8_t  ea_last_min = 0xFFU;            /* son bitirilen dakika                   */
float    ea_sum_air, ea_sum_amb, ea_sum_u;
uint16_t ea_n_air, ea_n_amb, ea_n_all;
uint8_t  ea_pel_bad;                     /* dakika icinde surucu baglantisi koptu  */

/* Pencereler: olculen, serbest calisma (float32 / int8) */
float    ea_win[HM_W][4];
uint8_t  ea_win_n;                       /* pencerede kac dakika var (0..30)       */
float    ea_winf[HM_W][4], ea_winq[HM_W][4];
uint8_t  ea_fr_active;
uint16_t ea_fr_age;                      /* serbest calisma tahmininin adim sayisi */
float    ea_fr_xf, ea_fr_xq;             /* bir sonraki dakika icin serbest tahmin */
uint8_t  ea_p1_ok;
float    ea_p1f, ea_p1q;                 /* bir sonraki dakika icin 1 adim tahmini */

/* Son dakikanin kaydi */
uint8_t  ea_row_ready;                   /* bu saniyenin satirina alan yazilacak   */
float    ea_x_meas;
float    ea_log_p1f, ea_log_p1q, ea_log_frf, ea_log_frq;
uint8_t  ea_log_meas_ok, ea_log_p1_ok, ea_log_fr_ok;  /* 0: alan bos yazilir */
uint16_t ea_log_age;
uint32_t ea_cyc_f32, ea_cyc_q8;          /* bu dakikadaki adim suresi [cevrim]     */

/* SD dosyasina yazilacak bilgi satirlari */
char     ea_hdr[5][100];
uint8_t  ea_hdr_i = 5U;                  /* 5 = yazilacak satir yok                */
char     ea_last_file[32];

/* ---------------- yardimcilar ---------------- */
static void DWT_Start(void)
{
  CoreDebug->DEMCR |= CoreDebug_DEMCR_TRCENA_Msk;
  DWT->LAR = 0xC5ACCE55U;               /* Cortex-M7: DWT kilidini ac */
  DWT->CYCCNT = 0U;
  DWT->CTRL |= DWT_CTRL_CYCCNTENA_Msk;
}

/* 30 adimlik serbest tahmin (MPC'de bir aday komut dizisinin denenmesi gibi):
 * ortam ve komut sabit tutulur, model kendi tahminini geri besler */
static float Rollout(uint8_t where, const float pen[HM_W][4])
{
  float w[HM_W][4];
  float x;
  memcpy(w, pen, sizeof(w));
  x = w[HM_W - 1][0] * 10.0f;
  for (int s = 0; s < 30; s++)
  {
    x += HM_Step(where, w);
    memmove(&w[0][0], &w[1][0], (HM_W - 1) * 4 * sizeof(float));
    w[HM_W - 1][0] = x / 10.0f;          /* ortam ve komut satiri ayni kalir */
  }
  return x;
}

static uint32_t Bench(uint8_t fn, uint8_t where)
{
  float pen[HM_W][4];
  uint32_t sum = 0U, t0;
  float v = 0.0f;
  memcpy(pen, ea_tv_in, sizeof(pen));
  for (uint32_t n = 0; n < EA_BENCH_N; n++)
  {
    t0 = DWT->CYCCNT;
    if (fn == 0U)      v += HM_Step(where, pen);
    else if (fn == 1U) v += HM8_Step(where, pen);
    else               v += Rollout(where, pen);
    sum += DWT->CYCCNT - t0;
  }
  ea_sink = v;
  return sum / EA_BENCH_N;
}

/* x [K] -> "12.345" (bin de bir), ok = 0 ise bos alan.
 * (NaN kullanilmaz: projede hizli kayan nokta secenegi acik, isnan guvenilmez) */
static int FmtMilli(char *b, size_t n, float v, uint8_t ok)
{
  long m;
  if (!ok) { if (n) b[0] = '\0'; return 0; }
  m = lrintf(v * 1000.0f);
  return snprintf(b, n, "%s%ld.%03ld", (m < 0) ? "-" : "", (m < 0 ? -m : m) / 1000L, (m < 0 ? -m : m) % 1000L);
}

/* ---------------- acilis ---------------- */
void EA_Init(void)
{
  float pen[HM_W][4];
  uint32_t primask = __get_PRIMASK();

  HM_InitRam();
  DWT_Start();

  /* Oz-test: kartin sonucu PC'de hesaplanan sonucla ayni mi? */
  ea_init_step = 1U;
  printf("EA: oz-test...\r\n");
  ea_selftest_err_f32 = 0.0f;
  ea_selftest_err_q8  = 0.0f;
  ea_selftest_ram_ok  = 1U;
  for (int v = 0; v < EA_NVEC; v++)
  {
    float df, dq, e;
    memcpy(pen, &ea_tv_in[v * HM_W * 4], sizeof(pen));
    df = HM_Step(HM_FLASH, pen);
    dq = HM8_Step(HM_FLASH, pen);
    e = fabsf(df - ea_tv_f32[v]); if (e > ea_selftest_err_f32) ea_selftest_err_f32 = e;
    e = fabsf(dq - ea_tv_q8[v]);  if (e > ea_selftest_err_q8)  ea_selftest_err_q8  = e;
    if (HM_Step(HM_RAM, pen) != df || HM8_Step(HM_RAM, pen) != dq) ea_selftest_ram_ok = 0U;
  }

#if EA_BENCH_ENABLE
  /* Sure olcumu: kesmeler kapali (SysTick araya girmesin).
   * Veri onbellegi (D-cache) olculmez: Ethernet/SD DMA tamponlariyla tutarlilik
   * icin MPU ayari gerekir; acip kapatmak bu yazilimda guvenli degil. */
  for (uint8_t c = 0; c < 2U; c++)
  {
    ea_init_step = (uint8_t)(2U + c);
    printf("EA: sure olcumu, %s...\r\n", c ? "I-cache acik" : "onbellek kapali");
    if (c == 1U) SCB_EnableICache();
    __disable_irq();
    for (uint8_t f = 0; f < 3U; f++)
    {
      ea_bench[f][c][HM_FLASH] = Bench(f, HM_FLASH);
      ea_bench[f][c][HM_RAM]   = Bench(f, HM_RAM);
    }
    if (primask == 0U) __enable_irq();
  }
  SCB_DisableICache();                   /* yazilimin geri kalani eskisi gibi onbelleksiz */
#endif
  ea_init_step = 4U;

  /* SD dosyasinin basina yazilacak bilgi satirlari (en fazla ~100 karakter) */
  snprintf(ea_hdr[0], sizeof(ea_hdr[0]),
           "# EA MODEL hibrit W=%u f32=%uB q8=%uB oztest maks|hata| f32=%lue-7 q8=%lue-7 K ram=%u",
           (unsigned)HM_W, (unsigned)HM_BYTES_F32, (unsigned)HM_BYTES_Q8,
           (unsigned long)lrintf(ea_selftest_err_f32 * 1e7f), (unsigned long)lrintf(ea_selftest_err_q8 * 1e7f),
           (unsigned)ea_selftest_ram_ok);
  {
    static const char *ad[3] = { "f32", "q8 ", "r30" };
    for (int f = 0; f < 3; f++)
    {
      snprintf(ea_hdr[1 + f], sizeof(ea_hdr[0]),
               "# EA CYC %s Flash nc/ic=%lu/%lu RAM nc/ic=%lu/%lu", ad[f],
               (unsigned long)ea_bench[f][0][0], (unsigned long)ea_bench[f][1][0],
               (unsigned long)ea_bench[f][0][1], (unsigned long)ea_bench[f][1][1]);
    }
  }
  snprintf(ea_hdr[4], sizeof(ea_hdr[0]),
           "# EA CYC=cevrim/cagri @%luMHz nc=onbellek kapali ic=I-cache; xfr %u dk'da bir yeniden",
           (unsigned long)(SystemCoreClock / 1000000U), (unsigned)EA_FR_RESET_MIN);
}

void EA_PrintReport(void)
{
  printf("\r\n---- Edge AI (hibrit model) ----\r\n");
  for (int i = 0; i < 5; i++) printf("%s\r\n", ea_hdr[i]);
  printf("f32 adim (onbellek yok, Flash): %lu cevrim = %lu us\r\n",
         (unsigned long)ea_bench[0][0][0], (unsigned long)(ea_bench[0][0][0] / (SystemCoreClock / 1000000U)));
  printf("--------------------------------\r\n");
}

/* ---------------- calisirken ---------------- */
static void ResetWindows(void)
{
  ea_win_n = 0U;
  ea_fr_active = 0U;
  ea_fr_age = 0U;
  ea_p1_ok = 0U;
}

static void Push(float w[HM_W][4], const float row[4])
{
  memmove(&w[0][0], &w[1][0], (HM_W - 1) * 4 * sizeof(float));
  memcpy(w[HM_W - 1], row, 4 * sizeof(float));
}

/* Bir dakika bitti: kaydi hazirla, tahminleri guncelle */
static void MinuteDone(uint8_t valid, float x, float amb, float u)
{
  float row[4], rf[4], rq[4];
  uint32_t t0;

  ea_row_ready = 1U;
  ea_log_p1f = ea_log_p1q = ea_log_frf = ea_log_frq = 0.0f;
  ea_log_meas_ok = ea_log_p1_ok = ea_log_fr_ok = 0U;
  ea_log_age = 0U;
  ea_cyc_f32 = ea_cyc_q8 = 0U;
  ea_x_meas = 0.0f;
  if (!valid) { ResetWindows(); return; }

  ea_x_meas = x;
  ea_log_meas_ok = 1U;
  if (ea_p1_ok)     { ea_log_p1f = ea_p1f;   ea_log_p1q = ea_p1q; ea_log_p1_ok = 1U; }
  if (ea_fr_active) { ea_log_frf = ea_fr_xf; ea_log_frq = ea_fr_xq; ea_log_age = ea_fr_age; ea_log_fr_ok = 1U; }

  row[0] = x / 10.0f;
  row[1] = (amb - 15.0f) / 5.0f;
  row[2] = (u > 0.0f ? u : 0.0f) / 100.0f;
  row[3] = (u < 0.0f ? -u : 0.0f) / 100.0f;

  /* 1 adim tahmini: olculen pencereden */
  Push(ea_win, row);
  if (ea_win_n < HM_W) ea_win_n++;
  ea_p1_ok = 0U;
  if (ea_win_n == HM_W)
  {
    t0 = DWT->CYCCNT; ea_p1f = x + HM_Step(HM_FLASH, ea_win);  ea_cyc_f32 = DWT->CYCCNT - t0;
    t0 = DWT->CYCCNT; ea_p1q = x + HM8_Step(HM_FLASH, ea_win); ea_cyc_q8  = DWT->CYCCNT - t0;
    ea_p1_ok = 1U;
  }

  /* Serbest calisma: model kendi tahminini geri besler */
  if (ea_fr_active)
  {
    memcpy(rf, row, sizeof(rf)); rf[0] = ea_fr_xf / 10.0f; Push(ea_winf, rf);
    memcpy(rq, row, sizeof(rq)); rq[0] = ea_fr_xq / 10.0f; Push(ea_winq, rq);
    if (ea_fr_age >= EA_FR_RESET_MIN)
    {
      ea_fr_active = 0U;                 /* asagida olcumle yeniden baslar */
    }
    else
    {
      ea_fr_xf += HM_Step(HM_FLASH, ea_winf);
      ea_fr_xq += HM8_Step(HM_FLASH, ea_winq);
      ea_fr_age++;
    }
  }
  if (!ea_fr_active && ea_p1_ok)
  {
    memcpy(ea_winf, ea_win, sizeof(ea_winf));
    memcpy(ea_winq, ea_win, sizeof(ea_winq));
    ea_fr_xf = ea_p1f;
    ea_fr_xq = ea_p1q;
    ea_fr_age = 1U;
    ea_fr_active = 1U;
  }
}

void EA_Task1Hz(const EA_Inputs *in, const DS3231_TimeDate *rtc, uint8_t rtc_ok)
{
  ea_row_ready = 0U;

  /* Dosya degistiyse (yeni kayit / gun gecisi) bilgi satirlarini yeniden yaz */
  if (LogCtrl_IsActive() && SdLog_GetInfo()->state == SDLOG_LOGGING &&
      strcmp(ea_last_file, SdLog_FileName()) != 0)
  {
    snprintf(ea_last_file, sizeof(ea_last_file), "%s", SdLog_FileName());
    ea_hdr_i = 0U;
  }
  if (ea_hdr_i < 5U) SdLog_Comment(ea_hdr[ea_hdr_i++]);   /* saniyede bir satir */

  if (!rtc_ok)
  {
    ea_cur_min = 0xFFU; ea_last_min = 0xFFU;
    ResetWindows();
    return;
  }

  if (rtc->minutes != ea_cur_min)
  {
    if (ea_cur_min != 0xFFU)
    {
      /* Biten dakika: yeterli ornek, kesintisiz surucu, bir onceki dakikanin devami */
      uint8_t cont  = (ea_last_min == 0xFFU) || (((ea_last_min + 1U) % 60U) == ea_cur_min);
      uint8_t valid = (ea_n_air >= EA_MIN_SAMPLES) && (ea_n_amb >= EA_MIN_SAMPLES) &&
                      (ea_n_all >= EA_MIN_SAMPLES) && !ea_pel_bad;
      if (!cont) ResetWindows();
      if (valid)
      {
        float air = ea_sum_air / ea_n_air, amb = ea_sum_amb / ea_n_amb;
        MinuteDone(1U, air - amb, amb, ea_sum_u / ea_n_all);
      }
      else
      {
        MinuteDone(0U, 0.0f, 0.0f, 0.0f);
      }
      ea_last_min = ea_cur_min;
    }
    ea_cur_min = rtc->minutes;
    ea_sum_air = ea_sum_amb = ea_sum_u = 0.0f;
    ea_n_air = ea_n_amb = ea_n_all = 0U;
    ea_pel_bad = 0U;
  }

  /* Bu saniyenin ornegi (egitimde: 1 dk icindeki gecerli orneklerin ortalamasi) */
  ea_n_all++;
  ea_sum_u += (float)in->u_cmd / 10.0f;              /* % */
  if (!in->pel_ok) ea_pel_bad = 1U;
  if (in->air_valid) { ea_sum_air += (float)in->air_x10 / 10.0f;  ea_n_air++; }
  if (in->amb_valid) { ea_sum_amb += (float)in->amb_x100 / 100.0f; ea_n_amb++; }
}

void EA_Fields(char *buf, size_t n)
{
  char a[16], b[16], c[16], d[16], e[16];
  if (!ea_row_ready)
  {
    snprintf(buf, n, ",,,,,,,,");
    return;
  }
  FmtMilli(a, sizeof(a), ea_x_meas,  ea_log_meas_ok);
  FmtMilli(b, sizeof(b), ea_log_p1f, ea_log_p1_ok);
  FmtMilli(c, sizeof(c), ea_log_p1q, ea_log_p1_ok);
  FmtMilli(d, sizeof(d), ea_log_frf, ea_log_fr_ok);
  FmtMilli(e, sizeof(e), ea_log_frq, ea_log_fr_ok);
  snprintf(buf, n, ",%s,%s,%s,%s,%s,%u,%lu,%lu", a, b, c, d, e, (unsigned)ea_log_age,
           (unsigned long)ea_cyc_f32, (unsigned long)ea_cyc_q8);
}
