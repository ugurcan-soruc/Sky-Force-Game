# 1-7 Balıkhane (`1-7-balikhane`)
Outline: Balık fabrikası ve rıhtım Öz'ün üssüne dönmüş; körfezin çıkışında bir fırkateyn nöbet tutuyor. Toplanan kristaller normalden büyüktür. Ece endişelenir. Tema: Öz büyüyor.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`.

## Harita (`data/maps/1-7.json`)
- Uzunluk ve süre harita dosyasına bakın (harita ajanı güncelledi). Gökyüzü: gündüz.
- Bölümler: Kıyı yolu → Balıkhane → Onarım noktası → Körfez → Rıhtım → İşçiler → Fırkateyn (boss).
- İlk görülme: swarm_drone, patrol_boat, depot, bunker, helicopter, aa_gun, tank, jet, radar, gunboat, corvette; **frigate (Fırkateyn), haritanın son boss'u**.
- Onarım noktası: hasarlı uçak için onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, zincir, yapıların %80'i.

## Beat haritası
1. **Brifing:** Ekip rahat; Fener Burnu'ndan sonraki ilk sabah. Ece ise geceyi dolabın başında geçirmiş: son haftalarda toplanan kristaller her seferinde biraz daha büyük.
2. **mapStart:** Yoklama; Damla'nın neşesi yerinde.
3. **Balıkhane:** Kontrol yapı hedeflerini işaretliyor.
4. **Onarım noktası:** Fabrikanın çatısında bir kedi var; Koca takılıyor, Damla endişeleniyor.
5. **Körfez:** Ece, ekranda patlayan bir botun çekirdeğinin ne kadar büyük olduğunu görüyor. "Büyüyor." **Menteşe.**
6. **Rıhtım (İşçiler):** Vinçler ve iskeleler Öz'ün elinde; Koca rıhtımı balıkçılara geri vermeyi üstleniyor.
7. **Fırkateyn (bossAppear):** Ece çekirdeğin bu kez daha derinde olduğunu söylüyor.
8. **bossHalf:** Koca, Ece'ye takılıyor.
9. **bossDown:** Ece çekirdeği görüyor; hepsinden büyük.
10. **mapClear:** Yoklama; Ece'nin sesi diğerlerinden ağır.
11. **Rapor:** Balıkçılardan gelen balık sandığı ve bir kedi.
12. **Ara anlatım (Terazi):** Ece kristalleri Koca'nın mutfak terazisinde tartıyor.

---

## Brifing
> *Güneşli bir sabah. Çaylak tezgâhın başında ıslık çalıyor; tezgâhın köşesinde Deniz'in bıraktığı, çocuk eliyle çizilmiş bir uçak resmi duruyor.*
>
> **KONTROL:** Komutanım, bugünkü hedef kıyı yolunun sonundaki balıkhane. Fabrikayı ve rıhtımı Öz kendine üs yapmış; körfezin çıkışında da bir fırkateyn nöbet tutuyor.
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
-Kontrol: Gökpençe filosu, hedefimiz balıkhane. Fabrikadaki Öz yapılarını yıkacak, körfezin çıkışındaki fırkateyni batıracağız. Doktor Ece kristalleri yakından görmek istiyor; çekirdekleri patlattığınızda kameralara dikkat edin.
- **Koca:** Neşeli.
-Koca: Anlaşıldı kontrol! Kameralar bende, roketler komutanımda!
- **Çaylak:** Neşeli; kekemeliği bugün yok denecek kadar az.
-Çaylak: Emredersiniz komutanım! Uçak pırıl pırıl, bugün çok iyi uçacak!
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Balıkhane`** · Kontrol → Koca
- **Kontrol:** Yapıları görev hedefi olarak işaretliyor.
-Kontrol: Balıkhanenin binaları Öz'ün elinde. Depoları ve sığınakları yıkarsak fabrikayı ondan geri almış oluruz.
- **Koca:** Üstleniyor.
-Koca: Anlaşıldı. Fabrikayı balıkçılara geri veriyoruz!

**3. `section:Onarım noktası`** · Kontrol → Koca → Çaylak
- **Kontrol:** Kıyı yolundaki onarım bölgesini bildiriyor.
-Kontrol: Kıyı yolunda onarım noktası var komutanım. Hasarlıysanız girin, gövde toparlanır.
- **Koca:** Fabrikanın çatısında bir kedi görüyor; neşeyle haber veriyor.
-Koca: Bak şuna! Fabrikanın çatısında bir kedi oturmuş, bizi seyrediyor. Bekçisi o herhalde!
- **Çaylak:** Kedi için endişeleniyor.
-Çaylak: Kedi düşmesin oradan komutanım! Çatıya dikkat edin, lütfen!

**4. `section:Körfez`** · Ece → Kontrol → Ece
- **Ece:** Ekranda bir botun çekirdeğini görüyor; büyüklüğü onu korkutuyor.
-Ece: Komutanım, şu botun çekirdeğine bakın... Bu kadar küçük bir teknede bu kadar büyük bir çekirdek olmamalı.
- **Kontrol:** Sayıyı soruyor; her şeyi deftere geçirmek istiyor.
-Kontrol: Ne kadar büyük doktor? Defterime yazmam lazım.
- **Ece:** Kısa bir hüküm.
-Ece: İki katı. Büyüyor Kontrol.

**5. `section:İşçiler`** · Kontrol → Koca
- **Kontrol:** Rıhtımdaki vinçleri ve iskeleleri görev hedefi olarak işaretliyor.
-Kontrol: Rıhtımın vinçleri ve iskeleleri Öz'ün elinde, körfezin çıkışını da onlar tutuyor. Hepsini yıkarsak rıhtım yeniden balıkçıların olur.
- **Koca:** Üstleniyor; mutfağı düşünüyor.
-Koca: Sen yolu göster Kontrol, rıhtımı da balıkçılara geri veririz. İlk balık da bizim sofraya!

**6. `bossAppear` (fırkateyn)** · Kontrol → Ece → Koca
- **Kontrol:** Fırkateyni bildiriyor.
-Kontrol: Fırkateyn göründü komutanım. Körfezin çıkışında.
- **Ece:** Bu kez çekirdeğin daha derine gömüldüğünü söylüyor.
-Ece: Bacaya nişan alın ama bu sefer daha uzun sürecek. Çekirdek büyüdükçe daha derine gömülüyor.
- **Koca:** Ece'yi rahatlatmaya çalışıyor.
-Koca: Derinse derin doktor hanım! Biz de daha çok atarız!

**7. `bossHalf` (fırkateyn)** · Koca
- **Koca:** Ece'ye takılıyor.
-Koca: Derin dediniz doktor hanım, biz de kazdık! Az kaldı komutanım!

**8. `bossDown` (fırkateyn)** · Ece → Koca
- **Ece:** Çekirdeği görüyor; sesi alçalıyor.
-Ece: Çekirdeği gördüm komutanım. Şimdiye kadar gördüklerimin en büyüğü. Kameradan çıkarmayın lütfen.
- **Koca:** Rahatlatıyor.
-Koca: Derine gömüldüğü yerden çıkardık doktor hanım! Şimdi sıra balıkta!

**9. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görevin bittiğini bildiriyor.
-Kontrol: Fırkateyn battı. Balıkhane ve rıhtım temiz, körfez yeniden açık. Görev başarılı.
- **Koca:** Kahkaha.
-Koca: Akşam balık var dediğimi kimse unutmasın! Elinize sağlık komutanım!
- **Çaylak:** Kedi soruyor.
-Çaylak: Elinize sağlık komutanım! Kontrol abla, çatıdaki kedi hâlâ orada mı?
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
> *Uçak piste iniyor. Hangarın önünde yeni bir balık sandığı duruyor; üstüne kıyıdan gelen bir not iliştirilmiş. Sandığın kenarında bir kedi oturmuş, uçağa bakıyor.*
>
> **KONTROL:** Balıkhane temiz komutanım. Rıhtım yeniden balıkçıların, körfez açık. Not da onlardan: "Akşam balık bizden."
>
> **ÇAYLAK:** *kediyi sevmeye koşuyor* Bu da çatıdaki kediye benziyor! Yürüyerek mi gelmiş?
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
> **KONTROL:** Fırkateyn körfezin çıkışında kaldı. Rıhtım hâlâ Öz'ün elinde.
>
> **KOCA:** Rıhtım bir yere kaçmıyor komutanım. Yarın ilk iş oraya, fırkateynin bacasına da.

## Ara anlatım: Terazi
> Ece akşam yemeğinden sonra Koca'dan mutfak terazisini istedi. Koca "Balığı tartacaksanız ben tarttım zaten," dedi ama teraziyi getirdi.
> Ece kristalleri tek tek tarttı. İlk haftanın kristallerini, sonra bugünküleri. Kontrol her sayıyı defterine yazdı.
> İş bitince Kontrol sayıları alt alta topladı, bir süre baktı ve defteri Ece'ye çevirdi.
> Ece sayılara bakmadı. Bugünün en büyük kristalini avucuna alıp lambanın ışığına tuttu.
> "Büyüyor," dedi. "Onardıkça büyüyor."
> Usta masanın öbür ucundan uçağın gövdesindeki küçük, sönük yeşil ışığa baktı ve çayını soğumaya bıraktı.
