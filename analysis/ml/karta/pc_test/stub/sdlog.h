#pragma once
#include <stdint.h>
typedef enum { SDLOG_NO_CARD=0, SDLOG_IDLE, SDLOG_LOGGING } SdLog_State;
typedef struct { SdLog_State state; } SdLog_Info;
const SdLog_Info *SdLog_GetInfo(void); const char *SdLog_FileName(void); void SdLog_Comment(const char *l);
