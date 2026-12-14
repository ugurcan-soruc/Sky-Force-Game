# 1-9 Tersane (`1-9-tersane`)
Outline: Kuru havuzlarda Öz'ün batırılan gemileri onardığı görülür. Ece: "Onarıyor." Çıkış kanalında iki fırkateyn birden bekliyor; biri Liman Ağzı'nda batırılıp onarılan gemi. Koca muhribin de geri döneceğini anlar; o gece mutfağa girmez. Tema: Öz hiçbir şeyi bırakmıyor.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`; ara anlatım taslaktan.

## Harita (`data/maps/1-9.json`)
- Uzunluk ve süre harita dosyasına bakın (harita ajanı güncelledi). Gökyüzü: alacakaranlık.
- Bölümler: Yaklaşma → Kuru havuzlar → Onarım noktası → Tersane merkezi → İç liman → Çıkış kanalı → İkiz fırkateyn (boss).
- İlk görülme: swarm_drone, patrol_boat, aa_gun, depot, bunker, jet, tank, helicopter, radar, gunboat, corvette; **frigate x2 (İkiz fırkateyn, aynı anda), haritanın son boss'u**.
- Onarım noktası: tersanenin dar onarım rampası, hasarlı uçak için onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, yapıların %90'ı, iki fırkateyni de batır.

## Beat haritası
1. **Brifing:** Tersanede Öz'ün bir şeyler inşa ettiği haberi geliyor. Koca'nın tersaneleri bildiği anlaşılıyor.
2. **mapStart:** Yoklama.
3. **Kuru havuzlar:** Koca, havuzdaki gemiyi tanıyor: Liman Ağzı'nda batırdıkları fırkateyn, onarılıyor. **Menteşe.**
4. **Onarım noktası:** Koca tersanenin onarım rampasını tanıtıyor; ekibin sözü arasında bir an şaka.
5. **Tersane merkezi:** Kontrol yapı hedeflerini işaretliyor.
6. **İç liman:** Koca, Kontrol'e kuru havuzlarda bir muhrip olup olmadığını soruyor. "Şimdilik yok."
7. **İkiz fırkateyn (bossAppear x2, bossHalf, bossDown x2):** İki gemi çıkış kanalını birlikte kapatıyor; Ece onarım izlerini fark ediyor, Koca kanalı bildiği için yol gösteriyor.
8. **mapClear:** Yoklama; Koca'nın satırı yine kısa.
9. **Ara anlatım (Kuru havuz):** Ece: "Onarıyor. Hep bunu yapıyordu zaten." Koca mutfağa girmiyor.

---

## Brifing
> *Alacakaranlık. Koca tezgâhın başında, eski bir tersane planına bakıyor. Planın kenarları yıpranmış, üstünde kurşun kalemle yazılmış notlar var.*
>
> **KONTROL:** Komutanım, bugünkü hedef kıyının en büyük tersanesi. Gözcülerden bir haber geldi: kuru havuzlarda bir hareket var, çıkış kanalında da iki fırkateyn görülmüş. Öz orada bir şeyler yapıyor.
>
> **ÇAYLAK:** Koca abi, o plan nereden çıktı?
>
> **KOCA:** Ha ha! Yıllarca bu tersaneye gemi getirdim götürdüm çaylak. Bakın komutanım, kuru havuzlar burada, iç liman şurada. Çıkış kanalı dar, oraya dikkat.
>
> **ECE:** Kuru havuzlar... gemilerin onarıldığı yer değil mi?
>
> **KOCA:** *bir an duraksıyor* Öyle doktor hanım. Onarıldığı yer.
>
> **USTA:** Tersane dardır, çıkış kanalı daha da dar. Orada iki gemiyle uğraşmak sabır ister çocuklar. Birini bırakıp ötekine koşmayın.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Görevi ve çıkış kanalındaki gemileri söylüyor.
-Kontrol: Gökpençe filosu, hedefimiz tersane. Yapıları yıkacak, çıkış kanalını kapatan iki fırkateyni batıracağız. Kanal dar; ikisi birden çıkarsa yan yana gelecekler.
- **Koca:** Tersaneyi bildiğini söylüyor.
-Koca: Anlaşıldı kontrol. Bu tersaneyi avucumun içi gibi bilirim. Emriniz başımız üstüne komutanım!
- **Çaylak:** Neşeli.
-Çaylak: Emredersiniz komutanım! Bu sefer elimizde harita bile var!
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Kuru havuzlar`** · Koca → Ece → Koca
- **Koca:** Havuzdaki gemiyi tanıyor; sesi düşüyor.
-Koca: Komutanım... şu havuzdaki gemi. Kameradan gövdesindeki numarayı görüyor musunuz? Bu, Liman Ağzı'nda batırdığımız fırkateyn.
- **Ece:** Ne gördüğünü anlıyor; sesi bir doktorunki gibi sakin.
-Ece: Delikleri kapanmış. Mor damarlar kaynak yerlerini örtüyor.
- **Koca:** Kısa.
-Koca: Batırdığımız gemiyi... yeniden yüzdürüyor.

**3. `section:Onarım noktası`** · Koca → Çaylak → Koca
- **Koca:** Tersanenin onarım rampasını tanıtıyor; vinçlere karşı uyarıyor.
-Koca: Burası tersanenin onarım rampası komutanım. Hasarlıysanız girin, gövde çabuk toparlanır. Yalnız sağındaki vinçte uçaksavar var, dikkat!
- **Çaylak:** Merak ediyor.
-Çaylak: Koca abi, bu rampa gemiler için yapılmış değil mi? Uçak sığar mı?
- **Koca:** Gülüyor.
-Koca: Ha ha! Gemiler için çaylak. Ama uçak da gemiden farklı değil, hasarlıysa onarılır.

**4. `section:Tersane merkezi`** · Kontrol
- **Kontrol:** Yapıları görev hedefi olarak işaretliyor.
-Kontrol: Tersane merkezindeki bütün yapılar Öz'ün onarım atölyeleri. Hepsini yıkmamız gerekiyor; bir tane bile kalırsa yeniden başlar.

**5. `section:İç liman`** · Koca → Kontrol → Koca
- **Koca:** Kontrol'e kuru havuzlarda bir muhrip olup olmadığını soruyor.
-Koca: Kontrol... bütün havuzlara baktın mı? Bir muhrip var mı?
- **Kontrol:** Defterine bakıyor.
-Kontrol: ...Yok Koca. Şimdilik yok.
- **Koca:** Tek kelime.
-Koca: Şimdilik.

**6. `bossAppear` (ilk fırkateyn)** · Kontrol → Ece
- **Kontrol:** İkiz fırkateyni bildiriyor.
-Kontrol: İkiz fırkateyn göründü komutanım. İç limandan çıkış kanalına birlikte geliyorlar. Soldaki Liman Ağzı'nda batırdığımız gemi.
- **Ece:** Bu fırkateynin daha önce onarılmış olduğunu fark ediyor.
-Ece: Bu gemi daha önce de onarılmış. Bacasının etrafındaki damarlar çift kat. Daha çok atış gerekecek.

**7. `bossAppear` (ikinci fırkateyn)** · Kontrol → Koca
- **Kontrol:** İkinci geminin kanalı kapattığını bildiriyor.
-Kontrol: İkincisi de kanalda! İkisi yan yana çıkış kanalını kapatıyor!
- **Koca:** Kanalı bildiği için yol gösteriyor.
-Koca: Kanal dar komutanım, sağa kaçacak yeri yok. Bacasına tam karşıdan!

**8. `bossHalf` (fırkateyn)** · Ece
- **Ece:** Sakin ve kararlı.
-Ece: Bu sefer onları götürecek bir kuru havuz yok. Bitirin komutanım.

**9. `bossDown` (ilk fırkateyn)** · Koca → Kontrol
- **Koca:** İlk gemiye dönüyor; sesi alçak.
-Koca: Biri gitti komutanım. Bu sefer bir kuru havuza çıkamaz.
- **Kontrol:** Hatırlatıyor.
-Kontrol: Bir tane daha var Koca. Kanal hâlâ kapalı.

**10. `bossDown` (ikinci fırkateyn)** · Kontrol → Ece
- **Kontrol:** Kanalın açıldığını bildiriyor.
-Kontrol: İkinci fırkateyn de battı komutanım. Çıkış kanalı açık.
- **Ece:** Havuzlara bakıyor.
-Ece: Kuru havuzlar boş. Ama kristaller hâlâ burada, Kontrol. Bunu da yaz lütfen.

**11. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görevin bittiğini bildiriyor.
-Kontrol: İki fırkateyn de battı. Tersane yıkıldı, çıkış kanalı temiz. Görev başarılı.
- **Koca:** Kısa; kahkahası yok.
-Koca: Elinize sağlık komutanım.
- **Çaylak:** Koca'nın sesini fark ediyor ama bir şey demiyor; komutanı övüyor.
-Çaylak: Tersanenin duvarları bile dayanamadı komutanım!
- **Ece:** Bugün gördüğü şeyin ağırlığıyla.
-Ece: Teşekkür ederim. Bugünün görüntülerini izlemem gerekiyor.
- **Usta:** Şükrediyor; Koca'ya bir şey söylüyor.
-Usta: Batan gemi yeniden yüzüyorsa, biz de yeniden batırırız. Bu kadar.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:**
-Çaylak: Roketler güçlendi komutanım! Tersanenin duvarları dayanamaz!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Komutanım alın, bugün dar yerlerden geçeceğiz!
- `ozMilestone` · **Ece:**
-Ece: Burada çok kristal var. Öz bu tersaneyi kendi atölyesi yapmış.
- `lowHp` · **Çaylak:**
-Çaylak: Komutanım, uçak yoruldu! Vinçlerden uzak durun lütfen!

## Görev sonu raporu

**Kazanma**
> *Uçak alacakaranlıkta piste iniyor. Ece istasyonun yanındaki ekranın başında, kuru havuz görüntülerini geri sarıyor.*
>
> **KONTROL:** Tersane yıkıldı komutanım. İki fırkateyn battı, çıkış kanalı açık.
>
> **ÇAYLAK:** *uçağın gövdesini yokluyor* Uçak sağlam komutanım. Tek bir vida bile oynamamış!
>
> **KOCA:** *ekrana bakıyor; kanalın görüntüsünü bir süre izliyor, sonra gözünü çeviriyor* ...Sağ olun komutanım.
>
> **USTA:** Hadi çocuklar. Çay demlendi.

**Kaybetme**
> *Uçak sarsılarak iniyor; gövdesinden duman çıkıyor.*
>
> **ÇAYLAK:** *uçağın çevresinde koşuyor* Gövde hasarlı ama sağlam komutanım! Bu gece uyumam, sabaha hazır olur.
>
> **KONTROL:** İki fırkateyn çıkış kanalında kaldı. Tersane hâlâ Öz'ün elinde.
>
> **KOCA:** Tersane bir yere kaçmıyor komutanım. Ama Öz orada boş durmuyor. Yarın erkenden.
>
> **USTA:** Uçak yerinde, biz yerimizde. Gerisi tamir olur.

## Ara anlatım: Kuru havuz
> Tersaneden dönen görüntüleri ilk izleyen Doktor Ece oldu.
> Kuru havuzlardan birinde, Liman Ağzı'nda batırdıkları fırkateyn duruyordu. Gövdesindeki delikler kapanmıştı. Mor damarlar yeni kaynak yerlerini dikiş gibi örtüyordu.
> Ece görüntüyü durdurdu, bir süre baktı, sonra camlı dolaptaki kristallere döndü.
> "Onarıyor," dedi. Sesi, bir hastanın durumunu anlatan bir doktorunki gibiydi. "Hep bunu yapıyordu zaten."
> Koca o gece mutfağa girmedi. Hangarın kapısında durup kıyıya doğru baktı.
> Usta iki bardak çay getirip yanına bıraktı. Koca bardaklardan birini aldı. Öbürüne dokunmadı.
