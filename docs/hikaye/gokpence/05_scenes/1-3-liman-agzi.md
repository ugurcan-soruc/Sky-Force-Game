# 1-3 Liman Ağzı (`1-3-liman-agzi`)
Outline: Liman işçilerinin arasından Doktor Ece kurtarılır; hangara gelip Öz'ü ilk kez anlatır. Kristaller düzenli olarak uçaklara takılmaya başlar; Ece kuralı koyar. Ece suçluluğunu saklar. Usta, düşmanın malzemesini uçağa takmaya karşı çıkar. Tema: Öz kötü değil; yalnızca onarıyor.
Durum: **Claude yazdı, kullanıcının 1-1/1-2 üslubuyla; kullanıcı kontrol edecek.** Telsizde her niyetin altında satır var (`-Karakter:` biçimi). Tümü `[new]`.

## Harita (`data/maps/1-3.json`)
- Uzunluk 624 birim: yaklaşık **2 dakika 36 saniye** (boss beklemesi hariç). Gökyüzü: kapalı.
- Bölümler: Liman girişi (0 sn) → Liman depoları (~35 sn) → Liman işçileri (~42 sn) → Liman ağzı (~78 sn).
- İlk görülme: swarm_drone ~3 sn, patrol_boat ~14 sn, gunboat ~52 sn, aa_gun ~52 sn, depot ~54 sn, bunker ~56 sn, jet ~61 sn, radar ~62 sn, helicopter ~70 sn, corvette ~100 sn, **frigate (mini boss) ~111 sn**.
- Siviller: liman işçileri (~43 sn). Sabit pickup: weapon, heal.
- Görevler: %70 imha, hasarsız, tüm korvetleri batır, tüm sivilleri kurtar.
- Bütçe: 8 sabit an ve boss olayları, ~22 satır. 1-1 ve 1-2'den biraz fazla, çünkü Ece ilk kez konuşuyor ve ilk boss var.

## Beat haritası
1. **Brifing:** Damla'nın uçağa el yordamıyla taktığı kristal, gövdedeki çizikleri kendi kapatmış. Usta karşı çıkıyor, Koca "işe yarıyorsa iyidir" diyor. Kristal meselesi açılıyor.
2. **mapStart:** Yoklama; Usta'nın sözü.
3. **Liman depoları:** Kontrol depoları Öz'ün yakıtı olarak işaretliyor.
4. **Liman işçileri:** Kurtarma işçileri alıyor; aralarında metal bir çantayı bırakmayan bir kadın var.
5. **Ece'nin ilk sesi:** Kadın Kurtarma'nın kulaklığından kendini tanıtıyor: Doktor Ece Tuna. Kontrol adı duyunca bir an duraksıyor. (Kontrol–Ece sırrına ilk iz.)
6. **Liman ağzı:** Usta sabır öğütlüyor.
7. **Korvet:** Görev hedefi.
8. **bossAppear (fırkateyn):** İlk büyük gemi. Ece, çekirdeğin nerede büyüdüğünü söylüyor. Ece'nin bilgisi ilk kez işe yarıyor. **Menteşe.**
9. **bossHalf:** Ece'nin tahmini doğru çıkıyor.
10. **mapClear:** Yoklama; Ece ilk kez teşekkür ediyor.
11. **Rapor:** Ece hangara geliyor.
12. **Ara anlatım (Camlı dolap):** Ece Öz'ü anlatıyor, uçaktaki kristali görüyor, kuralı koyuyor. Usta itiraz ediyor. Kontrol eski bir defteri açıyor.

---

## Brifing
> *Kapalı bir sabah. Hangarın tonozunda yağmurun sesi. Çaylak, uçağın altından yağlı yüzüyle çıkıyor ve elindeki fenerle gövdeyi gösteriyor.*
>
> **ÇAYLAK:** Ko-komutanım, bakın! Dünkü çizikler... kapanmış! Kendi kendine! *sesini alçaltıyor* Şey... gövdedeki çatlağa o yeşil taşı sıkıştırmıştım. Sanırım o yaptı.
>
> **USTA:** *çay bardağını tezgâha bırakıyor, sesi yükselmiyor ama kesin* Düşmanın taşını uçağa mı taktın kızım? O taş o gemileri de böyle ayakta tutuyor.
>
> **KOCA:** Ha ha ha! Usta, uçak sağlam dönüyorsa taşın kimden geldiğine bakılır mı? İşe yarıyorsa iyidir!
>
> **KONTROL:** *defterine bir şey yazıyor, sonra kapatıyor* Bunu sonra konuşuruz. Komutanım, bugünkü hedef Liman Ağzı. Limanın işçileri depolarda mahsur kalmış. Limanın ağzını da Öz'ün ilk fırkateyni kapatıyor.
>
> **KONTROL:** Fırkateyn şimdiye kadar gördüklerimizden çok daha ağır. Dikkatli olun.
>
> **USTA:** *Çaylak'a bakıyor, bir şey demiyor. Sonra komutana dönüyor* Büyük gemiye acele etmeyin. Önce etrafını temizleyin.

## Telsiz

**1. `mapStart` (0 sn): Yoklama** · Kontrol → Koca → Çaylak → Usta
- **Kontrol:** Hedefi ve fırkateyni hatırlatıyor.
-Kontrol: Gökpençe filosu, hedefimiz Liman Ağzı. İşçiler depoların yanında bizi bekliyor. Limanın ağzında fırkateyn var, unutmayın.
- **Koca:** Ağır bir gemiye karşı içi rahat; ekibe güven veriyor.
-Koca: Fırkateyn de olsa, korvet de olsa, hepsinin hakkından geliriz komutanım!
- **Çaylak:** Kristal tartışmasından sonra biraz çekingen; yine de uçağın iyi durumda olduğunu söylüyor.
-Çaylak: Uçak bugün çok iyi durumda komutanım. Yani... nedenini sonra konuşuruz. E-elimden geleni yapacağım!
- **Usta:** Sözü.
-Usta: Kanadınız kırılmasın çocuklar.

**2. `section:Liman depoları` (~35 sn)** · Kontrol → Koca
- **Kontrol:** Depoların Öz'ün makinelerine yakıt verdiğini söylüyor.
-Kontrol: Liman depoları Öz'ün gemilerine yakıt sağlıyor. Depoları yıkarsak limandaki gemiler uzun süre dayanamaz.
- **Koca:** Hedefleri üstleniyor.
-Koca: Anlaşıldı. Depolar bende komutanım, siz uçağı tutun yeter.

**3. `section:Liman işçileri` (~42 sn)** · Kurtarma → Koca → Kurtarma
- **Kurtarma:** Geliyor, işçileri sayıyor; biri, bir kadın, çantasını bırakmadan binmek istemiyor.
-Kurtarma: Kurtarma, liman işçilerinin üstünde! Komutanım, burada dokuz işçi var, sekizi bindi. Bir hanımefendi elindeki çantayı bırakmıyor, çantasız binmem diyor!
- **Koca:** İzin veriyor.
-Koca: Kurtarma, çantayı da al gitsin. Yer var mı?
-Kurtarma: Var var! Çanta da hanımefendi de içeride, hepsi tamam!

**4. `section:Liman işçileri` Ece'nin ilk sesi (işçiler alındıktan hemen sonra)** · Ece → Kontrol
- **Ece:** Kurtarma'nın kulaklığını ödünç alıyor. Kendini kısaca tanıtıyor; Öz'ü tanıdığını söylüyor. Sakin, açık, bir doktorun sesi.
-Ece: Burası Doktor Ece Tuna. Kurtardığınız için teşekkür ederim. Öz'ü ilk bulan ekipteydim. O gemileri sizden iyi tanıyorum, izin verirseniz yardımcı olmak isterim.
- **Kontrol:** Adı duyunca bir an duraksıyor, sonra resmî tonuyla hattı açıyor. (Sırrına ilk iz; oyuncu henüz anlamamalı.)
-Kontrol: Ece... Tuna. ... Anlaşıldı doktor. Hat açık, sizi dinliyoruz.

**5. `section:Liman ağzı` (~78 sn)** · Usta
- **Usta:** Fırkateynden önce sabır öğütlüyor.
-Usta: Liman ağzı burası. Büyük gemi gelmeden etrafını temizleyin, sonra ona bütün gücünüzle yüklenin.

**6. `firstSight:corvette` (~100 sn)** · Kontrol → Koca
- **Kontrol:** Korvetleri görev hedefi olarak işaretliyor.
-Kontrol: Saat 12 istikametinde korvetler. Fırkateyne yol açmak için önce onları batırmamız gerekiyor.
- **Koca:** Kısa onay; işine dönmüş.
-Koca: Anlaşıldı kontrol. Sırayla gidiyoruz.

**7. `bossAppear` (fırkateyn, ~111 sn)** · Kontrol → Ece → Koca
- **Kontrol:** İlk büyük gemiyi bildiriyor.
-Kontrol: Fırkateyn göründü! Komutanım, limanın ağzını tamamen kapatıyor.
- **Ece:** Öz'ün çekirdeği nerede büyüttüğünü biliyor; nereye nişan alınacağını söylüyor. İlk kez işe yarıyor.
-Ece: Komutanım, Öz çekirdeğini her zaman güç kaynağının yanında büyütür. Bacasının dibine nişan alın, en yeşil yeri orası olacak.
- **Koca:** Bilgiyi alıp hemen uyguluyor; Ece'yi takımın içine alıyor.
-Koca: Duydunuz komutanım! Doktor hanım bacayı diyor, biz de bacayı veriyoruz!

**8. `bossHalf`** · Çaylak → Ece
- **Çaylak:** Gemi sarsılınca heyecanlanıyor; Ece'nin haklı çıktığını söylüyor.
-Çaylak: Ba-bacası çöküyor! Doktor haklıymış komutanım, devam edin!
- **Ece:** Gemiden bir canlıdan söz eder gibi söz ediyor; sesinde belli belirsiz bir hüzün.
-Ece: Onarmaya çalışacak. Ona fırsat vermeyin.

**9. `mapClear`: Kapanış yoklaması** · Kontrol → Koca → Çaylak → Ece → Usta
- **Kontrol:** Limanın açıldığını bildiriyor.
-Kontrol: Fırkateyn battı, liman ağzı açık. Görünürde düşman birliği yok. Görev başarılı.
- **Koca:** Komutanı övüyor; kahkahası geri gelmiş.
-Koca: Ha ha ha ha! İlk fırkateyn de gitti! Elinize sağlık komutanım!
- **Çaylak:** Sevinçle uçağı övüyor; kristali sonra konuşacakları aklına geliyor.
-Çaylak: Uçak tek parça komutanım! Tek parça! ...Usta, bunu da konuşuruz değil mi?
- **Ece:** Ekibe ilk kez teşekkür ediyor.
-Ece: Hepinize teşekkür ederim. Limandaki herkes adına.
- **Usta:** Şükrediyor.
-Usta: Şükür. Konuşuruz kızım, konuşuruz.

**Koşullu anlar**
- `pickup:weapon` · **Çaylak:** Heyecanla.
-Çaylak: Silah paketi! Komutanım, roketleri doldurun!
- `pickup:heal` (sabit; ilk kez geliyor) · **Çaylak:** Onarım paketinin ne yaptığını anlatıyor.
-Çaylak: OOO! Onarım paketi! Komutanım, gövdedeki hasarı kapatır, alın alın!
- `ozMilestone` (Ece katıldıktan sonra) · **Ece:** Toplanan kristallerle ilgileniyor.
-Ece: Bu kadar kristal... Komutanım, bunları hangara getirin. Onlarla neler yapılabileceğini göstereceğim.
- `lowHp` · 1-1 ve 1-2'deki satırlar.
- `noDamageBroken` · 1-1'deki satır.

## Görev sonu raporu

**Kazanma**
> *Kurtarma helikopteri uçaktan önce iniyor. Kapısından önce bir metal çanta, sonra çantanın sahibi çıkıyor. Kadın etrafına bakıyor: beton tonoz, tezgâh, üstünde "KAFEIN" yazan sandık.*
>
> **KONTROL:** Liman ağzı açık komutanım. İşçilerin hepsi güvende. *kadını görünce kalemi duruyor, sonra yazmaya devam ediyor*
>
> **ECE:** *çantasını göğsüne bastırıyor* Doktor Ece Tuna. Bana bir masa ve biraz ışık verin. Öz'ün ne olduğunu size anlatmam gerekiyor.
>
> **ÇAYLAK:** Masa da var, ışık da! Çay da var, Usta demledi! *sonra fısıldayarak* ...ama uçağın altına bakmayın şimdilik.
>
> **KOCA:** Ha ha ha! Hoş geldiniz doktor hanım. Önce çorba, sonra Öz.

**Kaybetme**
> *Uçak yağmurun altında, tek motoruyla öksürerek iniyor. Limanın ağzından hâlâ duman yükseliyor.*
>
> **ÇAYLAK:** *gövdenin altına giriyor* Motor bozuk ama gövde sağlam. Gövde hep sağlam, bilmem farkında mısınız...
>
> **KONTROL:** Kurtarma işçilerin bir kısmını aldı. Çantalı hanımefendi hâlâ limanda, tekrar gideceğiz.
>
> **KOCA:** Fırkateyn bir yere kaçmıyor komutanım. Yarın bacasını yine buluruz.
>
> **USTA:** İlk fırkateyn bu. İlk seferde batmazsa ayıp değil komutanım.

## Ara anlatım: Camlı dolap
> Doktor Ece çorbasını bitirmeden kalktı. Çantasını masaya koydu, içinden yeşil kristallerle dolu cam tüpler çıkardı ve onları hangarın duvarındaki boş dolaba tek tek dizdi.
> Sonra anlattı. Öz bir kraterde bulunmuştu ve ağdan ağa geçip makineleri onarıyordu. Ağ üzerinden yalnızca bir tarif gönderiyordu; her makine çekirdeği o tarifle, kendi metalinden ve kendi pilinden büyütüyordu. Öz'den hep "o" diye söz etti, bir hastadan söz eder gibi.
> *Yakamoz*'un adı geçtiğinde sesi değişmedi, ama gözlerini cam tüplerden ayırmadı.
> Konuşma bitince Çaylak uçağın altını göstermek zorunda kaldı. Ece fenerle gövdeye uzun süre baktı. Çatlağa sıkışmış kristal sönük bir yeşille parlıyordu, çevresindeki çizikler kapanmıştı.
> "Susmuş," dedi Ece. "Ağla bağı kopmuş. Ama onarma huyu yerinde." Çaylak'a döndü. "Bunu kendin mi buldun?"
> Çaylak başını salladı. Ece bir an düşündü, sonra yalnızca bir kural koydu: kristal ağa bağlı hiçbir parçaya değmeyecek.
> Usta bütün bu süre boyunca masada oturdu, çayını içti. Sonunda bardağını bıraktı ve "Bir uçağı ne olduğunu bilmediğin bir şeyle iyileştirirsen, bir gün o şey uçağı senden alır," dedi. Kimse cevap vermedi.
> Kontrol o gece defterlerinin en eskisini çıkardı. Sararmış sayfaları uzun süre çevirdi, bir yerde durdu, sonra defteri kapatıp ışığı söndürdü.
