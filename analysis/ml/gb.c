/* 2 durumlu gri kutu model: serbest benzetim, segment segment */
#include <stddef.h>
void gb_sim(const double *p, int order, const double *T, const double *A, const double *up, const double *un,
            const int *seg_start, int nseg, int n, double *out)
{
  double tau=p[0],Kp1=p[1],Kp2=p[2],Kn1=p[3],Kn2=p[4],c=p[5],tau2=p[6],f=p[7];
  for (int s=0;s<nseg;s++){
    int a=seg_start[s], b=(s+1<nseg)?seg_start[s+1]:n;
    double x=T[a]-A[a], w=x;
    for (int k=a;k<b;k++){
      int j=(k-1>=a)?k-1:a;
      double src=Kp1*up[j]+Kp2*up[j]*up[j]-Kn1*un[j]-Kn2*un[j]*un[j]+c, tg;
      if(order==2){ w+=(src-w)/tau2; tg=(1-f)*src+f*w; } else tg=src;
      x+=(tg-x)/tau; out[k]=x+A[k];
    }
  }
}
