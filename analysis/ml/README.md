# Model egitimi (1. tur, 23.12.2026)

Veri: P1-P6, 1 dk ortalama, `prep.py` -> `dataset_1dk.pkl` (P3 SD hatasi ve P5 donma/reset araliklari haric).
Bolme: egitim P1, P2, P3 ilk 8 gun, P4 (24 563 dk) | dogrulama P3 son 2 gun + P5 bozucusuz donemler | test P6 (hic kullanilmadi, en sonda bir kez).

Modeller (`nn2.py`, JAX): girdiler x=T_hava-T_ortam, T_ortam, u+, u- (30 dk pencere), cikti 1 dk sonraki x.
Egitim: 1. asama 5 adimlik, 2. asama 90 adimlik kendi tahminini geri besleyen (serbest benzetim) kayip; AdamW, kosinus azalan ogrenme orani.
MLP (4961 parametre), 1D-CNN (10 913), durumlu LSTM (2809), HIBRIT = 1. derece gri kutu adimi + MLP duzeltmesi (2225). Her biri 3 tohum.

Sonuclar: `sonuc_tum.csv`; sekiller `docs/sekiller/ML_*.png`. Kuantizasyon benzetimi: `quant.py` (tensor basina), `quant3.py` (kanal basina).
