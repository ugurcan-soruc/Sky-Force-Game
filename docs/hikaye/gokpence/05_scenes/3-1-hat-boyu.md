# 3-1 Hat Boyu (`3-1-hat-boyu`)
Outline: `03_outline.md` › `b3-bozkir` › 3-1. Harita/düşman: `docs/BOLUM3_TASARIM.md`.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayı bekliyor (2026-12-17).** fiction-scene ve humanizer geçişinden geçti (2026-12-17). Yeni düşman adları `docs/hikaye/DUSMAN_ONERILERI.md` onayına bağlı.

## Harita (`data/maps/3-1.json`, henüz yok)
- Uzunluk 940. Gökyüzü: sabah.
- Bölümler: Ankara Çıkışı → Hat Koridoru → Direk Ormanı → Köy Yolu → Trafo → Onarım → Yük Helikopteri (boss).
- Düşmanlar: spark_drone, old_fighter, pylon, apc, transformer; **heavy_lifter (Yük helikopteri), son boss**.
- Onarım bölgesi boss'tan önce. Görevler: imha %100, hasarsız, tüm hat direklerini yık; yapıların çoğunu yık.

## Beat haritası
1. **Ara anlatım (öncesi): Bozkıra iniş.** Kamyonlar ovaya iner; terk edilmiş tarım havaalanı, ilaçlama uçaklarının paslı hangarı. Sandıklar açılır.
2. **Brifing:** Kontrol yeni haritayı açar; çizgi bir elektrik hattının üstünden geçer. Usta: "Bu ovada uçtum."
3. **mapStart:** Yoklama; bozkırda ilk uçuş.
4. **Hat Koridoru / Direk Ormanı:** Direkler arasında sarı ark; Çaylak hattın sesini duyar.
5. **Köy Yolu:** İlk zırhlılar.
6. **Trafo:** Trafo yıkılınca direkler susar; Kontrol not alır.
7. **Onarım.**
8. **Yük helikopteri (bossAppear, bossHalf, bossDown):** Askısında kablo makarası.
9. **mapClear / Rapor.**
10. **Ara anlatım (sonrası):** Hangarın önünde ilk akşam; Usta ova üstündeki gökyüzüne uzun bakar.

---

## Ara anlatım (öncesi): Bozkıra iniş
> Kamyonlar ovaya üçüncü gün indi. Yol düzleştikçe ağaçlar seyreldi; sonunda yalnız yol kenarındaki kavaklarla onların üstünden geçen elektrik telleri kaldı.
> Kontrol'ün bulduğu yer Ankara'nın güneyinde, terk edilmiş bir tarım havaalanıydı: toprak bir pist ve oluklu sacdan tek bir hangar. Kapıyı Koca omzuyla itti. İçeride üç eski ilaçlama uçağı duruyordu. Lastikleri inmiş, kanatlarının üstüne güvercinler yuva yapmıştı.
> Çaylak birinin pervanesini parmağıyla çevirdi. Pervane gıcırdayarak yarım tur döndü. "Bunlar uyanmamış," dedi. Sesinde biraz hayal kırıklığı vardı.
> "Onlarda veri bağı yok," dedi Usta. Hangarın kapısında durmuş, ovanın üstündeki gökyüzüne bakıyordu. Ne demek istediğini kimse sormadı; Koca sandıkları indirmeye, Kontrol masayı kurmaya gitti.

## Brifing
> *Hangarın sac duvarlarında rüzgâr ıslık çalıyor. Kontrol yeni haritayı iki sandığın üstüne yaymış; kıyıdan gelen çizginin devamını kurşun kalemle çekiyor. Kalem bir elektrik hattının üstüne oturuyor.*
>
> **KONTROL:** Gökpençe filosunun değerli askerleri, burası Bozkır. Öz kratere doğru elektrik hatlarını izleyerek ilerliyor; direkleri sarmış, direklerin arasında ark atıyor. Bugün Ankara çıkışındaki hat koridorunu temizliyoruz.
>
> **KOCA:** Hattı kesip gidelim komutanım! Ha ha! Kablo dediğin nedir ki?
>
> **KONTROL:** Kesmeden önce bakmamız lazım Koca. *kalemin ucunu haritadaki küçük bir kareye koyuyor* Trafolar yıkılınca çevresindeki direklerin bir süre sustuğunu düşünüyorum. Bunu bugün doğrulamak istiyorum.
>
> **ECE:** Öz enerjiye ihtiyaç duyuyorsa bunu kıyıda hiç görmedik. Orada gemileri suyun içinden besliyordu.
>
> **ÇAYLAK:** *pencereden tellere bakıyor* Uğulduyorlar... Tel normalde böyle uğuldamaz, değil mi? Değil.
>
> **USTA:** *demliği ocaktan alıyor* Ben bu ovada uçtum çocuklar. Rüzgârı soldan eser, öğleden sonra sertleşir. Ona göre.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Yeni bölgenin ilk görevi; ovada saklanacak yer olmadığını söylüyor.
-Kontrol: Gökpençe filosunun değerli askerleri. Denizi geride bıraktık; bugün Bozkır'daki ilk görevimiz. Ova ufka kadar düz. Saklanacak yer yok, ne onlar için ne bizim için.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Ovada da olsa evelallah!
- **Çaylak:** Altında su olmamasına takılıyor.
-Çaylak: E-e-emredersiniz! Deniz yok... Düşersem altımda su da yok... Neyse, düşmeyeceğiz zaten!
- **Ece:** Merak.
-Ece: Hazırım komutanım. Hatların nereye gittiğini görmek istiyorum.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Hat Koridoru`** · Kontrol → Çaylak
- **Kontrol:** Direk çiftlerini ve arkı tanıtıyor.
-Kontrol: Komutanım, saat 12 istikametinden hat koridoruna giriyoruz. Direkler ikişer ikişer duruyor, aralarında ark var. Arkın çizgisine girmeyin.
- **Çaylak:** Devre mantığı.
-Çaylak: Direklerden birini yıkarsak ark da söner komutanım! Devre kopar çünkü... Yani ben öyle düşünüyorum!

**3. `section:Direk Ormanı`** · Koca → Kontrol
- **Koca:** Hedefi üstleniyor.
-Koca: Burası direk ormanı olmuş komutanım! Sırayla gidelim, hiçbirini ayakta bırakmayalım!
- **Kontrol:** Görevi hatırlatıyor.
-Kontrol: Görev listemizde de öyle yazıyor Koca. Hepsi.

**4. `section:Köy Yolu`** · Kontrol → Koca
- **Kontrol:** Zırhlı kolu bildiriyor.
-Kontrol: Köy yolunda zırhlı araçlar komutanım. Ovanın ortasından kratere doğru iniyorlar.
- **Koca:** Taktik.
-Koca: Öndekini durdurun komutanım, arkası kendiliğinden yığılır! Sekiz tekerlek, küçük top; korkulacak bir şey yok!

**5. `section:Trafo`** · Kontrol → Ece
- **Kontrol:** Trafonun yerini veriyor; gözlem yapacak.
-Kontrol: Trafo saat 12'de komutanım. Yıkıldığında çevresindeki direkleri izleyeceğim.
- **Ece:** Kamera isteği.
-Ece: Komutanım, trafo düşünce damarların rengi de soluyor mu? Kameraya alabilirseniz akşam bakarım.

**6. `section:Onarım`** · Usta
- **Usta:** Güneşin yorgunluğu.
-Usta: Konun çocuklar. Bozkırın güneşi insanı farkında olmadan yorar.

**7. `bossAppear` (yük helikopteri)** · Kontrol → Çaylak → Koca
- **Kontrol:** Boss'u ve makarayı bildiriyor.
-Kontrol: Saat 12 istikametinde ikiz rotorlu ağır helikopter komutanım. Askısında bir kablo makarası var. Hattı uzatan bu.
- **Çaylak:** Zayıf noktayı görüyor.
-Çaylak: Makara düşerse kablo da gider! Bağlantısı ince görünüyor komutanım, kopar o!
- **Koca:** Sırayı koyuyor.
-Koca: Duydunuz komutanım! Önce makara, sonra rotorlar!

**8. `bossHalf` (yük helikopteri)** · Kontrol → Usta
- **Kontrol:** Askıdan zırhlı bıraktığını görüyor.
-Kontrol: Helikopter yarı hasarlı komutanım. Askıdan bir şey bırakıyor... Zırhlı araç!
- **Usta:** Sakinlik.
-Usta: Telaş yok çocuklar. Ağır makine yavaş döner.

**9. `bossDown` (yük helikopteri)** · Kontrol → Koca
- **Kontrol:** Düştü.
-Kontrol: Yük helikopteri düştü komutanım. Makara toprağa gömüldü.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Bozkıra hoş geldik! Zafer sizin komutanım!

**10. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görev başarılı; trafo gözlemi doğrulandı.
-Kontrol: Görünürde düşman birliği yok. Koridordaki direkler yıkıldı, görev başarılı. Bir not daha: trafo düşünce yakın direkler gerçekten sustu. Defterime yazdım.
- **Koca:** Çaylak'a.
-Koca: Gördün mü çaylak? Denizsiz de uçuluyormuş!
- **Çaylak:** Şaşkın bir itiraf.
-Çaylak: Altımda su yokken daha az korktum Koca abi, ilginç... Hepsi tellere bakıyordu da ondan galiba, bize değil!
- **Ece:** Yeni bilgi.
-Ece: Öz enerjinin peşinde komutanım. Kıyıda bunu bilmiyorduk.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `firstSight:spark_drone` · **Çaylak:**
-Çaylak: Komutanım, bu dronların kolları arasında kıvılcım var! Tellerden şarj oluyorlar herhalde!
- `firstSight:old_fighter` · **Kontrol → Usta:**
-Kontrol: Saat 2 istikametinde jet. Eski tip, ikiz motorlu.
-Usta: Eskiler ağır döner. Dönüşte yakalayın.
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor! Ovada saklanacak yer yok, onarım noktasına kadar dayanın!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Bozkırın ilk tozu bu!

## Görev sonu raporu

**Kazanma**
> *Uçak toprak piste toz kaldırarak iniyor. Kontrol haritadaki hattın üstüne küçük bir çarpı koyuyor; çizgi çarpının ötesinde devam ediyor.*
>
> **KONTROL:** Koridor temiz komutanım. Hat kratere kadar uzanıyor; bugün yalnızca başını kestik.
>
> **ÇAYLAK:** *makaradan kopan bir kablo parçasını masaya koyuyor* Komutanım, bunun içinde bakır yok... Damar var! Öz kendi kablosunu örüyor!
>
> **USTA:** Şükür.

**Kaybetme**
> *Uçak dumanla iniyor. Tellerin uğultusu hangarın içinden bile duyuluyor.*
>
> **KONTROL:** Hat ayakta komutanım. Yarın yeniden deneriz.
>
> **USTA:** Bozkır ilk gün kimseye kolay gelmez çocuklar. Yarın yine.

## Ara anlatım (sonrası): Pistin ucu
> Akşamüstü Usta toprak pistin üstünde yürüdü. Adımlarını sayıyordu. Çaylak bir süre arkasından baktı, sonra peşinden gitti.
> Pistin ucunda Usta durdu ve ovanın içindeki bir tarlayı gösterdi. Tarlanın ortasında, damarları akşam ışığında sararan bir direk vardı.
> "Bir tatbikatta motorum durmuştu," dedi. "Şu tarlaya indim. Tarlanın sahibi traktörüyle geldi, bana bir tas ayran verdi, uçağın kanadına oturup içtim. O zaman orada direk yoktu."
> "Bir daha uçar mısınız Usta?" diye sordu Çaylak.
> Usta güldü. "Gözlerim artık şu direği bile iki görüyor çaylak." Sonra hangara döndü. Çaylak gülmedi.
