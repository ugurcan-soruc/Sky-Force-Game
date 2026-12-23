# 4-10 Deriner (`4-10-deriner`)
Outline: `03_outline.md` › `b4-orman-dag` › 4-10. Harita/düşman: `docs/BOLUM4_TASARIM.md`.
Durum: **Tam metin taslağı yazıldı (2026-12-18), kullanıcı onayı bekliyor.** Harita henüz yok.

## Harita (`data/maps/4-10.json`, henüz yok)
- Uzunluk 1400. Gökyüzü: şafak.
- Bölümler: Baraj Yolu, Göl Kuyruğu, Savak Önü, Santral Sahası, Gövde, Onarım, Baraj Bekçisi.
- Düşman üssü: Deriner santral sahası (Santral Sahası bölümü).
- Arazi öğeleri: geniş `river` kesiti (baraj gölü), baraj gövdesi (boss'un kendisi).
- Düşmanlar: leaf_drone, fire_plane, cable_cabin, logging_truck, excavator, tunnel_gun, turbine_house; **dam_keeper (Baraj Bekçisi), bölge finali**.

## Beat haritası
- **Hedef (ekip):** Deriner'in dört savak kapağını ve santralini susturmak; Ece son şalteri indirecek.
- **Engel:** Baraj Öz'ün bölgedeki en güçlü kalesi; savak kapakları su topu gibi atıyor, saha tam savunmada. Ekip çok yorgun.
- **Sonuç (doruk):** Baraj Bekçisi düşer, Ece şalteri indirir. Bölgedeki makineler bu kez yeniden kalkmaz; ormanda yeşil gözler birer birer söner.
- **Çözülüş:** Kontrol'ün ekranında yeşil çizgiler topluca batıya, şehre doğru çekilir. Ekip sofraya oturmadan uyur.

## Brifing
> *Şafaktan önce, alacakaranlık. Sundurmada kimse konuşmuyor. Masada Kontrol'ün haritası; Çoruh'un üstündeki dairelerin hepsinin üstü çizilmiş, biri hariç.*
>
> **KONTROL:** Gökpençe filosunun değerli askerleri. Bu sabah Deriner. Zincirin başı, Öz'ün bu bölgedeki bütün enerjisinin kaynağı. Barajın dört savak kapağını ve gövdenin dibindeki santrali susturacağız. Son şalteri Ece indirecek.
>
> **ECE:** Santral durduğunda bu bölgede Öz'ü besleyecek tek bir türbin kalmayacak. Bu sefer yeniden kalkamazlar.
>
> **KURTARMA:** Kurtarma doktoru son kez taşıyor! Komutanım, depo full, moral full!
>
> **KOCA:** *ayağa kalkıyor, ama elini masaya dayayarak* Son bir kez daha komutanım. Ondan sonra bir hafta uyuyacağım, haberiniz olsun.
>
> **ÇAYLAK:** Ben de hazırım komutanım. *çantasının fermuarını kapatıyor* Hepimiz.
>
> **USTA:** Baraj gölünün üstünde sabah rüzgârı olmaz çocuklar, su ayna gibidir. Gövdenin önünde hava döner. Kanadınız kırılmasın.

## Telsiz

**1. `mapStart`: Yoklama** · Kontrol → Koca → Çaylak → Usta
-Kontrol: Baraj yolundayız komutanım. Sensörler önümüzde bölgenin en yoğun savunmasını gösteriyor.
-Koca: Hazırız komutanım! Son durak!
-Çaylak: Hazırız!
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Göl Kuyruğu`** · Kontrol → Ece
-Kontrol: Göl kuyruğundayız komutanım. Gölün yüzünde yeşil bir parıltı var; enerji suyun altından gövdeye akıyor.
-Ece: Parça elimde yanıyor neredeyse. Burası kaynak.

**3. `section:Savak Önü`** · Kontrol → Koca
-Kontrol: Savak önündeyiz komutanım. Dört kapaktan su fışkırıyor; gövdenin önünde ekskavatörler ve tünel topları.
-Koca: Kapakların önünü temizliyoruz! Su bize vız gelir!

**4. `section:Santral Sahası`** · Kontrol → Kurtarma
-Kontrol: Santral sahası komutanım. Burası Öz'ün üssü; türbin binaları gövdenin dibinde sıra sıra.
-Kurtarma: Kurtarma sahanın kenarında tur atıyor, doktor arka koltukta kemerini bağladı! Saha temizlenince iniyoruz!

**5. `section:Gövde`** · Çaylak → Usta
-Çaylak: Gövde... kocaman komutanım. Kamera sığdıramıyor. Beton duvar gökyüzüne kadar çıkıyor sanki!
-Usta: Ne kadar büyük olursa olsun, kapakları dört tane çocuklar. Sayın.

**6. `section:Onarım`** · Usta
-Usta: Son kez inin çocuklar. Gövdeyi tam toparlayın. *biraz duruyor* Buraya kadar geldiniz.

**7. `bossAppear` (baraj bekçisi)** · Kontrol → Ece → Koca → Çaylak
-Kontrol: Baraj Bekçisi uyandı komutanım! Gövdenin dört savak kapağı su topu gibi ateş ediyor, ortadaki santral binası çekirdek!
-Ece: Önce kapaklar. Dördü de susunca santralin önü açılır; ben ancak o zaman inebilirim.
-Koca: Bir, iki, üç, dört! Sayarak gidiyoruz komutanım!
-Çaylak: Kapaklar sırayla açılıyor komutanım! Açılandan uzak durun, kapananı vurun!

**8. `bossHalf` (baraj bekçisi)** · Kontrol → Koca
-Kontrol: Kapakların ikisi sustu komutanım. Kalan ikisi daha sık atıyor; santral de ışın açtı!
-Koca: Az kaldı! İki kapak daha, sonra santral!

**9. `bossDown` (baraj bekçisi)** · Kontrol → Kurtarma → Ece
-Kontrol: Baraj Bekçisi sustu komutanım! Dört kapak kapalı, santralin önü açık!
-Kurtarma: Kurtarma iniyor! Doktor kapıda!
-Ece: İçerideyim. Şalter... *metal bir tıkırtı* indi.

**10. `mapClear`: Kapanış** · Kontrol → Çaylak → Koca → Usta
-Kontrol: Komutanım... Türbinler durdu. Ekranıma bakıyorum: ormanda yeşil gözler sönüyor. Bir... bir daha... Hepsi. *uzun bir sessizlik* Bir dakika oldu, geri gelmediler. İki dakika. Geri gelmiyorlar.
-Çaylak: Dört dakikayı geçti mi Kontrol abi? Geçti mi?
-Kontrol: Geçti Çaylak. Beşi de geçti.
-Koca: *bir an sessizlik, sonra kocaman* HA HA HA HA HA! Orman bizim komutanım!
-Usta: Şükür. Eyvallah çocuklar.

**Koşullu anlar**
- `lowHp`
-Koca: Komutanım gövde son demlerinde! Geri çekilin; buraya kadar geldik, burada bırakmayız!
- `chainHigh`
-Koca: Zincir baraj gibi büyüdü komutanım! Dolup taşıyor!
- `abilityFirst`
-Ece: Özel yetenek. Kapakların önündeki savunma bir anda dağıldı.

## Görev sonu raporu

**Kazanma**
> *Sabah. Sundurmanın önünde kamyonlar, içeride yer istasyonunun ekranları. Kontrol ekranda bölgenin haritasını büyütmüş: bütün Karadeniz kararmış, yalnız en batıda, ufukta yeşil çizgiler toplanıyor.*
>
> **KONTROL:** Komutanım, Orman-Dağ'da Öz'ün tek bir makinesi bile çalışmıyor. Ama bakın: bütün yeşil çizgiler batıya, şehre doğru çekiliyor. Öz bu bölgeyi ağır bir arıza saydı ve ağını toplayıp en yoğun olduğu yere götürüyor.
>
> **ECE:** Bundan sonrası daha zor olacak komutanım. Öz artık her şeyini bir yerde topluyor.
>
> **KOCA:** Daha zor olsun. *esniyor* Ama önce... önce bir uyku.

**Kaybetme**
> *Gövdenin önünde su köpürüyor. Ekip sundurmada, kimse oturmamış.*
>
> **KONTROL:** Kapaklar hâlâ açık komutanım. Açılan kapaktan uzak durup kapananı vurursak dördü de sırayla susar.
>
> **USTA:** Buraya kadar geldiniz çocuklar. Bir daha.

## Bölge 4 kapanışı
> O öğleden sonra sundurmada sofra kurulmadı. Kontrol defterinin son sayfasına tek bir satır yazdı: "Orman-Dağ temiz. Öz şehre çekiliyor." Sonra defteri kendi eliyle kapattı, gözlüğünü kapağın üstüne koydu, başını sundurmanın direğine yasladı. Ece sandalyesinde, parça avucunda uyudu; Kurtarma helikopterin açık kapısında, pilot koltuğunda.
> Koca bir süre ayakta kaldı. Kamyondan battaniyeleri indirdi, birini Kontrol'ün omzuna, birini Ece'nin dizine, birini Kurtarma'nın üstüne örttü. Çaylak'ın yanına geldiğinde onun çantasının açık kaldığını gördü: içinde pamuktan küçük bir yatak vardı, boş.
> Koca çantanın fermuarını yavaşça kapattı, son battaniyeyi Çaylak'ın üstüne örttü ve yanındaki sandalyeye oturdu. Uyanık kalan yalnız Usta'ydı. Kendi ceketini çıkarıp Koca'nın omzuna bıraktı, sonra sundurmanın ucuna yürüdü. Batıda, ufkun üstünde, yeşil bir bulut yavaş yavaş toplanıyordu.
