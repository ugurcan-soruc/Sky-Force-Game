# 4-6 Altındere (`4-6-altindere`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-6. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-6.json`, henüz yok)
- Uzunluk 1280. Gökyüzü: sis.
- Bölümler: Maçka Yolu, Orman İçi, Kaya Manastırı, Uçurum, Yangın Şeridi, Onarım, Su Bombacısı.
- Arazi öğeleri: `river` (Altındere), dekor: kayalığa oyulmuş eski manastır (Sümela) yamaçta, yalnız dekor.
- Düşmanlar: leaf_drone, fire_plane, cable_cabin, logging_truck, excavator, tunnel_gun; **water_bomber (Su Bombacısı), son boss**.

## Beat haritası
- **Hedef (Kontrol):** Altındere vadisinden Çoruh'a giden yolu açmak; Deriner gecesi için vadinin geçidini güvenceye almak.
- **Engel:** Sis; yangın uçakları ortada yangın yokken ormanı ıslatıyor ve vadiyi kapatıyor.
- **Sonuç:** Su Bombacısı düşer, geçit açılır.
- **İz:** Koca'nın kahkahası telsizde bir an gecikir; Çaylak bunu duyar ve bir şey demez. Ece, Öz'ün yangın olmadan söndürdüğünü fark eder: makineyi işinden alıkoymuyor, işi bitse de bırakmıyor.

## Brifing
> *Sis sundurmanın içine kadar girmiş. Kontrol haritayı lambanın altına çekmiş; Altındere vadisini parmağıyla izliyor.*
>
> **KONTROL:** Komutanım, Deriner'e giden yol Altındere vadisinden geçiyor. Vadiyi yangın uçakları tutuyor: ortada yangın yok, ama ormanı durmadan ıslatıyorlar. Görev gereği vadideki yangın uçaklarının hepsini indireceğiz; büyüklerine hasarsız yaklaşmamız gerekiyor.
>
> **ECE:** Yangın uçakları yangını söndürmek için yapılmış. Öz onları uçurmaya devam ediyor, çünkü durmaları arıza. Yangın olmasa da su döküyorlar.
>
> **ÇAYLAK:** *gözlerini ovuşturuyor* Yani bütün gün boşuna su mu taşıyorlar? Yazık ya... Hem onlara hem ormana.
>
> **KOCA:** *esneyerek* Yazık olan bizim uykumuz çaylak! Haydi, sisi delip geçelim komutanım!
>
> **USTA:** Vadinin sisi öğlen bile kalkmaz çocuklar. Kayalığa yakın uçmayın; manastırın duvarı sisin içinde birden çıkar. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Koca → Çaylak → Usta
-Kontrol: Maçka yolundayız komutanım. Görüş elli metre. Saat yönleriyle vereceğim.
-Koca: Hazırız komutanım!
-Çaylak: Hazırız... Kameraların lensini sildim, yine buğulandı.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Orman İçi`** · Kontrol → Çaylak
-Kontrol: Orman içindeyiz komutanım. Ağaçların üstü sırılsıklam; yangın uçakları buradan geçmiş.
-Çaylak: Dalların ucundan su damlıyor komutanım, kamera bunu yağmur sanıyor!

**3. `section:Kaya Manastırı`** · Ece → Kontrol
-Ece: Saat 3 istikametinde, kayalığın içinde eski bir manastır var. Öz ona dokunmamış: taşta ağa bağlanacak bir şey yok.
-Kontrol: Manastırın önündeki yamaçta tünel topları var komutanım. Yamaca ateş ederken kayalığa değmeyin.

**4. `section:Uçurum`** · Koca → Çaylak
-Koca: Uçurumun kenarındayız! Aşağısı sis dolu, dibini görmek mümkün değil!
-Çaylak: Sensör yüz yirmi metre diyor! Ama ben bakmıyorum, bakarsam başım döner...

**5. `section:Yangın Şeridi`** · Kontrol → Ece
-Kontrol: Yangın şeridindeyiz komutanım. Yangın uçakları burayı tek bir koridor gibi kullanıyor; sırayla geçip su bırakıyorlar.
-Ece: Ormanın bu kısmı çürümeye başlamış. Hiç kurumuyor. Öz söndürmeyi bırakamıyor, orman da nefes alamıyor.

**6. `section:Onarım`** · Usta
-Usta: İnin, kanadı silin çocuklar. Sisin arkasında büyük bir motor sesi var; dört motorlu.

**7. `bossAppear` (su bombacısı)** · Kontrol → Çaylak → Koca
-Kontrol: Su Bombacısı uçurumun üstünden geliyor komutanım! Zonguldak'takinden büyük, perdeleri daha geniş. Hasarsız yaklaşmamız gerekiyor!
-Çaylak: Perde uçurumdan aşağı şelale gibi akıyor komutanım! İçinden geçmeyin, kenarından!
-Koca: Motorlarından başlıyoruz! Bu kez tek damla değmeyecek!

**8. `bossHalf` (su bombacısı)** · Ece → Kontrol
-Ece: Motorları gitti, tank açıkta. Alçalıyor; uçurumun kenarına çok yaklaşıyor.
-Kontrol: Perdeler sıklaştı komutanım. Aralık daraldı; acele etmeyin, kenarı bekleyin.

**9. `bossDown` (su bombacısı)** · Kontrol → Koca → Çaylak
-Kontrol: Su Bombacısı düştü komutanım. Uçurumun dibindeki dereye indi.
-Koca: *bir nefes gecikiyor* ...Ha. Ha ha ha ha! Vadiyi temizledik komutanım!
-Çaylak: *bir şey söyleyecekmiş gibi nefes alıyor, sonra vazgeçiyor* Tebrikler komutanım. Tebrikler Koca abi.

**10. `mapClear`: Kapanış** · Kontrol → Ece → Usta
-Kontrol: Altındere temiz komutanım. Yangın şeridi sustu; vadinin yolu Çoruh'a açık.
-Ece: Ormanın üstündeki su birkaç günde çekilir. Ağaçlar kendi başlarına toparlanır.
-Usta: Eyvallah çocuklar. Bugün çay demlenince herkes otursun.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde ağırlaştı, su almış gibi! Biraz geri, toparlanalım!
- `chainHigh`
-Çaylak: Zincir sisin içinde bile kopmuyor komutanım! He he...
- `abilityFirst`
-Çaylak: Özel yetenek! Sis bir anlığına aydınlandı komutanım, ağaçların gölgesi bile göründü!

## Görev sonu raporu

**Kazanma**
> *Sundurmada Usta'nın demlediği çay. Herkes oturuyor; Koca sandalyesinde gözlerini kapatmış, bardağını iki eliyle tutuyor.*
>
> **KONTROL:** Vadi açıldı komutanım. Deriner'e giden yol artık bizim. Bir sonraki durak Uzungöl: köylüler göl kıyısında mahsur, ve oradan Çoruh'a iniyoruz.
>
> **ECE:** Yangın uçaklarının depoları bomboştu. Su bitmiş, ama yine de kalkıp boş depoyla uçuyorlarmış.
>
> **ÇAYLAK:** *Koca'nın bardağını elinden alıp masaya bırakıyor; Koca uyanmıyor* Koca abi uyudu. Kimse ses etmesin.

**Kaybetme**
> *Sis sundurmanın içinde. Kimse konuşmuyor; Koca ayağa kalkıp ocağı yakıyor.*
>
> **KONTROL:** Su Bombacısı geçidi tutuyor komutanım. Önce motorlar; motorsuz kalınca perdeleri seyrekleşiyor.
>
> **USTA:** Sis kalkmaz, biz de kalkmayız sanmasın. Bir daha çocuklar.
