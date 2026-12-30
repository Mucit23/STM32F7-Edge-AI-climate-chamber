#pragma once
#include <stdint.h>
typedef struct { volatile uint32_t CTRL, CYCCNT, LAR; } DWT_T; extern DWT_T dwt_s;
#define DWT (&dwt_s)
typedef struct { volatile uint32_t DEMCR; } CD_T; extern CD_T cd_s;
#define CoreDebug (&cd_s)
#define CoreDebug_DEMCR_TRCENA_Msk 1u
#define DWT_CTRL_CYCCNTENA_Msk 1u
static inline void SCB_EnableICache(void){} static inline void SCB_DisableICache(void){}
static inline void SCB_EnableDCache(void){} static inline void SCB_DisableDCache(void){}
static inline uint32_t __get_PRIMASK(void){return 0;} static inline void __disable_irq(void){} static inline void __enable_irq(void){}
extern uint32_t SystemCoreClock;
typedef int I2C_HandleTypeDef;
