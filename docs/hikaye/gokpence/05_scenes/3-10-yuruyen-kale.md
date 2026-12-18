# 3-10 Yürüyen Kale (`3-10-yuruyen-kale`)
Outline: `03_outline.md` › `b3-bozkir` › 3-10. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Tam metin yazıldı (2026-12-17).**

## Harita (`data/maps/3-10.json`)
- Uzunluk 1160. Gökyüzü: şafak.
- Bölümler: Son Hat, Topçu Sırtı, Yanık Ova, Kale Yolu, Kırlangıç'ın İzi, Onarım, Yürüyen Kale.
- Düşmanlar: spark_drone, old_fighter, crop_duster, apc, spaa, artillery, pylon, transformer; **walker_fortress (Yürüyen Kale), bölge finali**.

## Brifing
> *Şafak sökerken ufukta dört dev bacağın kaldırdığı toz bulutu seçiliyor. Bütün ekip masanın başında ayakta.*
>
> **KONTROL:** Bozkırın son çarpışması komutanım. Öz, bütün enerji hattını sırtlayan dört bacaklı bir Yürüyen Kale çıkarmış. Topçu sırtını ve üs kapısını aşıp kaleyi indireceğiz.
>
> **ECE:** Kalenin üstünde üç silah burcu, önde de iki ağır taşıyıcı bacak var. Önce burçları ve ön bacakları kırarsanız merkezdeki tohum kapsülü açığa çıkar.
>
> **USTA:** Yerden sizinle olacağım çocuklar. Sabah rüzgârı durgun, görüş açık. Kanadınız kırılmasın.
>
> **KOCA:** Bozkırı bitirip kuzeye çıkma vakti komutanım! Haydi!

## Telsiz

**1. `mapStart`: Yoklama**
-Kontrol: Şafakla birlikte son hatta girdik komutanım. Düşman bütün kadrosuyla karşımızda.
-Koca: Hazırız komutanım! Bozkır bugün temizlenecek!
-Çaylak: Emredersiniz komutanım, sonuna kadar yanınızdayız!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Topçu Sırtı`**
-Kontrol: Topçu sırtındayız komutanım. Görev gereği bütün topçuları susturun, halkaları gözden kaçırmayın.
-Koca: Sırtı dümdüz edip geçiyoruz komutanım!

**3. `section:Yanık Ova`**
-Kontrol: Yanık ovada zırhlı kol ve ilaçlama uçakları bir arada ilerliyor komutanım.
-Ece: Yürüyen Kale'nin ayak izleri toprağa metrelerce gömülmüş, iz çok taze.

**4. `section:Kale Yolu`**
-Kontrol: Son kara üssünün kapısındayız komutanım. Hangarların önündeki uçaksavar ve direkleri temizleyin.
-Koca: Kapıyı kırdık mı karşımızda yalnız o dev kalacak!

**5. `section:Kırlangıç'ın İzi`**
-Çaylak: Komutanım... Aşağıda dünkü enkaz görünüyor. Kanatları hâlâ düzgün duruyor.
-Usta: Arkasına bakmadan uçtu, siz de öyle uçun çocuklar. İleriye bakın.

**6. `section:Onarım`**
-Usta: İnin, nefes alın, gövdeyi tamir edin. Yürüyen Kale hemen önünüzde.

**7. `bossAppear` (yürüyen kale)**
-Kontrol: Yürüyen Kale karşımızda komutanım! Dört bacaklı dev gövde, üç burç ve tepesinde parlayan tohum kapsülü!
-Koca: Bu kadar büyüğünü görmemiştim! Önce burçları ve ön bacakları indiriyoruz komutanım!
-Ece: Bacaklar kırılınca dengesi bozulacak, merkez çekirdek açık hedef olacak!

**8. `bossHalf` (yürüyen kale)**
-Kontrol: Yürüyen Kale yarı hasarlı, merkez çekirdekten ışın ve yoğun salvo açıyor!
-Usta: Az kaldı çocuklar, sakin kalın, boşluklardan geçip vurun!

**9. `bossDown` (yürüyen kale)**
-Kontrol: Yürüyen Kale çöktü komutanım! Dört bacağı birden toprağa gömüldü!
-Koca: Ha ha ha ha! Bozkır bizimdir komutanım! Zafer bizim!

**10. `mapClear`: Kapanış**
-Kontrol: Bozkır tamamen temizlendi komutanım! Yürüyen Kale sustu, bütün elektrik hatları kapandı.
-Ece: Kalenin kara kutusundan rota çıktı komutanım: bütün enerji kuzeyden, Karadeniz barajlarından geliyormuş.
-Usta: Şükür çocuklar. Eyvallah.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde sınırda, onarım noktasına kadar sıkı tutunun!
- `noDamageBroken`
-Koca: Devle dövüşte tek sıyrık nedir ki komutanım, devam!

## Görev sonu raporu

**Kazanma**
> *Şafak güneşi dev enkazın üstünden yükseliyor. Kontrol haritanın kuzeyini açıp Karadeniz dağlarının üstüne yeni bir çizgi çekiyor.*
>
> **KONTROL:** Bozkır kurtuldu komutanım. Yürüyen Kale'nin kayıtları enerji kaynağını doğruladı: Karadeniz'in büyük barajları ve orman dağları.
>
> **ECE:** Kıyıdan adalara, adalardan bozkıra kadar izi sürdük komutanım. Kuzeye çıkınca kaynağa bir adım daha yaklaşacağız.
>
> **USTA:** *elinde yeni demlenmiş çay tepsisiyle* Önce sıcak bir çay için çocuklar. Dağlar soğuk olur.

**Kaybetme**
> *Yürüyen Kale'nin ayak sesleri ovada yankılanıyor. Ekip pistte uçağı hızla onarıyor.*
>
> **KONTROL:** Kale hâlâ ayakta komutanım. Burçları ve ön bacakları erken kırarsak ateşi kesilir, yeniden çıkalım.
>
> **USTA:** Bu kadar geldik çocuklar, bırakmak yok. Bir daha.

## Bölge 3 kapanışı
> Kamyonlar öğlene doğru kuzeye döndü. Bozkırın sarı düzlükleri geride kalırken uzakta çam ormanlarının koyu yeşil sırtları belirdi.
> Kontrol ön koltukta defterini açıp son sayfaya tek bir satır yazdı: "Kıyı temiz, Takımada temiz, Bozkır temiz. Hedef: Orman-Dağ."
> Arkada Koca uyukluyor, Ece kalenin çekirdeğinden söktüğü parçayı inceliyordu. Çaylak ise pencereden son kez ovaya baktı; artık tek bir elektrik direği bile parlamıyordu.
