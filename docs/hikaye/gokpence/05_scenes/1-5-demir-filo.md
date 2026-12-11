# 1-5 Demir Filo (`1-5-demir-filo`)
Outline: Öz'ün kıyıdaki filosu. Son hedef, Koca'nın on iki yıl çalıştığı muhrip; batırılır. Koca uğurlar ama paylaşmaz: korkuluğa bırakılan çay bardağı, sabah yerinde duran gülüş. Tema: uğurlamanın ilk örneği. Bölge 1'in birinci yarısının doruğu.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`.
Muhribin adı `[new]`: ***Karayel***.

## Harita (`data/maps/1-5.json`)
- Uzunluk 744 birim: yaklaşık **3 dakika 6 saniye**. Gökyüzü: alacakaranlık.
- Bölümler: Demir Filo → Kıyı bataryası → Sığınak → Onarım noktası → Filo hattı → İkiz fırkateyn → Muhrip (boss bölümleri, harita ajanı yerleştiriyor).
- İlk görülme: swarm_drone ~3, patrol_boat ~14, corvette ~41, jet ~46, aa_gun ~49, bunker ~67, depot ~70, tank ~72, gunboat ~73, helicopter ~79, radar ~79, **frigate x2 (ikiz, aynı anda, ortada)**, **destroyer (son boss)**.
- Boss: ikiz fırkateyn (`frigate` x2, aynı anda) ortada, muhrip (`destroyer`) en sonda. Boss telsizleri bossAppear/bossHalf/bossDown. Sabit pickup: weapon, heal.
- Görevler: %70 imha, hasarsız, tüm korvetleri batır, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Kontrol hedefleri sayıyor ve son hedefin adını okuyor: muhrip *Karayel*. Koca'nın eli duruyor. Usta bunu görüyor.
2. **mapStart:** Koca'nın yoklama satırı kısa.
3. **Korvetler:** Görev hedefi; Koca işini yapıyor.
4. **Sığınak:** Bataryanın arkasındaki cephane sığınağı; Koca yumuşak bir sesle batarya hattını üstleniyor.
5. **Filo hattı:** Usta filonun düzenini okuyor.
6. **İkiz fırkateyn (bossAppear, bossDown):** Ece, ikizin muhribi koruduğunu söylüyor; biri batınca diğeri zayıflıyor, muhrip açıkta kalıyor.
7. **Muhrip (bossAppear):** Koca uzun bir sessizlikten sonra muhribin makine dairesini tarif ediyor; oraya nereden girildiğini bilen birinin sesiyle. **Menteşe.**
8. **Muhrip (bossHalf):** Usta yardım teklif ediyor; Koca reddediyor: "Bu benim işim." Gemiye son kez sesleniyor.
9. **Muhrip (bossDown):** Muhrip batıyor; Kontrol ve Ece konuşuyor, Koca susuyor.
10. **mapClear:** Filo dağıldı; Koca telsizde susuyor, Kontrol ona seslenmek zorunda kalıyor.
11. **Rapor:** Koca istasyondan ilk kalkan oluyor ve tek kelime etmeden dışarı çıkıyor.
12. **Ara anlatım (Uğurlama):** Pistin ucunda iki çay bardağı. Damla onu buluyor.

---

## Brifing
> *Alacakaranlık. Hangarın kapısından içeri turuncu bir ışık vuruyor. Koca, herkese çay dağıtıyor; her zamanki gibi gülerek.*
>
> **KONTROL:** Komutanım, Öz kıyıdaki gemileri tek bir yerde toplamış. Korvetler, iki fırkateyn ve bir kıyı bataryası. Bataryanın arkasındaki sığınak da Öz'ün cephanesini saklıyor.
>
> **KONTROL:** *defterine bakıp bir an duraksıyor* Filonun başında bir muhrip var. Gövdesindeki ad okunuyor: *Karayel*.
>
> *Koca'nın elindeki demlik havada duruyor. Bir saniye. Sonra son bardağı da dolduruyor.*
>
> **KOCA:** Muhrip ha... Ha ha. Güzel gemidir muhrip. Batırması zor olur.
>
> **USTA:** *Koca'ya uzun uzun bakıyor. Sonra komutana dönüyor* Bugün uzun bir gün olacak komutanım.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Filonun büyüklüğünü söylüyor; bunun bölgedeki en zor görev olduğunu belli ediyor.
-Kontrol: Gökpençe filosu, bugün Öz'ün kıyıdaki bütün filosuyla karşı karşıyayız. Önce korvetler, sonra batarya ve sığınak. Sonra... filonun başındaki gemiler.
- **Koca:** Her zamanki coşku yok; kısa ve düz.
-Koca: Hazırım komutanım.
- **Çaylak:** Büyük filodan korkuyor; korkusunu sayarak dağıtıyor.
-Çaylak: E-emredersiniz komutanım! Korvetler, iki fırkateyn, bir batarya... T-tamam, saydım, korkmuyorum!
- **Usta:** Sözü; bu kez biraz daha uzun.
-Usta: Kanadınız kırılmasın çocuklar. Hepinizinki.

**2. `firstSight:corvette` (~41 sn)** · Kontrol → Koca
- **Kontrol:** Korvetleri görev hedefi olarak işaretliyor.
-Kontrol: Korvetler saat 12 istikametinde. Görev hedefimiz hepsi.
- **Koca:** İşe odaklanıyor.
-Koca: Anlaşıldı. Hedefler bende.

**3. `section:Sığınak` (~56 sn)** · Kontrol → Koca
- **Kontrol:** Bataryanın arkasındaki sığınağı Öz'ün cephanesi olarak işaretliyor.
-Kontrol: Bataryanın arkasındaki sığınak Öz'ün cephanesi. Ateşi oradan besliyorlar. Yıkarsak batarya da susar.
- **Koca:** Hattı üstleniyor; sesi biraz yumuşuyor.
-Koca: Sığınak da batarya da bende komutanım. Siz sakin kalın, ben dikkatli vururum.

**4. `section:Filo hattı` (~94 sn)** · Usta → Koca
- **Usta:** Filonun düzenini okuyor; bir taktik.
-Usta: Filo hattı dizilmiş gemi demek. Baştakini batırırsanız arkadakiler birbirine girer.
- **Koca:** Kısa bir onay.
-Koca: Doğru söylüyor komutanım.

**5. `bossAppear` (ikiz fırkateyn, ~127 sn)** · Kontrol → Çaylak → Ece
- **Kontrol:** İkiz fırkateyni bildiriyor.
-Kontrol: İkiz fırkateyn göründü komutanım. Yan yana, aynı anda geliyorlar. Muhribin önünü kapatıyorlar.
- **Çaylak:** İkisini birden görünce yutkunuyor.
-Çaylak: İ-ikiz mi? Komutanım, iki baca birden... T-tamam, sayabiliyorum!
- **Ece:** Fırkateynlerin neden orada durduğunu anlıyor.
-Ece: Muhribi koruyorlar. Önce onları batırın komutanım, muhrip açıkta kalsın.

**6. `bossDown` (ikiz fırkateyn)** · Kontrol → Ece
- **Kontrol:** Fırkateynlerden birinin battığını bildiriyor; diğerini hatırlatıyor.
-Kontrol: Fırkateynlerden biri battı komutanım! Diğeri hâlâ ateş ediyor, dikkat!
- **Ece:** İkizin yarısı gidince diğerinin zayıfladığını söylüyor; muhrip açıkta kalıyor.
-Ece: Biri giderse ötekinin bacası zayıflar. Bitirin komutanım, muhrip açıkta kalsın.

**7. `bossAppear` (muhrip, ~166 sn)** · Kontrol → Koca → Kontrol → Koca
- **Kontrol:** Muhribi adıyla bildiriyor.
-Kontrol: Muhrip göründü. *Karayel*. Komutanım, filonun son gemisi bu.
- **Koca:** Uzun bir sessizlik. Sonra muhribin içini bilen birinin sesiyle makine dairesini tarif ediyor.
-Koca: ... Komutanım. Makine dairesi orta güvertenin altında. Kazanlar sancak tarafında. Çekirdek de oradadır, güç oradan geliyor. ... Ben biliyorum.
- **Kontrol:** Nereden bildiğini sormuyor; yalnızca not alıyor.
-Kontrol: ...Anlaşıldı Koca. Orta güverte, sancak tarafı.
- **Koca:** Toparlanıyor ama gülmüyor.
-Koca: İşimize bakalım.

**8. `bossHalf` (muhrip)** · Usta → Koca → Koca
- **Usta:** Yardım teklif ediyor; Koca'nın yükünü almak istiyor.
-Usta: Koca. İstersen hedefleri bugün ben söyleyeyim.
- **Koca:** Reddediyor; bu yükü yalnız taşımak istiyor.
-Koca: Sağ ol Usta. Ama bu benim işim.
- **Koca:** Gemiye son kez sesleniyor; telsizde kimse ona cevap vermiyor.
-Koca: Hadi güzelim... Yoruldun artık. Bırak da dinlen.

**9. `bossDown` (muhrip)** · Kontrol → Ece (Koca susuyor)
- **Kontrol:** Muhribin battığını bildiriyor; telsizde Koca'dan ses gelmiyor.
-Kontrol: Muhrip batıyor komutanım. Ateş kesildi.
- **Ece:** Muhribin çekirdeğinin söndüğünü söylüyor; sesi yumuşak.
-Ece: Çekirdeği sönüyor. Uzun zamandır onu ayakta tutuyormuş.

**10. `mapClear`: Kapanış yoklaması** · Kontrol → Kontrol → Koca → Çaylak (Usta susuyor)
- **Kontrol:** Görevin bittiğini söylüyor. Koca'dan cevap gelmeyince ona seslenmek zorunda kalıyor.
-Kontrol: Muhrip battı, kıyıdaki filo dağıldı. Görünürde düşman birliği yok. Görev başarılı.
-Kontrol: ...Koca? Duyuyor musun?
- **Koca:** Uzun bir boşluktan sonra, kısa.
-Koca: Buradayım kontrol. Elinize sağlık komutanım.
- **Çaylak:** Sevinmiyor; yalnızca gemiyi soruyor.
-Çaylak: Muhrip... bir daha kalkmaz, değil mi komutanım? Yani... kalkmasın.
- **Usta:** Bu kez hiçbir şey söylemiyor. Yoklamanın onsuz bitmesi günün ağırlığını taşıyor.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:**
-Çaylak: Silah paketi komutanım! Bugün buna çok ihtiyacımız var!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Gövdeyi toparlar, alın komutanım!
- `ozMilestone` · **Ece:**
-Ece: Filo büyük, kristaller de çok. Hepsini dikkatle toplayın komutanım.
- `lowHp` · **Çaylak** (bugün Koca değil):
-Çaylak: Komutanım, uçak çok yoruldu! Lütfen dikkat edin, lütfen!
- `noDamageBroken` · **Usta** (bugün Koca değil):
-Usta: Bir çizik. Devam edin.

## Görev sonu raporu

**Kazanma**
> *Uçak son ışıkla birlikte piste iniyor. Yer istasyonundaki koltuklardan biri, motor daha susmadan boşalıyor. Koca, kimseye bakmadan hangarın kapısından çıkıp gidiyor.*
>
> **KONTROL:** *Koca'nın arkasından bakıyor, sonra defterine dönüyor* Kıyıdaki filo dağıtıldı komutanım. İkiz fırkateyn de, muhrip de battı.
>
> **ÇAYLAK:** *kanatları yokluyor* Uçak sağlam komutanım. Bugün tek çizik yok. Garip...
>
> **ECE:** *camlı dolaba yeni kristalleri koyarken* Muhribin çekirdeği çok büyüktü. Uzun zamandır onarıyormuş.
>
> **USTA:** Bırakın onu bu akşam. Kendi gelir.

**Kaybetme**
> *Ufukta hâlâ bir muhribin karaltısı var. Uçak sarsılarak iniyor.*
>
> **ECE:** Muhribin çekirdeği hiç görmediğim kadar büyük. Başka bir yol bulmamız lazım.
>
> **KONTROL:** Muhrip yerinde duruyor komutanım. Filo hâlâ kıyıda.
>
> **KOCA:** *uzun süre ufka bakıyor* Yarın komutanım. Yarın.
>
> **USTA:** Bazı işler bir günde bitmez.

## Ara anlatım: Uğurlama
> Muhrip battığında Koca telsizde tek kelime etmemişti. O akşam sofrayı da kurmadı. Mutfakta Usta çorbayı karıştırdı, kimse bir şey sormadı.
> Gece yarısı Çaylak onu pistin ucunda buldu. Koca'nın elinde iki bardak çay vardı; birini denize doğru, korkuluğun üstüne bırakmıştı.
> Çaylak hiçbir şey sormadı. Yanına oturdu ve denize baktı.
> "On iki yıl," dedi Koca bir süre sonra, kimseye bakmadan. "Bir gün bile yarı yolda bırakmadı beni."
> Çaylak başını salladı. Bildiğini söylemedi.
> Sabah Koca herkesten önce kalkıp kahvaltıyı hazırladı. Gülüşü yerindeydi. Bardak ise korkuluğun üstünde, güneşin altında duruyordu.
