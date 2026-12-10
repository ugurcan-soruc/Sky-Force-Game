# 1-6 Fener Burnu (`1-6-fener-burnu`)
Outline: Deniz'in köyü kurtarılır, fener adasındaki radar susturulur. Öncesinde tanık anlatısı (Deniz). Çaylak kardeşine kavuşur. Tema: geri alınabilen bir şey de var. Bölge 1'in ikinci yarısının ilk haritası.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`; tanık anlatısı taslaktan.

## Harita (`data/maps/1-6.json`)
- Uzunluk 756 birim: yaklaşık **3 dakika 9 saniye**. Gökyüzü: sabah.
- Bölümler: Açık deniz (0) → Burun (~38) → Siviller (~45) → Boğaz (~80) → Fener adası (~110) → Fener köyü (~133) → Çıkış (~176).
- İlk görülme: swarm_drone ~3, patrol_boat ~14, jet ~40, aa_gun ~55, depot ~56, tank ~59, bunker ~66, radar ~68, gunboat ~84, helicopter ~90, corvette ~180.
- Siviller: iki alan (~45 sn ve fener köyü ~140 sn). Sabit pickup: weapon, heal. Boss yok.
- Görevler: %70 imha, hasarsız, tüm sivilleri kurtar, tüm radarları yık.

## Beat haritası
1. **Tanık (öncesi):** Deniz fenerde uçakları bekliyor.
2. **Brifing:** Hedef Fener Burnu. Damla donup kalıyor; köyü onun köyü. Koca bir gün önceki hâlinden sıyrılmış, yine gülüyor ve Damla'ya cesaret veriyor.
3. **mapStart:** Kontrol resmî konuşmasına Damla için tek bir cümle ekliyor.
4. **İlk siviller:** Damla aralarında küçük bir kız olup olmadığını soruyor. Yok.
5. **Radar:** Fener adasındaki radarlar Öz'ün kıyıdaki son gözleri.
6. **Fener adası:** Damla feneri tanıyor: dedesinin feneri.
7. **Fener köyü:** Kurtarma bir dede ile el sallayan küçük bir kız görüyor. Damla kardeşine kavuşuyor. **Menteşe.**
8. **Çıkış:** Son gemi; Koca köyün artık özgür olduğunu söylüyor.
9. **mapClear:** Yoklama; Damla gülüyor ve ağlıyor.
10. **Rapor:** Deniz hangarda, uçağa el sallıyor.
11. **Ara anlatım (Kardeşler):** Damla yeniden gidecek; Deniz dedesiyle fenerde kalıyor.

---

## Ara anlatım (öncesi): Tanık
> O gece fener yine yandı, ama ışığına yaklaşan tek bir gemi bile olmadı.
> Dedem pencerenin önüne oturup uzun uzun denize baktı. Hiçbir şey söylemedi.
> Sabaha karşı tepemizden bir uğultu geçti; alçaktan, çok hızlı.
> Yorganı fırlatıp pencereye koştum.
> ...Yoktu. Her seferinde böyle oluyor.
> Kasabada onlara artık bir ad takmışlar: "komutanın kuşları." Ablam da onların yanındaymış, öyle diyorlar.
> Bir gün birini görürsem el sallayacağım. Görürler mi bilmem, ama sallayacağım.

## Brifing
> *Sabah. Koca mutfaktan elinde bir tepsiyle çıkıyor; tepside sıcak simitler. Dünkü sessizliğinden eser yok, ya da öyle görünüyor.*
>
> **KONTROL:** Komutanım, bugünkü hedef Fener Burnu. Burnun ucundaki fener adasında Öz'ün radarları var. Köyde ve burnun girişinde mahsur kalan siviller bildirildi.
>
> *Çaylak'ın elindeki tornavida yere düşüyor. Eğilip almıyor.*
>
> **ÇAYLAK:** Fe-Fener Burnu... Komutanım, orası benim köyüm. Kardeşim orada. Dedem de...
>
> **KOCA:** *tepsiyi bırakıp Çaylak'ın önüne çömeliyor, tornavidayı alıp avucuna koyuyor* Ha ha! O hâlde bugün senin günün çaylak. Kardeşini eve biz getireceğiz, sen de uçağı ayakta tutacaksın. Anlaştık mı?
>
> **ÇAYLAK:** *tornavidayı sıkıca kavrıyor* A-anlaştık.
>
> **USTA:** Bugün ekrana iki göz yetmez kızım. Sen bize köyünü tarif et, biz de yolumuzu bulalım.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Resmî konuşmasına Damla için tek bir cümle ekliyor.
-Kontrol: Gökpençe filosu, hedefimiz Fener Burnu. Sivilleri kurtaracak, fener adasındaki radarları yıkacağız. Çaylak... köyün için elimizden gelen her şeyi yapacağız.
- **Koca:** Eski coşkusu geri gelmiş.
-Koca: Emriniz başımız üstüne komutanım! Bugün çaylağın köyü için uçuyoruz!
- **Çaylak:** Sesi titriyor ama kararlı.
-Çaylak: E-e-emredersiniz komutanım. Lütfen... lütfen onları bulun.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Siviller` (~45 sn)** · Kurtarma → Çaylak → Kurtarma
- **Kurtarma:** Burnun girişindeki sivilleri alıyor.
-Kurtarma: Kurtarma, burnun girişinde! Komutanım, beş kişi var, balıkçı aileleri. Hemen alıyorum!
- **Çaylak:** Dayanamayıp soruyor.
-Çaylak: Kurtarma! Aralarında küçük bir kız var mı? On yaşında, saçları kısa...
- **Kurtarma:** Üzgün ama umutlu.
-Kurtarma: Yok çaylak, burada yok. Ama köy daha ileride, ümidini kesme!

**3. `firstSight:radar` (~68 sn)** · Kontrol
- **Kontrol:** Radarları görev hedefi olarak işaretliyor; bunların kıyıdaki son gözler olduğunu söylüyor.
-Kontrol: Radarlar fener adasının etrafında. Öz'ün bu kıyıdaki son gözleri bunlar. Hepsini yıkarsak Fener Burnu'nu artık göremez.

**4. `section:Fener adası` (~110 sn)** · Çaylak → Koca
- **Çaylak:** Feneri ekranda görüyor ve tanıyor.
-Çaylak: Fener! Komutanım, bu dedemin feneri! Işığı yanıyor... dedem hâlâ yakıyor!
- **Koca:** Onu cesaretlendiriyor.
-Koca: Duydunuz komutanım! Fener yanıyorsa, yakan biri var demektir!

**5. `section:Fener köyü` (~133–140 sn)** · Kurtarma → Çaylak → Deniz → Çaylak
- **Kurtarma:** Köydeki sivilleri görüyor; aralarında el sallayan küçük bir kız var.
-Kurtarma: Kurtarma, fener köyünün üstünde! Komutanım, burada bir dede var, yanında da küçük bir kız. Kız... helikoptere el sallıyor!
- **Çaylak:** Bağırıyor; ilk kez büyük harflerle sevinç.
-Çaylak: DENİZ! O DENİZ! Kurtarma, kulaklığı ona ver, lütfen!
- **Deniz:** Kulaklığı alıyor; çocuk sesi, telaşlı ve mutlu.
-Deniz: Abla? ABLA! Kuşları gördüm abla! El salladım, gördüler mi?
- **Çaylak:** Ağlıyor ve gülüyor.
-Çaylak: Gördüler Deniz'im... gördüler. Dedemle birlikte helikoptere bin, tamam mı? Geliyorum. Geliyorum.

**6. `section:Çıkış` / `firstSight:corvette` (~176–180 sn)** · Koca
- **Koca:** Son gemiyi kendisi duyuruyor.
-Koca: Son gemi komutanım! Bunu da batırırsak çaylağın köyünü kimse kapatamaz artık!

**7. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Rahatlıyor; bu kez rahatlamasını saklamıyor.
-Kontrol: Fener Burnu temiz. Bütün siviller helikopterde. Fuu... Görev başarılı.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Duydun mu çaylak? Hepsi helikopterde!
- **Çaylak:** Teşekkür ediyor; ağlayarak.
-Çaylak: Komutanım... hepinize... çok teşekkür ederim. Ç-çok...
- **Ece:** Kısa ve sıcak.
-Ece: Ne güzel bir gün.
- **Usta:** Şükrediyor.
-Usta: Fenerin ışığı bu gece boşa yanmayacak.

**Koşullu anlar**
- `pickup:weapon` · **Koca** (Çaylak bugün başka şeyle meşgul):
-Koca: Silah paketi! Çaylak, bak sen konuşmayınca ben söylüyorum, roketler artık daha güçlü!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Komutanım alın, bugün uçak bütün dönmeli!
- `lowHp` · **Çaylak:**
-Çaylak: Komutanım, uçak... lütfen bugün düşmeyin! Bugün olmaz!
- `ozMilestone` · **Ece:**
-Ece: Kristaller burada da var. Öz bu kıyının her yerine kök salmış.

## Görev sonu raporu

**Kazanma**
> *Kurtarma helikopteri pistin kenarına iniyor. Kapı daha tam açılmadan küçük bir kız aşağı atlıyor ve hangara doğru koşmaya başlıyor. Çaylak da ona doğru koşuyor; ortada buluşuyorlar.*
>
> **KONTROL:** *defterini kapatıyor ve uzun süre açmıyor* Fener Burnu temiz komutanım. Bütün siviller güvende.
>
> **DENİZ:** *ablasının boynuna sarılmış, omzunun üstünden piste bakıyor* Abla, abla! Kuş bu mu? Bu mu komutanın kuşu?
>
> **ÇAYLAK:** *gülüyor* Bu. Uçağı ben topladım, biliyor musun?
>
> **KOCA:** Ha ha ha! Hoş geldin küçük hanım! Bu akşam sofrada başköşe senin.
>
> *Deniz ablasının kucağından inip uçağa doğru el sallıyor. Uçak tabii ki cevap vermiyor. Deniz yine de bir kez daha sallıyor.*

**Kaybetme**
> *Uçak dumanlar içinde iniyor. Çaylak gövdenin altına koşuyor, ama elleri titriyor.*
>
> **ÇAYLAK:** Gövde... gövde sağlam. Hemen hallederim komutanım. Hemen. Köy bekliyor.
>
> **KONTROL:** Burnun girişindekiler kurtarıldı. Köydekilere ulaşamadık. Fener hâlâ yanıyor.
>
> **KOCA:** *Çaylak'ın yanına çömeliyor* Fener yanıyorsa bekliyorlar demektir çaylak. Yarın ilk iş oraya gidiyoruz.
>
> **USTA:** Fener bir gece daha yanar kızım. Biz de yarın oradayız.

## Ara anlatım: Kardeşler
> O gece Deniz sofrada uyuyakaldı, başı ablasının dizinde. Koca'nın pişirdiği köfteden üç tane yemiş, dördüncüyü elinde tutarak uyumuştu.
> Çaylak saçlarını okşadı ve uzun süre kimseyle konuşmadı.
> Ertesi sabah Kurtarma, Deniz'i ve dedesini köylerine geri götürdü. Öz'ün gözleri artık o kıyıya bakmıyordu; fener yine yanabilirdi.
> Deniz helikoptere binmeden önce ablasına sarıldı. "Kalsana," dedi.
> Çaylak gülümsedi. "Daha bitmedi Deniz'im. Kıyının geri kalanı da var."
> Helikopter kalktığında Çaylak pistin ucunda durdu ve el salladı. Helikopterin penceresinde küçük bir el de ona sallıyordu.
> Koca, hangarın kapısından ikisini de izledi. Sonra içeri girdi, Çaylak'ın tezgâhına bir bardak çay bıraktı ve mutfağa döndü.
