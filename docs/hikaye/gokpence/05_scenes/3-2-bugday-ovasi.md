# 3-2 Buğday Ovası (`3-2-bugday-ovasi`)
Outline: `03_outline.md` › `b3-bozkir` › 3-2. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-2.json`)
- Uzunluk 960. Gökyüzü: gündüz.
- Bölümler: Ova, Tarla Yolları, Silo Köyü, Zırhlı Kol, Biçilmiş Tarlalar, Onarım, Biçer.
- Düşmanlar: spark_drone, old_fighter, crop_duster, apc, spaa, pylon, transformer; **harvester (Biçer), son boss**.

## Brifing
> *Kamyonun kasasında taze köy ekmekleri dizili. Kontrol haritada sarı tarla şeridini işaretliyor.*
>
> **KONTROL:** Buğday Ovası'nda çiftçiler silolara sığınmış komutanım. Öz, eski ilaçlama uçaklarını ve ağır bir biçerdöveri devreye almış; tarlaların üstünden sarı sis savuruyorlar.
>
> **KOCA:** Çiftçilerin ekmeğine göz dikmişler komutanım! Şu tarlaları temizleyip köye rahat nefes aldıralım.
>
> **ECE:** İlaçlama uçaklarının püskürttüğü sis sıradan tarım ilacı değil; kanat altı borularına Öz karışmış. Önünden geçmeyin.
>
> **USTA:** Zırhlı kolun içinde paletli uçaksavar da var çocuklar. Alçaktan dalarken dikkatli olun.

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Gökpençe filosu, Buğday Ovası üstündeyiz. Tarla yolları açık, zırhlı kol ilerliyor.
-Koca: Hazırız komutanım! Tarlalar sararmış, güzel memleket be!
-Çaylak: E-emredersiniz! Sis çıkaran uçaklar gelirse hemen haber veririm.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Tarla Yolları`**
-Kontrol: Saat 12 istikametinde eski tarım uçakları alçaktan geliyor. Geniş sis perdesi atıyorlar, aralığından geçin.
-Ece: Püskürtme borularından doğrudan Öz tozu akıyor. Hızlı indirirseniz sis yayılmadan dağılır.

**3. `section:Silo Köyü`**
-Kontrol: Silo Köyü altımızda komutanım. Çiftçiler beton silonun içinde güvende; çevredeki direk ve zırhlıları temizleyin.
-Koca: Kimseyi bekletmeyelim komutanım, çevreyi tertemiz yapıyoruz!

**4. `section:Zırhlı Kol`**
-Kontrol: Yolda paletli zırhlı uçaksavar belirdi komutanım. Üstündeki çanak doğrudan bize kilitleniyor.
-Usta: Uçaksavara düz yaklaşmayın. Yandan kırıp vurun.

**5. `section:Biçilmiş Tarlalar`**
-Çaylak: Komutanım, buradaki başaklar biçilmiş değil... Hepsi yanıp kararmış! İleride çok büyük bir toz bulutu kalkıyor.
-Kontrol: Yaklaşıyor. Hazır olun.

**6. `section:Onarım`**
-Usta: İnin çocuklar, gövdeyi toplayın. İlerideki makine sert olacak.

**7. `bossAppear` (biçer)**
-Kontrol: Karşıda dev bir biçerdöver komutanım. Önündeki tırpan ızgarası baştan başa zırhlı; yan kuleleri ateş açıyor.
-Koca: Bu kadar büyük biçerdöver görmedim! Önce ön tırpanı parçalayalım komutanım!
-Çaylak: Yan kuleler de ayrı dönüyor, ikisini birden susturmak lazım!

**8. `bossHalf` (biçer)**
-Kontrol: Biçer yarı hasarlı komutanım, ileri hamleleri hızlandı.
-Usta: Hamle yaparken yanına kaçın, gövde ağır, çabuk dönemez.

**9. `bossDown` (biçer)**
-Kontrol: Biçer durdu komutanım, toz bulutu dağılıyor.
-Koca: Ha ha! Ekinler kurtuldu komutanım!

**10. `mapClear`: Kapanış**
-Kontrol: Buğday Ovası temizlendi komutanım. Silo Köyü yolu açıldı, çiftçiler dışarı çıkabiliyor.
-Ece: Köyden bir başak örneği aldım komutanım. Sapının içinde ince sarı damar var. Öz toprağa da iniyor.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:crop_duster`
-Çaylak: Komutanım, hangardaki eski ilaçlama uçaklarından biri havada! Bunlara da veri bağı takmışlar!
- `firstSight:spaa`
-Kontrol: Paletli uçaksavar tespit edildi. İkiz namlusu hızlı seri atar.
- `lowHp`
-Koca: Gövde çok yedi komutanım, onarım noktasına kadar sıkı tutunun!

## Görev sonu raporu

**Kazanma**
> *Silo Köyü'nün kenarında yaşlı bir çiftçi kadın elindeki başağı Ece'ye uzatıyor; sapının içinde solgun sarı bir çizgi parlıyor.*
>
> **KONTROL:** Ova temiz komutanım, köy yolları yeniden açıldı. Ama Öz'ün yalnız tellerde değil, toprakta da iz bıraktığını gördük.
>
> **ECE:** Başak örneğini kavanoza aldım komutanım. Bu damar elektrik hattından besleniyor; ana merkezi kesmeden tarlalar tam rahatlamayacak.
>
> **KOCA:** *ekmekleri bölüp dağıtıyor* Önce karnımız doysun komutanım, gerisini yarın yine hallederiz.

**Kaybetme**
> *Toz bulutu tarlaların üstüne çöküyor. Uçak pist kenarında zor duruyor.*
>
> **KONTROL:** Zırhlı kol ve biçer hâlâ ovada komutanım. Gövdeyi toplayıp yeniden çıkalım.
>
> **USTA:** Sabır çocuklar. Ova geniş, yarın yine ineriz.

## Ara anlatım (sonrası): Tarla sofrası
> Akşam ezanına doğru köyün kenarındaki kavakların altına uzun bir yer sofrası kuruldu. Koca kamyonun kasasından çıkardığı tayınları köylülerin yufkalarının yanına koydu; kimin neyi varsa ortaya geldi.
> Ece sofranın kenarında oturup elindeki buğday başağını ışığa tuttu. Çaylak merakla eğilince başağı ona uzattı: sapın içinde saç teli kadar ince, mat sarı bir damar görünüyordu.
> Usta sofrada az konuştu, çayını bitirince güneydeki beyaz ufka baktı. "Yarın Tuz Gölü," dedi. "Orada gölge bulunmaz."
