/* hibrit_model.h - hibrit kabin modeli (gri kutu + kucuk YSA), 1 dk adim
 *
 * x = T_hava - T_ortam [K]
 * x(k+1) = x(k) + HM_Step(pencere)
 * pencere: son 30 dk, satir basina [x/10, (T_ortam-15)/5, u+/100, u-/100],
 *          pen[0] en eski, pen[29] en yeni (k anindaki satir).
 *
 * Iki surum ayni modeli hesaplar:
 *   HM_Step   : float32 agirliklar (hibrit_model_w.h)
 *   HM8_Step  : int8 agirliklar, kanal basina olcek (hibrit_model_q8_w.h)
 * Agirliklar Flash'ta (const) durur; HM_InitRam() bir kopyasini RAM'e alir.
 * Hangi kopyanin kullanilacagi agirlik secici ile verilir (sure olcumu icin).
 */
#ifndef HIBRIT_MODEL_H
#define HIBRIT_MODEL_H
#include <stdint.h>

#define HM_W        30          /* pencere uzunlugu [dk]  */
#define HM_NIN      (HM_W * 4)  /* YSA girdi sayisi: 120  */
#define HM_NH       16          /* gizli noron sayisi     */

#define HM_FLASH    0U          /* agirliklar Flash'tan okunur */
#define HM_RAM      1U          /* agirliklar RAM kopyasindan  */

void  HM_InitRam(void);
float HM_Step (uint8_t where, const float pen[HM_W][4]);   /* float32 */
float HM8_Step(uint8_t where, const float pen[HM_W][4]);   /* int8    */

/* Son cagridaki ara degerler (Keil'de izlemek icin) */
extern float hm_dx_fiz, hm_dx_ysa;      /* float32: fiziksel ve YSA payi [K/dk] */
extern float hm8_dx_ysa;                /* int8   : YSA payi                    */

/* Bellek boyutlari [bayt] (rapor icin) */
#define HM_BYTES_F32  ((HM_NIN * HM_NH + HM_NH + HM_NH * HM_NH + HM_NH + HM_NH + 1) * 4)
#define HM_BYTES_Q8   ((HM_NIN * HM_NH + HM_NH * HM_NH + HM_NH) + (4 * HM_NH + 2) * 4)   /* 2192 + 264 */

#endif
