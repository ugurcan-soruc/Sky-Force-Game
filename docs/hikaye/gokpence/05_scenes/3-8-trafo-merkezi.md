# 3-8 Trafo Merkezi (`3-8-trafo-merkezi`)
Outline: `03_outline.md` › `b3-bozkir` › 3-8. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-8.json`)
- Uzunluk 1100. Gökyüzü: fırtına (gece).
- Bölümler: Karanlık Ova, Hat Kavşağı, Dış Trafolar, Merkezin Çiti, Ark Ağı, Onarım, Trafo Kalesi.
- Düşmanlar: pylon, transformer, spaa, artillery, apc, old_fighter, crop_duster, spark_drone; **substation (Trafo Kalesi), son boss**.

## Brifing
> *Gece yarısı, uzaktan bozkırın ortasında sarı şimşekler gibi ark ışıkları çakıyor. Kontrol haritadaki büyük düğüm noktasını gösteriyor.*
>
> **KONTROL:** Bozkırdaki bütün yüksek gerilim hatları bu trafo merkezinde birleşiyor komutanım. İçerideki Trafo Kalesi yıkılırsa ovanın enerji ağı çökecek.
>
> **ECE:** Merkezde çok sayıda trafo var; her birini yıktığınızda etrafındaki direkler birkaç saniye susuyor. Bu fırsatı kullanın.
>
> **KOCA:** Gece baskını en sevdiğim iş komutanım! Şu ışıkları söndürüp gidelim!
>
> **USTA:** Şimşek ışığında ark çizgileri zor seçilir çocuklar. Dikkatli uçun.

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Karanlık ovadan Trafo Merkezi'ne yaklaşıyoruz komutanım. Bütün hatlar parlıyor.
-Koca: Hazırız komutanım! Gecenin ortasında ışık şovu başlıyor!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Hat Kavşağı`**
-Kontrol: Hat kavşağına girdik komutanım. Direkler sıklaştı, önce trafoları vurun ki hat sussun.
-Çaylak: Aşağısı baştan başa sarı şimşek gibi parlıyor komutanım!

**3. `section:Dış Trafolar`**
-Kontrol: Dış trafo sıraları önümüzde komutanım. Görev gereği bütün trafoları ve direkleri temizliyoruz.
-Ece: Bir trafo patladığında etrafındaki voltaj anında düşüyor, tam beklediğim gibi!

**4. `section:Merkezin Çiti`**
-Kontrol: Trafo Merkezi'nin beton çiti ve hangarları göründü komutanım. Uçaksavar ve topçu desteği yoğun.
-Koca: Çiti yarıp doğrudan merkeze giriyoruz komutanım!

**5. `section:Ark Ağı`**
-Kontrol: Merkezin iç ark ağına girdik komutanım! Son direkleri temizleyin, ana kale hemen ötede.
-Çaylak: Komutanım, telsiz parazit yapıyor... Yüksek gerilimden!

**6. `section:Onarım`**
-Usta: İnin çocuklar. Trafo Kalesi ağır zırhlı, gövde tam olmadan dalmayın.

**7. `bossAppear` (trafo kalesi)**
-Kontrol: Trafo Kalesi karşımızda komutanım! İki yanda yüksek ark kuleleri, ortada ana trafo çekirdeği duruyor.
-Ece: Önce iki ark kulesini indirirseniz ana trafonun kalkanı açılır komutanım!
-Koca: Anlaşıldı, kuleleri tek tek yıkıyoruz!

**8. `bossHalf` (trafo kalesi)**
-Kontrol: Trafo Kalesi yarı hasarlı, yüksek gerilim ışınına hazırlanıyor! Merkez hizadan çekilin!
-Usta: Işın uyarısı çıkınca kenara kırın çocuklar.

**9. `bossDown` (trafo kalesi)**
-Kontrol: Trafo Kalesi çöktü komutanım! Bozkırın bütün hatları bir anda karardı!
-Koca: Ha ha ha! Şalteri indirdik komutanım!

**10. `mapClear`: Kapanış**
-Kontrol: Trafo Merkezi tamamen sustu komutanım... Bekleyin! Karanlıkta yüksekten tek bir ikiz motor sesi geçiyor!
-Usta: Kuyruk kodu 73-104. Kırlangıç. Bizi bekliyor.
-Çaylak: Usta... Yarın ona mı gidiyoruz?

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gerilim çok sert vurdu, onarım noktasına çekilin!

## Görev sonu raporu

**Kazanma**
> *Trafo Merkezi'nin üstündeki sarı parıltı sönmüş, bozkır ilk kez gerçek karanlığına kavuşmuş. Usta sessizce çay demliğini Çaylak'a uzatıyor.*
>
> **KONTROL:** Bozkırın enerji düğümü koptu komutanım. Ama Kırlangıç hâlâ havada; fırtına hattında son sinyali oradan geliyor.
>
> **USTA:** *demliği Çaylak'ın eline bırakıyor* Bu gece çayı sen demle çaylak. Yarın işimiz zor.

**Kaybetme**
> *Karanlıkta ark ışıkları yeniden yükseliyor.*
>
> **KONTROL:** Trafo Kalesi hâlâ devrede komutanım. Gövdeyi toplayıp bir kez daha girelim.
>
> **USTA:** Önce dış trafoları indirin çocuklar, yükünüz yarıya iner.

## Ara anlatım (sonrası): Çaylak'ın çayı
> Çaylak demliği ilk kez kendi başına koydu. Suyu biraz fazla kaçırdı ama kimse sesini çıkarmadı. Usta bardağından bir yudum alıp başını salladı.
> "Fena olmamış çaylak," dedi. Sonra cebinden solmuş, kenarları yıpranmış küçük bir kumaş arma çıkardı: mavi zemin üstünde kanatları açık bir kırlangıç. Armayı masanın ortasına koydu.
> "Yarın o uçağın karşısına çıkacağız," dedi. "Kimse tereddüt etmesin. İçinde pilot yok artık."
