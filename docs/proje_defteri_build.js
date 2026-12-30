const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType,
  ShadingType, AlignmentType, ImageRun, LevelFormat, BorderStyle, TableOfContents, Footer,
  PageNumber, PageBreak,
} = require("docx");

const OUT = process.argv[2];
const IMG = require("path").join(__dirname, "sekiller") + "/";  // node proje_defteri_build.js Proje_Defteri.docx
const FONT = "Calibri";
const W = 9638; // A4, 2 cm kenar boslugu: 11906 - 2*1134

// ---------------- yardimcilar ----------------
const runs = (t) => {
  // **kalin** isaretlerini kalin yaziya cevir
  const parts = String(t).split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((p) => {
    if (p.startsWith("**")) return new TextRun({ text: p.slice(2, -2), bold: true });
    if (p.startsWith("`")) return new TextRun({ text: p.slice(1, -1), font: "Consolas", size: 20 });
    return new TextRun(p);
  });
};
const P = (t, o = {}) => new Paragraph({ children: runs(t), spacing: { after: 120 }, ...o });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const B = (t, lvl = 0) => new Paragraph({ children: runs(t), numbering: { reference: "bul", level: lvl }, spacing: { after: 60 } });
const N = (t) => new Paragraph({ children: runs(t), numbering: { reference: "num", level: 0 }, spacing: { after: 60 } });
const CODE = (lines) => lines.map((l, i) => new Paragraph({
  children: [new TextRun({ text: l, font: "Consolas", size: 18 })],
  shading: { type: ShadingType.CLEAR, fill: "F2F4F7", color: "auto" },
  spacing: { after: i === lines.length - 1 ? 160 : 0 },
}));
const CAP = (t) => new Paragraph({ children: [new TextRun({ text: t, italics: true, size: 20, color: "555555" })], alignment: AlignmentType.CENTER, spacing: { after: 240 } });
const IMGP = (file, wpx, hpx) => new Paragraph({
  alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 },
  children: [new ImageRun({ type: "png", data: fs.readFileSync(IMG + file), transformation: { width: wpx, height: hpx } })],
});

const border = { style: BorderStyle.SINGLE, size: 4, color: "B8C2D1" };
const borders = { top: border, bottom: border, left: border, right: border };
function TABLE(header, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  const scale = W / total;
  const ws = widths.map((w) => Math.round(w * scale));
  ws[ws.length - 1] += W - ws.reduce((a, b) => a + b, 0);
  const cell = (t, i, head) => new TableCell({
    width: { size: ws[i], type: WidthType.DXA }, borders,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    shading: head ? { type: ShadingType.CLEAR, fill: "DCE3EE", color: "auto" } : undefined,
    children: [new Paragraph({ children: head ? [new TextRun({ text: t, bold: true, size: 20 })] : runs(t).map((r) => { r.root && 0; return r; }), spacing: { after: 0 } })],
  });
  const mk = (r, head) => new TableRow({ tableHeader: head, children: r.map((t, i) => cell(String(t), i, head)) });
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: ws, rows: [mk(header, true), ...rows.map((r) => mk(r, false))] });
}
const GAP = () => new Paragraph({ children: [], spacing: { after: 120 } });


// ---------------- P2 bolumu (defterde 7.4, ara raporda tek basina) ----------------
function p2Bolum(H, fig0, n0) {
  const A = [];
  A.push(H("P2 – asimetrik basamak testi (24–25.11.2026)"));
  A.push(P("Dosyalar `P2_20261124_0938.txt` + `P2_20261124_0938_2.txt` (86 400 satır sınırında bölündü). 30 sa, 107 999 satır, atlanan saniye 0, güvenlik kesmesi 0, sınırlayıcı devreye girmedi, kapak hiç açılmadı. Parametreler: denge 60 dk, basamak 90 dk, 2 tekrar; sıra [0][+15][0][−50][0][+30][0][−75][0][+50][0][−100] %. Ortam 17.6–24.2 °C arasında değişti. 25.11 01:32'de Ethernet 1 s koptu, 6 s'de Adafruit IO'ya yeniden bağlandı; SD kaydı etkilenmedi."));
  A.push(TABLE(["Komut", "ΔT hava, 1./2. tekrar (K)", "Kazanç (K/%)", "τ, 1./2. (dk)", "Gecikme (s)", "Yüzey − hava (K)", "En yüksek nem (%)"], [
    ["+15 %", "+10.1 / +9.8", "0.66", "21 / 22", "82 / 126", "+2.0 / +2.2", "34"],
    ["+30 %", "+20.9 / +17.9", "0.65", "27 / 17", "64 / 75", "+3.8", "43"],
    ["+50 %", "+29.0 / +29.4", "0.58", "18 / 19", "54 / 53", "+6.0 / +5.8", "35"],
    ["−50 %", "−6.9 / −6.3", "0.13", "20 / 17", "94 / 91", "−0.3", "58"],
    ["−75 %", "−11.4 / −13.6", "0.17", "20 / 25", "70 / 60", "−0.9 / −1.0", "63"],
    ["−100 %", "−15.7 / −13.4", "0.15", "17 / 13", "44 / 48", "−1.7", "77"],
  ], [1, 2.1, 1.2, 1.2, 1.2, 1.5, 1.3]));
  A.push(GAP());
  A.push(P("ΔT: basamağın son 5 dk ortalaması − basamak öncesi son 2 dk ortalaması. τ: 1. derece + ölü zaman modeli uydurması. Gecikme: komuttan sonra havanın 0.3 K değiştiği an (DHT22 0.1 K çözünürlüklü olduğu için üst sınır)."));
  A.push(H3("Bulgular"));
  A.push(B("**Kabin, 1. derece + ölü zaman modeliyle iyi tanımlanıyor:** 12 basamağın hepsinde RMSE 0.05–0.28 K. Baskın zaman sabiti τ ≈ 19 dk (13–27), ölü zaman ~1 dk. İki zaman sabitli model tutarlı bir iyileşme getirmedi; yavaş (duvar) bileşen 90 dk içinde küçük ve ortam değişimiyle karışıyor."));
  A.push(B("**Isıtma neredeyse doğrusal, hafif doyuyor:** 0.66 → 0.58 K/% (+15 → +50 %). +50 %'de yüzey en çok 58.4 °C; P3'teki +60 % için yüzey ~65 °C beklenir, sınırlayıcı (70 °C) yedekte kalır."));
  A.push(B("**Soğutma ısıtmanın ~1/4'ü ve doyuyor:** −50 % → −6.6 K, −75 % → −12.5 K, −100 % → −14.6 K (iki tekrar ortalaması). −75'ten −100 %'e geçiş yalnızca ~2 K kazandırıyor (Joule ısısı). Soğutma tarafı modelde ayrı bir kol olmalı."));
  A.push(B("**\"−25 % ölü bölge\" yeniden yorumlandı:** u = 0'da kabin ortamın 1.3–3.0 K (ort. ~2 K) üstünde dengeleniyor (iç fanın ısısı). P1'deki −25 % ≈ ortam sonucu, dinlenme durumuna göre aslında ~−2 K soğutma demek. Yani −25 % etkisiz değil, iç fan ısısını karşılıyor."));
  A.push(B("**Dinamik yön asimetrisi:** sürülen soğutma basamaklarında τ 13–25 dk, pasif dönüşte (u = 0) ısıtmadan sonra 21–25 dk, soğutmadan sonra 12–19 dk. Kabin soğuktan ortama ısıdan ortama döndüğünden daha hızlı dönüyor."));
  A.push(B("**Tekrarlanabilirlik:** +15 ve +50 %'de fark < 0.4 K; +30, −75, −100 %'de 2–3 K. Farkın kaynağı başlangıç durumu ve ortam değişimi (ör. 1. tekrar +30 %'de ortam 2.9 K yükseldi). Ortam ve başlangıç durumu modelde girdi olmalı."));
  A.push(B("**Ortam sensörü dış soğutucunun sıcak havasından etkileniyor:** −100 % basamaklarında T_ambient 2.5–4 K yükseliyor, basamak bitince 10 dk içinde ~1 K düşüyor; +50 %'de böyle bir etki yok. Ortam modelin bozucu girdisi olacağı için P3'ten önce sensör dış fanın emiş tarafına/uzağına taşınmalı."));
  A.push(B("**Hava homojen:** karşı duvar − hava farkı ±0.4 K. Yüzey − hava farkı komutla orantılı (+50 %'de 6 K, −100 %'de −1.7 K)."));
  A.push(B("**Nem ve yoğuşma:** −100 %'de nem %77'ye çıktı, iç yüzey (9.3 °C) çiğ noktasına ~2 K yaklaştı; soğutma bitince nem kısa süre %80'e sıçradı (yoğuşan suyun buharlaşması)."));
  A.push(B("**PID ayarı:** ölçülen modelle (kazanç tablosu, τ = 19 dk, ölü zaman 60 s) P6 set profili benzetildi. Mevcut Kp = 150 komut/K, Ti = 600 s: ortalama hata 0.47 K, aşma 0.85 K, ±0.5 K'ye oturma 11–38 dk. SIMC/IMC ayarları (Kp 50–100, Ti 1140 s) daha yavaş; Kp 200/Ti 450 benzer. **Karar: mevcut ayar korunuyor.**"));
  A.push(IMGP(fig0, 620, 399));
  A.push(CAP(`Şekil ${n0}. P2 genel görünüm: sıcaklıklar, Peltier komutu, nem.`));
  A.push(IMGP("P2_basamak_tepkileri.png", 620, 331));
  A.push(CAP(`Şekil ${n0 + 1}. P2 basamak tepkileri, iki tekrar üst üste; kesikli çizgi 1. derece + ölü zaman modeli.`));
  A.push(IMGP("P2_kazanc_egrisi.png", 620, 289));
  A.push(CAP(`Şekil ${n0 + 2}. Kazanç eğrisi: P1 #2 (ortama göre, 60 dk) ve P2 (basamak öncesine göre, 90 dk). P2 soğutmada daha büyük çünkü dinlenme durumu ortamın ~2 K üstünde.`));
  A.push(H3("P3 için öneriler"));
  A.push(N("Ortam sensörünü dış fanın sıcak hava çıkışından uzaklaştır (girdi temizliği)."));
  A.push(N("Aralık −100…+60 % uygun (yüzey ~65 °C, sınırlayıcı yedekte)."));
  A.push(N("Tutma süresi 3–40 dk yerine 3–60 dk: en uzun segment ~3τ'ya ulaşır, kalıcı kazanç verisi de toplanır; en kısa 3 dk ölü zamanın 3 katı."));
  A.push(N("Modelde girdi olarak u, T_ambient ve geçmiş T_air; giriş penceresi en az ~1 τ (≈ 20 dk), ısıtma ve soğutma için farklı kazanç."));
  return A;
}


// ---------------- P3 bolumu (defterde 7.5, ara raporda tek basina) ----------------
function p3Bolum(H, n0) {
  const A = [];
  A.push(H("P3 – APRBS eğitim verisi (25.11–05.12.2026)"));
  A.push(P("Dosyalar `P3_20261125_1637.txt` ve `_2` … `_10` (her biri 86 400 satır, son parça 86 374). 10 gün, 863 974 satır. Parametreler: −100…+60 %, tutma 3–40 dk (önerilen 3–60 dk uygulanmadı, varsayılan kaldı), tohum 7E2100CF. 675 segment, 160 farklı seviye, ortalama tutma 21 dk. Güvenlik kesmesi 0, kapak hiç açılmadı, olay yok."));
  A.push(H3("Veri bütünlüğü"));
  A.push(B("**Tek boşluk: 03.12 15:20:55–15:21:19 (25 s).** SD yazma hatası (web sayfasındaki 1 hata). Kart yeniden bağlandı ve aynı dosyaya devam edildi. Kayıp: 25 satır (%0.003)."));
  A.push(B("**Bu sürede ana döngü durdu:** uptime 27 s atladı, sonraki satırda peltier_ok = 0. Peltier sürücüsü 2 s komut alamayınca çıkışı kapattığı için (F072 bağlantı zaman aşımı) sistem güvende kaldı; ancak bu 25 s'de gerçek giriş 0 idi, kayıtta görünen u = 240 değil. Model eğitiminde bu aralık dışarıda bırakılmalı."));
  A.push(B("**Sebep (yazılım):** hata sonrası yeniden açmada dosyanın satırları baştan sayılıyordu (7 MB okuma, ~19 s); ayrıca CubeMX SD sürücüsü 0xFFFFFFFF ms zaman aşımı ve sınırsız meşgul bekleme kullanıyor. 05.12'de düzeltildi (Bölüm 9)."));
  A.push(B("**DHT22:** 48 eksik okuma (sıcaklık/nem), Peltier yüzeyi 3, ortam 2; enterpolasyonla doldurulabilir. Atlanan saniye yok, tekrar eden zaman damgası yok."));
  A.push(B("**Ağ:** 7 yeniden bağlanma (modem/kablo kopması ve Adafruit IO'nun yeniden bağlanmada 1–2 dk geçici reddi); hepsi kendiliğinden düzeldi, SD kaydı etkilenmedi."));
  A.push(B("**Sınırlayıcı:** yalnızca 258 s (02.12 gece, −100 %'de yüzey +1 °C sınırına geldi, oda 11 °C). Isıtma sınırı (70 °C) hiç devreye girmedi; yüzey en çok 57 °C."));
  A.push(H3("Kapsama"));
  A.push(TABLE(["Büyüklük", "P3 ölçümü", "Not"], [
    ["Kabin havası", "3.7…50.1 °C; %5–95: 8.7…38.8 °C; ortanca 18.6 °C", "10–40 °C: %86.7 (benzetim %90), 40 °C üstü %4"],
    ["Ortam", "10.8…21.9 °C, ortalama 14.2 °C", "Günlük döngü: gündüz ~18–19, gece 11–13 °C (ısıtma programı)"],
    ["Hava ortamın altında", "%29 süre", "Benzetim %41 öngörmüştü (ortam 20 °C varsayımı)"],
    ["Bağıl nem", "%5–95: 12…64 %, en çok 93 %", "Kış havası kuru; yüzey hiç çiğ noktasının altına inmedi"],
    ["Komut", "Isıtma %37, soğutma %63 süre", "−100…+60 aralığından beklenen oran"],
  ], [1.8, 3, 3.6]));
  A.push(GAP());
  A.push(B("**Ortam sensörü sorunu giderilmiş:** P2'de −100 %'de T_ambient 2.5–4 K yükseliyordu; P3'te güçlü soğutma segmentlerinde değişim −0.06 K."));
  A.push(B("**Ortam değişkenliği faydalı:** soğuk oda sayesinde 11–22 °C ortam aralığı ve günlük döngü veride var; model ortama genelleme yapmayı buradan öğrenecek. Kabin dağılımı 10–20 °C'ye kaydı (planlanan ~24 °C ortalama yerine 20.5)."));
  A.push(H3("Referans (gri kutu) modeller"));
  A.push(P("Yapay zeka modelinin geçmesi gereken çizgiyi belirlemek için fiziksel modeller P3'ün ilk 7 gününe uyduruldu, son 3 gün (02.12 16:37–05.12 16:37, 4320 dk) hiç görülmeden serbest benzetimle (yalnızca u ve T_ambient verilerek, ölçüm geri beslenmeden) test edildi. 1 dk örnekleme, 1 dk ölü zaman, ısıtma ve soğutma için ayrı ikinci derece kazanç."));
  A.push(TABLE(["Model", "Doğrulama RMSE", "MAE", "En büyük hata"], [
    ["P2 modeli (ayarsız, kazanç tablosu + τ = 19 dk)", "1.85 K", "1.62 K", "5.4 K"],
    ["Gri kutu, 1 durumlu (τ = 20.4 dk)", "0.73 K", "0.54 K", "3.2 K"],
    ["Gri kutu, 2 durumlu (τ = 19.2 dk + yavaş 172 dk)", "0.60 K", "0.43 K", "2.9 K"],
    ["Persistans (değişmez varsayımı), 10 / 30 dk ileri", "4.46 / 9.25 K", "—", "—"],
  ], [4, 1.6, 1.2, 1.6]));
  A.push(GAP());
  A.push(B("**Sonuç:** kabin, iki durumlu basit bir fiziksel modelle 3 günlük serbest benzetimde 0.6 K içinde tahmin edilebiliyor. Yapay zeka modeli için hedef çizgi bu: aynı doğrulama setinde 0.6 K'nin anlamlı biçimde altı (ör. ≤ 0.4 K) ve özellikle en büyük hatanın (yüksek sıcaklıkta ısıtma tepeleri, ~3 K) düşmesi."));
  A.push(B("**Hatalar nerede:** en büyük sapmalar 40 °C üstü ısıtma tepelerinde (model fazla ısıtıyor; yüksek sıcaklıkta kayıplar muhtemelen doğrusal değil). Bu bölge yapay zekanın kazanç sağlayabileceği yer."));
  A.push(B("**P2 modelinin 1.85 K hatası:** P2 ılık odada (ortam ~20 °C) ölçüldü; büyük olasılıkla kazançlar ortam sıcaklığıyla değişiyor. Sabit kazanç tablolu modelin sınırı bu."));
  A.push(IMGP("P3_genel.png", 620, 310));
  A.push(CAP(`Şekil ${n0}. P3, 10 gün: kabin havası, ortam ve Peltier komutu (1 dk ortalama).`));
  A.push(IMGP("P3_dagilim.png", 620, 196));
  A.push(CAP(`Şekil ${n0 + 1}. P3 süre dağılımları: kabin havası ve Peltier komutu.`));
  A.push(IMGP("P3_dogrulama.png", 620, 217));
  A.push(CAP(`Şekil ${n0 + 2}. Doğrulama setinin ilk günü: ölçüm ve gri kutu modellerin serbest benzetimi (eğitimde görülmedi).`));
  A.push(H3("Sonraki adımlar"));
  A.push(N("SD düzeltmesini (05.12) karta yükle."));
  A.push(N("P4 kapalı çevrim (7 gün): PID ve ON-OFF ile set takibi; yapay zeka kontrolcüsünün karşılaştırılacağı veri."));
  A.push(N("P4 sürerken bilgisayarda: P3 ile model eğitimi (1D-CNN / LSTM / küçük MLP), aynı 7+3 gün bölmesiyle; STM32F746 için boyut ve süre ölçümü (X-CUBE-AI)."));
  return A;
}


// ---------------- P4 bolumu (defterde 7.6, ara raporda tek basina) ----------------
function p4Bolum(H, n0) {
  const A = [];
  A.push(H("P4 – kapalı çevrim, PID ve ON/OFF (05.12–12.12.2026)"));
  A.push(P("Dosyalar `P4_20261205_1706.txt` ve `_2` … `_7`; 595 817 satır. Parametreler: 7 gün, karma kontrol (gün 1–3 PID, 4–6 ON/OFF, 7 PID), Kp = 150 komut/K, Ti = 600 s, PID'e ±%5 dakikalık dither; ON/OFF histerezis ±0.5 K, ±%100. Profiller günlere göre döner: basamak (8 × 3 sa: 25, 35, 20, 30, 15, 28, 40, 22 °C), rampa (0.05 K/dk, 20→40→15→20 °C), gün/gece (18/28 °C, 1 sa geçiş). Ortam 7.2–21.8 °C. Güvenlik kesmesi, sınırlayıcı müdahalesi, kapak açılışı yok. 05.12 SD düzeltmesinden sonra SD hatası yok."));
  A.push(H3("Veri bütünlüğü"));
  A.push(B("**Üç enerji kesintisi:** 07.12 11:12 (34 s), 08.12 10:14–11:48 (94 dk), 11.12 08:32–09:28 (55 dk, iki kısa yeniden başlama). Deney saat çizelgesine göre devam etti; kayıp ~2.5 sa (%1.5). Kesinti sonrası kabin ortama soğumuş olarak başladı (08.12'de 13.7 °C, ayar 28 °C) ve PID toparladı; bu geçişler model için ek basamak verisi."));
  A.push(B("**Ağ:** 17 yeniden bağlanma (kesintiler ve 08–09.12'de Adafruit IO'nun tekrarlı reddi); SD kaydını etkilemedi. DHT22 46 eksik okuma."));
  A.push(H3("PID ve ON/OFF karşılaştırması"));
  A.push(TABLE(["Gün / profil", "Kontrol", "RMSE (K)", "±0.5 K içinde", "Ort. |u|"], [
    ["1 basamak", "PID", "1.92", "%89", "%23"],
    ["2 rampa", "PID", "0.22", "%99", "%20"],
    ["3 gün/gece", "PID", "0.79*", "%98", "%13"],
    ["4 basamak", "ON/OFF", "2.27", "%24", "%100"],
    ["5 rampa", "ON/OFF", "1.37", "%26", "%100"],
    ["6 gün/gece", "ON/OFF", "1.52", "%25", "%100"],
    ["7 basamak", "PID", "1.90", "%89", "%24"],
  ], [2, 1.4, 1.4, 1.6, 1.4]));
  A.push(GAP());
  A.push(P("* 94 dk'lık kesinti sonrası 13.7 → 28 °C toparlanma dahil; kesinti sonrası 1.7 sa hariç RMSE 0.18 K. Basamak günlerindeki RMSE büyük oranda basamak anlarındaki geçici hatadan gelir (10–20 K'lik set değişimi)."));
  A.push(TABLE(["Basamak ölçütü (8 basamak ort.)", "PID (gün 1 ve 7)", "ON/OFF (gün 4)"], [
    ["Aşım", "0.8 K (0.4–1.5)", "1.5 K (0.9–2.2)"],
    ["Oturma süresi (±0.5 K)", "36 dk (6–92)", "oturmuyor"],
    ["Son 1 sa ortalama hata", "±0.05 K", "+0.15…+1.0 K (hep yukarıda)"],
    ["Son 1 sa std / tepe-tepe", "0.17 K / 0.8 K", "1.08 K / 3.3 K"],
    ["Ortalama |komut|", "%24", "%100"],
  ], [3, 2.6, 2.6]));
  A.push(GAP());
  A.push(B("**PID, P2 modelinden yapılan benzetimi doğruladı:** benzetim aşımı 0.85 K, ölçüm 0.8 K. Kalıcı durumda hata ±0.05 K, salınım 0.17 K std (dither ±%5 ve DHT22'nin 0.1 K adımı dahil). Rampa takibi 0.20 K RMSE."));
  A.push(B("**Aşım yöne göre farklı:** soğutmaya geçen basamaklarda (35→20, 30→15, 40→22) aşım 0.8–1.5 K, ısıtma basamaklarında 0.4–0.7 K. Tek kazançlı PID, ısıtma ve soğutma kazançları arasındaki ~4 kat farkı karşılayamıyor; yapay zeka veya kazanç programlaması için açık bir iyileştirme alanı."));
  A.push(B("**ON/OFF tam güçte sürekli anahtarlıyor:** ±%100 arasında ~6.7 dk periyotlu salınım (saatte ~9 çevrim), tepe-tepe 3.3 K. Ortalama sıcaklık ayarın 0.15–1.0 K üstünde, çünkü ısıtma soğutmadan güçlü. Ortalama |komut| %100, PID'in ~4 katı; Peltier'in sürekli tam güçte ters dönmesi ayrıca termal yorulma demek."));
  A.push(IMGP("P4_genel.png", 620, 310));
  A.push(CAP(`Şekil ${n0}. P4, 7 gün: kabin havası, ayar noktası, ortam ve Peltier komutu (1 dk ortalama).`));
  A.push(IMGP("P4_pid_onoff.png", 620, 310));
  A.push(CAP(`Şekil ${n0 + 1}. Aynı basamaklar (35 → 20 → 30 °C): PID (üst) ve ON/OFF (alt).`));
  A.push(H3("P5 – bozucu testi planı"));
  A.push(P("P5, PID ile sabit ayar noktasında (varsayılan 25 °C, 5 gün, dither yok) bozuculara verilen tepkiyi ölçer. Bozucular elle uygulanır; kapak açılışı D7 anahtarıyla kendiliğinden, diğerleri deney ekranındaki ISIL / ORTAM / DIGER düğmeleriyle tek dokunuşla işaretlenir (14.12'de OLAY alt sayfası kaldırıldı). Bu veri hem PID'in bozucu bastırma başarımını hem de modelin bozucuları tanımayı öğrenmesini sağlar; yapay zeka kontrolcüsü aynı senaryolarla karşılaştırılacak."));
  A.push(TABLE(["Gün", "Bozucu", "Nasıl", "İşaret"], [
    ["1", "Kapak açma", "10 s, 30 s, 1 dk, 3 dk; aralarında en az 2 sa", "Otomatik (D7)"],
    ["2", "Soğuk ısıl yük", "0.5 L su şişesi, buzdolabından (~5 °C), 3 sa içeride, sonra çıkar", "ISIL (koy) + ISIL (çıkar)"],
    ["3", "Sıcak ısıl yük", "0.5 L su, ~50 °C, 3 sa içeride, sonra çıkar", "ISIL × 2"],
    ["4", "Dış ortam", "Oda ısıtıcısı aç/kapa veya pencere; değişim anında işaretle", "ORTAM"],
    ["5", "Bozucu yok", "Referans gün (yalnızca doğal gün/gece ortam değişimi)", "—"],
  ], [0.6, 1.8, 4.2, 2.2]));
  A.push(GAP());
  A.push(N("Aynı anda tek bozucu; her bozucudan sonra en az 2 sa (≈ 6τ) bekle. Gece bozucusuz kalabilir."));
  A.push(N("Şişe Peltier soğutucusuna ve fana değmesin; yeri her seferinde aynı olsun."));
  A.push(N("Olay kodu yalnızca zamanı kaydeder: süre, su miktarı ve sıcaklığı gibi ayrıntıları kısa bir listeye not et (saat – bozucu – ayrıntı)."));
  return A;
}


// ---------------- P5 bolumu (defterde 7.7, ara raporda tek basina) ----------------
function p5Bolum(H, n0) {
  const A = [];
  A.push(H("P5 – bozucu testi, PID 25 °C (14.12–19.12.2026)"));
  A.push(P("Dosyalar `P5_20261214_1317.txt` ve `_2` … `_4`; 288 922 satır (planlanan 120 saatin 80.3 saati). Kp = 150, Ti = 600 s, dither yok. Ortam 7.7–21.1 °C (ofis: gündüz ısıtıcı/klima açık, gece kapalı). Güvenlik kesmesi ve sınırlayıcı müdahalesi yok. Olaylar: 10 kapak açılışı, 3 ısıl yük işareti, 7 dış ortam işareti."));
  A.push(H3("Veri kaybı: ağ kaynaklı donma"));
  A.push(B("**15.12 19:47 – 17.12 10:53 (39 sa) kayıt yok.** Adafruit IO bağlantısı koptu, iki kez \"kullanıcı/anahtar reddedildi\" yanıtı geldi, yeniden bağlandıktan ~95 s sonra MCU tamamen dondu (ekran, kayıt, kontrol). Peltier sürücüsü 2 s zaman aşımıyla çıkışı kapattı; kabin ortama soğudu (17.12 sabah 12.0 °C)."));
  A.push(B("**17.12'de kablo her takıldığında 1–3 dk içinde yeniden dondu** (10:55, 13:14, 13:21; reset ile kurtarıldı). Kablosuz çalışmada sorun yok. Sebep henüz belirlenmedi: aday Adafruit'ten gelen bir mesajın LwIP MQTT/ETH yolunda işlenmesi. Testler kablosuz sürdürülüyor."));
  A.push(B("**Reset sonrası toparlanma:** 12.0 → 25 °C, aşım 1.1 K, ±0.3 K'ye dönüş 49 dk. Büyük basamak tepkisi olarak kullanılabilir; bozucu istatistiklerine katılmadı."));
  A.push(H3("Bozucusuz çalışma"));
  A.push(B("**56.9 sa sakin dönem** (olaylardan sonraki 2.5 sa ve resetlerden sonraki 2 sa hariç): ortalama hata −0.001 K, std 0.046 K, en büyük |hata| 0.30 K, sürenin %99.6'sı ±0.3 K içinde (DHT22 0.1 K adımı sınırında)."));
  A.push(B("**Gece/gündüz ortam değişimi neredeyse etkisiz:** ısıtıcı kapanınca ortam 3 saatte 7–8 K düşüyor (19 → 11 °C), sabah açılınca 2 saatte ~10 K yükseliyor. Tek başına (17.12 17:36) hata −0.3…+0.2 K; komut %4 → %18. Yavaş bozucuları PID'in integral terimi rahatça karşılıyor."));
  A.push(H3("Bozucu tepkileri"));
  A.push(TABLE(["Olay", "Ortam", "Tepe hata", "Tepeye", "±0.3 K'ye dönüş", "IAE (K·dk)", "Komut aralığı"], [
    ["Kapak 26 s", "13.7 °C", "−1.3 K", "0.5 dk", "6 dk", "8.7", "%2…%25"],
    ["Kapak 48 s (ısıtıcı yeni açılmış)", "9.8 °C", "−7.0 K", "0.9 dk", "26 dk", "28.1", "%2…%100"],
    ["Kapak 55 s", "18.5 °C", "−1.1 K", "1.0 dk", "8 dk", "8.1", "−%1…%22"],
    ["Kapak 3 dk 24 s", "14.1 °C", "−4.3 K / +2.6 K", "2.8 dk", "18 dk", "31.3", "−%18…%90"],
    ["Soğuk su 0.5 L (1.)", "17.1 °C", "−3.0 K", "1.8 dk", "51 dk", "28.7", "%9…%65"],
    ["Soğuk su 0.5 L (2.)", "19.6 °C", "−2.4 K", "2.7 dk", "78 dk", "33.1", "%4…%51"],
    ["Sıcak su 0.5 L", "17.5 °C", "+7.5 K / −1.1 K", "6.7 dk", "131 dk", "294", "−%100…%22"],
    ["Şişe çıkarma (3 kez)", "—", "≤ 0.6 K", "—", "≤ 5 dk", "≤ 6", "—"],
  ], [2.6, 1.0, 1.4, 0.9, 1.3, 1.0, 1.4]));
  A.push(GAP());
  A.push(B("**Kapak etkisi ortam farkı ve süreyle büyüyor:** 25 °C kabine 9.8 °C hava girince 48 s'lik açılış −7 K, 14–18 °C'de 26–55 s'lik açılışlar yalnızca −1.1…−1.3 K. 3.4 dk'lık açılışta kapak kapanınca +2.6 K aşım (ısıtma tam güçteyken hava değişimi kesiliyor)."));
  A.push(B("**Sıcak yük en zor durum:** hata 7 dk'da +7.5 K'ye çıktı, komut 28 dk boyunca −%100'de doydu (soğutma ısıtmanın ~1/4'ü), sonra integral birikmesi yüzünden ~1 K altında kaldı; ±0.3 K'ye 131 dk'da dönmedi (şişe çıkarılana kadar). Soğuk yükte ısıtma doymadan 51–78 dk'da döndü. Yapay zeka/öngörülü kontrol için en belirgin iyileştirme alanı: soğutma doymasına girmeden erken tepki ve doyum sonrası alt aşımın önlenmesi."));
  A.push(B("**Olay işaretleme işe yaradı:** tek dokunuşla ISIL/ORTAM ve otomatik kapak kayıtları tutarlı; 17.12 13:08 \"dış ortam\" işareti ve 13:11'deki şişe çıkarma, ardından gelen resetlerle karıştığı için değerlendirme dışı."));
  A.push(IMGP("P5_genel.png", 620, 310));
  A.push(CAP(`Şekil ${n0}. P5, 5 gün: kabin havası, ortam, Peltier komutu ve olaylar; gri alan donma (kayıt yok).`));
  A.push(IMGP("P5_bozucular.png", 620, 217));
  A.push(CAP(`Şekil ${n0 + 1}. Bozucu tepkileri: kapak açma (sol) ve ısıl yük (sağ).`));
  A.push(H3("P6 – doğrulama testi"));
  A.push(P("P6, modelin ve kontrolcünün hiç görmediği veriyi üretir; yapay zeka kontrolcüsü ileride aynı P6 ile koşulup PID ile birebir karşılaştırılacak. Varsayılan: 36 sa APRBS (P3'ten farklı sabit tohum, aynı −100…+60 % aralığı, tutma 3–40 dk) + 36 sa kapalı çevrim PID (Kp 150, Ti 600 s), ayar dizisi 22 → 32 → 17 → 27 → 37 → 24 °C, her biri 2.5 sa (P4'te kullanılmayan değerler). Toplam 72 sa."));
  A.push(N("Parametreleri değiştirmeden başlat; ekranda \"aprbs=36 sa kapali=36 sa Kp=150 Ti=600 s\" görünmeli."));
  A.push(N("Ağ kablosu takılı olmasın (donma sorunu çözülene kadar)."));
  A.push(N("Kapağı açma, yük koyma: P6 bozucusuz olmalı. Akşam çıkarken ve sabah gelirken ORTAM'a bas (ortam değişiminin başlangıcı)."));
  A.push(N("Tohum sabit olduğu için APRBS dizisi her P6'da aynı; yapay zeka kontrolcüsüyle tekrarlanan P6 aynı komut/ayar dizisini görür, yalnızca ortam koşulları farklı olur."));
  return A;
}


// ---------------- P6 bolumu (defterde 7.8, ara raporda tek basina) ----------------
function p6Bolum(H, n0) {
  const A = [];
  A.push(H("P6 – doğrulama: APRBS + PID (19.12–22.12.2026)"));
  A.push(P("Dosyalar `P6_20261219_1456.txt`, `_2`, `_3`; 259 199 satır, 72 sa. İlk 36 sa APRBS (97 segment, −100…+60 %, tutma 3–40 dk, P3'ten farklı sabit tohum), sonraki 36 sa PID (Kp 150, Ti 600 s, dither yok), ayar dizisi 22 → 32 → 17 → 27 → 37 → 24 °C, her biri 2.5 sa (2.4 tur). Ortam 6.1–20.3 °C (Pazar 20.12 ofis kapalı: 36 sa boyunca 6–8 °C)."));
  A.push(H3("Veri bütünlüğü ve ağ düzeltmesinin doğrulanması"));
  A.push(B("**Kusursuz kayıt:** boşluk 0, tekrar 0, reset/watchdog 0, güvenlik kesmesi 0, Peltier bağlantı kaybı 0. Sınırlayıcı yalnızca 381 s (19.12 21:00, −100 %'de yüzey +1 °C sınırı, ortam 10.7 °C)."));
  A.push(B("**19.12 düzeltmesi (abonelik kaldırma, 30 s gönderim, watchdog) sahada doğrulandı:** 72 sa boyunca Adafruit IO'ya kablo takılı gönderim; 22.12'de kablo kopması sonrası Adafruit iki kez \"anahtar reddedildi\" yanıtı verdi (P5'te donmadan hemen önceki desenin aynısı), cihaz donmadan bekleyip yeniden bağlandı. 20–21.12 arası tek bir ağ olayı yok."));
  A.push(H3("APRBS bölümü: model doğrulaması"));
  A.push(P("P3'ün tamamıyla (10 gün) eğitilen gri kutu modeller, P6 APRBS bölümünde (2160 dk) serbest benzetimle (yalnızca u ve T_ambient verilerek) test edildi."));
  A.push(TABLE(["Model", "P3 son 3 gün (7.5)", "P6 APRBS", "P6 en büyük hata"], [
    ["Gri kutu, 1 durumlu (τ ≈ 20 dk)", "0.73 K", "0.91 K", "3.4 K"],
    ["Gri kutu, 2 durumlu (τ ≈ 19 dk + yavaş ~150 dk)", "0.60 K", "0.84 K", "3.4 K"],
    ["Persistans, 10 / 30 dk ileri", "4.46 / 9.25 K", "4.15 / 9.26 K", "—"],
  ], [3.6, 1.8, 1.4, 1.8]));
  A.push(GAP());
  A.push(B("**Kapsama dışı koşul:** P6'da ortam 6.9 °C'ye, kabin 2.8 °C'ye indi (P3: ortam ≥ 10.8 °C, kabin ≥ 3.7 °C). Model yine çalıştı ama hata %40 büyüdü; bu P6'yı iyi bir genelleme testi yapıyor."));
  A.push(B("**Hata nerede:** 35 °C üstünde RMSE 2.1–2.3 K (ısıtma tepeleri; ilk tepede model −3.4 K geride), 15 °C altında 0.65 K. 25–30 °C platolarında model 1–1.5 K fazla sıcak; yavaş yanlılık (duvar/gövde ısıl kütlesi ve ortamın kabine etkisi doğrusal değil)."));
  A.push(B("**Yapay zeka modeli için hedef:** P6 APRBS'te 0.84 K'nin anlamlı altı ve 35 °C üstündeki tepe hatalarının düşmesi. Eğitim: P3 (+ P2, P4, P5 kapalı çevrim verisi); doğrulama: P3 son 3 gün; test: P6 (eğitimde hiç kullanılmaz)."));
  A.push(H3("PID bölümü: kontrolcü referansı"));
  A.push(TABLE(["Ölçüt", "Isıtma basamakları (7)", "Soğutma basamakları (7)"], [
    ["Aşım", "0.37 K (0.1–0.7)", "1.03 K (0.5–1.4)"],
    ["±0.5 K'ye oturma", "9 dk (6–14)", "24 dk (3–40)"],
    ["Doyumda geçen süre", "~3 dk", "~3–7 dk"],
  ], [2.6, 2.8, 2.8]));
  A.push(GAP());
  A.push(B("**Kalıcı durum (son 1 sa, 13 basamak):** ortalama |hata| 0.03 K, std 0.05 K, tepe-tepe 0.1–0.5 K. P4'tekinden (std 0.17 K) iyi, çünkü P6'da dither yok."));
  A.push(B("**Yön asimetrisi tekrarlandı:** soğutma basamaklarında aşım ve oturma ısıtmanın ~3 katı (P4: 0.8–1.5 K). 32 → 17 °C geçişi üç turda 1.4 / 1.4 / 0.7 K aşım, 28–40 dk oturma; ortam sıcaklığı değiştikçe tepki değişiyor (tek kazançlı PID'in sınırı)."));
  A.push(B("**Karşılaştırma ölçütü:** yapay zeka kontrolcüsü aynı P6 ile koşulacak (aynı tohum → aynı APRBS ve ayar dizisi). Başarı: soğutma aşımı ve oturma süresinde PID'den belirgin iyileşme, kalıcı hatada eşitlik (≤ 0.05 K std), enerji (ort. |u|) artmadan."));
  A.push(IMGP("P6_genel.png", 620, 310));
  A.push(CAP(`Şekil ${n0}. P6, 72 sa: APRBS (sol) ve PID ayar takibi (sağ); kabin, ayar, ortam, Peltier komutu.`));
  A.push(IMGP("P6_model_dogrulama.png", 620, 284));
  A.push(CAP(`Şekil ${n0 + 1}. P6 APRBS: ölçüm ve P3 ile eğitilmiş 2 durumlu gri kutu modelin serbest benzetimi (eğitimde görülmedi).`));
  A.push(H3("Sonraki adım: yapay zeka modeli"));
  A.push(N("Veri hazırlığı: 1 dk örnekleme, girdiler u, T_ambient, geçmiş T_air (≥ 20–30 dk pencere); P3 03.12 15:20 (25 s) ve P5 donma aralıkları dışarıda."));
  A.push(N("Aday modeller: küçük MLP, 1D-CNN, GRU/LSTM; gri kutu ile karma (artık öğrenme) yaklaşım. Ölçüt: P6 APRBS serbest benzetim RMSE ve 30 dk ileri tahmin."));
  A.push(N("STM32F746 uygunluğu: X-CUBE-AI ile flash/RAM ve çıkarım süresi (1 dk adımda bütçe rahat; hedef < 10 ms, < 100 kB)."));
  A.push(N("Ardından kontrol: model tabanlı öngörülü kontrol (MPC) veya öğrenilmiş kontrolcü; aynı P6 ile PID'e karşı test."));
  return A;
}


// ---------------- Model egitimi (defterde 7.9, ara raporda tek basina) ----------------
function mlBolum(H, n0) {
  const A = [];
  A.push(H("Yapay zeka modeli eğitimi – 1. tur (22–23.12.2026)"));
  A.push(P("Amaç: Peltier komutu ve ortam sıcaklığından kabin havası sıcaklığını tahmin eden, mikrodenetleyicide çalışabilecek bir model. Model, sonraki aşamada öngörülü kontrolcünün (MPC) iç modeli olacak. Betikler: `analysis/ml/` (JAX ile eğitim, CPU)."));
  A.push(H3("Veri hazırlığı"));
  A.push(B("**Kaynak:** P1–P6 SD kayıtları (1 Hz). Her test dakikalık ortalamaya indirildi (kabin τ ≈ 19 dk, ölü zaman ~1 dk; 1 dk adım yeterli ve modeli küçük tutuyor). En az 50 geçerli saniyesi olmayan ya da Peltier bağlantısı kopan dakikalar atıldı; kalan parçalar ≥ 90 dk'lık kesintisiz segmentlere bölündü."));
  A.push(B("**Dışarıda bırakılanlar:** P3 03.12 15:20 SD hatası (25 s, kayıttaki u gerçeği yansıtmıyor), P5 17.12 10:50–13:40 donma/reset tekrarları ve P5'teki her kapak/ısıl yük olayından sonraki 150 dk (bozucular modelin girdisi değil; ilk denemede bu aralıklar 19 K'lik sahte hata üretti)."));
  A.push(B("**Bölme (Şekil " + n0 + "):** eğitim P1, P2, P3'ün ilk 8 günü, P4 (24 563 dk); doğrulama P3'ün son 2 günü (2 881 dk) ve P5'in bozucusuz dönemleri (3 471 dk); test P6 (4 319 dk: 2 160 dk APRBS + 2 159 dk PID). Model ve hiperparametre seçimi yalnızca doğrulamaya göre yapıldı; P6 en sonda bir kez değerlendirildi."));
  A.push(IMGP("ML_veri_bolmesi.png", 620, 147));
  A.push(CAP(`Şekil ${n0}. Veri bölmesi: eğitim, doğrulama ve test parçaları.`));
  A.push(H3("Model yapısı ve eğitim"));
  A.push(B("**Girdi ve çıktı:** son 30 dakikanın her biri için [x = T_hava − T_ortam, T_ortam, u⁺, u⁻] (normlanmış; u⁺ ısıtma, u⁻ soğutma payı ayrı). Çıktı bir dakika sonraki x; T_hava = x + T_ortam. Mutlak sıcaklık yerine ortama göre fark kullanmak, ilk denemede soğuk ortamda görülen genelleme sorununu azalttı."));
  A.push(B("**Serbest benzetim (çok adımlı) eğitimi:** 1. aşama 5 adımlık kısa tahmin (1 500 adım, öğrenme oranı 2e-3), 2. aşama modelin kendi tahminini 90 dakika boyunca girdiye geri beslediği uzun ufuklu kayıp (4 000 adım, 1e-3, kosinüs azalan; AdamW, ağırlık azaltma 1e-4, gradyan kırpma 1.0, yığın 96). Yalnızca 1 dk ileri tahminle eğitilen model uzun ufukta kayıyordu; kontrolcü 30–60 dk ileriye bakacağı için bu aşama şart."));
  A.push(TABLE(["Model", "Yapı", "Parametre"], [
    ["MLP", "120 → 32 → 32 → 1, tanh", "4 961"],
    ["1D-CNN", "2 evrişim (çekirdek 5, 16 kanal, genişleme 1/2, ReLU) → 32 → 1", "10 913"],
    ["LSTM", "durumlu, 24 gizli birim, 30 dk ısınma", "2 809"],
    ["Hibrit", "1. derece fiziksel adım + MLP düzeltmesi 120 → 16 → 16 → 1 (Şekil " + (n0 + 1) + ")", "2 225 (+6 fiziksel)"],
    ["Gri kutu (referans)", "1 ve 2 durumlu fiziksel model, eğitim kümesine uydurma", "6 / 8"],
  ], [1.6, 5.2, 1.6]));
  A.push(GAP());
  A.push(IMGP("ML_hibrit_model.png", 620, 211));
  A.push(CAP(`Şekil ${n0 + 1}. Hibrit model: fiziksel adım ve yapay sinir ağı (YSA) düzeltmesi toplanır; tahmin pencereye geri beslenir.`));
  A.push(H3("Sonuçlar (her model 3 tohum ortalaması; serbest benzetim RMSE)"));
  A.push(TABLE(["Model", "Doğrulama P3", "Doğrulama P5", "Test P6 APRBS", "P6 APRBS > 35 °C", "P6 APRBS 30 dk ileri", "Test P6 PID"], [
    ["Gri kutu 1 durum", "1.01", "1.01", "0.94", "2.75", "0.92", "1.39"],
    ["Gri kutu 2 durum", "1.57", "1.16", "1.02", "2.62", "—", "1.22"],
    ["MLP", "0.37", "0.73", "0.84", "1.75", "0.71", "1.31"],
    ["1D-CNN", "0.45", "0.79", "0.96", "1.97", "0.77", "1.51"],
    ["LSTM", "0.35", "0.74", "1.29", "2.75", "1.04", "4.39"],
    ["Hibrit", "0.39", "0.69", "0.76", "1.60", "0.63", "1.44"],
  ], [1.7, 1.1, 1.1, 1.2, 1.2, 1.3, 1.1]));
  A.push(GAP());
  A.push(B("**Hibrit en iyi ve en küçük model:** P6 APRBS'te fiziksel modele göre −%19, 30 dk ileri tahminde −%32, 35 °C üstünde −%42. Doğrulamaya göre seçilen hibrit (tohum 2) testte 0.63 K."));
  A.push(B("**LSTM genelleme yapamadı:** doğrulamada en iyi (P3 0.35 K), testte en kötü. P6'da ortam 6 °C'ye indi (eğitimde nadir); LSTM'nin hatası ortam soğudukça büyüdü, PID bölümünde 2–8 K. Fizik bilgisi taşımayan modeller dağılım dışı koşullarda güvenilmez; tezin önemli bulgularından."));
  A.push(B("**Uzun serbest benzetim sınırı:** P6 PID bölümünde (36 sa) hiçbir model 2 durumlu gri kutuyu geçemedi (1.2–1.5 K); yavaş kayma birikiyor. Kontrolde model her dakika ölçümle yeniden başlatılacağı için asıl ölçüt 30 dk ileri tahmin: hibrit 0.95 K, gri kutu 1.17 K."));
  A.push(IMGP("ML_karsilastirma.png", 620, 237));
  A.push(CAP(`Şekil ${n0 + 2}. Model karşılaştırması (çubuk: 3 tohum ortalaması, hata çizgisi: en küçük–en büyük).`));
  A.push(IMGP("ML_P6_iz.png", 620, 310));
  A.push(CAP(`Şekil ${n0 + 3}. Test P6 APRBS: ölçüm ile gri kutu, LSTM ve hibrit modelin serbest benzetimi.`));
  A.push(H3("8 bit kuantizasyon (H3)"));
  A.push(B("Eğitim sonrası kuantizasyon benzetildi (ağırlık ve aktivasyonlar int8, simetrik). Tensör başına tek ölçek: hata %1–69 arttı (çoğunlukla %20'nin üstünde). Kanal başına ölçek (STM32Cube.AI ve TFLite varsayılanı): MLP −%6…+%17, LSTM +%0…+%5, hibrit +%17…+%20 (bir tohumda +%64). Sonuç: H3 doğru kuantizasyon yöntemiyle destekleniyor; serbest benzetimde hata biriktiği için kuantizasyon ayrıntısı önemli."));
  A.push(B("**Karta gidecek model için karar:** hibrit modelin YSA kısmı 2 192 çarpma-toplama, float32 ağırlıklar ~8.9 kB. Cortex-M7'nin FPU'su ve 1 MB flash için bu çok küçük; kuantizasyon zorunlu değil. Kartta float32 çalıştırılacak; int8 sürüm H3 için kartta ayrıca ölçülecek."));
  A.push(IMGP("ML_kuantizasyon.png", 620, 203));
  A.push(CAP(`Şekil ${n0 + 4}. Kuantizasyonun doğruluğa etkisi (doğrulama, 3 tohum ortalaması).`));
  A.push(H3("Karta aktarım için hazırlanan dosyalar"));
  A.push(B("**Son model:** hibrit, aynı ayarlarla tüm veriyle (P1–P6) yeniden eğitildi (tohum 2: doğrulamada seçilen ayar). Test sonucu yukarıdaki ayrık eğitimden raporlandı; karta giden model daha geniş koşul aralığını (6 °C ortam) görmüş oluyor."));
  A.push(B("`hibrit_model.h` / `hibrit_model.c`: sade C, CMSIS gerektirmez; `HM_Step()` 30×4 pencereden bir dakikalık artışı verir. Bilgisayarda Python modeliyle karşılaştırıldı: en büyük fark 3.5e-7 K."));
  A.push(B("`hibrit_ysa.onnx`: YSA kısmı (girdi 1×120, çıktı 1×1), STM32Cube.AI için; ONNX Runtime ile doğrulandı (fark 1.7e-6). `kalibrasyon_girdileri.npy`: int8 dönüşüm için temsilî girdiler."));
  A.push(H3("Sonraki adımlar"));
  A.push(N("Kartta: `HM_Step()` ve STM32Cube.AI sürümünün çalışma süresi (DWT çevrim sayacı), flash/RAM; float32 ve int8 karşılaştırması (H2, H3)."));
  A.push(N("MPC: her dakika hibrit modelle 60 dk ufukta aday komut dizileri benzetilip maliyeti en küçük olan seçilecek; önce P6 senaryosuyla benzetimde PID ile karşılaştırma, sonra kartta P6 tekrarı (H1)."));
  return A;
}


// ---------------- Kart uzeri model testi (defterde 7.10, ara raporda tek basina) ----------------
function kartBolum(H, n0) {
  const A = [];
  A.push(H("Kart üzerinde model testi yazılımı (H2/H3) – 30.12.2026"));
  A.push(P("Amaç: hibrit modelin STM32F746 üzerinde çalışma süresini, bellek ihtiyacını ve int8 kuantizasyonun karttaki etkisini ölçmek; modeli gerçek verilerle \"gölge modda\" (kontrole karışmadan) sınamak. Değişiklik öncesi proje kaynakları yedeklendi: `Software/Yedekler/STM32F7_Proje_P6_yedek_20261230.zip` (Core, FATFS, LWIP, Utilities, Keil proje dosyaları, .ioc, Drivers/BSP altındaki kendi sürücüler; HAL/CMSIS ve derleme çıktıları hariç)."));
  A.push(H3("Eklenen dosyalar"));
  A.push(TABLE(["Dosya", "Görev"], [
    ["hibrit_model.c / .h", "Modelin float32 (`HM_Step`) ve int8 (`HM8_Step`) sürümü; ağırlıklar Flash'ta, `HM_InitRam` ile RAM kopyası"],
    ["hibrit_model_w.h", "float32 ağırlıklar ve fiziksel parametreler (export.py, son model, tohum 2)"],
    ["hibrit_model_q8_w.h", "int8 ağırlıklar, kanal başına ölçek (export_q8.py): 2192 B ağırlık + 264 B ölçek/eşik"],
    ["ea_testvec.h", "Öz-test: 8 pencere ve PC'de hesaplanan beklenen sonuçlar"],
    ["edgeai.c / .h", "Açılışta öz-test ve süre ölçümü (DWT), çalışırken 1 dk ortalama + gölge mod tahmin, SD sütunları"],
  ], [2.4, 6.6]));
  A.push(GAP());
  A.push(H3("Açılış ölçümü"));
  A.push(B("`EA_Init()` Debug_UART_Init'ten sonra, LCD'den önce çağrılır; adımlar seri porta yazılır (`ea_init_step`). Kesmeler kapalı, her ölçüm 20 tekrar ortalaması. İlk sürüm SystemClock_Config'den hemen sonra D-cache'i de açıp kapatıyordu: kart açılışta takıldı (LCD beyaz). D-cache ölçümü kaldırıldı (DMA tamponları için MPU ayarı gerekir); `EA_BENCH_ENABLE 0` ile ölçüm tamamen kapatılabilir."));
  A.push(B("Ölçülen işlevler: float32 adım, int8 adım, 30 adımlık float32 tahmin (MPC'de bir aday dizinin denenmesi)."));
  A.push(B("Yapılandırmalar: önbellek kapalı / yalnız I-cache × ağırlık Flash / RAM. Ölçüm sonunda I-cache kapatılır (P1–P6'daki yapılandırma; ART ve önbellek projede kapalı)."));
  A.push(B("Sonuç seri porta ve her kayıt dosyasının başına `# EA ...` satırları olarak yazılır (`# EA CYC f32 Flash nc/ic=… RAM nc/ic=…`, birim çevrim, 216 MHz)."));
  A.push(H3("Gölge mod ve yeni SD sütunları"));
  A.push(P("1 Hz örnekler, eğitimdeki veri hazırlamayla aynı şekilde dakikalık ortalamaya indirilir (en az 50 geçerli örnek, Peltier bağlantısı kesintisiz, ardışık dakika). Model Peltier'e karışmaz. Her dakikanın ilk saniyesindeki satıra 8 sütun eklenir (diğer satırlarda boş):"));
  A.push(TABLE(["Sütun", "Anlam"], [
    ["x_meas", "Biten dakikanın ortalaması T_air − T_ambient [K]"],
    ["x1_f32, x1_q8", "Bu dakika için bir önceki dakikada yapılmış 1 adım tahmini (ölçülen 30 dk pencereden)"],
    ["xfr_f32, xfr_q8", "Serbest çalışma tahmini (model kendi tahminini geri besler; 360 dk'da bir ölçümle yeniden başlar)"],
    ["fr_age", "Serbest çalışmanın başlangıcından beri geçen dk"],
    ["cyc_f32, cyc_q8", "Bu dakikadaki adım süresi, çevrim (kesmeler açık, ağırlıklar Flash, önbellek kapalı)"],
  ], [2.2, 6.8]));
  A.push(GAP());
  A.push(H3("Bilgisayarda yapılan doğrulama"));
  A.push(B("edgeai.c ve hibrit_model.c, donanım fonksiyonları taklit edilerek PC'de derlendi. Öz-test: float32 en büyük fark 2.3e-7 K, int8 5.2e-8 K; Flash ve RAM kopyası aynı sonucu veriyor."));
  A.push(B("P6 kaydının (259 199 satır) 1 Hz verisi bu koddan geçirildi: 4319 dakika satırı. 1 adım RMSE float32 0.081 K, int8 0.083 K; serbest çalışma (6 sa'de bir yeniden başlatma) float32 0.57 K, int8 0.67 K. Son model P6'yı eğitimde gördüğü için bu bir test sonucu değil, kart mantığının doğrulamasıdır. int8'in serbest çalışmada ~%17 büyük hatası, benzetimdeki kanal başına kuantizasyon sonucuyla uyumlu."));
  A.push(B("Keil derlemesi: 0 hata. Hızlı kayan nokta seçeneği açık olduğu için NaN kullanımı uyarı verdi; boş alanlar için NaN yerine geçerlilik bayrakları kullanıldı."));
  A.push(H3("Kartta ölçülen sonuçlar (30.12.2026)"));
  A.push(P("Bellek (Test.map): program 215 kB Flash (%21), 72 kB RAM (%22); hibrit_model.o 19.0 kB Flash + 11.0 kB RAM (9.9 kB'ı ölçüm için RAM kopyası), edgeai.o 9.7 kB Flash + 2.1 kB RAM. Öz-test: float32 en büyük fark 3e-7 K, int8 1e-7 K, ram=1."));
  A.push(TABLE(["İşlem", "Ağırlık", "Önbellek kapalı", "I-cache açık"], [
    ["float32 adım", "Flash", "61 475 çevrim (285 µs)", "54 778 (254 µs)"],
    ["float32 adım", "RAM", "34 460 (160 µs)", "28 234 (131 µs)"],
    ["int8 adım", "Flash", "63 991 (296 µs)", "42 718 (198 µs)"],
    ["int8 adım", "RAM", "45 602 (211 µs)", "21 869 (101 µs)"],
    ["30 adımlık tahmin", "Flash", "1 853 652 (8.58 ms)", "1 654 944 (7.66 ms)"],
    ["30 adımlık tahmin", "RAM", "1 043 381 (4.83 ms)", "856 781 (3.97 ms)"],
  ], [2.4, 1.2, 2.7, 2.7]));
  A.push(GAP());
  A.push(B("**H2 destekleniyor:** en yavaş yapılandırmada adım 285 µs (1 dk periyodun milyonda ~5'i). 50 aday × 30 adımlık bir MPC dakikada 0.43 s (en kötü) / 0.20 s (en iyi)."));
  A.push(B("RAM'deki ağırlıklar float32'yi 1.8 kat hızlandırıyor (Flash 7 bekleme durumu, ART kapalı). I-cache float32'de %11–18, int8'de %33–52 kazanç. Önbellek kapalıyken int8 float32'den hızlı değil (nicemleme/ölçekleme yükü); RAM + I-cache'te int8 101 µs, float32 131 µs."));
  A.push(H3("Sonraki adımlar"));
  A.push(N("Keil'de derle, karta yükle, açılış raporunu (seri port) kaydet; Test.map'ten Flash/RAM kullanımı."));
  A.push(N("P6'yı yeniden başlat (3 gün): karttaki float32/int8 tahmin doğruluğu, çalışma sırasında adım süreleri ve modelin görmediği yeni bir test kaydı."));
  A.push(N("Paralelde: hibrit modelle MPC benzetimi ve PID karşılaştırması (H1)."));
  return A;
}

// ---------------- icerik ----------------
const C = [];

C.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Edge AI İklim Kabini – Proje Defteri")] }));
C.push(P("Deney düzeneği, yazılım, veri formatı, test günlüğü ve kararlar", { spacing: { after: 60 } }));
C.push(P("Tez: **Derin Öğrenme Tabanlı Gömülü Sistemler ile Akıllı Ortam Atmosferi Kontrolü için Gerçek Zamanlı Uç Birim (Edge AI) Sistem Tasarımı ve Gerçekleştirilmesi** (Yüksek Lisans) ve ilişkili TÜBİTAK 1002-A önerisi."));
C.push(P("Son güncelleme: 30.12.2026 (kart üzerinde model testi yazılımı). Kaynak kod: https://github.com/Mucit23/STM32F7-Edge-AI-climate-chamber"));
C.push(new TableOfContents("İçindekiler", { hyperlink: true, headingStyleRange: "1-2" }));
C.push(new Paragraph({ children: [new PageBreak()] }));

// 0
C.push(H1("0. Bu belge nasıl kullanılır"));
C.push(P("Bu belge, düzenekte yapılan her şeyin tek yerde tutulduğu yaşayan bir laboratuvar defteridir. Hem tez yazımında (yöntem, deney düzeneği, bulgular bölümleri) hem de çalışmaya ara verildikten sonra kaldığı yerden devam etmek için kullanılır. Kurallar:"));
C.push(B("**Bölüm 1–6** sistemin güncel halini anlatır. Donanım ya da yazılım değişince bu bölümler güncellenir, eski hal Bölüm 9'daki karar günlüğünde kalır."));
C.push(B("**Bölüm 7** kronolojik test günlüğüdür. Her test için: tarih, düzenek durumu, dosya adı, ayarlar, sayısal sonuçlar ve çıkarımlar. Eski kayıtlar silinmez."));
C.push(B("**Bölüm 8** model ve kontrolcü için ölçülmüş parametreleri toplar. Sayılar her zaman hangi testten geldiğiyle birlikte yazılır."));
C.push(B("Sayılar: sıcaklık °C, sıcaklık farkı K, Peltier komutu % (−100…+100; dosyada −1000…+1000). Saatler yerel saat (UTC+3)."));
C.push(B("Belgedeki işaret kuralı: **pozitif komut = ısıtma, negatif komut = soğutma** (18.11.2026'da testle doğrulandı)."));

// 1
C.push(H1("1. Amaç ve kapsam"));
C.push(P("Küçük hacimli bir kabinin iç atmosferini (sıcaklık, nem) Peltier modülüyle kontrol eden, verisini kendisi toplayan ve ileride derin öğrenme modelini doğrudan mikrodenetleyici üzerinde (Edge AI) çalıştıracak bir test düzeneği kurulmaktadır. Çalışmanın aşamaları:"));
C.push(N("Düzeneğin kurulması, sensörlerin ve kayıt altyapısının doğrulanması."));
C.push(N("Sistem tanımlama deneyleri (P1 statik, P2 basamak, P3 APRBS) ile eğitim verisinin toplanması."));
C.push(N("Klasik kontrolcülerle (PID, ON/OFF) karşılaştırma verisinin toplanması (P4, P5)."));
C.push(N("Derin öğrenme modelinin eğitilmesi, STM32F7 üzerinde çalıştırılması ve P6 doğrulama senaryosuyla klasik kontrolcülerle karşılaştırılması."));

// 2
C.push(H1("2. Donanım"));
C.push(H2("2.1 Kabin ve ısıl yapı"));
C.push(B("Kabin: 5 L oto buzdolabı, iç ölçü 135 × 210 × 200 mm. Isıtma ve soğutma dolabın kendi Peltier modülüyle yapılır."));
C.push(B("Dış taraf: dolabın alüminyum soğutucusu ve fanı. **21.11.2026'dan itibaren** fan Peltier'den ayrıldı ve sabit 12 V'a bağlandı (önceden hızı Peltier gücüne bağlıydı)."));
C.push(B("İç taraf: **21.11.2026'ya kadar** iç yüzeyde soğutucu ve fan yoktu, Peltier'in iç plakası doğrudan dolabın iç yüzeyini ısıtıp soğutuyordu. **21.11.2026'da** iç yüzeye termal macunla alüminyum soğutucu ve sabit 12 V fan eklendi."));
C.push(B("Kapak anahtarı (21.11.2026): kapak kapalıyken kontak kapanır."));
C.push(H2("2.2 Elektronik"));
C.push(TABLE(["Birim", "Bağlantı", "Görev / not"], [
  ["STM32F746G-DISCO", "—", "Ana kontrol, 480×272 dokunmatik LCD, SD kart, Ethernet. 216 MHz, Keil MDK (ArmClang 6.24), CubeMX 6.15, FW_F7 1.17.4"],
  ["Peltier sürücü kartı (STM32F072C8)", "USART6, 115200 8N1", "H köprüsü, TIM3 10 kHz PWM, görev oranı ≤ %95. PB0/PB1 kollar, PB2 DRIVER_EN. 2 s komut gelmezse çıkışı kapatır"],
  ["DHT22", "D5", "Kabin havası sıcaklığı ve bağıl nem (kabin ortası)"],
  ["DS18B20", "D3", "Peltier iç yüzeyi (iç soğutucu tabanı)"],
  ["DS18B20", "D4", "Karşı duvar yüzeyi"],
  ["DS18B20", "D2", "Dış ortam (dolap dışı)"],
  ["DS3231 + AT24C32", "I2C1", "Gerçek zaman saati; EEPROM'da kayıt ve deney durumu (çift kopya + CRC)"],
  ["Kapak anahtarı", "D7 (PI3)", "0 = kapalı, 1 = açık; iç pull-up, 50 ms debounce"],
  ["SD kart", "SDMMC1", "FAT32 (exFAT desteklenmiyor), uzun dosya adı açık"],
  ["Ethernet", "RMII, LAN8742", "LwIP (RTOS'suz), DHCP; Adafruit IO'ya MQTT"],
  ["Güç kaynağı", "—", "12 V 20 A ayarlı SMPS (10–14.7 V), şebekeden; akü yok. Gerilim ölçülmüyor (v_bus sütunu boş)"],
], [2.2, 1.6, 5]));
C.push(GAP());
C.push(P("Peltier sürücü protokolü: ana kart `*<v>#` gönderir (v = −1000…+1000), sürücü `*A<v>#` ile onaylar; `*S#` durum sorgusu, `*T#` zaman aşımı bildirimi. Ana kart komutu yaklaşık 500 ms'de bir tekrarlar."));

// 3
C.push(H1("3. Yazılım"));
C.push(H2("3.1 Modüller (firmware-f746/Core)"));
C.push(TABLE(["Dosya", "Görev"], [
  ["main.c", "Başlatma, ana döngü, 1 Hz örnekleme (RTC saniyesine kilitli), log satırı, LCD güncelleme, kapak anahtarı"],
  ["exp.c / exp.h", "Deney yöneticisi: RTC tabanlı durum makinesi, EEPROM'da kalıcı durum, kesinti sonrası devam, güvenlik, yüzey sınırlayıcısı"],
  ["exp_proc.c", "P1–P6 profillerinin durumsuz üreticileri (zamana göre komut/set değeri)"],
  ["control.c", "PID (koşullu integral anti-windup, türev ölçümden), ON/OFF (±0.5 °C histerezis), yüzey sınırlayıcısı (hız biçimli PI)"],
  ["sdlog.c", "SD kayıt: deney dosyaları ve günlük dosyalar, açıklama satırı kuyruğu, kart tak/çıkar"],
  ["logctrl.c", "Kayıt aç/kapa durumunun EEPROM'da saklanması"],
  ["ui.c, screen.c, touch.c", "LCD çizimi, dokunmatik ekran durum makinesi, menüler, ekran ışığı zaman aşımı"],
  ["net.c, aio.c", "Ağ durumu (kablo, DHCP), Adafruit IO MQTT istemcisi"],
  ["peltier.c", "Peltier sürücü kartıyla haberleşme"],
  ["edgeai.c, hibrit_model.c", "Hibrit model (float32 ve int8), açılış öz-testi ve süre ölçümü, gölge mod tahmin kaydı (30.12.2026, Bölüm 7.10)"],
], [2, 7]));
C.push(GAP());
C.push(H2("3.2 Önemli mekanizmalar"));
C.push(B("**Örnekleme:** her gerçek saniye için tam bir satır. 1 Hz blok RTC saniyesi değişince çalışır (19.11.2026'dan itibaren). Önceki sürümde HAL tick ile 1000 ms beklemek 22 saatte 564 saniyeyi atlatıyordu."));
C.push(B("**Kesinti sonrası devam:** deney durumu EEPROM'da. P3, P4, P5, P6 RTC saatine göre kaldığı yerden devam eder; P1 ve P2'de yarım kalan basamak baştan alınır. Kayıt aynı deney dosyasına eklenir."));
C.push(B("**Güvenlik kesmesi:** kabin havası > 70 °C (23.11'e kadar 65 °C) veya Peltier yüzeyi > 80 °C ise çıkış 0 yapılır, 10 dakika sonra yeniden açılır. Kapalı çevrimde hava ölçümü 30 s gelmezse çıkış 0."));
C.push(B("**Yüzey sınırlayıcısı (19.11.2026):** yüzey ısıtmada 70 °C'ye, soğutmada +1 °C'ye yaklaşınca güç kapatılmaz, kademeli kısılır. Hız biçimli PI: izin += Kp·(Δmesafe) + Kp/Ti·mesafe·dt; ısıtmada Kp = 40 komut/K (4 %/K), soğutmada 100 komut/K; Ti = 300 s; devreye giriş 64 °C / 5 °C. PID'ye anlık sınırlar verilir (integral şişmez). Deneyin istediği komut `u_req`, uygulanan `u_cmd` sütununa yazılır."));
C.push(B("**Ekran ışığı:** 5 dk dokunulmazsa kapanır (PK3); deney durumu, güvenlik, kapak açılması ve mavi buton ışığı açar."));
C.push(B("**Uzaktan izleme:** 20 s'de bir Adafruit IO'ya gönderim, web sayfası (Bölüm 6)."));

// 4
C.push(H1("4. Veri kaydı formatı"));
C.push(H2("4.1 Dosyalar"));
C.push(B("Deney dosyası: `P<n>_YYYYMMDD_HHMM.txt` (deney ve başlangıç zamanı). Tam protokolde aşama başına `T<aşama>P<n>_...` (örnek `T3P3_20261201_1000.txt`)."));
C.push(B("86 400 satırda (1 gün) `_2`, `_3` … ile devam eder; gece yarısında bölünmez. Analizde parçalar birleştirilir."));
C.push(B("Deney yokken (KAYIT BAŞLAT ile) günlük dosya: `LOG_YYYYMMDD.txt`, gece yarısında yeni dosya."));
C.push(B("Satırlar CSV; `#` ile başlayan satırlar açıklamadır (kayıt başladı/devam, deney başladı/bitti, aşama, olay, ağ, güvenlik)."));
C.push(H2("4.2 Sütunlar"));
C.push(TABLE(["Sütun", "Birim", "Anlamı"], [
  ["date, time", "gg/aa/yyyy, ss:dd:sn", "RTC zamanı (yerel)"],
  ["uptime_s", "s", "Kart açılışından beri süre (HAL tick; DHT22 okumasında kesme kapandığı için ~%0.15 yavaş, zaman ekseni olarak kullanılmaz)"],
  ["T_air_dht, RH_dht", "°C, %", "Kabin havası ve bağıl nem (DHT22, 0.1 çözünürlük)"],
  ["T_heatsink", "°C", "Peltier iç yüzeyi (D3, 0.0625 çözünürlük)"],
  ["T_wall, T_ambient", "°C", "Karşı duvar (D4), dış ortam (D2)"],
  ["u_cmd", "−1000…+1000", "Peltier'e uygulanan komut (sınırlayıcı ve güvenlik sonrası). Model girdisi olarak bu kullanılır"],
  ["peltier_ok", "0/1", "Sürücü kartıyla haberleşme"],
  ["proc", "0–6", "Çalışan deney (0 yok, 1 P1 … 6 P6)"],
  ["phase", "—", "Deney içi basamak/segment numarası (P1'de 0–21)"],
  ["setpoint", "°C", "Kapalı çevrimde set değeri, aksi halde boş"],
  ["event", "kod", "1 kapak açıldı, 4 kapak kapandı (otomatik), 2 ısıl yük, 3 dış ortam değişti, 9 diğer (elle)"],
  ["safety", "kod", "0 normal, 1 hava yüksek, 2 yüzey yüksek, 3 hava ölçümü yok"],
  ["v_bus", "—", "Ayrılmış (besleme gerilimi), şu an boş"],
  ["u_req", "−1000…+1000", "Deneyin istediği komut (19.11'den itibaren); deney yokken boş"],
  ["door", "0/1", "Kapak durumu her saniye (21.11'den itibaren)"],
  ["x_meas … cyc_q8", "—", "30.12.2026'dan itibaren: gölge mod model sütunları (8 sütun, yalnızca dakika satırında dolu; Bölüm 7.10)"],
], [2.1, 1.8, 5.5]));
C.push(GAP());
C.push(P("Sütunlar sürüm içinde sona eklenerek genişledi; eski dosyalarda son sütunlar yoktur. Analizde sütunlar başlık satırındaki adlarla okunur (`analysis/plot_run.py`)."));

// 5
C.push(H1("5. Deney protokolü"));
C.push(TABLE(["Deney", "Tanım", "Varsayılan", "Süre"], [
  ["P1 Statik", "Seviyeler 0, +25, +50, +75, +100, 0, −25, −50, −75, −100, 0 %; her biri sabit tutulur", "60 dk × 2 tekrar", "22 sa"],
  ["P2 Basamak", "Asimetrik genlik çiftleri: [0][+15] [0][−50] [0][+30] [0][−75] [0][+50] [0][−100] % (24.11'den itibaren; önceden ±25/50/100)", "denge 60 dk, basamak 90 dk, × 2 (cihaz varsayılanı 30/60/3)", "30 sa"],
  ["P3 APRBS", "10'luk adımlarla rastgele seviye −100…+H %, rastgele tutma süresi (deterministik xorshift32, kesintide yeniden üretilir). H = ısıtma üst sınırı (24.11'den itibaren; önceden simetrik ±100)", "10 gün, tutma 3–40 dk, H = %60 (25.11–05.12 bu ayarla koşuldu)", "10 gün"],
  ["P4 Kapalı çevrim", "Günlere göre dönen profiller: basamak tablosu, rampa (0.05 °C/dk), gece/gündüz (18/28 °C). Kontrol PID/ON-OFF dönüşümlü (3 günde bir)", "7 gün, karışık", "7 gün"],
  ["P5 Bozucu", "PID ile sabit ayar noktası + elle bozucular (kapak, ısıl yük, ortam), OLAY işaretleri; plan 7.6'da", "25 °C, 5 gün", "5 gün"],
  ["P6 Doğrulama", "Sabit tohumlu APRBS (P3 ile aynı −100…+H aralığı) + set değerleri {22, 32, 17, 27, 37, 24} °C (2.5 sa)", "36 sa + 36 sa", "3 gün"],
  ["TAM PROTOKOL", "P1 → P2 → P3 → P4 → P6", "—", "~22 gün"],
], [1.6, 4.6, 2.2, 0.9]));
C.push(GAP());
C.push(P("PID başlangıç kazançları Kp = 150 komut/K, Ti = 600 s (P2 verisinden yeniden ayarlanacak). P2 ve P3 aralıklarının gerekçesi Bölüm 9 ve 10'dadır. P3 ısıtma üst sınırı parametre sayfasından (\"Isitma ust (%)\") değiştirilebilir; soğutma alt sınırı sabit −100 % (`EXP_APRBS_COOL_PCT`)."));

// 6
C.push(H1("6. Uzaktan izleme"));
C.push(B("Adafruit IO (ücretsiz hesap, kullanıcı Mucit23), grup `iklim`. Kart 20 s'de bir tek grup mesajı gönderir (MQTT, port 1883, QoS 1)."));
C.push(B("Feed'ler (10, ücretsiz sınır): t-air, rh, t-peltier, t-wall, t-ambient, u-cmd (%), setpoint, safety, status (metin), sd (durum|dosya|kayıt|hata|boş MB|boyut KB). Feed'ler public."));
C.push(B("Sınırlar: dakikada 30 veri noktası (kullanım ~25), veri saklama 30 gün. Kalıcı ve 1 s çözünürlüklü veri SD karttadır."));
C.push(B("Web sayfası: https://mucit23.github.io/STM32F7-Edge-AI-climate-chamber/ (repo `docs/index.html`). Anahtarsız okur; 1 sa/6 sa ham veri, 24 sa/7 g/30 g ortalamalı grafikler."));
C.push(B("Adafruit IO anahtarı yalnızca yerel `Core/Inc/netcfg.h` dosyasındadır, repoya girmez."));

// 7
C.push(new Paragraph({ children: [new PageBreak()] }));
C.push(H1("7. Test günlüğü"));

C.push(H2("7.1 P1 #1 – fansız iç yüzey (18–19.11.2026)"));
C.push(P("Dosya `P1_20261118_1656.txt` (22 sa, 78 637 satır). Düzenek: iç soğutucu/fan yok, dış fan Peltier'e bağlı. Yazılım: sınırlayıcı yok, 80 °C kesme."));
C.push(TABLE(["Komut", "Hava − ortam (K)", "Yüzey − hava (K)", "Not"], [
  ["+25 %", "+10.5", "+13.6", ""],
  ["+50 %", "+20.2", "+23.9", "yüzey 64 °C"],
  ["+75 %", "—", "—", "yüzey ~20 dk'da 80 °C, koruma"],
  ["+100 %", "—", "—", "koruma, basamak boyunca"],
  ["−25 %", "−0.7", "−1.3", ""],
  ["−50 %", "−4.2", "−4.8", ""],
  ["−75 %", "−7.4", "−8.8", ""],
  ["−100 %", "−10.7", "−13.3", "yüzey −3.4 °C, buzlanma"],
], [1.3, 2, 2, 4]));
C.push(GAP());
C.push(B("Kabin havası zaman sabiti (t63) 22–25 dk, iç yüzey 4–5 dk. 60 dk sonunda hava hâlâ ~0.04 K/dk değişiyordu."));
C.push(B("Koruma toplam 7 217 s, 11 kez kesip açtı (testere dişi veri)."));
C.push(B("Soğutmada yüzey 0 °C altı: nem %51 → %41 düştü (yoğuşma/buz), basamak bitince %80'e sıçradı."));
C.push(B("Kayıtta 564 atlanan saniye (örnekleme hatası, sonra düzeltildi). Kapak açma (09:20) kayda geçti: hava −0.5 K, nem +2.6 puan."));
C.push(B("**Çıkarım:** iç yüzeyden havaya ısı aktarımı zayıf; ısıtma soğutmadan çok güçlü; koruma veriyi bozuyor → iç soğutucu + fan ve yüzey sınırlayıcısı kararı."));
C.push(IMGP("P1_20261118_1656.png", 620, 399));
C.push(CAP("Şekil 1. P1 #1 (fansız): sıcaklıklar, Peltier komutu, nem."));

C.push(H2("7.2 P1 kısmi – iç soğutucu + fan, ısıtma (21.11.2026)"));
C.push(P("Dosya `P1_20261121_1208.txt` (5 sa, 18 483 satır, ısıtma basamakları). İlk kez yüzey sınırlayıcısı, `u_req` ve kapak anahtarı ile."));
C.push(B("+25 %: hava − ortam +15.2 K, yüzey − hava 3.4 K (eskiden 13.6). +50 %: +28.7 K, 6.1 K (eskiden 23.9)."));
C.push(B("+75/+100 %: sınırlayıcı yüzeyi 70.0 ± 0.13 °C'de tuttu (en yüksek 71.4), uygulanan güç ~%68; kabin 62 °C, nem %9. 80 °C kesmesi yok."));
C.push(B("Atlanan saniye 0 (RTC kilidi çalışıyor). Kapak açılışında hava 3–5 K düştü, ~10 dk'da toparlandı."));
C.push(IMGP("P1_20261121_1208.png", 620, 399));
C.push(CAP("Şekil 2. Fanlı yapıda ilk ısıtma basamakları ve sınırlayıcının devreye girişi."));

C.push(H2("7.3 P1 #2 – iç soğutucu + fan, tam (23–24.11.2026)"));
C.push(P("Dosya `P1_20261123_0958.txt` (22 sa, 79 199 satır, atlanan saniye 0, güvenlik kesmesi 0, kapak 1 kez 15 s). Kabin hava kesmesi 70 °C. Ortam 17–22 °C arasında değişti."));
C.push(TABLE(["Komut", "Hava − ortam, 1./2. tekrar (K)", "Yüzey − hava (K)", "Hava t63 (dk)", "Not"], [
  ["+25 %", "+16.5 / +15.9", "+3.3", "18", ""],
  ["+50 %", "+29.8 / +29.8", "+6.0", "17", ""],
  ["+75 %", "+41.6 / +42.0", "+8.4", "17", "sınırlayıcı kısmen"],
  ["+100 %", "+40.1 / +43.4", "+8.2", "—", "sınırlayıcı, uygulanan ~%70"],
  ["−25 %", "+0.1 / −0.7", "+0.2", "19", "ölü bölge"],
  ["−50 %", "−3.1 / −4.4", "−0.3", "12–17", ""],
  ["−75 %", "−8.1 / −8.3", "−1.0", "17–32", ""],
  ["−100 %", "−12.8 / −12.4", "−1.7", "16–19", "hava 5.4 °C, yüzey min 3.7 °C"],
], [1.1, 2.6, 1.6, 1.3, 2.6]));
C.push(GAP());
C.push(B("Tekrarlanabilirlik çok iyi (çoğu basamakta < 0.5 K fark)."));
C.push(B("Isıtma ~0.6 K/% ile neredeyse doğrusal (%75'e kadar). Soğutma doğrusal değil: −25 % ölü bölge, etki −50 %'den sonra artıyor. %50'de ısıtma/soğutma oranı ~7–9."));
C.push(B("İç fan soğutmayı da iyileştirdi (−10.7 → −12.6 K) ve yüzey-hava farkını küçülttü; buzlanma yok. Yoğuşma sürüyor: −100 % bitince nem %82 → %95."));
C.push(B("60 dk basamak dengeye yetmiyor: basamak sonunda hava 1–4 K/sa değişiyor. Kalıcı durum değerleri tablodakinden birkaç K büyük olabilir."));
C.push(IMGP("P1_20261123_0958.png", 620, 399));
C.push(CAP("Şekil 3. P1 #2 (fanlı, tam): iki tekrar, ısıtma ve soğutma."));
C.push(IMGP("P1_kazanc_egrisi.png", 620, 238));
C.push(CAP("Şekil 4. Basamak sonu kazanç eğrisi: eski (fansız) ve yeni (iç soğutucu + fan) yapı."));
C.push(...p2Bolum((t) => H2("7.4 " + t), "P2_20261124_0938.png", 5));
C.push(...p3Bolum((t) => H2("7.5 " + t), 8));
C.push(...p4Bolum((t) => H2("7.6 " + t), 11));
C.push(...p5Bolum((t) => H2("7.7 " + t), 13));
C.push(...p6Bolum((t) => H2("7.8 " + t), 15));
C.push(...mlBolum((t) => H2("7.9 " + t), 17));
C.push(...kartBolum((t) => H2("7.10 " + t), 22));

// 8
C.push(H1("8. Ölçülmüş model parametreleri"));
C.push(TABLE(["Parametre", "Değer", "Kaynak"], [
  ["Isıtma kazancı", "0.66 K/% (+15 %) → 0.58 K/% (+50 %); ~0.6 K/% (0…+75 %)", "P2, P1 #2"],
  ["Soğutma kazancı (dinlenme durumuna göre)", "−50 %: 0.13; −75 %: 0.17; −100 %: 0.15 K/% (−75 → −100 % doyum)", "P2"],
  ["Dinlenme ofseti (u = 0)", "Hava ortamın +1.3…+3.0 K üstünde (iç fan ısısı)", "P2"],
  ["Ölü zaman", "~1 dk (DHT22 0.1 K adımıyla 44–126 s)", "P2"],
  ["Kabin havası zaman sabiti", "τ ≈ 19 dk (13–27), 1. derece + ölü zaman RMSE ≤ 0.28 K; pasif dönüş: ısıdan 21–25, soğuktan 12–19 dk; fansız yapıda 22–25 dk", "P2, P1"],
  ["İç yüzey zaman sabiti", "4–5 dk (fansız); fanlı yapıda havayla birlikte (~13–16 dk)", "P1 #1, #2"],
  ["Yüzey − hava farkı", "+50 %'de 6 K, −100 %'de −1.7 K (fanlı)", "P1 #2"],
  ["Ulaşılabilir aralık (ortam ~20 °C)", "~7 °C … ~62 °C", "P1 #2"],
  ["PID (kapalı çevrim, benzetim)", "Kp = 150 komut/K, Ti = 600 s korunuyor: P6 profilinde ort. hata 0.47 K, aşma 0.85 K", "P2 modeli"],
  ["Kapak açılması", "Hava −3…−5 K, ~10 dk toparlanma", "P1 kısmi"],
  ["Sınırlayıcı ayarı (fansız modelden, IMC)", "Kc = τ/(K·λ) = 300/(0.9·120) ≈ 2.8 %/K → 4 %/K seçildi; Ti = 300 s", "P1 #1"],
], [3.2, 4.2, 1.5]));
C.push(GAP());

// 9
C.push(H1("9. Karar günlüğü"));
C.push(TABLE(["Tarih", "Karar", "Gerekçe"], [
  ["16.11", "Her deney kendi dosyasında (P<n>_tarih_saat), günlük LOG_ dosyası yalnızca deney dışı", "Tam protokolde dosya-deney eşleşmesi"],
  ["16.11", "Güvenlik sınırları hava 65 °C, yüzey 80 °C; batarya yok", "Atölye, sürekli şebeke"],
  ["18.11", "Adafruit IO + GitHub Pages ile uzaktan izleme", "CGNAT, statik IP yok; giden bağlantı çalışır"],
  ["19.11", "İç soğutucu + fan, iki fan sabit 12 V", "P1 #1: yüzey-hava farkı 25 K, koruma kesmeleri; fan hızı gizli girdiydi"],
  ["19.11", "Yüzey PI sınırlayıcısı 70 °C / +1 °C, u_req sütunu", "Kapat-aç koruması testere dişi veri üretiyordu; buzlanma"],
  ["19.11", "1 Hz örnekleme RTC saniyesine kilitli", "564 atlanan saniye"],
  ["19.11", "v_bus ölçülmeyecek", "Akü yok, SMPS sabit; etki ihmal edilebilir"],
  ["21.11", "Kapak anahtarı D7, otomatik olay + door sütunu", "Elle olay işaretleme güvenilmez"],
  ["23.11", "Kabin hava kesmesi 65 → 70 °C", "Fanlı yapıda +75/+100 %'de kabin ~62 °C"],
  ["23.11", "P1 tam ölçülmeden P3 aralığı değiştirilmeyecek", "Soğutma kapasitesi ölçülmeliydi"],
  ["24.11", "P3 ve P6 APRBS aralığı −100…+60 %", "P1 #2: ısıtma/soğutma oranı 7–9; simetrik aralıkta zamanın %27'si 40 °C üstü (benzetim)"],
  ["24.11", "P2 asimetrik: +15/+30/+50 %, −50/−75/−100 %", "−25 % ölü bölge; benzer büyüklükte sıcaklık değişimi"],
  ["24.11", "Deney kaydı EEPROM sürümü 3", "Eski kayıtta P3 genliği simetrikti; yüklemede %60'a çevrilir"],
  ["24.11", "P2 parametreleri denge 60 / basamak 90 dk / 2 tekrar (30 sa)", "P1: τ ≈ 18 dk; 30/60 dk dengeye ve dönüşe yetmiyordu"],
  ["25.11", "PID Kp 150 / Ti 600 s değişmiyor", "P2 modeliyle benzetimde alternatiflerden iyi veya eşit"],
  ["25.11", "\"−25 % ölü bölge\" yorumu geri alındı", "u = 0'da kabin ortamın ~2 K üstünde; −25 % bu ofseti karşılıyor"],
  ["25.11", "Önerilen: ortam sensörü taşınacak, P3 tutma 3–60 dk", "−100 %'de T_ambient 2.5–4 K yükseliyor; en uzun segment ~3τ olmalı"],
  ["25.11", "P3 tutma 3–40 dk ile koşuldu, sensör taşındı", "P3'te ortam etkisi kayboldu (−0.06 K)"],
  ["05.12", "SD: yeniden açmada satır sayma atlanıyor; SD G/Ç zaman aşımı 1 s, meşgul bekleme 0.5 s", "P3'te bir SD hatası ana döngüyü 25 s durdurdu (sdlog.c, BSP_SD_Read/WriteBlocks __weak yeniden tanımı)"],
  ["05.12", "Model başarım çizgisi: 2 durumlu gri kutu, 3 gün serbest benzetim RMSE 0.60 K", "P3 7+3 gün bölmesi; yapay zeka bunu geçmeli"],
  ["14.12", "Karşılaştırma referansı PID (Kp 150, Ti 600 s): kalıcı ±0.05 K, std 0.17 K, aşım 0.8 K, oturma ~36 dk", "P4; ON/OFF zayıf referans (tepe-tepe 3.3 K, %100 güç)"],
  ["14.12", "P5 25 °C / 5 gün, bozucu planı 7.6'daki gibi", "Oda 7–22 °C: 25 °C'de kabin hep ısıtmada"],
  ["14.12", "Olay düğmeleri (ISIL, ORTAM, DIGER) doğrudan deney ekranında; OLAY alt sayfası kaldırıldı", "P5'te tek dokunuşla işaretleme"],
  ["17.12", "Ağ kablosu testler boyunca çıkarıldı", "Adafruit IO bağlantısından 1–3 dk sonra MCU donuyor (15.12'den beri); 39 sa P5 verisi kayıp"],
  ["19.12", "Ağ donması önlemi: throttle/errors aboneliği kaldırıldı, gönderim ≥ 30 s (~18 nokta/dk), IWDG watchdog ~4 s; watchdog resetinden sonra AIO o açılışta kapalı", "AIO_ENABLE 0 ile kablo takılıyken donma yok → sorun MQTT tarafı; gönderim hızı sınıra yakındı (~26/30 nokta/dk)"],
  ["19.12", "P6 varsayılan ayarlarla, kablo takılı (düzeltme sonrası)", "Doğrulama verisi; ileride aynı P6 yapay zeka kontrolcüsüyle tekrarlanacak"],
  ["22.12", "Model test seti P6 APRBS; hedef 2 durumlu gri kutu RMSE 0.84 K'nin altı", "P6 ortam 6–20 °C, P3 kapsamı dışında; genelleme testi"],
  ["23.12", "Veri bölmesi: eğitim P1–P4, doğrulama P3 son 2 gün + P5 bozucusuz, test P6; P5 olay aralıkları dışarıda", "P5 bozucuları model girdisi değil (19 K sahte hata)"],
  ["23.12", "Girdi olarak T_hava − T_ortam farkı; serbest benzetim (90 dk) eğitimi", "Mutlak sıcaklıkla eğitilen MLP soğuk ortamda kötüleşti; 1 dk eğitimi uzun ufukta kayıyordu"],
  ["23.12", "Model: hibrit (1. derece fiziksel adım + MLP 120–16–16–1); karta float32", "P6 testinde en iyi (0.76 K, 30 dk 0.63 K), en küçük (2 225 parametre); LSTM dağılım dışında başarısız"],
  ["22.12", "Kontrolcü referansı P6 PID: ısıtma aşım 0.37 K / oturma 9 dk, soğutma 1.03 K / 24 dk, kalıcı std 0.05 K", "Yapay zeka kontrolcüsü aynı P6 ile karşılaştırılacak"],
], [0.9, 4.3, 4]));
C.push(GAP());

// 10
C.push(H1("10. Açık konular ve sonraki adımlar"));
C.push(B("**P3 APRBS aralığı (24.11'de uygulandı):** −100…+60 %. Ölçülen kazançlarla 10 günlük benzetim (aşağıda) zamanın %90'ının 10–40 °C arasında geçtiğini gösteriyor (simetrik aralıkta %72). P3 sonrası gerçek dağılım kontrol edilmeli."));
C.push(TABLE(["APRBS aralığı", "Ort. kabin", "Ortam altında", "10–40 °C", "40 °C üstü"], [
  ["−100…+100 %", "31 °C", "%24", "%72", "%27"],
  ["−100…+75 %", "26 °C", "%36", "%85", "%14"],
  ["−100…+60 %", "24 °C", "%41", "%90", "%9"],
  ["−100…+50 %", "22 °C", "%48", "%94", "%4"],
], [2, 1.5, 1.6, 1.4, 1.4]));
C.push(GAP());
C.push(B("**Model eğitimi 1. tur (23.12):** sonuçlar 7.9'da. Hibrit model seçildi; C ve ONNX dosyaları hazır. Sıradaki: kartta süre/bellek ölçümü (H2, H3), ardından MPC benzetimi ve kartta P6 tekrarı (H1)."));
C.push(B("**P6 tamamlandı (22.12):** sonuçlar 7.8'de. Deney programı (P1–P6) bitti; ağ donması düzeltmesi 72 sa sahada doğrulandı. Sıradaki: yapay zeka modeli (eğitim P3, test P6), ardından STM32F746'ya taşıma ve kontrol."));
C.push(B("**P5 tamamlandı (19.12):** sonuçlar 7.7'de. Sıradaki P6 doğrulama (72 sa). Açık sorun: Ethernet/Adafruit IO bağlantısında MCU donması (seri çıktı, Keil call stack, AIO_ENABLE 0 denemesi); önlem olarak bağımsız watchdog önerildi."));
C.push(B("**P4 tamamlandı (12.12):** sonuçlar 7.6'da. Sıradaki P5 bozucu testi (5 gün). İyileştirme alanı: soğutmaya geçişte aşım (tek kazanç); yapay zeka veya kazanç programlaması."));
C.push(B("**P3 tamamlandı (05.12):** sonuçlar 7.5'te. Gerçek dağılım: 10–40 °C %86.7, 40 °C üstü %4 (benzetim %90 / %9; oda beklenenden soğuktu). Sıradaki: SD düzeltmesini yükle, P4 kapalı çevrim (7 gün); paralelde P3 ile model eğitimi."));
C.push(B("**Kabin hava sınırlayıcısı:** ısıtmada kabin havasını ≤ 50 °C tutan ikinci sınırlayıcı önerildi; şimdilik eklenmedi (60 °C donanım için sorun değil)."));
C.push(B("**Nem/yoğuşma:** −100 %'de iç soğutucuda yoğuşma (P2'de yüzey çiğ noktasına ~2 K); nem modelde girdi olmalı."));
C.push(B("**PID ayarı:** P2 modeliyle kontrol edildi, mevcut ayar korunuyor; P4/P5 gerçek verisiyle doğrulanacak."));
C.push(B("Adafruit IO anahtarı sohbet geçmişinde açık yazıldı; tez bitiminde veya kod paylaşımından önce yenilenmeli."));

// 11
C.push(H1("11. Dosyalar ve konumlar"));
C.push(TABLE(["Ne", "Nerede"], [
  ["Ana kart projesi", "Dropbox\\Yuksek Lisans\\Software\\STM32F7 Proje (Keil: MDK-ARM\\Test.uvprojx, CubeMX: Test.ioc)"],
  ["Peltier sürücü projesi", "Dropbox\\Yuksek Lisans\\Software\\Peltier Driver\\Software"],
  ["Test verileri", "Dropbox\\Yuksek Lisans\\Test Datası"],
  ["Kaynak kod (git)", "github.com/Mucit23/STM32F7-Edge-AI-climate-chamber (firmware-f746, firmware-peltier, docs, analysis)"],
  ["Analiz betiği", "analysis/plot_run.py: `python plot_run.py P1_....txt` → özet tablo + grafik"],
  ["Web izleme", "mucit23.github.io/STM32F7-Edge-AI-climate-chamber"],
], [2.2, 7]));
C.push(GAP());
C.push(P("CubeMX ile yeniden üretmede dikkat: \"Delete previously generated files\" kapalı olmalı (Utilities/Fonts silinir); FATFS USE_LFN açık; `Core/Inc/sys/time.h` (LwIP cc.h uyumu) ve `main.c` içindeki `sio_*` boş fonksiyonları silinmemeli; yeni .c dosyaları Keil'e elle eklenir."));

// ---------------- belge ----------------
const RAPOR = process.argv[3];   // "--p2" -> yalnizca P2 ara raporu
let BODY = C, BASLIK = "Edge AI İklim Kabini – Proje Defteri";
if (RAPOR === "--kart") {
  BASLIK = "Edge AI İklim Kabini – Kart Üzerinde Model Testi Ara Raporu";
  BODY = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(BASLIK)] }),
    P("Tarih: 30.12.2026. Bu rapor proje defterinin 7.10 bölümüyle aynı içeriktedir; model eğitimi için 7.9'a bakınız."),
    ...kartBolum(H1, 1),
  ];
} else if (RAPOR === "--ml") {
  BASLIK = "Edge AI İklim Kabini – Model Eğitimi Ara Raporu";
  BODY = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(BASLIK)] }),
    P("Tarih: 23.12.2026. Bu rapor proje defterinin 7.9 bölümüyle aynı içeriktedir; deney düzeneği, veri formatı ve testler (P1–P6) için proje defterine bakınız."),
    ...mlBolum(H1, 1),
  ];
} else if (RAPOR === "--p6") {
  BASLIK = "Edge AI İklim Kabini – P6 Ara Raporu";
  BODY = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(BASLIK)] }),
    P("Tarih: 22.12.2026. Bu rapor proje defterinin 7.8 bölümüyle aynı içeriktedir; deney düzeneği, veri formatı ve önceki testler için proje defterine bakınız."),
    ...p6Bolum(H1, 1),
  ];
} else if (RAPOR === "--p5") {
  BASLIK = "Edge AI İklim Kabini – P5 Ara Raporu";
  BODY = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(BASLIK)] }),
    P("Tarih: 19.12.2026. Bu rapor proje defterinin 7.7 bölümüyle aynı içeriktedir; deney düzeneği, veri formatı ve önceki testler için proje defterine bakınız."),
    ...p5Bolum(H1, 1),
  ];
} else if (RAPOR === "--p4") {
  BASLIK = "Edge AI İklim Kabini – P4 Ara Raporu";
  BODY = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(BASLIK)] }),
    P("Tarih: 14.12.2026. Bu rapor proje defterinin 7.6 bölümüyle aynı içeriktedir; deney düzeneği, veri formatı ve önceki testler için proje defterine bakınız."),
    ...p4Bolum(H1, 1),
  ];
} else if (RAPOR === "--p3") {
  BASLIK = "Edge AI İklim Kabini – P3 Ara Raporu";
  BODY = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(BASLIK)] }),
    P("Tarih: 05.12.2026. Bu rapor proje defterinin 7.5 bölümüyle aynı içeriktedir; deney düzeneği, veri formatı ve önceki testler için proje defterine bakınız."),
    ...p3Bolum(H1, 1),
  ];
} else if (RAPOR === "--p2") {
  BASLIK = "Edge AI İklim Kabini – P2 Ara Raporu";
  BODY = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(BASLIK)] }),
    P("Tarih: 25.11.2026. Bu rapor proje defterinin 7.4 bölümüyle aynı içeriktedir; deney düzeneği, veri formatı ve önceki testler için proje defterine bakınız."),
    ...p2Bolum(H1, "P2_20261124_0938.png", 1),
  ];
}
const doc = new Document({
  features: { updateFields: true },   // Word acilista icindekiler tablosunu gunceller
  creator: "Edge AI İklim Kabini",
  title: BASLIK,
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 40, bold: true, color: "1F3A5F" }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 30, bold: true, color: "1F3A5F" }, paragraph: { spacing: { before: 320, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 25, bold: true, color: "2E5A88" }, paragraph: { spacing: { before: 220, after: 100 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 22, bold: true }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bul", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 270 } } } },
      ] },
      { reference: "num", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } },
      ] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: BASLIK + "   |   ", size: 18, color: "777777" }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "777777" })] })] }) },
    children: BODY,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("yazildi", OUT); });
