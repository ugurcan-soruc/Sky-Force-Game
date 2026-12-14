# 1-8 Sis Adaları (`1-8-sis-adalari`)
Outline: Sisin içindeki adalar ve Öz'ün radarları. Kontrol adalardan karaya giden bir sinyal yakalar. Sisin ucunda bir bombardıman uçağı bekliyor. Kontrol'ün defteri haritaya dönüşmeye başlar. Tema: Öz'ün bir merkezi var.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı kontrol edecek.** Tümü `[new]`.

## Harita (`data/maps/1-8.json`)
- Uzunluk ve süre harita dosyasına bakın (harita ajanı güncelledi). Gökyüzü: kapalı, sis.
- Bölümler: Sis → Birinci ada → Radar adası → Köy adası → Son ada → Bombardıman uçağı (boss).
- İlk görülme: swarm_drone, patrol_boat, depot, aa_gun, bunker, tank, jet, gunboat, helicopter, corvette, radar; **bomber (Bombardıman uçağı), haritanın son boss'u**.
- Köy adası: hasarlı uçak için onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, tüm radarları yık, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Sis yüzünden ekranlar işe yaramıyor. Kontrol eski bir alışkanlığını anlatıyor: kurşun kalemle çizdiği haritalar.
2. **mapStart:** Yoklama.
3. **Birinci ada:** Usta sisi anlatıyor.
4. **Radar adası:** Kontrol radarların denize değil karaya baktığını fark ediyor. Ece: "Karaya mı?" **Menteşe.**
5. **Köy adası:** Ekranlar kör; Kontrol komutanı saat yönleriyle adanın üstüne ve onarım noktasına indiriyor. Kontrol'ün eski mesleği ilk kez işe yarıyor.
6. **Son ada:** Son radar susuyor ama sinyal susmuyor; hâlâ doğuya gidiyor.
7. **Bombardıman uçağı (bossAppear, bossHalf, bossDown):** Sisin içinden bir uğultu; Kontrol saat yönüyle bildiriyor, Çaylak motorların yeşil ışığını görüyor. Düşerken uçak doğuya dönmeye çalışıyor.
8. **mapClear:** Yoklama.
9. **Ara anlatım (Çizgi):** Kontrol defterinin arkasına bir harita çiziyor.

---

## Brifing
> *Hangarın kapısı açık ama dışarısı görünmüyor; sis pistin ucunu yutmuş. Kontrol masaya büyük bir kâğıt sermiş, kurşun kalemle bir şeyler çiziyor.*
>
> **KONTROL:** Komutanım, bugünkü hedef Sis Adaları. Adaların arasında Öz'ün radarları var, sisin ucunda da gözcülerin uğultusunu duyduğu ağır bir bombardıman uçağı. Sorun şu: sis yüzünden ekranlarım neredeyse hiçbir şey göstermiyor.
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
-Kontrol: Gökpençe filosu, sisin içindeyiz. Ekranlara değil sesime güvenin. Hedefimiz radarlar ve sisin ucundaki bombardıman uçağı.
- **Koca:** Kontrol'e güvendiğini söylüyor.
-Koca: Anlaşıldı kontrol! Sen yolu söyle, biz gideriz!
- **Çaylak:** Sisten tedirgin.
-Çaylak: E-emredersiniz komutanım. Sis... sis sevmiyorum ama Kontrol abla varken korkmam.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Birinci ada`** · Usta
- **Usta:** Sisi kendi uçuş yıllarından tanıyor; bir öğüt.
-Usta: Sisin içinde göz yanıltır. Kontrol ne derse onu yapın. Ben de zamanında böyle sağ kaldım.

**3. `section:Radar adası` / `firstSight:radar`** · Kontrol → Ece → Kontrol
- **Kontrol:** Radarların yönünü fark ediyor; denize değil karaya bakıyorlar.
-Kontrol: Komutanım, radarları görüyorum. Garip... bu radarlar denize bakmıyor. Hepsi karaya dönük.
- **Ece:** Şaşırıyor.
-Ece: Karaya mı? Öz neden karaya baksın ki?
- **Kontrol:** Yönü not ediyor.
-Kontrol: Doğuya doktor. Hepsi doğuya bakıyor. Not ediyorum.

**4. `section:Köy adası`** · Kontrol → Koca → Kontrol
- **Kontrol:** Sisin içinde ekranlar kör; eski mesleğinin sesiyle, saat yönleriyle komutanı adanın üstüne ve onarım noktasına indiriyor.
-Kontrol: Komutanım, köy adasının üstündesiniz. Ekranlarım kör ama yolu biliyorum. Saat 2 istikametine dönün. Düz devam... dur. Şimdi alçalın. Onarım noktası tam altınızda, hasarlıysanız girin.
- **Koca:** Hayranlıkla.
-Koca: Ha ha! Ben hiçbir şey görmüyorum ama Kontrol görüyor! Kontrol, sen bir harikasın!
- **Kontrol:** Sakin ve kesin; komutanı uyarıyor.
-Kontrol: Bana değil adaya bakın komutanım. Saat 3'te bir batarya var, sis onu saklıyor.

**5. `section:Son ada`** · Kontrol → Ece
- **Kontrol:** Son radar susuyor ama sinyal susmuyor.
-Kontrol: Son radar sustu. Ama... sinyal hâlâ gidiyor. Adalardan değil artık. Daha derinden. Karaya doğru.
- **Ece:** Kısa bir sessizlik.
-Ece: Bir yeri çağırıyor.

**6. `bossAppear` (bombardıman uçağı)** · Kontrol → Çaylak
- **Kontrol:** Bombardıman uçağını sisin içinden çıkarken bildiriyor.
-Kontrol: Sensörlere sisin içinden bir uğultu geliyor komutanım... Bombardıman uçağı! Saat 12, alçalıyor!
- **Çaylak:** Sisin içinde motorların ışığını görüyor.
-Çaylak: Ekranda şurada! Sisin içinde kanatların altında yeşil ışıklar var, motorlar orası!

**7. `bossHalf` (bombardıman uçağı)** · Koca
- **Koca:** Coşkuyla.
-Koca: Heyt be! Sisin içinde bile motorları tutturdunuz komutanım!

**8. `bossDown` (bombardıman uçağı)** · Kontrol → Ece
- **Kontrol:** Uçağın düştüğünü bildiriyor.
-Kontrol: Bombardıman uçağı sisin içinde düştü komutanım. Saat 12'de artık hiçbir şey yok.
- **Ece:** Düşerken yönünü fark etmiş.
-Ece: Düşerken doğuya dönmeye çalıştı Kontrol. Bunu da yaz lütfen.

**9. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Görevi bitiriyor; aklı sinyalde.
-Kontrol: Bombardıman uçağı düştü, bütün radarlar yıkıldı, adalar temiz. Görev başarılı. ...Hangara dönün komutanım. Çizmem gereken bir şey var.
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
> **KONTROL:** Sis Adaları temiz komutanım. Bombardıman uçağı düştü. *kâğıda bir çizgi çekiyor* Ve radarların hepsi aynı yere bakıyordu.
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
> **KONTROL:** Bombardıman uçağı sisin içinde kayboldu, adalardaki radarlar da ayakta. Sis yarın da sürerse yine ben yol göstereceğim.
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
