# 3-7 Kervansaray (`3-7-kervansaray`)
Outline: `03_outline.md` › `b3-bozkir` › 3-7. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-7.json`)
- Uzunluk 1060. Gökyüzü: kapalı hava (kum fırtınası).
- Bölümler: Kervan Yolu, Fırtına, Kervansaray, Çeşme, Sultanhanı, Onarım, İkiz Yük Helikopteri.
- Düşmanlar: spark_drone, old_fighter, crop_duster, apc, spaa, artillery, pylon, transformer; **heavy_lifter ×2 (İkiz Yük Helikopteri), son boss**.

## Brifing
> *Kum rüzgârı hangarın saclarını dövüyor. Kontrol tozlu haritada eski taş hanın yerini işaretliyor.*
>
> **KONTROL:** Kum fırtınasında bir sivil konvoy eski kervansaraya sığınmış komutanım. İki ağır yük helikopteri fırtınanın arkasından hanı kuşatıyor; yolu açıp ikisini de indirmeliyiz.
>
> **KOCA:** Toz duman vız gelir komutanım! Kervansarayın kapısını açıp insanları çıkaralım!
>
> **ÇAYLAK:** Radar tozu biraz karıştırıyor ama ilaçlama uçaklarının motor sesi çok net geliyor komutanım.
>
> **USTA:** Rüzgâr yan vurur çocuklar. İki büyük helikopterin arasına sıkışmayın.

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Kervan yoluna girdik komutanım. Toz bulutu yükseliyor, görüş kısa ama radar açık.
-Koca: Hazırız komutanım! Fırtınanın içinden yarıp geçelim!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Fırtına`**
-Çaylak: Rüzgâr çok sertleşti komutanım! İlaçlama uçakları toz bulutunun içinden çıkıyor!
-Kontrol: Sis perdelerine dikkat, aralıkları takip edin.

**3. `section:Kervansaray`**
-Kontrol: Taş kervansaray altımızda komutanım. Çevredeki zırhlıları ve topçuları temizleyin, kapıdaki konvoy güvende olsun.
-Koca: Hanın avlusuna tek mermi düşürmeyiz komutanım!

**4. `section:Çeşme`**
-Kontrol: Yol üstündeki direk ve trafolar hattı besliyor; trafoyu yıkarsanız çevre direkler susar.
-Ece: Fırtınada bile elektrik hatları tam güç çekiyor komutanım.

**5. `section:Sultanhanı`**
-Kontrol: Sultanhanı düzlüğüne çıktık komutanım. İleride iki büyük rotor sesi aynı anda geliyor.
-Usta: Hazırlanın çocuklar. İki yük helikopteri birlikte iniyor.

**6. `section:Onarım`**
-Usta: İnin çocuklar, ikiz helikopterden önce gövdeyi mutlaka toplayın.

**7. `bossAppear` (yük helikopteri)**
-Kontrol: İki ağır yük helikopteri birden karşımızda komutanım! Biri çekilirken öteki salvo açıyor.
-Koca: Önce birinin vincini koparalım komutanım, baskı hemen düşer!

**8. `bossHalf` (yük helikopteri)**
-Kontrol: Helikopterlerden biri ağır hasarlı, irtifa kaybediyor!
-Usta: Güzel, ötekinin çapraz ateşine düşmeden bitirin.

**9. `bossDown` (ikinci yük helikopteri)**
-Kontrol: İki yük helikopteri de düştü komutanım! Fırtına biraz dinmeye başladı.
-Koca: Ha ha ha! Kervansaray kurtuldu komutanım!

**10. `mapClear`: Kapanış**
-Kontrol: Kervan yolu tamamen açıldı komutanım. Konvoy güvenli bölgeye hareket etti. Sıradaki hedef: Trafo Merkezi.
-Çaylak: Zorlu fırtınaydı ama başardık komutanım!
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde sarsıldı, onarım noktasına kadar dayanın!

## Görev sonu raporu

**Kazanma**
> *Toz yatışırken konvoyun farları taş hanın kapısından sırayla çıkıyor.*
>
> **KONTROL:** İki yük helikopteri de düştü, konvoy yola çıktı komutanım. Artık Trafo Merkezi'nin önündeki bütün engeller kalktı.
>
> **KOCA:** Gece baskınına hazırız komutanım, biraz soluklanalım yeter.

**Kaybetme**
> *Kum fırtınası pistin üstünü ince bir tabakayla örtüyor.*
>
> **KONTROL:** İkiz helikopterler hâlâ kervansaray üstünde komutanım. Gövdeyi toplayıp yeniden çıkalım.
>
> **USTA:** İkisinin ortasında kalmayın çocuklar. Kenardan birini ayırıp indirin.

## Ara anlatım (sonrası): Karanlık kokpit
> Gece geç saatte hangarın arkasındaki eski eğitim uçağının kokpitinde zayıf bir el feneri yandı. Çaylak elinde iki bardak çayla yaklaştı; Usta kokpitin içine oturmuş, camdan karanlık ovaya bakıyordu.
> Gösterge panelindeki rakamlar fener ışığında bulanık görünüyordu. Usta eliyle eski gaz koluna dokundu, sonra başını eğip feneri kapattı. "Rakamlar birbirine giriyor çaylak," dedi alçak sesle. "Bir zamanlar gözüm kapalı okurdum."
> Çaylak bir şey demedi, kanadın üstüne çıkıp yanına oturdu. İkisi birlikte rüzgârın dinmesini bekledi.
