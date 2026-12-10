# 1-2 Balıkçı Koyu (`1-2-balikci-koyu`)
Outline: Balıkçıların kendi tekneleri Öz'ün devriye botlarına dönüşmüştür ve batırılır. Yaşlı bir balıkçı Koca'nın elini sıkar. Koca ilk kez susar; o akşam sofrayı kurar ama oturmaz. Tema: kurtarmanın bir bedeli var.
Durum: **telsiz satırlarını Claude yazdı, kullanıcının 1-1 üslubuyla; kullanıcı kontrol edecek.** Her niyetin altında satır var (`-Karakter:` biçimi). Brifing, rapor ve ara anlatım Claude'un taslağı. Tümü `[new]`.

## Harita (`data/maps/1-2.json`)
- Uzunluk 584 birim, saniyede 4: yaklaşık **2 dakika 26 saniye**.
- Bölümler: Koy ağzı (0 sn) → İskele (~46 sn) → Koyun içi (~88 sn).
- İlk görülme: swarm_drone ~3 sn, patrol_boat ~14 sn, jet ~40 sn, aa_gun ~65 sn, depot ~66 sn, bunker ~71 sn, helicopter ~72 sn, gunboat ~84 sn, corvette ~137 sn.
- Siviller: balıkçılar (~52 sn). Sabit pickup: weapon, overdrive. Gökyüzü: sabah.
- Görevler: %70 imha, hasarsız, tüm hücumbotlarını batır, tüm sivilleri kurtar.
- Bütçe: 1-1 gibi **7 sabit an, ~16 satır**, artı koşullu anlar.

## Beat haritası
1. **Brifing:** Kontrol koyu ve iskelede mahsur kalan balıkçıları anlatıyor; düşman gemilerinin balıkçıların kendi tekneleri olduğunu söylüyor. Koca bu kez şaka yapmıyor.
2. **mapStart:** Usta sözünü ilk kez söylüyor: "Kanadınız kırılmasın."
3. **Devriye botu:** Koca teknelerin adlarını gövdelerinden okuyor. 1-1'deki "Yanlış adama çattılar" şakası burada gelmiyor. **Koca için ilk çatlak.**
4. **İskele:** Kurtarma bir balıkçının helikoptere binmek istemediğini bildiriyor; adam teknesini izliyor. Koca adamı ikna ediyor. **Menteşe.**
5. **Hücumbotu:** Kontrol görev hedefini işaretliyor. Damla Koca'ya bir şey soruyor; Koca kahkahayla geçiştiriyor. (Damla'nın onun sırrını bildiğine dair ilk iz.)
6. **Korvet:** Koyun ağzını kapatan son gemi.
7. **mapClear:** Yoklama. Koca'nın satırı 1-1'dekinden kısa.
8. **Rapor:** Uçaklar dönüyor; koyun ağzında batık tekneler.
9. **Ara anlatım (İskele):** Yaşlı balıkçı Koca'nın elini sıkıyor. Koca sofrayı kuruyor ama oturmuyor.

---

## Brifing
> *Sabah ışığı hangarın kapısından içeri uzanıyor. Koca masada değil; tezgâhın başında, sırtı herkese dönük, bir halatı düğümlüyor.*
>
> **KONTROL:** Günaydın komutanım. Bugünkü hedef Balıkçı Koyu. *defterini açıyor* Köyün yolu üç haftadır kapalı. Balıkçılar bu sabah iskeleye toplanmış; koyda Öz'ün devriye botları dolaşıyor.
>
> **KONTROL:** *bir an duraksıyor* O botlar balıkçıların kendi tekneleri, komutanım. Batırmamız gerekecek.
>
> **ÇAYLAK:** K-kendi tekneleri mi? Ama onlar... onlar o teknelerle geçiniyor...
>
> **USTA:** *çay bardağını avuçlarının arasında çeviriyor* Tekne yapılır kızım. Balıkçı yapılmaz.
>
> **KOCA:** *düğümü sıkıp halatı bırakıyor, ama dönmüyor* Haklısın Usta. *bir an sonra dönüp her zamanki gibi gülümsüyor* Hadi komutanım, balıkçıları evlerine götürelim!

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Görevi kısaca hatırlatıyor: balıkçılar iskelede, botlar koyda. 1-1'deki uzun konuşma yok; artık ekip tanışıyor.
-Kontrol: Gökpençe filosu, hedefimiz Balıkçı Koyu. Köyün balıkçıları iskelede toplanmış, bizi bekliyor. Koydaki devriye botlarını temizleyip onlara yol açacağız.
- **Koca:** Hazır olduğunu söylüyor, ama coşkusu 1-1'dekinden bir ton düşük. Oyuncu farkı ancak geriye bakınca anlamalı.
-Koca: Anlaşıldı kontrol. Hazırız komutanım.
- **Çaylak:** Brifingdeki tekneler hâlâ aklında. Kekeleyerek ama kararlı bir şekilde göreve hazır olduğunu söylüyor.
-Çaylak: E-emredersiniz komutanım! Teknelere üzülüyorum ama... balıkçılar daha önemli. Elimden geleni yapacağım!
- **Usta:** Sözünü ilk kez söylüyor: **"Kanadınız kırılmasın."** Başına ya da sonuna bir şey eklenebilir.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `firstSight:patrol_boat` (~14 sn)** · Koca → Çaylak
- **Koca:** Botların gövdesindeki adları okuyor; bir iki tekne adı sayıyor. Bir kayıkçının gözüyle konuşuyor. Şaka yapmıyor.
-Koca: Mavi Martı... Hacı Ömer... Nazlı Gelin... Adları hâlâ gövdelerinde duruyor. Bunlar bu kıyının tekneleri komutanım.
- **Çaylak:** Koca'nın sesindeki değişikliği fark ediyor ve ona yumuşak bir şey söylüyor (adını anmadan, işi üstlenmeyi teklif etmek gibi). Damla'nın onun sırrını bildiğine dair ilk iz; oyuncu henüz anlamamalı.
-Çaylak: Koca abi... İstersen hedefleri ben işaretleyeyim, sen biraz soluklan.

**3. `section:İskele` / siviller (~46–52 sn)** · Kurtarma → Koca
- **Kurtarma:** Geldiğini bildiriyor. Kaç balıkçı olduğunu sayıyor ve birinin binmek istemediğini söylüyor; adam koydaki teknesini izliyor.
-Kurtarma: Kurtarma, iskelenin üstünde! Komutanım, burada on bir balıkçı var. On kişi bindi, biri binmiyor. Amca koydaki teknesine bakıp duruyor, kıpırdamıyor!
- **Koca:** Yer istasyonundan, Kurtarma'nın hoparlörü üzerinden adama sesleniyor. Teknenin ona emanet olduğunu, onu iyi uğurlayacaklarını söylüyor. Bir kayıkçıdan bir kayıkçıya.
-Koca: Kurtarma, hoparlörü bana aç. Amca, ben de kayıkçıyım. Teknen bize emanet, onu güzelce uğurlayacağız. Sen hele bir bin, gerisini bize bırak.
-Kurtarma: Bindi! On bir kişi, hepsi tamam!

**4. `firstSight:gunboat` (~84 sn)** · Kontrol → Koca
- **Kontrol:** Hücumbotlarını görev hedefi olarak işaretliyor; bunların koyun tek silahlı gemileri olduğunu söylüyor.
-Kontrol: Koyun içinde hücumbotları tespit edildi. Koydaki silahlı gemiler yalnızca bunlar. Hepsini batırırsak balıkçıların yolu tamamen açılır.
- **Koca:** Kısa bir onay. Yalnızca iş konuşuyor.
-Koca: Anlaşıldı. Hedefler bende.

**5. `section:Koyun içi` (~88 sn)** · Usta
- **Usta:** Koyun içinin dar olduğunu, acele etmemek gerektiğini söylüyor. Ya da Koca'ya dolaylı bir şey: uzaktan bakan birinin fark ettiği şey.
-Usta: Koy dar, acele etmeyin çocuklar. Koca, omuzların çok gergin. Biraz gevşe evlat.

**6. `firstSight:corvette` (~137 sn)** · Kontrol → Koca
- **Kontrol:** Koyun ağzını kapatan son gemiyi bildiriyor.
-Kontrol: Koyun ağzında bir korvet belirdi. Çıkışı kapatıyor.
- **Koca:** Bir kez daha eski hâli: korveti gördüğünde güçlü, kısa bir şey söylüyor. Tanıdık bir şeyle karşılaşmak onu toparlıyor.
-Koca: Korvet ha... Eski tanıdıklardan. Komutanım, makine dairesi arka tarafta, oraya yüklenin!

**7. `mapClear`: Kapanış yoklaması** · Kontrol → Çaylak → Koca → Usta
- **Kontrol:** Koyun temiz olduğunu, balıkçıların güvende olduğunu bildiriyor.
-Kontrol: Koyda düşman kalmadı. Balıkçıların hepsi güvende. Görev başarılı.
- **Çaylak:** Sevincini söylüyor ama çabuk susuyor; Koca'nın sırası gelmeden araya girmiyor.
-Çaylak: Yaşasın! Hepsini kurtardık komutanım! Hepsi... *sesini alçaltıyor* ...hepsi tamam.
- **Koca:** Tek bir kısa satır. 1-1'deki "Ha ha ha ha!" yok.
-Koca: Elinize sağlık komutanım.
- **Usta:** Şükrediyor. Belki "çocuklar" yerine bu kez Koca'yı adıyla (çağrı adı) anıyor.
-Usta: Şükür. Emeğine sağlık, Koca adam.

**Koşullu anlar**
- `pickup:weapon` (sabit; ilk kez geliyor) · **Çaylak:** Silah paketinin ne yaptığını heyecanla anlatıyor.
-Çaylak: OOO! Silah paketi! Komutanım, roketler artık çok daha güçlü çıkacak!
- `pickup:overdrive` · 1-1'deki satır ya da yeni bir alternatif.
-Çaylak: Overdrive geldi! Komutanım, şimdi gösterin onlara!
- `lowHp` · Koca öne geçip yükü paylaşmayı teklif ediyor (alternatif).
-Koca: Komutanım, gövde zorlanıyor. Siz uçağı toparlayın, etrafı ben kollarım.
- `abilityFirst` (alternatif) · Çaylak manevrayla gurur duyuyor.
-Çaylak: Fıçı tonosu! Söylemiştim, bu uçak dans eder!
- `noDamageBroken`: 1-1'deki satır.

## Görev sonu raporu

**Kazanma**
> *Uçak sabah güneşinde piste iniyor. Koyun ağzında, suyun üstünde hâlâ birkaç kırık direk yüzüyor.*
>
> **KONTROL:** Koy temiz komutanım. Balıkçıların hepsi helikopterde. *kurşun kalemi bir an havada tutuyor, sonra yazıyor*
>
> **ÇAYLAK:** Hepsini aldık! Hepsini, komutanım! *sonra sesini alçaltıyor* ...Tekneler hariç.
>
> **KOCA:** *uçağın kanadını avucuyla iki kez sıvazlıyor* Tekneler de yolunu buldu, çaylak. Merak etme.
>
> **USTA:** Şükür. Eyvallah çocuklar.

**Kaybetme**
> *Koyun ağzından duman yükseliyor. Uçak sarsılarak iniyor; kanadının ucu kararmış.*
>
> **ÇAYLAK:** *daha uçak durmadan merdiveni dayıyor* Kanat ucu gitmiş, gövde sağlam. Akşama kadar hallederim komutanım.
>
> **KONTROL:** Balıkçıların bir kısmı hâlâ iskelede. Kurtarma ikinci sefere hazırlanıyor.
>
> **KOCA:** *koya doğru bakıyor* Bekleyin biraz daha, amcalar. Geliyoruz.
>
> **USTA:** Acele işe şeytan karışır komutanım. Yarın, temiz bir sabahla.

## Ara anlatım: İskele
> Helikopterden inen balıkçılardan yalnızca biri arkasına baktı. Yaşlı bir adamdı; koyun ağzında teknelerin battığı yeri uzun süre izledi. Sonra hangarın kapısında Koca'yı buldu, elini sıktı ve tek kelime etmeden gitti.
> Koca o akşam sofrayı yine kurdu. Çorbayı herkese o koydu, Usta'ya ilk tabağı o verdi.
> Ama kendisi oturmadı.
> Çaylak bir ara başını kaldırıp pistin ucuna baktı. Sonra kimseye bir şey demeden çorbasına döndü.
