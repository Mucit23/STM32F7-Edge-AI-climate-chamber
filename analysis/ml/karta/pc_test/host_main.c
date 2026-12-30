/* PC'de: oz-test + P6 1 Hz kaydini edgeai.c'den gecirip golge mod sonuclarini dosyaya yazar */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "edgeai.h"
#include "sdlog.h"
#include "logctrl.h"
DWT_T dwt_s; CD_T cd_s; uint32_t SystemCoreClock=216000000;
static SdLog_Info inf={SDLOG_LOGGING};
const SdLog_Info *SdLog_GetInfo(void){return &inf;} const char *SdLog_FileName(void){return "P6_TEST";}
void SdLog_Comment(const char *l){ fprintf(stderr,"%s\n",l);} uint8_t LogCtrl_IsActive(void){return 1;}
extern float ea_selftest_err_f32, ea_selftest_err_q8; extern unsigned char ea_selftest_ram_ok;
int main(int argc,char**argv){
  EA_Init();
  printf("oztest f32=%.3g q8=%.3g ram=%u\n", ea_selftest_err_f32, ea_selftest_err_q8, ea_selftest_ram_ok);
  if(argc<3) return 0;
  FILE *f=fopen(argv[1],"r"), *o=fopen(argv[2],"w"); char ln[512]; long n=0;
  fprintf(o,"date,time%s\n",EA_COLUMNS);
  while(fgets(ln,sizeof ln,f)){
    if(ln[0]<'0'||ln[0]>'9') continue;
    char *c[24]={0}; int k=0; char *p=ln; c[k++]=p;
    while(*p && k<24){ if(*p==','){*p=0;c[k++]=p+1;} p++; }
    unsigned d,mo,y,h,mi,s; sscanf(c[0],"%u/%u/%u",&d,&mo,&y); sscanf(c[1],"%u:%u:%u",&h,&mi,&s);
    DS3231_TimeDate r={s,mi,h,0,d,mo,y%100};
    EA_Inputs in; in.air_valid=c[3][0]!=0; in.air_x10=(int16_t)(atof(c[3])*10+(atof(c[3])>=0?0.5:-0.5));
    in.amb_valid=c[7][0]!=0; double a=atof(c[7]); in.amb_x100=(int32_t)(a*100+(a>=0?0.5:-0.5));
    in.u_cmd=(int16_t)atoi(c[8]); in.pel_ok=(uint8_t)atoi(c[9]);
    EA_Task1Hz(&in,&r,1); char b[200]; EA_Fields(b,sizeof b);
    if(b[1]!=',') fprintf(o,"%s,%s%s\n",c[0],c[1],b);
    n++;
  }
  fprintf(stderr,"satir %ld\n",n); fclose(o); return 0;
}
