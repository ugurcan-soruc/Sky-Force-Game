# 1-9 Tersane (`1-9-tersane`)
Outline: Kuru havuzlarda Öz'ün batırılan gemileri onardığı görülür. Ece: "Onarıyor." Koca muhribin de geri döneceğini anlar; o gece mutfağa girmez. Tema: Öz hiçbir şeyi bırakmıyor.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`; ara anlatım taslaktan.

## Harita (`data/maps/1-9.json`)
- Uzunluk 824 birim: yaklaşık **3 dakika 26 saniye**. Gökyüzü: alacakaranlık.
- Bölümler: Yaklaşma (0) → Kuru havuzlar (~38) → Tersane işçileri (~51) → Tersane merkezi (~94) → İç liman (~131) → Fırkateyn (~145) → Çıkış kanalı (~166) → İkinci fırkateyn (~175).
- İlk görülme: swarm_drone ~3, patrol_boat ~9, aa_gun ~42, depot ~42, bunker ~43, jet ~44, tank ~60, helicopter ~66, radar ~78, gunboat ~84, corvette ~136, **frigate ~146 ve ~176 (iki mini boss)**.
- Siviller: tersane işçileri (~51 sn). Sabit pickup: weapon, heal.
- Görevler: %70 imha, hasarsız, yapıların %90'ı, kurtarma helikopteri hasar almasın (`heliSafe`).

## Beat haritası
1. **Brifing:** Tersanede Öz'ün bir şeyler inşa ettiği haberi geliyor. Koca'nın tersaneleri bildiği anlaşılıyor.
2. **mapStart:** Yoklama.
3. **Kuru havuzlar:** Koca, havuzdaki gemiyi tanıyor: Liman Ağzı'nda batırdıkları fırkateyn, onarılıyor. **Menteşe.**
4. **Tersane işçileri:** Kurtarma iniyor; Koca bu kez onu bir an bile bırakmıyor (heliSafe).
5. **Tersane merkezi:** Kontrol yapı hedeflerini işaretliyor.
6. **İç liman:** Koca, Kontrol'e kuru havuzlarda bir muhrip olup olmadığını soruyor. "Şimdilik yok."
7. **Fırkateynler.**
8. **mapClear:** Yoklama; Koca'nın satırı yine kısa.
9. **Ara anlatım (Kuru havuz):** Ece: "Onarıyor. Hep bunu yapıyordu zaten." Koca mutfağa girmiyor.

---

## Brifing
> *Alacakaranlık. Koca tezgâhın başında, eski bir tersane planına bakıyor. Planın kenarları yıpranmış, üstünde kurşun kalemle yazılmış notlar var.*
>
> **KONTROL:** Komutanım, bugünkü hedef kıyının en büyük tersanesi. Gözcülerden bir haber geldi: kuru havuzlarda bir hareket var. Öz orada bir şeyler yapıyor.
>
> **ÇAYLAK:** Koca abi, o plan nereden çıktı?
>
> **KOCA:** Ha ha! Yıllarca bu tersaneye gemi getirdim götürdüm çaylak. Bakın komutanım, kuru havuzlar burada, iç liman şurada. Çıkış kanalı dar, oraya dikkat.
>
> **ECE:** Kuru havuzlar... gemilerin onarıldığı yer değil mi?
>
> **KOCA:** *bir an duraksıyor* Öyle doktor hanım. Onarıldığı yer.
>
> **USTA:** Bugün Kurtarma'yı gözünüzün önünden ayırmayın. Tersane dardır, helikoptere yer yoktur.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Görevi ve helikopterin güvenliğini söylüyor.
-Kontrol: Gökpençe filosu, hedefimiz tersane. Yapıları yıkacak, işçileri kurtaracağız. Kurtarma bugün dar bir yere inecek; helikoptere tek bir mermi bile değmeyecek.
- **Koca:** Tersaneyi bildiğini söylüyor.
-Koca: Anlaşıldı kontrol. Bu tersaneyi avucumun içi gibi bilirim. Emriniz başımız üstüne komutanım!
- **Çaylak:** Neşeli.
-Çaylak: Emredersiniz komutanım! Bu sefer elimizde harita bile var!
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Kuru havuzlar` (~38 sn)** · Koca → Ece → Koca
- **Koca:** Havuzdaki gemiyi tanıyor; sesi düşüyor.
-Koca: Komutanım... şu havuzdaki gemi. Gövdesindeki numarayı görüyor musunuz? Bu, Liman Ağzı'nda batırdığımız fırkateyn.
- **Ece:** Ne gördüğünü anlıyor; sesi bir doktorunki gibi sakin.
-Ece: Delikleri kapanmış. Mor damarlar kaynak yerlerini örtüyor.
- **Koca:** Kısa.
-Koca: Batırdığımız gemiyi... yeniden yüzdürüyor.

**3. `section:Tersane işçileri` (~51 sn)** · Kurtarma → Koca → Kurtarma
- **Kurtarma:** Dar bir yere iniyor; işçileri sayıyor.
-Kurtarma: Kurtarma, işçilerin üstünde! Komutanım, burası çok dar, vinçlerin arasından iniyorum. On kişi var, biraz bekleyin!
- **Koca:** Bu kez helikopteri bir an bile bırakmıyor.
-Koca: Kurtarma, bu sefer seni bir an bile bırakmıyorum. Sağındaki vinçte uçaksavar var, komutanım ona!
-Kurtarma: On kişi içeride! Kurtarma çıkıyor, teşekkürler Koca!

**4. `section:Tersane merkezi` (~94 sn)** · Kontrol
- **Kontrol:** Yapıları görev hedefi olarak işaretliyor.
-Kontrol: Tersane merkezindeki bütün yapılar Öz'ün onarım atölyeleri. Hepsini yıkmamız gerekiyor; bir tane bile kalırsa yeniden başlar.

**5. `section:İç liman` (~131 sn)** · Koca → Kontrol → Koca
- **Koca:** Kontrol'e kuru havuzlarda bir muhrip olup olmadığını soruyor.
-Koca: Kontrol... bütün havuzlara baktın mı? Bir muhrip var mı?
- **Kontrol:** Defterine bakıyor.
-Kontrol: ...Yok Koca. Şimdilik yok.
- **Koca:** Tek kelime.
-Koca: Şimdilik.

**6. `bossAppear` (ilk fırkateyn, ~146 sn)** · Kontrol → Ece
- **Kontrol:** Fırkateyni bildiriyor.
-Kontrol: Fırkateyn göründü komutanım. İç limanın ortasında.
- **Ece:** Bu fırkateynin daha önce onarılmış olduğunu fark ediyor.
-Ece: Bu gemi daha önce de onarılmış. Bacasının etrafındaki damarlar çift kat. Daha çok atış gerekecek.

**7. `bossAppear` (ikinci fırkateyn, ~176 sn)** · Kontrol → Koca
- **Kontrol:** İkinci fırkateyni bildiriyor.
-Kontrol: İkinci fırkateyn çıkış kanalını kapatıyor!
- **Koca:** Kanalı bildiği için yol gösteriyor.
-Koca: Kanal dar komutanım, sağa kaçacak yeri yok. Bacasına tam karşıdan!

**8. `bossHalf`** · Ece
- **Ece:** Sakin ve kararlı.
-Ece: Bu sefer onu götürecek bir kuru havuz yok. Bitirin komutanım.

**9. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görevin bittiğini bildiriyor.
-Kontrol: İki fırkateyn de battı. Tersane yıkıldı, işçiler güvende. Görev başarılı.
- **Koca:** Kısa; kahkahası yok.
-Koca: Elinize sağlık komutanım.
- **Çaylak:** Koca'nın sesini fark ediyor ama bir şey demiyor; komutanı övüyor.
-Çaylak: Kurtarma'ya tek çizik bile gelmedi komutanım!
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
> **KONTROL:** Tersane yıkıldı komutanım. On işçi güvende, helikopterde tek çizik yok.
>
> **KURTARMA:** *helikopterin kapısından sesleniyor* Kurtarma, hasarsız döndü! Koca'ya bir çay borcum var!
>
> **ÇAYLAK:** *Koca'ya bakıyor; Koca ekrana bakıyor* ...Uçak da sağlam komutanım.
>
> **USTA:** Hadi çocuklar. Çay demlendi.

**Kaybetme**
> *Uçak sarsılarak iniyor. Kurtarma'nın helikopteri de pistin kenarında; kuyruğundan duman çıkıyor.*
>
> **KURTARMA:** Kurtarma iyi! Helikopter biraz yaralı ama Kurtarma iyi!
>
> **ÇAYLAK:** *iki makinenin arasında koşuyor* Önce helikopter, sonra uçak! İkisine de bakarım komutanım!
>
> **KOCA:** Tersane bir yere kaçmıyor komutanım. Ama Öz orada boş durmuyor. Yarın erkenden.
>
> **USTA:** Helikopter de uçak da yerinde. Gerisi tamir olur.

## Ara anlatım: Kuru havuz
> Tersaneden dönen görüntüleri ilk izleyen Doktor Ece oldu.
> Kuru havuzlardan birinde, Liman Ağzı'nda batırdıkları fırkateyn duruyordu. Gövdesindeki delikler kapanmıştı. Mor damarlar yeni kaynak yerlerini dikiş gibi örtüyordu.
> Ece görüntüyü durdurdu, bir süre baktı, sonra camlı dolaptaki kristallere döndü.
> "Onarıyor," dedi. Sesi, bir hastanın durumunu anlatan bir doktorunki gibiydi. "Hep bunu yapıyordu zaten."
> Koca o gece mutfağa girmedi. Hangarın kapısında durup kıyıya doğru baktı.
> Usta iki bardak çay getirip yanına bıraktı. Koca bardaklardan birini aldı. Öbürüne dokunmadı.
