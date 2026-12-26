# 3-6 Kızılırmak (`3-6-kizilirmak`)
Outline: `03_outline.md` › `b3-bozkir` › 3-6. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-6.json`)
- Uzunluk 1040. Gökyüzü: kapalı hava (kızıl toprak).
- Bölümler: Kızıl Topraklar, Nehir Boyu, Köprü, Karşı Kıyı, Barajın Gölü, Onarım, Biçer.
- Düşmanlar: apc, spaa, artillery, crop_duster, old_fighter, spark_drone, pylon, transformer; **harvester (Biçer), son boss**.

## Brifing
> *Kapalı bir gökyüzünün altında kızıl topraklı nehir havzası uzanıyor. Kontrol nehir üzerindeki eski köprüyü işaretliyor.*
>
> **KONTROL:** Kızılırmak geçidindeki taş köprü, bu yakadaki köylerin tek geçiş yolu komutanım. Düşman zırhlı kolu köprüye doğru yürüyor; kolu geçmeden durdurmalıyız.
>
> **KOCA:** Zırhlı kol köprüyü tutarsa yarın bütün ova kapanır komutanım. Hemen üstlerine inelim!
>
> **ECE:** Nehir boyunca uzanan enerji hatları kuzeydeki barajlara dönüyor komutanım. Haritada yönleri çok net.
>
> **USTA:** Kapalı havada topçu halkası kızıl toprakta zor seçilir çocuklar. Gözünüz yerde olsun.

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Kızılırmak havzasına girdik komutanım. Kızıl topraklar üstünden köprüye doğru ilerliyoruz.
-Koca: Hazırız komutanım! Zırhlıların köprüye adım atmasına izin yok!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Nehir Boyu`**
-Kontrol: Nehir boyundaki direkler hattı kuzeye taşıyor komutanım. İlaçlama uçakları da havalandı.
-Çaylak: Bu toprak gerçekten kıpkırmızıymış komutanım!

**3. `section:Köprü`**
-Kontrol: Köprü yaklaştı komutanım! Zırhlı araçlar ve uçaksavarlar geçide yığılıyor, hiçbirini bırakmayın!
-Koca: Geçit bizde komutanım, öndeki zırhlıları tek tek biçiyoruz!

**4. `section:Karşı Kıyı`**
-Kontrol: Karşı kıyıda topçu bataryaları ateş açtı komutanım. Uyarı halkalarını kollayıp susturun.
-Usta: Topçular geri çekilmez, üstüne gidip temizleyin.

**5. `section:Barajın Gölü`**
-Kontrol: Baraj gölünün kenarındaki bütün ana hatlar kuzeye, Karadeniz dağlarına doğru yöneliyor. Deftere yazdım.
-Ece: Yani bozkırın enerjisi buradan değil, kuzeydeki büyük barajlardan besleniyor komutanım!

**6. `section:Onarım`**
-Usta: İnin çocuklar. Köprü başında büyük bir biçer yolu tutmuş.

**7. `bossAppear` (biçer)**
-Kontrol: Ağır bir biçer köprü çıkışını kapatmış komutanım! Tırpan ızgarasını ve kulelerini indirin.
-Koca: Bu makineyi köprüye sokmayız komutanım! Yüklenin!

**8. `bossHalf` (biçer)**
-Kontrol: Biçer yarı hasarlı, dumanlar çıkıyor. Kuleleri susturmaya az kaldı!
-Usta: Sakin kalın, son salvolar hep daha sıktır.

**9. `bossDown` (biçer)**
-Kontrol: Biçer devrildi komutanım! Köprü kurtuldu!
-Koca: Ha ha! Köprü ayakta, yol açık komutanım!

**10. `mapClear`: Kapanış**
-Kontrol: Kızılırmak geçidi temizlendi komutanım. Zırhlı kol durduruldu, köprü sağlam. Kuzeydeki enerji hattının izini de çıkardık.
-Ece: Trafo Merkezi'ne bir adım kaldı komutanım; hatlar orada düğümleniyor.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde ağır yaralı, onarım noktasını kaçırmayın!

## Görev sonu raporu

**Kazanma**
> *Kontrol defterine kızıl bir ok çizip kuzeyi işaretliyor. Dışarıda hafif bir yağmur çiseliyor.*
>
> **KONTROL:** Köprü sağlam komutanım, zırhlı kol tamamen durdu. Ama daha önemli bir şey bulduk: bozkırın bütün elektriği kuzeydeki barajlardan akıyor.
>
> **ECE:** Önce Kervansaray yolunu açıp Trafo Merkezi'ni kesersek bozkırdaki ağ çökecek komutanım.

**Kaybetme**
> *Kapalı gökyüzünün altında nehir kıyısı dumanla örtülüyor.*
>
> **KONTROL:** Zırhlı kol köprü başında hâlâ direniyor komutanım. Yeniden çıkıp yolu açalım.
>
> **USTA:** Kızıl toprakta halkaları iyi okuyun çocuklar. Bir daha.
