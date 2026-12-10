# 1-8 Sis Adaları (`1-8-sis-adalari`)
Outline: Sisin içindeki adalar ve Öz'ün radarları. Kontrol adalardan karaya giden bir sinyal yakalar. Kontrol'ün defteri haritaya dönüşmeye başlar. Tema: Öz'ün bir merkezi var.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`.

## Harita (`data/maps/1-8.json`)
- Uzunluk 784 birim: yaklaşık **3 dakika 16 saniye**. Gökyüzü: kapalı, sis.
- Bölümler: Sis (0) → Birinci ada (~35) → Radar adası (~70) → Köy adası (~112) → Fırkateyn (~156) → Son ada (~164).
- İlk görülme: swarm_drone ~3, patrol_boat ~6, depot ~40, aa_gun ~40, bunker ~41, tank ~41, jet ~42, gunboat ~50, helicopter ~51, corvette ~66, radar ~74, **frigate ~156 (mini boss)**.
- Siviller: köy adası (~116 sn). Sabit pickup: weapon, heal.
- Görevler: %70 imha, hasarsız, tüm radarları yık, tüm sivilleri kurtar.

## Beat haritası
1. **Brifing:** Sis yüzünden ekranlar işe yaramıyor. Kontrol eski bir alışkanlığını anlatıyor: kurşun kalemle çizdiği haritalar.
2. **mapStart:** Yoklama.
3. **Birinci ada:** Usta sisi anlatıyor.
4. **Radar adası:** Kontrol radarların denize değil karaya baktığını fark ediyor. Ece: "Karaya mı?" **Menteşe.**
5. **Köy adası:** Kurtarma sisin içinde kayboluyor; Kontrol onu saat yönleriyle sivillere götürüyor. Kontrol'ün eski mesleği ilk kez işe yarıyor.
6. **Fırkateyn.**
7. **Son ada:** Son radar susuyor ama sinyal susmuyor; hâlâ doğuya gidiyor.
8. **mapClear:** Yoklama.
9. **Ara anlatım (Çizgi):** Kontrol defterinin arkasına bir harita çiziyor.

---

## Brifing
> *Hangarın kapısı açık ama dışarısı görünmüyor; sis pistin ucunu yutmuş. Kontrol masaya büyük bir kâğıt sermiş, kurşun kalemle bir şeyler çiziyor.*
>
> **KONTROL:** Komutanım, bugünkü hedef Sis Adaları. Adaların arasında Öz'ün radarları var, köy adasında da siviller. Sorun şu: sis yüzünden ekranlarım neredeyse hiçbir şey göstermiyor.
>
> **ÇAYLAK:** O zaman... nasıl yolu bulacağız?
>
> **KONTROL:** *kâğıdı komutana doğru çeviriyor; adalar, rotalar, küçük saat işaretleri* Ekranlara hiç güvenmedim zaten. Erzurum'da kar fırtınasında elektrik kesildiğinde böyle çalışırdık. Ben size yolu söyleyeceğim.
>
> **KOCA:** Ha ha ha! Kontrol, sen bu defterle gemi bile yürütürsün!
>
> **ECE:** *kâğıda eğiliyor* Radarların yerlerini de işaretlemişsiniz... Bu çizgiler nereye gidiyor?
>
> **KONTROL:** Henüz bilmiyorum doktor. Bugün öğreneceğiz.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Sisin içinde kendisinin rehber olacağını söylüyor; sakin ve kesin.
-Kontrol: Gökpençe filosu, sisin içindeyiz. Ekranlara değil sesime güvenin. Hedefimiz radarlar ve köy adasındaki siviller.
- **Koca:** Kontrol'e güvendiğini söylüyor.
-Koca: Anlaşıldı kontrol! Sen yolu söyle, biz gideriz!
- **Çaylak:** Sisten tedirgin.
-Çaylak: E-emredersiniz komutanım. Sis... sis sevmiyorum ama Kontrol abla varken korkmam.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Birinci ada` (~35 sn)** · Usta
- **Usta:** Sisi kendi uçuş yıllarından tanıyor; bir öğüt.
-Usta: Sisin içinde göz yanıltır. Kontrol ne derse onu yapın. Ben de zamanında böyle sağ kaldım.

**3. `section:Radar adası` / `firstSight:radar` (~70–74 sn)** · Kontrol → Ece → Kontrol
- **Kontrol:** Radarların yönünü fark ediyor; denize değil karaya bakıyorlar.
-Kontrol: Komutanım, radarları görüyorum. Garip... bu radarlar denize bakmıyor. Hepsi karaya dönük.
- **Ece:** Şaşırıyor.
-Ece: Karaya mı? Öz neden karaya baksın ki?
- **Kontrol:** Yönü not ediyor.
-Kontrol: Doğuya doktor. Hepsi doğuya bakıyor. Not ediyorum.

**4. `section:Köy adası` (~112–116 sn)** · Kurtarma → Kontrol → Kurtarma
- **Kurtarma:** Sisin içinde hiçbir şey göremiyor; ilk kez neşesi biraz kaçmış.
-Kurtarma: Kurtarma, köy adasının üstünde... sanırım! Komutanım, hiçbir şey göremiyorum! Kontrol, beni sivillere götür!
- **Kontrol:** Eski mesleğinin sesiyle, saat yönleriyle onu indiriyor.
-Kontrol: Kurtarma, saat 2 istikametine dön. Düz devam et... dur. Şimdi alçal. Siviller tam altında.
- **Kurtarma:** Neşesi geri geliyor.
-Kurtarma: Gördüm! Gördüm! Sekiz kişi, hepsi burada! Kontrol, sen bir harikasın!

**5. `bossAppear` (fırkateyn, ~156 sn)** · Kontrol → Çaylak
- **Kontrol:** Fırkateyni sisin içinden çıkarken bildiriyor.
-Kontrol: Fırkateyn sisten çıkıyor komutanım! Saat 12!
- **Çaylak:** Sisin içinde bacanın ışığını görüyor.
-Çaylak: Şurada! Sisin içinde yeşil bir ışık var, baca orası!

**6. `bossHalf`** · Koca
- **Koca:** Coşkuyla.
-Koca: Heyt be! Sisin içinde bile bacayı tutturdunuz komutanım!

**7. `section:Son ada` (~164 sn)** · Kontrol → Ece
- **Kontrol:** Son radar susuyor ama sinyal susmuyor.
-Kontrol: Son radar sustu. Ama... sinyal hâlâ gidiyor. Adalardan değil artık. Daha derinden. Karaya doğru.
- **Ece:** Kısa bir sessizlik.
-Ece: Bir yeri çağırıyor.

**8. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Görevi bitiriyor; aklı sinyalde.
-Kontrol: Bütün radarlar yıkıldı. Siviller güvende. Görev başarılı. ...Hangara dönün komutanım. Çizmem gereken bir şey var.
- **Koca:** Kontrol'ü övüyor.
-Koca: Bugünün kahramanı kontrol! Bu akşam ilk çay ona!
- **Çaylak:** Sisten çıkmanın rahatlığıyla.
-Çaylak: Sisten çıktık! Kontrol abla, sen olmasan kaybolurduk!
- **Usta:** Kontrol'e saygıyla.
-Usta: Kontrol, sende pilot gözü var kızım. Bunu benden duy.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:**
-Çaylak: Sisin içinde parlayan şu şey... silah paketi! Alın komutanım!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Komutanım alın, sis gövdeyi ıslatmış!
- `ozMilestone` · **Ece:**
-Ece: Kristaller burada da büyük. Kontrol, bunu da yaz lütfen.
- `lowHp` · **Kontrol** (bugün rehber o):
-Kontrol: Komutanım, gövde hasarlı. Saat 6 istikametine çekilin, orası temiz.

## Görev sonu raporu

**Kazanma**
> *Uçak sisin içinden pistin ışıklarına doğru iniyor. Kontrol daha motor susmadan masadaki kâğıdın başına geçmiş.*
>
> **KONTROL:** Sis Adaları temiz komutanım. Sekiz kişi güvende. *kâğıda bir çizgi çekiyor* Ve radarların hepsi aynı yere bakıyordu.
>
> **ECE:** *kâğıdın üstüne eğiliyor* Doğu... Anadolu'nun içi.
>
> **ÇAYLAK:** Orada ne var ki?
>
> **USTA:** *çayını yudumluyor* Bunu öğreneceğiz kızım. Ama bugün değil.

**Kaybetme**
> *Uçak sisin içinden zar zor çıkıp iniyor.*
>
> **ÇAYLAK:** Sis kanatlara su doldurmuş. Bu gece kuruturum, sabaha hazır.
>
> **KONTROL:** Köy adasındakileri alamadık. Sis yarın da sürerse yine ben götüreceğim.
>
> **KOCA:** Kontrol yolu biliyorsa biz kaybolmayız komutanım.
>
> **USTA:** Sis kalkar. Sabır.

## Ara anlatım: Çizgi
> O gece Kontrol, defterinin son sayfasını yırtmadan çevirdi ve arka kapağın içine bir harita çizdi.
> Önce kıyıyı çizdi; sonra Sahil Hattı'nı, Balıkçı Koyu'nu, Liman Ağzı'nı, fırtınayı ve sisi. Her birinin yanına küçük bir tarih yazdı.
> En son, Sis Adaları'ndan doğuya doğru ince bir çizgi çekti. Çizgi kâğıdın kenarına kadar gitti ve orada durdu, çünkü kâğıt bitmişti.
> Ece bir süre arkasında durup baktı. "Kâğıt yetmiyor," dedi.
> Kontrol başını kaldırmadı. "Yarın daha büyüğünü bulurum."
