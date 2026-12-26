# 1-6 Fener Burnu (`1-6-fener-burnu`)
Outline: Deniz'in köyünü saran savunma hattı kırılır, fener adasındaki radar susturulur, burnun ucundaki ağır taarruz helikopteri indirilir. Öncesinde tanık anlatısı (Deniz). Çaylak kardeşinin el sallayışını uzaktan görür; kavuşma ertesi gün. Tema: geri alınabilen bir şey de var. Bölge 1'in ikinci yarısının ilk haritası.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`; tanık anlatısı taslaktan.

## Harita (`data/maps/1-6.json`)
- Uzunluk ve süre harita dosyasına bakın (harita ajanı güncelledi). Gökyüzü: sabah.
- Bölümler: Açık deniz → Burun → Onarım noktası → Boğaz → Fener adası → Fener köyü → Çıkış → Ağır helikopter (boss).
- İlk görülme: swarm_drone, patrol_boat, jet, aa_gun, depot, tank, bunker, radar, gunboat, helicopter, corvette; **gunship (Ağır taarruz helikopteri), haritanın son boss'u**.
- Onarım noktası: hasarlı uçak için onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, yapıların çoğunu yık, tüm radarları yık.

## Beat haritası
1. **Tanık (öncesi):** Deniz fenerde uçakları bekliyor.
2. **Brifing:** Hedef Fener Burnu. Damla donup kalıyor; köy onun köyü. Koca bir gün önceki hâlinden sıyrılmış, yine gülüyor ve Damla'ya cesaret veriyor.
3. **mapStart:** Kontrol resmî konuşmasına Damla için tek bir cümle ekliyor.
4. **Onarım noktası:** Damla köye ne kadar kaldığını soruyor.
5. **Radar:** Fener adasındaki radarlar Öz'ün kıyıdaki son gözleri.
6. **Fener adası:** Damla feneri tanıyor: dedesinin feneri.
7. **Fener köyü:** Fenerin önünde bir dede ile uçaklara el sallayan küçük bir kız. Damla kardeşini ekranda görüyor. **Menteşe.**
8. **Çıkış:** Son gemi; geriye bir tek helikopter kalıyor.
9. **Ağır helikopter (bossAppear, bossHalf, bossDown):** Öz'ün son kozu fenere doğru alçalıyor; Damla yalvarıyor, Koca sakinleştiriyor, Usta sabır öğütlüyor.
10. **mapClear:** Yoklama; köy özgür; Damla gülüyor ve ağlıyor.
11. **Rapor:** Köyün kıyı telsizi açılıyor; Deniz abla ile konuşuyor, uçağa el sallıyor.
12. **Ara anlatım (Kardeşler):** Ertesi gün köy yolu açılıyor; Deniz dedesiyle gelip akşama dönüyor; Damla yeniden gidecek.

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
> **KONTROL:** Komutanım, bugünkü hedef Fener Burnu. Burnun ucundaki fener adasında Öz'ün radarları var, köyün üstünde de ağır bir taarruz helikopteri nöbet tutuyor. Burnun girişinden köye kadar bütün hat Öz'ün elinde.
>
> *Çaylak'ın elindeki tornavida yere düşüyor. Eğilip almıyor.*
>
> **ÇAYLAK:** Fe-Fener Burnu... Komutanım, orası benim köyüm. Kardeşim orada. Dedem de...
>
> **KOCA:** *tepsiyi bırakıp Çaylak'ın önüne çömeliyor, tornavidayı alıp avucuna koyuyor* Ha ha! O hâlde bugün senin günün çaylak. Köyünü geri alacağız, sen de uçağı ayakta tutacaksın. Anlaştık mı?
>
> **ÇAYLAK:** *tornavidayı sıkıca kavrıyor* A-anlaştık.
>
> **USTA:** Bugün ekrana iki göz yetmez kızım. Sen bize köyünü tarif et, biz de yolumuzu bulalım.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Resmî konuşmasına Damla için tek bir cümle ekliyor.
-Kontrol: Gökpençe filosu, hedefimiz Fener Burnu. Savunma hattını kıracak, fener adasındaki radarları yıkacak, köyün üstündeki ağır helikopteri indireceğiz. Çaylak... köyün için elimizden gelen her şeyi yapacağız.
- **Koca:** Eski coşkusu geri gelmiş.
-Koca: Emriniz başımız üstüne komutanım! Bugün çaylağın köyü için uçuyoruz!
- **Çaylak:** Sesi titriyor ama kararlı.
-Çaylak: E-e-emredersiniz komutanım. Lütfen... lütfen köyümü geri alın.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Onarım noktası`** · Kontrol → Çaylak → Kontrol
- **Kontrol:** Burnun girişindeki onarım bölgesini bildiriyor.
-Kontrol: Burnun girişinde onarım noktası var komutanım. Hasarlıysanız içinden geçin, gövde toparlanır.
- **Çaylak:** Dayanamayıp soruyor.
-Çaylak: Kontrol abla... köy daha ne kadar var? Fener görünüyor mu?
- **Kontrol:** Sakin ve yumuşak.
-Kontrol: Önce fener adası çaylak, sonra köy. Biraz daha. Ümidini kesme.

**3. `firstSight:radar`** · Kontrol
- **Kontrol:** Radarları görev hedefi olarak işaretliyor; bunların kıyıdaki son gözler olduğunu söylüyor.
-Kontrol: Radarlar fener adasının etrafında. Öz'ün bu kıyıdaki son gözleri bunlar. Hepsini yıkarsak Fener Burnu'nu artık göremez.

**4. `section:Fener adası`** · Çaylak → Koca
- **Çaylak:** Feneri ekranda görüyor ve tanıyor.
-Çaylak: Fener! Komutanım, bu dedemin feneri! Işığı yanıyor... dedem hâlâ yakıyor!
- **Koca:** Onu cesaretlendiriyor.
-Koca: Duydunuz komutanım! Fener yanıyorsa, yakan biri var demektir!

**5. `section:Fener köyü`** · Kontrol → Çaylak → Koca → Çaylak
- **Kontrol:** Köyün üstündeki görüntüyü bildiriyor; fenerin önünde bir dede ve uçaklara el sallayan küçük bir kız var.
-Kontrol: Fener köyünün üstündeyiz komutanım. Fenerin önünde bir dede var, yanında da küçük bir kız. Kız... bize el sallıyor!
- **Çaylak:** Bağırıyor; ilk kez büyük harflerle sevinç.
-Çaylak: DENİZ! O DENİZ! Komutanım, kanat sallayın lütfen, görsün! Beni görmese bile uçağı görsün!
- **Koca:** Gülüyor; ekibe sesleniyor.
-Koca: Ha ha! Duydunuz komutanım! Selam verelim küçük hanıma, kuşlar el sallıyor bugün!
- **Çaylak:** Ağlıyor ve gülüyor.
-Çaylak: Gördün mü Deniz'im... gördün mü? Dur orada, dedeni de bırakma. Geliyorum. Köyü bitirince geliyorum.

**6. `section:Çıkış`** · Koca
- **Koca:** Burnun çıkışındaki son gemiyi kendisi duyuruyor.
-Koca: Son gemi komutanım! Bunu da batırırsak çaylağın köyüne açılan yol temiz. Geriye bir tek o helikopter kalır!

**7. `bossAppear` (ağır taarruz helikopteri)** · Kontrol → Çaylak → Koca
- **Kontrol:** Ağır helikopteri bildiriyor; fenerin üstüne doğru alçalıyor.
-Kontrol: Ağır taarruz helikopteri göründü komutanım. Köyün üstünde, fenere doğru alçalıyor. Öz son kozunu buraya sürmüş.
- **Çaylak:** Korkuyor ama yalvarıyor.
-Çaylak: Dedemin feneri... Komutanım, lütfen. Lütfen onu fenere yaklaştırmayın!
- **Koca:** Sakin; ona güvence veriyor.
-Koca: Sakin ol çaylak. Biz buradayız, fener de yanmaya devam edecek. Önce yanlardaki silah kanatlarına komutanım, sonra gövdeye!

**8. `bossHalf` (ağır taarruz helikopteri)** · Usta → Çaylak
- **Usta:** Sabır öğütlüyor; sesi her zamankinden sert.
-Usta: Yarısı gitti ama yaralı hayvan en tehlikelisidir. Acele etmeyin çocuklar. Sabreden indirir.
- **Çaylak:** Elleri titriyor ama sesi sağlam.
-Çaylak: Gövdesi sallanıyor komutanım! Az kaldı, az kaldı!

**9. `bossDown` (ağır taarruz helikopteri)** · Kontrol → Çaylak → Koca
- **Kontrol:** Helikopterin düştüğünü bildiriyor.
-Kontrol: Ağır helikopter düştü komutanım. Fener Burnu'nun üstünde Öz'ün tek bir kanadı kalmadı.
- **Çaylak:** Sesi kısık; fenere bakıyor.
-Çaylak: Fener... fener hâlâ yanıyor komutanım.
- **Koca:** Ona dönüyor.
-Koca: Yansın çaylak! Bu gece herkes görsün, komutanın kuşları geldi!

**10. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Rahatlıyor; bu kez rahatlamasını saklamıyor.
-Kontrol: Fener Burnu temiz. Radarlar sustu, ağır helikopter düştü, köy artık özgür. Fuu... Görev başarılı.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Duydun mu çaylak? Köyün artık özgür!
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
> *Uçak piste iniyor. Kontrol'ün masasındaki eski sahil telsizi cızırdıyor; Çaylak tornavidayı bırakıp telsize koşuyor.*
>
> **KONTROL:** *defterini kapatıyor ve uzun süre açmıyor* Fener Burnu temiz komutanım. Köyün telsizi yeniden açıldı; biri sizi çağırıyor.
>
> **DENİZ:** *telsizin cızırtısı arasından, soluk soluğa* Abla? ABLA! Kuşları gördüm abla! Fenerin üstünden geçtiler, ben de el salladım. Gördüler mi?
>
> **ÇAYLAK:** *telsizi iki eliyle tutuyor, gülüyor* Gördüler Deniz'im, gördüler. Uçağı ben topladım, biliyor musun?
>
> **KOCA:** Ha ha ha! Selam sana küçük hanım! Yol açılınca sofrada başköşe senin.
>
> *Çaylak telsizi bırakıp hangarın kapısına çıkıyor ve ufka doğru el sallıyor. Çok uzakta, fenerin yanında küçük bir el de ona sallıyor olmalı.*

**Kaybetme**
> *Uçak dumanlar içinde iniyor. Çaylak gövdenin altına koşuyor, ama elleri titriyor.*
>
> **ÇAYLAK:** Gövde... gövde sağlam. Hemen hallederim komutanım. Hemen. Köy bekliyor.
>
> **KONTROL:** Burnun savunma hattı kırıldı ama ağır helikopter hâlâ köyün üstünde. Fener hâlâ yanıyor.
>
> **KOCA:** *Çaylak'ın yanına çömeliyor* Fener yanıyorsa bekliyorlar demektir çaylak. Yarın ilk iş oraya gidiyoruz.
>
> **USTA:** Fener bir gece daha yanar kızım. Biz de yarın oradayız.

## Ara anlatım: Kardeşler
> Ertesi sabah köy yolu açıldı. Öğleye doğru hangarın kapısına eski bir balıkçı arabası yanaştı; direksiyonda Deniz'in dedesi, yanında Deniz.
> Deniz sofrada Koca'nın pişirdiği köfteden üç tane yedi, dördüncüyü elinde tuttu. Çaylak saçlarını okşadı ve uzun süre kimseyle konuşmadı.
> Öz'ün gözleri artık o kıyıya bakmıyordu; fener yine yanabilirdi. Akşam olunca dede fenerin vaktini hatırlattı.
> Deniz arabaya binmeden önce ablasına sarıldı. "Kalsana," dedi.
> Çaylak gülümsedi. "Daha bitmedi Deniz'im. Kıyının geri kalanı da var."
> Araba yola çıktığında Çaylak pistin ucunda durdu ve el salladı. Arabanın penceresinde küçük bir el de ona sallıyordu.
> Koca, hangarın kapısından ikisini de izledi. Sonra içeri girdi, Çaylak'ın tezgâhına bir bardak çay bıraktı ve mutfağa döndü.
