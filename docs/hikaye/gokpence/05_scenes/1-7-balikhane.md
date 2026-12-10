# 1-7 Balıkhane (`1-7-balikhane`)
Outline: Balık fabrikası ve rıhtım işçileri. Toplanan kristaller normalden büyüktür. Ece endişelenir. Tema: Öz büyüyor.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`.

## Harita (`data/maps/1-7.json`)
- Uzunluk 764 birim: yaklaşık **3 dakika 11 saniye**. Gökyüzü: gündüz.
- Bölümler: Kıyı yolu (0) → Balıkhane (~32) → Siviller (~40) → Körfez (~72) → Rıhtım (~108) → İşçiler (~118) → Fırkateyn (~156).
- İlk görülme: swarm_drone ~3, patrol_boat ~12, depot ~38, bunker ~44, helicopter ~48, aa_gun ~51, tank ~53, jet ~58, radar ~58, gunboat ~75, corvette ~96, **frigate ~158 (mini boss)**.
- Siviller: iki alan (~40 sn ve işçiler ~118 sn). Sabit pickup: weapon, heal.
- Görevler: %70 imha, hasarsız, tüm sivilleri kurtar, yapıların %80'i.

## Beat haritası
1. **Brifing:** Ekip rahat; Fener Burnu'ndan sonraki ilk sabah. Ece ise geceyi dolabın başında geçirmiş: son haftalarda toplanan kristaller her seferinde biraz daha büyük.
2. **mapStart:** Yoklama; Damla'nın neşesi yerinde.
3. **Balıkhane:** Kontrol yapı hedeflerini işaretliyor.
4. **İlk siviller:** Kurtarma.
5. **Körfez:** Ece, ekranda patlayan bir botun çekirdeğinin ne kadar büyük olduğunu görüyor. "Büyüyor." **Menteşe.**
6. **Rıhtım işçileri:** Kurtarma; Koca.
7. **Fırkateyn:** Ece çekirdeğin bu kez daha derinde olduğunu söylüyor.
8. **bossHalf:** Koca, Ece'ye takılıyor.
9. **mapClear:** Yoklama; Ece'nin sesi diğerlerinden ağır.
10. **Ara anlatım (Terazi):** Ece kristalleri Koca'nın mutfak terazisinde tartıyor.

---

## Brifing
> *Güneşli bir sabah. Çaylak tezgâhın başında ıslık çalıyor; tezgâhın köşesinde Deniz'in bıraktığı, çocuk eliyle çizilmiş bir uçak resmi duruyor.*
>
> **KONTROL:** Komutanım, bugünkü hedef kıyı yolunun sonundaki balıkhane. Fabrikada ve rıhtımda işçiler mahsur. Öz fabrikanın binalarını da kendine üs yapmış.
>
> **KOCA:** Balıkhane ha! Ha ha! Akşama balık var demek!
>
> **ÇAYLAK:** Koca abi, fabrikada Öz var, balık değil!
>
> **ECE:** *camlı dolabın önünden kalkıyor; gözlerinin altı mor* Komutanım, bir şey söylemem lazım. Son haftalarda topladığımız kristaller... her seferinde biraz daha büyük geliyor. Bugün bunu kendi gözümle görmek istiyorum.
>
> **USTA:** *gözlüğünün üstünden Ece'ye bakıyor* Uyumadınız mı doktor?
>
> **ECE:** Uyurum. Sonra.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Görevi veriyor; Ece'nin isteğini de ekliyor.
-Kontrol: Gökpençe filosu, hedefimiz balıkhane. İşçileri kurtaracak, fabrikadaki Öz yapılarını yıkacağız. Doktor Ece kristalleri yakından görmek istiyor; çekirdekleri patlattığınızda kameralara dikkat edin.
- **Koca:** Neşeli.
-Koca: Anlaşıldı kontrol! Kameralar bende, roketler komutanımda!
- **Çaylak:** Neşeli; kekemeliği bugün yok denecek kadar az.
-Çaylak: Emredersiniz komutanım! Uçak pırıl pırıl, bugün çok iyi uçacak!
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Balıkhane` (~32 sn)** · Kontrol → Koca
- **Kontrol:** Yapıları görev hedefi olarak işaretliyor.
-Kontrol: Balıkhanenin binaları Öz'ün elinde. Depoları ve sığınakları yıkarsak fabrikayı ondan geri almış oluruz.
- **Koca:** Üstleniyor.
-Koca: Anlaşıldı. Fabrikayı balıkçılara geri veriyoruz!

**3. `section:Siviller` (~40 sn)** · Kurtarma
- **Kurtarma:** Sivilleri sayıyor; bugünkü neşesi her zamankinden yüksek.
-Kurtarma: Kurtarma, kıyı yolunun üstünde! Komutanım, dört kişi var. Bir de kedileri var, kediyi de alıyorum, kimse itiraz etmesin!

**4. `section:Körfez` (~72 sn)** · Ece → Kontrol → Ece
- **Ece:** Ekranda bir botun çekirdeğini görüyor; büyüklüğü onu korkutuyor.
-Ece: Komutanım, şu botun çekirdeğine bakın... Bu kadar küçük bir teknede bu kadar büyük bir çekirdek olmamalı.
- **Kontrol:** Sayıyı soruyor; her şeyi deftere geçirmek istiyor.
-Kontrol: Ne kadar büyük doktor? Defterime yazmam lazım.
- **Ece:** Kısa bir hüküm.
-Ece: İki katı. Büyüyor Kontrol.

**5. `section:İşçiler` (~118 sn)** · Kurtarma → Koca
- **Kurtarma:** İşçileri sayıyor.
-Kurtarma: Kurtarma yine iş başında! Komutanım, rıhtımda on iki işçi var. İki seferde alırım, biraz sabır!
- **Koca:** Kolluyor.
-Koca: Sen işine bak Kurtarma, iki sefer de olsa üç sefer de olsa arkandayım.

**6. `bossAppear` (fırkateyn, ~158 sn)** · Kontrol → Ece → Koca
- **Kontrol:** Fırkateyni bildiriyor.
-Kontrol: Fırkateyn göründü komutanım. Körfezin çıkışında.
- **Ece:** Bu kez çekirdeğin daha derine gömüldüğünü söylüyor.
-Ece: Bacaya nişan alın ama bu sefer daha uzun sürecek. Çekirdek büyüdükçe daha derine gömülüyor.
- **Koca:** Ece'yi rahatlatmaya çalışıyor.
-Koca: Derinse derin doktor hanım! Biz de daha çok atarız!

**7. `bossHalf`** · Koca
- **Koca:** Ece'ye takılıyor.
-Koca: Derin dediniz doktor hanım, biz de kazdık! Az kaldı komutanım!

**8. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görevin bittiğini bildiriyor.
-Kontrol: Fırkateyn battı. Balıkhane ve rıhtım temiz. Görev başarılı.
- **Koca:** Kahkaha.
-Koca: Akşam balık var dediğimi kimse unutmasın! Elinize sağlık komutanım!
- **Çaylak:** Kedi soruyor.
-Çaylak: Elinize sağlık komutanım! Kurtarma, kedi iyi mi?
- **Ece:** Sesi diğerlerinden ağır; bugün öğrendiğini sindiriyor.
-Ece: Teşekkür ederim komutanım. Kristalleri hangara getirin lütfen. Hepsini.
- **Usta:** Ece'nin sesindeki ağırlığı fark ediyor.
-Usta: Doktor, bu akşam biraz uyuyun. Kristaller sabaha kaçmaz.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:**
-Çaylak: Silah paketi! Komutanım, fabrikanın çatısını bile delip geçer!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım, gövde bayram etsin!
- `ozMilestone` · **Ece:**
-Ece: Bu kristaller... Hepsini ayrı bir kutuya koyacağım komutanım. Tartmam gerekiyor.
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Biraz geri çekilin, ben etrafı temizleyeyim.
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Devam!

## Görev sonu raporu

**Kazanma**
> *Uçak piste iniyor. Kurtarma'nın helikopterinden işçiler iniyor; en sonda bir kedi, bir işçinin kucağında.*
>
> **KONTROL:** Balıkhane temiz komutanım. On altı işçi ve bir kedi güvende.
>
> **ÇAYLAK:** *kediyi sevmeye koşuyor* Kedi de güvende!
>
> **ECE:** *kristal kutusunu iki eliyle taşıyor, kutu ağır* Komutanım, bu akşam size bir şey göstereceğim.
>
> **KOCA:** Ha ha ha! Önce balık doktor hanım! Sonra ne isterseniz!

**Kaybetme**
> *Uçak sarsılarak iniyor; kanadında yeşil bir leke var.*
>
> **ÇAYLAK:** *lekeye bakıp kaşlarını çatıyor* Bu ne? Kristal tozu mu? Hemen temizlerim komutanım.
>
> **ECE:** Dokunma kızım! Önce ben bakayım.
>
> **KONTROL:** Kurtarma ilk grubu aldı. Rıhtımdakiler hâlâ orada.
>
> **KURTARMA:** Rıhtımdakilere söz verdim! Kurtarma sözünden dönmez, yarın ilk sefer onlara!

## Ara anlatım: Terazi
> Ece akşam yemeğinden sonra Koca'dan mutfak terazisini istedi. Koca "Balığı tartacaksanız ben tarttım zaten," dedi ama teraziyi getirdi.
> Ece kristalleri tek tek tarttı. İlk haftanın kristallerini, sonra bugünküleri. Kontrol her sayıyı defterine yazdı.
> İş bitince Kontrol sayıları alt alta topladı, bir süre baktı ve defteri Ece'ye çevirdi.
> Ece sayılara bakmadı. Bugünün en büyük kristalini avucuna alıp lambanın ışığına tuttu.
> "Büyüyor," dedi. "Onardıkça büyüyor."
> Usta masanın öbür ucundan uçağın gövdesindeki küçük, sönük yeşil ışığa baktı ve çayını soğumaya bıraktı.
