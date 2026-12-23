#include <stdio.h>
float HM_Step(const float pen[30][4]);
int main(){ float pen[30][4]; while(fread(pen,sizeof pen,1,stdin)==1) printf("%.7f\n",HM_Step(pen)); return 0; }
