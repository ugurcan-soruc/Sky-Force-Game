# 1-2 Balıkçı Koyu (`1-2-balikci-koyu`)
Outline: Balıkçıların kendi tekneleri Öz'ün devriye botlarına dönüşmüştür ve batırılır. Yaşlı bir balıkçı Koca'nın elini sıkar. Koca ilk kez susar; o akşam sofrayı kurar ama oturmaz. Koyun ağzındaki kuşatma tankı indirilir. Tema: geri almanın bir bedeli var.
Durum: **telsiz satırlarını Claude yazdı, kullanıcının 1-1 üslubuyla; kullanıcı kontrol edecek.** Her niyetin altında satır var (`-Karakter:` biçimi). Brifing, rapor ve ara anlatım Claude'un taslağı. Tümü `[new]`.

## Harita (`data/maps/1-2.json`)
- Uzunluk 584 birim, saniyede 4: yaklaşık **2 dakika 26 saniye**.
- Bölümler: Koy ağzı → İskele → Koyun içi → Kuşatma tankı (boss bölümü, harita ajanı yerleştiriyor).
- İlk görülme: swarm_drone ~3 sn, patrol_boat ~14 sn, jet ~40 sn, aa_gun ~65 sn, depot ~66 sn, bunker ~71 sn, helicopter ~72 sn, gunboat ~84 sn, siege_tank (son boss) en sonda.
- Boss: kuşatma tankı (`siege_tank`), haritanın sonunda; boss telsizleri bossAppear/bossHalf/bossDown ile konumdan bağımsız. İskeledeki balıkçılar yalnızca anlatıda. Sabit pickup: weapon, overdrive. Gökyüzü: sabah.
- Görevler: %70 imha, hasarsız, tüm hücumbotlarını batır, yapıların çoğunu yık (eski insan görevi yerine yapı görevi).
- Bütçe: 1-1 gibi **7 sabit an, ~16 satır**, artı koşullu anlar.

## Beat haritası
1. **Brifing:** Kontrol koyu ve iskeleye toplanan balıkçıları anlatıyor; düşman gemilerinin balıkçıların kendi tekneleri olduğunu söylüyor. Koca bu kez şaka yapmıyor.
2. **mapStart:** Usta sözünü ilk kez söylüyor: "Kanadınız kırılmasın."
3. **Devriye botu:** Koca teknelerin adlarını gövdelerinden okuyor. 1-1'deki "Yanlış adama çattılar" şakası burada gelmiyor. **Koca için ilk çatlak.**
4. **İskele:** Kontrol, iskelede toplanıp teknesini izleyen yaşlı bir balıkçıyı görüyor. Koca ona duyulmayacağını bile bile söz veriyor. **Menteşe.**
5. **Hücumbotu:** Kontrol görev hedefini işaretliyor. Damla Koca'ya bir şey soruyor; Koca kahkahayla geçiştiriyor. (Damla'nın onun sırrını bildiğine dair ilk iz.)
6. **Kuşatma tankı (bossAppear, bossHalf, bossDown):** Koyun çıkışını karadan topa tutan son savunma; Koca işini yapıyor, ama gülmüyor.
7. **mapClear:** Tank sustu, koy temiz. Koca'nın satırı 1-1'dekinden kısa.
8. **Rapor:** Uçaklar dönüyor; koyun ağzında batık tekneler.
9. **Ara anlatım (İskele):** Yaşlı balıkçı Koca'nın elini sıkıyor. Koca sofrayı kuruyor ama oturmuyor.

---

## Brifing
> *Sabah ışığı hangarın kapısından içeri uzanıyor. Koca masada değil; tezgâhın başında, sırtı herkese dönük, bir halatı düğümlüyor.*
>
> **KONTROL:** Günaydın komutanım. Bugünkü hedef Balıkçı Koyu. *defterini açıyor* Köyün yolu üç haftadır kapalı. Balıkçılar bu sabah iskeleye toplanmış; koyda Öz'ün devriye botları dolaşıyor, koyun çıkışında da bir kuşatma tankı mevzilenmiş.
>
> **KONTROL:** *bir an duraksıyor* O botlar balıkçıların kendi tekneleri, komutanım. Batırmamız gerekecek.
>
> **ÇAYLAK:** K-kendi tekneleri mi? Ama onlar... onlar o teknelerle geçiniyor...
>
> **USTA:** *çay bardağını avuçlarının arasında çeviriyor* Tekne yapılır kızım. Balıkçı yapılmaz.
>
> **KOCA:** *düğümü sıkıp halatı bırakıyor, ama dönmüyor* Haklısın Usta. *bir an sonra dönüp her zamanki gibi gülümsüyor* Hadi komutanım, balıkçılara koylarını geri verelim!

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Görevi kısaca hatırlatıyor: balıkçılar iskelede, botlar koyda. 1-1'deki uzun konuşma yok; artık ekip tanışıyor.
-Kontrol: Gökpençe filosu, hedefimiz Balıkçı Koyu. Köyün balıkçıları iskelede toplanmış, bizi bekliyor. Koydaki devriye botlarını ve koyun çıkışındaki tankı temizleyip onlara yolu açacağız.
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

**3. `section:İskele` (~46 sn)** · Kontrol → Koca
- **Kontrol:** İskelede toplanan balıkçıları görüyor; içlerinden biri, yaşlı bir adam, koydaki teknesinden gözünü ayırmıyor.
-Kontrol: İskelenin ucunda balıkçılar toplanmış, bizi izliyorlar. İçlerinden biri koydaki teknesine bakıp duruyor, kıpırdamıyor.
- **Koca:** Duyulmayacağını bile bile adama sesleniyor. Teknenin ona emanet olduğunu, onu iyi uğurlayacaklarını söylüyor. Bir kayıkçıdan bir kayıkçıya.
-Koca: Amca, ben de kayıkçıyım. Teknen bize emanet, onu güzelce uğurlayacağız. Sen gözünü ayırma, gerisini bize bırak.

**4. `firstSight:gunboat` (~84 sn)** · Kontrol → Koca
- **Kontrol:** Hücumbotlarını görev hedefi olarak işaretliyor; bunların koyun tek silahlı gemileri olduğunu söylüyor.
-Kontrol: Koyun içinde hücumbotları tespit edildi. Koydaki silahlı gemiler yalnızca bunlar. Hepsini batırırsak balıkçıların yolu tamamen açılır.
- **Koca:** Kısa bir onay. Yalnızca iş konuşuyor.
-Koca: Anlaşıldı. Hedefler bende.

**5. `section:Koyun içi` (~88 sn)** · Usta
- **Usta:** Koyun içinin dar olduğunu, acele etmemek gerektiğini söylüyor. Ya da Koca'ya dolaylı bir şey: uzaktan bakan birinin fark ettiği şey.
-Usta: Koy dar, acele etmeyin çocuklar. Koca, omuzların çok gergin. Biraz gevşe evlat.

**6. `bossAppear` (kuşatma tankı)** · Kontrol → Koca
- **Kontrol:** Koyun çıkışını karadan topa tutan kuşatma tankını bildiriyor.
-Kontrol: Kuşatma tankı göründü komutanım. Koyun çıkışını karadan topa tutuyor. Balıkçıların yolu onun menzilinden geçiyor.
- **Koca:** Kısa ve işine dönük; tankın zayıf yerini söylüyor.
-Koca: Kuşatma tankı ha. Önü zırhlı, arkası değil komutanım. Yanlardan girin, paletlerine yüklenin.

**7. `bossHalf` (kuşatma tankı)** · Usta → Koca
- **Usta:** Tankın yavaş ama menzilinin uzun olduğunu hatırlatıyor; Koca'ya ince bir uyarı.
-Usta: Yarısı gitti. Tank yavaştır ama ağır vurur. Acele etmeyin çocuklar.
- **Koca:** Kısa onay; yine gülmüyor.
-Koca: Anlaşıldı Usta. Bitiriyoruz.

**8. `bossDown` (kuşatma tankı)** · Kontrol → Çaylak
- **Kontrol:** Tankın sustuğunu bildiriyor.
-Kontrol: Kuşatma tankı sustu komutanım. Koyun çıkışı açıldı.
- **Çaylak:** Rahatlıyor ama sevinci kısık.
-Çaylak: Du-durdu! Duman tüten tek şey o artık komutanım.

**9. `mapClear`: Kapanış yoklaması** · Kontrol → Çaylak → Koca → Usta
- **Kontrol:** Kuşatma tankının sustuğunu, koyun temiz olduğunu bildiriyor.
-Kontrol: Kuşatma tankı sustu, koyda düşman kalmadı. Balıkçıların yolu açık. Görev başarılı.
- **Çaylak:** Sevincini söylüyor ama çabuk susuyor; Koca'nın sırası gelmeden araya girmiyor.
-Çaylak: Yaşasın! Koyu aldık komutanım! Koyu... *sesini alçaltıyor* ...balıkçılara geri verdik.
- **Koca:** Tek bir kısa satır. 1-1'deki "Ha ha ha ha!" yok.
-Koca: Elinize sağlık komutanım.
- **Usta:** Şükrediyor. Belki "çocuklar" yerine bu kez Koca'yı adıyla (çağrı adı) anıyor.
-Usta: Şükür. Emeğine sağlık, Koca adam.

**Koşullu anlar**
- `pickup:weapon` (sabit; ilk kez geliyor) · **Çaylak:** Silah paketinin ne yaptığını heyecanla anlatıyor.
-Çaylak: OOO! Silah paketi! Komutanım, roketler artık çok daha güçlü çıkacak!
- `pickup:overdrive` · 1-1'deki satır ya da yeni bir alternatif.
-Çaylak: Güdüm geldi! Komutanım, şimdi gösterin onlara!
- `lowHp` · Koca öne geçip yükü paylaşmayı teklif ediyor (alternatif).
-Koca: Komutanım, gövde zorlanıyor. Siz uçağı toparlayın, etrafı ben kollarım.
- `abilityFirst` (alternatif) · Çaylak taktığı karıştırıcıyla gurur duyuyor.
-Çaylak: Karıştırıcı devrede! Söylemiştim, hiçbiri tetiğe basamıyor şimdi!
- `noDamageBroken`: 1-1'deki satır.

## Görev sonu raporu

**Kazanma**
> *Uçak sabah güneşinde piste iniyor. Koyun ağzında, suyun üstünde hâlâ birkaç kırık direk yüzüyor.*
>
> **KONTROL:** Koy temiz komutanım. Kuşatma tankı sustu, balıkçıların yolu açık. *kurşun kalemi bir an havada tutuyor, sonra yazıyor*
>
> **ÇAYLAK:** Koyu aldık! Yolu açtık, komutanım! *sonra sesini alçaltıyor* ...Tekneler hariç.
>
> **KOCA:** *uçağın kanadını avucuyla iki kez sıvazlıyor* Tekneler de yolunu buldu, çaylak. Merak etme.
>
> **USTA:** Şükür. Eyvallah çocuklar.

**Kaybetme**
> *Koyun ağzından duman yükseliyor. Uçak sarsılarak iniyor; kanadının ucu kararmış.*
>
> **ÇAYLAK:** *daha uçak durmadan merdiveni dayıyor* Kanat ucu gitmiş, gövde sağlam. Akşama kadar hallederim komutanım.
>
> **KONTROL:** Kuşatma tankı koyun çıkışında hâlâ duruyor. Balıkçılar iskelede bekliyor.
>
> **KOCA:** *koya doğru bakıyor* Bekleyin biraz daha, amcalar. Geliyoruz.
>
> **USTA:** Acele işe şeytan karışır komutanım. Yarın, temiz bir sabahla.

## Ara anlatım: İskele
> Koyun yolu açıldığında iskeleden hangara kadar yalnızca bir adam çıktı. Yaşlı bir balıkçıydı; kapıya gelmeden önce dönüp koyun ağzında teknelerin battığı yere uzun süre baktı. Sonra Koca'yı buldu, elini sıktı ve tek kelime etmeden gitti.
> Koca o akşam sofrayı yine kurdu. Çorbayı herkese o koydu, Usta'ya ilk tabağı o verdi.
> Ama kendisi oturmadı.
> Çaylak bir ara başını kaldırıp pistin ucuna baktı. Sonra kimseye bir şey demeden çorbasına döndü.
