# 2-5 Kızıl Ufuk (`2-5-kizil-ufuk`)
Outline (`b2-takimada`, ilk yarının doruğu): Kanal açılınca Öz güneybatıya giden yolu havadan kapatır. Bir adadaki eski hava üssünden bombardıman uçakları kalkar. Alacakaranlıkta üs ve radar adası susturulur, önce bombardıman uçağı, sonra amiral bombardıman uçağı düşürülür. Usta alacakaranlıkta uçmanın ne demek olduğunu anlatır. Ece, 2-4'teki sessizliğinden sonra istasyona geri döner. Kapanışta Kontrol, adanın tepesinden gece torpidobotların bir şey bıraktığını görür (2-6'nın açılışı). Tema: kaçtığın şey seni kraterde bekler.
Durum: **Claude yazdı, kullanıcının üslubuyla; kullanıcı onayladı (2026-12-16), oynarken gerekirse değiştirecek.** fiction-scene ve humanizer geçişinden geçti (2026-12-16).

## Harita (`data/maps/2-5.json`)
- Uzunluk 800. Gökyüzü: akşam.
- Bölümler: Alacakaranlık → Hava Filosu → Hava Üssü Adası → Kızıl Gökyüzü → Radar Adası → Onarım Adası → Bombardıman → Nefes → Amiral Gemisi (final boss).
- Düşmanlar: dart_drone, torpedo_boat, interceptor, tiltrotor, sam_site, bunker, radar, submarine, corvette; **bomber (Bombardıman uçağı, ara boss)**, **bomber_heavy (Amiral bombardıman uçağı, final boss)**.
- İki onarım bölgesi. Sabit pickup: weapon, heal.
- Görevler: imha oranı, hasarsız, bütün radarları yık, yapıların çoğunu yık.

## Beat haritası
1. **Brifing:** Hava üssü ve bombardıman uçakları. Ece masaya geliyor; ölçümleri kendisi okuyor. Usta alacakaranlıkla ilgili bir şey söylüyor.
2. **mapStart:** Yoklama; Ece'nin sesi geri gelmiş.
3. **Hava Filosu / Hava Üssü Adası:** Jetler, rotorlular, üs mevzileri.
4. **Kızıl Gökyüzü:** Usta alacakaranlıkta uçmayı anlatıyor. **Menteşe 1:** ekip Usta'yı ilk kez pilot olarak dinliyor.
5. **Radar Adası / Onarım Adası.**
6. **Bombardıman (bossAppear, bossDown):** Ara boss.
7. **Nefes:** Ece, Kontrol'e ölçümü okuyor; dünkü özrü.
8. **Amiral Gemisi (bossAppear, bossHalf, bossDown):** Final.
9. **mapClear.**
10. **Rapor.**
11. **Ara anlatım (Tepedeki gece):** Kontrol üs adasının tepesinden denizi izliyor; torpidobotların bıraktığı şey. **Menteşe 2.**

---

## Brifing
> *Kasırga dinmiş. Hangarın içi gün batımının turuncusuna boyanmış. Bu kez Ece masada, elinde bir ölçüm kâğıdıyla Kontrol'ün yanında oturuyor.*
>
> **KONTROL:** Komutanım, kanal açıldıktan sonra Öz güneybatıya giden yolu havadan kapattı. Bir adada eski bir hava üssü var; oradan bombardıman uçakları kalkıyor. Başlarında daha büyüğü var: bir amiral bombardıman uçağı.
>
> **ECE:** *kâğıdı masaya bırakıyor* Sinyal o adada yoğunlaşıyor. Dün ölçümü okuyamadım Kontrol, kusura bakma. Bugün okuyacağım.
>
> **KONTROL:** *defterine bir şey yazıp başını kaldırıyor* Kusur yok doktor.
>
> **ÇAYLAK:** Bombardıman uçağı... Kıyıdaki tek başınaydı. Burada iki tane mi?!
>
> **KOCA:** İki tane olsun çaylak! İkincisi birincinin yanında utanır, ha ha!
>
> **USTA:** *pencereden kızaran gökyüzüne bakıyor* Akşam uçuşu güzeldir çocuklar. Ama gözü yanıltır. Bugün birbirinize kulak verin.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Resmî; hava yolu.
-Kontrol: Gökpençe filosunun değerli askerleri. Bugün güneybatıya giden gökyüzünü açacağız. Hava üssü, radar adası ve iki bombardıman uçağı. Akşam iniyor; hat açık.
- **Koca:** Coşkulu.
-Koca: Emriniz başımız üstüne komutanım! Gökyüzü kızarsın, biz de kızarız, evelallah!
- **Çaylak:** Gergin.
-Çaylak: E-emredersiniz komutanım! İki bombardıman uçağı... Tamam, tamam, sırayla!
- **Ece:** Sesi geri gelmiş.
-Ece: Buradayım komutanım. Ölçümler bende.
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Hava Filosu`** · Kontrol → Koca
- **Kontrol:** Jetler ve rotorlular.
-Kontrol: Saat 12 istikametinden önleyici jetler, arkalarında eğik rotorlular. Üssün ön perdesi bunlar komutanım.
- **Koca:** Kısa.
-Koca: Perdeyi açıyoruz! Komutanım, önce jetler, rotorlular sonra!

**3. `section:Hava Üssü Adası`** · Kontrol → Koca
- **Kontrol:** Üs mevzileri.
-Kontrol: Hava üssü saat 3 istikametinde. Pistin kenarında hava savunması, sığınak ve radar var. Pist susarsa bombardıman uçaklarının dönecek yeri kalmaz.
- **Koca:** Üstleniyor.
-Koca: Dönecek yer bırakmıyoruz kontrol!

**4. `section:Kızıl Gökyüzü`** · Usta → Çaylak → Usta → Koca
- **Usta:** Alacakaranlıkta uçmayı anlatıyor; uzun konuşması nadir. **Menteşe.**
-Usta: Çocuklar, akşam uçuşunda ufuk kızarır, deniz kararır. Gözünüz ikisini birbirine karıştırır. Ben gençken bir akşam denizi gökyüzü sandım; burnumu kaldırdığımda kanadımın ucu suya iki karış kalmıştı. O günden beri akşam uçuşunda göstergeye bakarım, ufka değil.
- **Çaylak:** Şaşkın ve meraklı.
-Çaylak: Usta... sen hiç bunu anlatmamıştın! Başka ne oldu? Anlat, anlat!
- **Usta:** Kısa kesiyor; ama sesi yumuşak.
-Usta: Başka bir akşam kızım. Şimdi göstergeye bakın.
- **Koca:** Gülüyor.
-Koca: Usta'yı duydunuz komutanım! Göstergeye bakıyoruz!

**5. `section:Radar Adası`** · Kontrol → Ece
- **Kontrol:** Radar.
-Kontrol: Radar Adası saat 9 istikametinde komutanım. Bombardıman uçaklarına yol gösteren o.
- **Ece:** Ölçümü okuyor.
-Ece: Sinyal radarda yüzde kırk yoğun. Yıkarsanız bombardıman uçakları sizi geç görür.

**6. `section:Onarım Adası`** · Usta
- **Usta:** Nefes.
-Usta: Adaya inin çocuklar. Akşam uzun.

**7. `bossAppear` (bombardıman)** · Kontrol → Koca → Çaylak
- **Kontrol:** İlk bombardıman uçağı.
-Kontrol: Bombardıman uçağı saat 12 istikametinde komutanım. Bu küçüğü.
- **Koca:** Kanat altı.
-Koca: Küçüğü dediğine bakmayın! Kanat altındaki silahlardan başlayalım komutanım!
- **Çaylak:** Kendini toplamaya çalışıyor.
-Çaylak: Bunu kıyıda da gördük! Komutanım, bunu biliyoruz!

**8. `bossDown` (bombardıman)** · Kontrol → Usta
- **Kontrol:** Düştü; büyüğü hâlâ geride.
-Kontrol: Bombardıman uçağı düştü komutanım. Amiral uçağı henüz kalkmadı.
- **Usta:** Nefes.
-Usta: Bir nefes alın çocuklar. Büyüğü acele etmez.

**9. `section:Nefes`** · Ece → Kontrol
- **Ece:** Kontrol'e ölçümü okuyor; dünkü sessizlik için.
-Ece: Kontrol, ölçüm: sinyal amiral uçağında toplanıyor. Bir de... dün kanalda sustuğum için özür dilerim. Bir an başka bir yerdeydim.
- **Kontrol:** Resmî ve sıcak.
-Kontrol: Ölçüm alındı doktor. Kanalda ses vermesen de hattaydın; ben gördüm.

**10. `bossAppear` (amiral bombardıman)** · Kontrol → Koca → Çaylak
- **Kontrol:** Amiral uçağı.
-Kontrol: Amiral bombardıman uçağı kalktı komutanım. Saat 12 istikametinde, alçak ve yavaş.
- **Koca:** Silahları sayıyor.
-Koca: Kocaman bir kuş komutanım! Dört kanat altı, bir burun! Ben sırayla gösteriyorum!
- **Çaylak:** Panik.
-Çaylak: BU NE BÜYÜKLÜK!! Komutanım, gökyüzünün yarısını kaplıyor!

**11. `bossHalf` (amiral bombardıman)** · Kontrol → Usta
- **Kontrol:** Yarı hasarlı.
-Kontrol: Amiral uçağı yarı hasarlı komutanım. Ateşi seyreliyor.
- **Usta:** Göstergeye bakın.
-Usta: Göstergeye bakın çocuklar. Ufka değil.

**12. `bossDown` (amiral bombardıman)** · Kontrol → Koca
- **Kontrol:** Düştü.
-Kontrol: Amiral bombardıman uçağı düştü komutanım. Güneybatının gökyüzü açık.
- **Koca:** Kahkaha.
-Koca: Ha ha ha ha! Büyüğü de düştü! Zafer sizin komutanım!

**13. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Görev başarılı.
-Kontrol: Görünürde düşman birliği yok. Üs sustu, radar sustu, iki bombardıman uçağı düştü. Fuu... Görev başarılı.
- **Koca:** Gür.
-Koca: Hadi komutanım! Akşam yemeği hazır, gökyüzü de bizim!
- **Çaylak:** Usta'ya.
-Çaylak: Usta, bu akşam anlatırsın değil mi? Başka akşamı?
- **Ece:** Kısa ve hafif.
-Ece: Teşekkür ederim komutanım. Bugün ölçümlerin hepsini okudum.
- **Usta:** Şükür.
-Usta: Şükür. Eyvallah çocuklar. Anlatırım kızım; çay demlensin hele.

**Koşullu anlar**
- `firstSight:interceptor` · **Usta:**
-Usta: Önleyici jet. Akşam ışığında gövdesi parlar çocuklar; parladığı an oradadır.
- `pickup:weapon` · **Çaylak:**
-Çaylak: OOO! Silah paketi! Komutanım, bombardıman uçakları için!
- `pickup:heal` · **Çaylak:**
-Çaylak: Onarım paketi! Alın komutanım!
- `abilityFirst` · **Koca:**
-Koca: Heyt be! Gösterin onlara komutanım!
- `lowHp` · **Koca:**
-Koca: Komutanım, gövde zorlanıyor. Adaya uğrayalım, akşam kaçmaz!
- `noDamageBroken` · **Koca:**
-Koca: Yara izleri yiğidin nişanesidir komutanım. Akşam ışığında daha da güzel görünür!

## Görev sonu raporu

**Kazanma**
> *Uçak hava kararırken iniyor. Hangarın önünde Usta, elinde iki demlikle bekliyor.*
>
> **KONTROL:** Güneybatının gökyüzü açık komutanım. Üs ve radar sustu, iki bombardıman uçağı düştü.
>
> **ECE:** Sinyal haritası tamamlandı. *kâğıdı Kontrol'e uzatıyor* Okların gittiği yer ile sinyalin toplandığı yer aynı.
>
> **ÇAYLAK:** Usta! Söz verdin! Başka akşamı anlatacaksın!
>
> **USTA:** Şükür. *gülümsüyor* Çay demlensin, anlatırım.

**Kaybetme**
> *Uçak karanlıkta, hasarlı iniyor. Gökyüzünde amiral uçağının ışıkları hâlâ geziyor.*
>
> **KONTROL:** Amiral uçağı havada komutanım. Yol kapalı.
>
> **ÇAYLAK:** Uçağı hazırlarım... Gece boyu.
>
> **USTA:** Göstergeye bakmayı yarın da unutmayın çocuklar. Yarın yine.

## Ara anlatım: Tepedeki gece
> O gece Usta anlatmaya başladı. Yıllar önceki akşam uçuşlarını, gözünü yanıltan ufukları, bir kez yakıtının yetmeyeceğini sandığı bir dönüşü. Çaylak masaya çenesini dayamış dinliyordu. Usta jetlerinin adını hiç söylemedi.
> Kontrol masada değildi. Hava üssü adasına, Kurtarma'nın helikopteriyle, sinyali ölçmek için gitmişti. Yanında defteri ve bir termos çay vardı.
> Adanın tepesinden güneybatıdaki sular görünüyordu. Gece yarısına doğru karanlığın içinden küçük ışıklar geçti. Torpidobotlar. Hep aynı sıra hâlinde, hep aynı yere gidip dönüyorlardı.
> Her dönüşte arkalarında suyun üstünde bir şey kalıyordu. Kontrol dürbünü indirip deftere bir nokta koydu. Sonra bir tane daha. Sonra bir tane daha.
> Sabaha kadar noktaları saydı. Saymayı bıraktığında güneş doğuyordu ve defterdeki noktalar henüz bir şekle benzemiyordu.
> Kurtarma helikopterin kapısını açtı. "Kontrol, uyumadın mı hiç?"
> "Daha bitmedi," dedi Kontrol. Defteri kapattı. "Yarın gece de geleceğim."
