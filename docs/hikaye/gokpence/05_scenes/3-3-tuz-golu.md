# 3-3 Tuz Gölü (`3-3-tuz-golu`)
Outline: `03_outline.md` › `b3-bozkir` › 3-3. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-3.json`)
- Uzunluk 980. Gökyüzü: gündüz (parlak tuz düzlüğü).
- Bölümler: Göl Kıyısı, Beyaz Düzlük, Topçu Menzili, Batarya Üssü, Göl Yolu, Onarım, Topçu Bataryası.
- Düşmanlar: spark_drone, old_fighter, artillery, apc, spaa, pylon, transformer; **howitzer_base (Topçu bataryası), son boss**.

## Brifing
> *Öğle güneşi hangarın kapısından bembeyaz vuruyor. Kontrol haritada Tuz Gölü kıyısındaki kare beton üssü işaretliyor.*
>
> **KONTROL:** Tuz Gölü'nün doğu kıyısında düşman bir topçu üssü kurmuş komutanım. Uzun menzilli obüsler yerden uyarı halkasıyla atış yapıyor; halka belirdiği an o noktadan çıkın.
>
> **KOCA:** Beyaz düzlüğün ortasında gölge bile yok komutanım. İyi tarafı, her topçuyu uzaktan seçeriz!
>
> **USTA:** Gözünüzü güneşten sakının çocuklar. Bir de... göl üstünde eski uçak görürseniz önce bir bakın, hemen dalmayın.
>
> **ÇAYLAK:** Eski uçak mı Usta? Hangi uçak?

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Tuz Gölü kıyısına girdik komutanım. Zemin bembeyaz, topçu menziline yaklaşana kadar yüksek tempoyla ilerliyoruz.
-Koca: Gözlükleri taktık komutanım, ışık göz alıyor ama hedef net!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Beyaz Düzlük`**
-Çaylak: Aşağısı kar gibi beyaz komutanım! Güneş yerden de vuruyor, yön bulmak acayip.
-Kontrol: İrtifayı koruyun, ileride topçu hattı başlıyor.

**3. `section:Topçu Menzili`**
-Kontrol: Topçu menziline girdik komutanım. Yerde beliren uyarı halkalarına kesinlikle girmeyin, obüs saniyeler içinde düşer.
-Koca: Halkadan sıyrılıp doğrudan namlunun üstüne gidelim komutanım!

**4. `section:Batarya Üssü`**
-Kontrol: Beton çevre duvarı ve hangarlar göründü komutanım. İlk kara üssü bu; savunmayı kırıp içini temizleyin.
-Ece: Hangarlar yeni dökülmüş değil, eski askeri depo alanını çevirmişler.

**5. `section:Göl Yolu`**
-Çaylak: Komutanım, saat 10 istikametinde tek bir eski avcı alçaktan geçti... Bize hiç ateş etmedi, güneye döndü!
-Kontrol: Kayda aldım. Usta, kuyruk işareti tanıdık geldi mi?
-Usta: ... Devam edin çocuklar. Göreve bakın.

**6. `section:Onarım`**
-Usta: İnin, motoru serinletin. Bataryanın ana kalesi hemen ileride.

**7. `bossAppear` (topçu bataryası)**
-Kontrol: Ana topçu bataryası karşıda komutanım. İki yanda obüs çukurları, ortada zırhlı komuta sığınağı var.
-Koca: Çukurları tek tek susturuyoruz komutanım! Ortadaki sığınak tek kalınca iş biter!

**8. `bossHalf` (topçu bataryası)**
-Kontrol: Batarya yarı hasarlı, seri obüs atışına geçti. Uyarı halkalarına dikkat!
-Usta: Sabit durmayın çocuklar, sürekli gezin.

**9. `bossDown` (topçu bataryası)**
-Kontrol: Topçu bataryası sustu komutanım! Tuz düzlüğü sessizliğe döndü.
-Koca: Ha ha! Bir üs daha gitti komutanım!

**10. `mapClear`: Kapanış**
-Kontrol: Tuz Gölü hattı temizlendi komutanım. Göl yolundaki yalnız avcıyı deftere not ettim; Konya yönüne döndü.
-Usta: Bizim eski kuşlardan biri o. Ama artık içinde kimse yok.
-Çaylak: Usta, senin filodan mı?

**Koşullu anlar**
- `firstSight:artillery`
-Kontrol: Topçu aracı tespit edildi. Atış öncesi yerde uyarı halkası açar, kaçması kolay ama ihmal etmeyin.
- `lowHp`
-Koca: Komutanım, bir halka daha yersek zorlanırız, onarım noktası yakın!

## Görev sonu raporu

**Kazanma**
> *Usta pistin kenarında durmuş, güneye doğru bakan dürbününü indiriyor. Kontrol haritadaki Konya çizgisini koyulaştırıyor.*
>
> **USTA:** Bizim eski kuşlardan biriydi çocuklar. Kuyruğunda doksanların filo boyası duruyor. Konya'daki üssün hurdalığından kaldırmışlar.
>
> **KONTROL:** Topçu üssü temiz komutanım. Rota artık netleşti: güneyde Kapadokya vadisi, ardından Konya hava üssü.
>
> **ÇAYLAK:** O uçak neden ateş etmedi Usta?
>
> **USTA:** Bilmem çaylak. Belki hâlâ eski alışkanlığı tutuyordur.

**Kaybetme**
> *Tuz tozları uçağın kanatlarına yapışmış. Kontrol obüs menzilini yeniden işaretliyor.*
>
> **KONTROL:** Topçu bataryası hâlâ ayakta komutanım. Halka aralıklarını kollayıp bir kez daha çıkalım.
>
> **USTA:** Güneşin gözünüzü almasına izin vermeyin çocuklar. Yarın yine.
