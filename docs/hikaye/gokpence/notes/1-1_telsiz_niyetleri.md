# 1-1 Sahil Hattı: telsiz niyetleri
Tarih: 2026-12-10 · Durum: **öneri [new]**. Satırları kullanıcı yazacak. Burada yalnızca kimin konuştuğu, ne söylemek istediği ve hikâyede neye hizmet ettiği var.
Dayanak: `notes/genel_hikaye_taslak.md` ("Onarıcı" öncülü).

## Bütçe
- Harita 660 birim uzunluğunda, kaydırma hızı saniyede 4 birim: boss beklemesi hariç yaklaşık **2 dakika 45 saniye**.
- v3 taslağı 1-1'e konsaydı yaklaşık **50 satır** çıkacaktı; ortalama her 3–4 saniyede bir satır. Fazla.
- Öneri: **8 sabit an, toplam ~18 satır.** Bunun üstüne en fazla 4 koşullu an (yalnızca olay olursa). Ortalama 9 saniyede bir satır düşer.
- Kural: Bir zincir en fazla 2 satır sürer. Yoklama zincirleri (açılış ve kapanış) istisna.
- 1-1'de konuşmayacak olanlar: jet, hücumbotu, helikopter, depo, uçaksavar, tank ve sığınak için `firstSight`. Bunlar brifingde tanıtılır; sonraki haritalarda ilk kez önem kazandıklarında konuşulur.

## Sabit anlar
Saniyeler yaklaşık.

## Sabit anlar
Saniyeler yaklaşık.

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** İlk uçuşu resmî bir dille açıyor. Ekibi tek tek çağırıyor. Ses tonundan bunun ilk gerçek görev olduğu anlaşılmalı, ama bunu söylemiyor.
-Kontrol: Gökpençe filosunun değerli askerleri. Görevimiz makinelerin kontrolünü tekrar ele geçirmek ve bölgelerin tekrar hakimiyetimiz altına alınmasını sağlamak. Yol boyunca nice zorluklarla karşılaşırız, bilmiyoruz. Ama ben bu musibetten kurtulabileceğimize inanıyorum.
- **Koca:** Herkesi rahatlatıyor; korkulacak bir şey olmadığını, varsa da onun üstüne alacağını söylüyor.
-Koca: Emriniz başımız üstüne komutanım! Her zorluğu aşarız evelallah!
- **Çaylak:** Mor-yeşil makineleri ilk kez canlı görüyor ve tiksiniyor. Gerginliğini konuşarak dağıtmaya çalışıyor.
-Çaylak: E-e-emredersiniz komutanım. B-bu yeşil şeyler beni geriyor biraz, ama elimden geleni yapacağım!
- **Usta:** Kısa bir uğurlama. Tekrarlanan sözünün ilk kullanımı burada olabilir.
-Usta: Gazamız mübarek olsun çocuklar. Kanadınız kırılmasın.

**2. `firstSight:swarm_drone` (~4 sn)** · Çaylak → Koca
- **Çaylak:** Sürünün bir zamanlar kargo ya da tarım dronu olduğunu fark ediyor ve üzülüyor. Öz'ün "her şeyi aldığını" oyuncunun ilk kez hissettiği an.
-Çaylak: Şurdaki bi kargo uçağı... Eski tarım drone'ları... Hepsi özün eline geçmiş...
- **Koca:** Üzüntüyü hafifletiyor. Onları "eve göndereceklerini" söylüyor; vurmayı bir kurtuluş gibi anlatıyor.
-Koca: Üzülme çaylak. Onları özün elinden kurtarmak bizim görevimiz. Vurduğumuz her makine kurtardığımız 1 makine demek. 

**3. `section:Düşman gemileri` (~16 sn)** · Kontrol → Koca
- **Kontrol:** Önden gelen gemileri bildiriyor. Bunların kıyının kendi sahil güvenlik botları olduğunu da kısaca ekliyor.
-Kontrol: Koca, saat 12 istikametinden eski kıyı sahil güvenlik botları olan düşman gemileri yaklaşıyor.
- **Koca:** Bu tekneleri tanıyor ve içi burkuluyor, ama bunu bir şakayla örtüyor. (Kendi muhribine dair ilk gizli işaret; oyuncu henüz bilmiyor.)
-Koca: Anlaşıldı kontrol. Yanlış adama çattılar. 

**4. `section:Siviller` (~44 sn)** · Kurtarma → Koca
- **Kurtarma:** İlk kez sahnede. Neşeyle yola çıktığını söylüyor, komutandan sivillerin üstünde beklemesini istiyor, kaç kişi olduklarını sayıyor.
-Kurtarma: Kurtarma, iş başında! Komutanım, hemen oradayım, biraz bekleyin! 
- **Koca:** Helikopteri korumayı üstleniyor.
-Koca: Kurtarma, sen sivilleri al ve hızlıca bölgeden çık. Arkanı ben kolluyorum. 

**5. `firstSight:radar` (~75 sn)** · Kontrol
- **Kontrol:** Radarların Öz'ün gözleri olduğunu, bu kıyıda neler olduğunu onlar sayesinde gördüğünü söylüyor ve görev hedefi olarak işaretliyor. Dünya kuralı tek cümleyle veriliyor.
-Kontrol: Radarlar Öz'ün kıyıdaki gözleri. Özü kör etmek istiyorsak radar binalarını yıkmamız gerekiyor. 

**6. `section:Kasaba` (~100 sn)** · Çaylak → Koca
- **Çaylak:** Kasabanın boş olduğunu görüp insanların başına bir şey gelmiş olmasından korkuyor. (Kendi ailesi de böyle bir yerde kaldı; bunu söylemiyor.)
-Çaylak: Ne-neden görünürde kimse yok? KİMSE YOK MUUU!!
- **Koca:** Boşluğu iyiye yoruyor: insanlar kaçabilmiş demek. Şimdi onları geri getirme sırası.
-Koca: Durumu erken fark edip kaçmışlardır muhtemelen. Az önce kalanları da kurtardık zaten, sen endişe etme çaylak. 

**7. `section:Korvet` (~147 sn)** · Usta
- **Usta:** İlk büyük gemi. Ağır gemilerle sabırla uğraşmak gerektiğini bir benzetmeyle anlatıyor.
-Usta: Bu gemileri alt etmek uzun sürer. Sabırla misillemeye devam etmek gerek. 

**8. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Hattın temizlendiğini bildiriyor. Ses tonunda ilk kez küçük bir rahatlama var.
-Kontrol: Görünürde düşman birliği yok. Fuu... Görev başarılı. 
- **Koca:** Komutanı övüyor ve zaferi ona veriyor.
-Koca: Ha ha ha ha! Zafer sizin komutanım! 
- **Çaylak:** Korktuğunu itiraf ediyor, ama artık geçtiğini söylüyor. Ya da geçtiğini umuyor.
-Çaylak: Uçağımız düşecek diye çok korktum! Elinize sağlık komutanım!
- **Usta:** Sözünü bu kez geçmiş zamanla söyleyip görevi kapatıyor.
-Usta: Şükür bugünü de atlattık. Eyvallah çocuklar.

> Usta'nın tekrarlayan sözü: **"Kanadınız kırılmasın."** (kullanıcı seçimi). Usta bu sözü görev başında söyler. söz 1-2'den itibaren görev açılışlarında kullanılacak. İlk bölümde gazamız mübarek olsundan sonra. 

## Koşullu anlar (her biri haritada en fazla bir kez)
**`lowHp`** · Çaylak *ya da* Koca
- **Çaylak:** Uçağı canlı bir şey gibi düşünüyor; komutandan onu sağ salim getirmesini istiyor.
-Çaylak: Komutanım, uçak ölmek üzere, dikkatli olun! 

**`abilityFirst`** (Fıçı Tonosu) · Çaylak → Koca
- **Koca:** Onu herkesin önünde övüyor. Çaylak utanıyor ama hoşuna gidiyor.
-Koca: Heyt be! Çaylak, bu manevra senin marifetindi değil mi? 
-Çaylak: He he he... Çok bir şey yapmadım ya >_<

**`noDamageBroken`** · Koca
- Çiziği dert etmiyor; yara izinin bir pilotu daha güvenilir yaptığını söylüyor.
-Koca: Yara izleri yiğidin nişanesidir, taşımaktan onur duyar. 

**`pickup:*`** (ilk pickup, türü ne olursa) · Çaylak
- Gelen paketin ne işe yaradığını heyecanla söylüyor. Satır türe göre değişir.
-Çaylak(Örnek, Overdrive): OOO! Overdrive! Komutanım, roketleri düşmana hedeflemenize gerek bile yok!  

## Bu haritada kullanılmayanlar
`progress:*`, `chainHigh`, `ozMilestone`. 1-1 kısa ve tanıtım haritası; bunlar ileriki haritalara bırakıldı. `ozMilestone` Doktor Ece kadroya katıldıktan (1-3) sonra onun sesiyle anlamlı olur.
