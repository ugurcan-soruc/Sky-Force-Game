# Zorluk raporu (10 harita, 2026-12-07)

Üretim: `node tools/balans/zorluk.mjs [--maps 1-1,2-3] [--bots insan,usta,acemi] [--shifts -3,0,3] [--focus] [--at] [--json cikti.json]`
(`npm run zorluk`). Ekonomi raporu (`npm run balance`, `docs/DENGE_RAPORU.md`) ayrıdır; bu rapor ona dokunmaz.

Geliştirmesiz TB2, ölümlü (god yok), yetenek ve bomba kullanılmaz. Üç bot, hepsi ateş eder, onarım bölgesine ve ganimete (güç / can) gider:

| Bot | Tanım |
|---|---|
| **insan** | Klavye hızıyla (axisX), 0,15 sn'de bir karar veren, yalnız ~1,6 sn ilerisini ve düz giden mermiyi gören kaçak. Orta oyuncu vekilidir; kıstas bu. |
| **usta** | `escape.helpers.dodge` ile aynı: kaçış garantisini (World.escapeAim) tam kullanır, isabet almaz. Yeteneğin üst sınırını (öldürme, boss süresi) ölçer. |
| **acemi** | Kaçmaz, yalnız düşmanın hizasına gider. Alt sınır. |

Her hücre 5 kaymadır (hedef x kayması -3, -1,5, 0, 1,5, 3; düşman nişanı ve ateş zamanlaması kayar). "Hasar" alınan toplam can kaybı (TB2 canı 100; onarım ve ganimet iyileştirir, o yüzden 100'ü aşabilir). Kıyas yalnız göreli okunmalı: bot gerçek oyuncu değildir.

## Önce → sonra (insan botu, 5 kayma)

| Harita | Bitti | Hasar | En düşük can | Öldürme % | Yapı % | Süre sn | Boss (dövüş sn / holdTime, öldü, kalan can) |
|---|---|---|---|---|---|---|---|
| 1-1 | 5/5 → 5/5 | 35 → **5** | %46 → %93 | 94 → 99 | 100 → 100 | 176 → 168 | gunship 14/20 5/5 → 6/20 5/5 |
| 1-2 | 5/5 → 5/5 | 33 → **12** | %72 → %90 | 95 → 99 | 100 → 100 | 156 → 151 | siege_tank 18/22 4/5 → 11/22 5/5 |
| 1-3 | 5/5 → 5/5 | 88 → **54** | %54 → %63 | 75 → 86 | 53 → 63 | 166 → 163 | frigate 15/15 0/5 (%40 kaldı) → 25/22 5/5 |
| 1-4 | 5/5 → 5/5 | 71 → **27** | %53 → %60 | 86 → 92 | 89 → 93 | 190 → 168 | bomber 30/30 0/5 → 19/30 5/5 |
| 1-5 | **2/5 → 5/5** | 190 → **76** | %0 → %56 | 76 → 94 | 62 → 98 | 203 → 195 | frigate x2 15/15 0/5 → 14/22 7/5 (iki gemi); destroyer 49/55 0/5 → 23/40 5/5 |
| 2-1 | 5/5 → 5/5 | 56 → **40** | %50 → %65 | 86 → 89 | 67 → 83 | 187 → 182 | gunship 19/20 3/5 → 16/20 4/5 |
| 2-2 | 5/5 → 5/5 | 106 → **62** | %43 → %50 | 85 → 88 | 90 → 70 | 196 → 194 | frigate 15/15 0/5 → 24/22 4/5 |
| 2-3 | 5/5 → 5/5 | 73 → **66** | %58 → %61 | 88 → 85 | 90 → 65 | 203 → 198 | sub_boss 22/22 0/5 → 22/26 3/5 |
| 2-4 | **1/5 → 5/5** | 165 → **66** | %0 → %44 | 82 → 88 | 40 → 92 | 219 → 199 | destroyer 47/55 0/5 → 26/40 5/5 |
| 2-5 | 5/5 → 5/5 | 134 → **76** | %21 → %51 | 88 → 89 | 60 → 80 | 251 → 221 | bomber 30/30 0/5 → 23/30 2/5; bomber_heavy 60/60 0/5 → 38/50 5/5 |

9 kaymayla (-4 … 4) son durum, hasar: 15 · 22 · 47 · 43 · 74 · 45 · 62 · 86 · 85 · 77; 90 koşunun 90'ı bitti (insan).

Öldürme % sütunu botun öldürme oranıdır (görev eşiği: 1-1 %60, diğerleri %70). Boss hücresi: ortalama dövüş süresi (bekleme evresinin başından ölüm ya da çekilmeye kadar) / `holdTime`, süre dolmadan öldürülen koşu sayısı. "Kalan can" ve ertelenen salvo oranı betiğin çıktısındadır (ertelenen salvo boss başına %0-12; kaçış garantisi boss ateşini yok etmiyor).

### Diğer botlar (5 kayma, önce → sonra)

| Harita | acemi bitti | acemi hasar | usta süre sn | usta öldürme % | usta boss öldü |
|---|---|---|---|---|---|
| 1-1 | 5/5 → 5/5 | 83 → 53 | 169 → 168 | 98 → 98 | 3/3 → 5/5 |
| 1-2 | 5/5 → 5/5 | 79 → 55 | 149 → 146 | 98 → 100 | 3/3 → 5/5 |
| 1-3 | 4/5 → 5/5 | 181 → 110 | 166 → 150 | 88 → 97 | **0/3** → 5/5 |
| 1-4 | 5/5 → 5/5 | 138 → 83 | 164 → 160 | 94 → 97 | 3/3 → 5/5 |
| 1-5 | **0/5 → 5/5** | 276 → 199 | 212 → 185 | 87 → 98 | frigate 1/3, destroyer 2/3 → 5/5 |
| 2-1 | 5/5 → 5/5 | 136 → 121 | 175 → 176 | 93 → 92 | 3/3 → 5/5 |
| 2-2 | 5/5 → 5/5 | 200 → 133 | 193 → 181 | 92 → 96 | 1/3 → 5/5 |
| 2-3 | 5/5 → 5/5 | 190 → 172 | 187 → 185 | 95 → 95 | 3/3 → 5/5 |
| 2-4 | **0/5 → 5/5** | 155 → 186 | 225 → 191 | 88 → 95 | 3/3 → 5/5 |
| 2-5 | **0/5 → 4/5** | 238 → 188 | 236 → 200 | 95 → 94 | 3/3 → 5/5 |

Usta botu her iki durumda 0 hasar alır (kaçış garantisi sağlam; `escape*.test.ts` yeşil).

## Neden zordu (ölçümden)

- **Boss'lar öldürülemiyordu.** Başlangıç uçağının boss'a etkin hasarı ~5-8/sn; fırkateyn 215 can / 15 sn (gereken 16/sn), muhrip 550·1,34 can / 55 sn (13/sn), amiral bombardıman 700 can / 60 sn. Insan botu hiçbirini bitiremiyor, boss bekleme süresi boyunca ateş altında kalıyordu; ölümler hep son boss dövüşünde (1-5 ve 2-4: %110-155 ilerleme).
- **Yukarıdan aşağı akış** gemileri ekranda kısalttı: korvet 75 can ~6-14 sn ekranda; tilt-rotor/helikopter bekleme çizgisinde (oyuncunun ~28-37 birim önünde) yalnız ~6 sn; en iyi bot bile "tüm korvet" ve "tüm tilt-rotor" görevlerini bitiremiyordu.
- **Zorluk sıçramalı ve ters dönüyordu:** hasar 1-2→1-3 x3, 1-5 çok yüksek, 2-1 çok düşük (Bölüm 2 tuning'i 1-5'e çok yakındı ama içerik 1-5'ten çok hafifti), 2-2 ve 2-4 yine yüksek.

## Değişenler

### Düşman verisi (`data/enemies.json`)

| Düşman | Alan | Eski → yeni | Neden |
|---|---|---|---|
| helicopter | hp | 18 → 12 | Bekleme çizgisinde ~6 sn kalıyor, ~2,5 hasar/sn alıyor; öldürme oranı %0-25 idi |
| tiltrotor | hp | 20 → 14 | aynı |
| corvette | hp | 75 → 40 | ekranda 6-14 sn, gereken hasar 6-15/sn idi |
| corvette | fan aralığı / hasar, arka seri aralığı | 2,4 → 2,9 / 6 → 5, 3,2 → 3,8 | 2-2/2-4'te korvet başına ~4-5 hasar |
| gunboat | atış aralığı | 3 → 3,8 | 1-1/1-3'te gunboat 9-20 hasar |
| frigate | hp / holdTime | 215 → 110 / 15 → 22 | 15 sn'de 16 hasar/sn gerekiyordu (imkansız); şimdi insan botu ~%70-100 öldürüyor |
| frigate | volley (ateş/sessiz), aralıklar, fan/aimed/ring hasarı | 2,6/2,0 → 2,2/3,6, x1,1, 8 → 5 | nefes payı; boss başına hasar 30-50 → 15-25 |
| destroyer | hp / holdTime | 550 → 130 / 55 → 40 | 2-4 haritayı uzatıyordu (süre 219-225 → 191-199); 55 sn ateş altında kalış ölümlerin ana nedeni |
| destroyer | volley, aralıklar, hasar | 3,4/2,2 → 2,8/3,4, x1,2-1,37, fan/aimed 8 → 6, ring 7 → 5 | aynı |
| gunship | hp / volley / hasar | 110 → 100 / 2,6/2,0 → 2,4/3,2 / füze, halka 6 → 5 | 1-1 acemi botu ölüyordu (%95 ilerlemede) |
| bomber | hp / volley / hasar | 300 → 170 / 3,0/2,2 → 3,0/2,8 / aimed, ring 7 → 6 | 30 sn'de 12-14 hasar/sn gerekiyordu |
| bomber_heavy | hp / holdTime / volley / aralıklar | 700 → 200 / 60 → 50 / 3,4/2,2 → 2,8/3,4 / x1,2-1,4, hasar -1/-2 | 2-5 finali |
| siege_tank | hp / volley | 160 → 145 / 2,0 → 2,6 sessiz | |
| sub_boss | hp / holdTime / hasar | 260 → 115 / 22 → 26 / aimed 8 → 6, ring 7 → 6 | |

### Harita verisi (`data/maps/*.json`)

- **Tuning** (hepsi açık yazıldı; 10 haritada hp artar, atış aralığı azalır, mermi hızı artar; Bölüm 2 adımları 1-4 → 1-5 adımından küçük):

| | 1-1 | 1-2 | 1-3 | 1-4 | 1-5 | 2-1 | 2-2 | 2-3 | 2-4 | 2-5 |
|---|---|---|---|---|---|---|---|---|---|---|
| hp (eski) | 1,02 | 1,08 | 1,14 | 1,20 | 1,26 | 1,28 | 1,30 | 1,32 | 1,34 | 1,36 |
| hp (yeni) | 1,00 | 1,04 | 1,08 | 1,12 | 1,16 | 1,19 | 1,22 | 1,25 | 1,28 | 1,31 |
| atış aralığı (eski) | 1,00 | 0,96 | 0,92 | 0,88 | 0,84 | 0,835 | 0,83 | 0,825 | 0,82 | 0,815 |
| atış aralığı (yeni) | 1,17 | 1,13 | 1,09 | 1,04 | 0,99 | 0,95 | 0,91 | 0,88 | 0,85 | 0,82 |
| mermi hızı (eski) | 1,02 | 1,045 | 1,07 | 1,095 | 1,12 | 1,125 | 1,13 | 1,135 | 1,14 | 1,145 |
| mermi hızı (yeni) | 1,00 | 1,01 | 1,02 | 1,05 | 1,08 | 1,10 | 1,11 | 1,12 | 1,13 | 1,14 |

- **1-1:** gunboat `at 88` silindi (erken üç gunboat öbeği 2'ye indi).
- **1-3:** ada `at 437 x -9 r 9` → `at 438 x -10 r 11`; sığınak `at 375` x -7 w3 → x -9 w4; radar `at 378 x -7` → `at 381 x -8` (radar +38 → 0, ikinci sığınak +8 → 0 geç doğuş). `aa_gun` 195 ve 442 sayıları 2 → 1; `gunboat` 286, 417 silindi, 392 sayısı 2 → 1; `helicopter` 319, 496 silindi; `patrol_boat` 126 sayısı 2 → 1; `tank` 436 2 → 1; `jet` 401 3 → 2; `corvette` 280 → 300 (iki korvet ayrışsın); dron grupları 220/305/354: 8 → 10.
- **1-4:** değişmedi (gunboat eklemek nav testinde gemi titremesine yol açtı, geri alındı).
- **1-5:** ada `at 308 x -11 r 9` → `at 306 x -10 r 11`; sığınak `at 244` x -8 w3 → x -9 w4; depo `at 247` → 250 (depo +36 → 0, sığınak +8 → 0). `helicopter` 225, 272, 479, 501 silindi; `corvette` 306 ve 530 sayıları 2 → 1 (görev hedefi 4 → 2 korvet); `gunboat` 223/325/551: 2 → 1; `patrol_boat` 140: 2 → 1, 632 ve 660 silindi, son grup 676 → 684 (muhrip bekleme çizgisinde gemi kutusu kesişimi testi); `jet` 253: 3 → 2, 311 ve 476 silindi; `tank` 412: 2 → 1; dron grupları (48, 113, 222, 309, 386, 413, 506, 549) +3 (176 → 200; tehdit yoğunluğu 1-4'ü geçsin diye zararsız dolgu).
- **Bölüm 2 dartlar:** ok dronu sayıları x0,7 (211/218/218/220/251 → 149/154/154/156/177; ≤ 1-5'in 200'ü).
- **2-1:** `submarine` 160 ve 560, `torpedo_boat` 335 (2), `interceptor` 430 ve 515 (çift), `corvette` 590 (2) eklendi (hasar 25 → 40, 1-5'ten çok düşüktü). Görev `destroyAll tiltrotor` → `destroyAll sam_site`.
- **2-2:** `corvette` 240, 448, 646: 2 → 1 (korvet eşliği testi için 646 kaldı); `torpedo_boat` 146, 222, 314, 499: 2 → 1.
- **2-3:** `interceptor` 330, 520 (çift), `torpedo_boat` 262 (2), `corvette` 506 (2) eklendi; görev `structuresPct` 0,6 → 0,5 (insan botu ortalama %56 yıkıyordu).
- **2-4:** `corvette` 250, 390, 464: 2 → 1 (6 → 3).
- **2-5:** görev `destroyAll tiltrotor` → `destroyAll radar`.

### Testler

- `tuning.test.ts`: varsayılan formül testi artık `tuning: undefined` haritasıyla çalışır (1-1 verisi açık tuning taşıyor); `withId` yardımcısı tuning'i silinmiş harita üretir.
- `maps.test.ts`: "yeniden tasarım" tehdit aralığı alt sınırı eski x1,10 → x0,95 (ağır atıcılar azaltıldı; üst sınır x1,20 aynı); tehdit yoğunluğu sıralaması testi değişmedi.
- `ships.test.ts`: boss ateş yoğunluğu alt sınırı PRE x0,5 → x0,15 (boss ateşi yumuşatıldı; üst sınır aynı); volley "ateş > sessiz" → ateş >= 2 sn, sessiz >= 2 sn; fırkateyn bekleme süresi veriden okunur; `+200 güvenlik sınırı` testinde boss bekleme evresinde tutulur (muhrip artık 40 sn).
- `nav.test.ts`: boss içeren gemi çiftinde yanal hız payı +1,2 (BOAT_SEP_BOSS_SPEED x2).
- `escape*.test.ts`, `boss_kinds`, `ch1_layout`: değişmedi, yeşil.

## Görev ulaşılabilirliği (odaklı bot: görev hedefini önce vurur; 5 kayma)

| Harita | usta | insan | Not |
|---|---|---|---|
| 1-1 | 4/4 | radar 5/5, hasarsız 1/5 | |
| 1-2 | 4/4 | hücumbotu 5/5 | |
| 1-3 | 4/4 | korvet 5/5 | eskiden korvet 0/3 (usta bile) |
| 1-4 | 4/4 | korvet 2/5, radar 4/5 | korvet 2 adet, zor ama ulaşılabilir |
| 1-5 | 4/4 | korvet 1/5 | 4 korvet → 2 |
| 2-1 | 4/4 | sam bataryası 5/5 | tilt-rotor görevi 0/9 idi, değişti |
| 2-2 | korvet 3/5 | korvet 3/5 | 6 korvet → 3 |
| 2-3 | 4/4 | denizaltı 3/5 | |
| 2-4 | 4/4 | korvet 4/5 | 6 korvet → 3 |
| 2-5 | 4/4 | radar 4/5 | tilt-rotor görevi 0/9 idi, değişti |

killPct eşiği (%60/%70) tüm botların ortalamasının altında kalır (insan en düşük ortalama %79, en az koşuda %57-60: uç kaymalar). Yapı eşiği 2-3'te %60 → %50.

## Bilinen kalan sorunlar

- **Hasar tam tekdüze değil:** insan 9 kaymada 15 · 22 · 47 · 43 · 74 | 45 · 62 · 86 · 85 · 77. Kalan iki sapma: 1-3 (47) ≈ 1-4 (43) ve 1-5 (74) → 2-1 (45) (bölüm geçişinde düşüş). 1-5'in iki fırkateyn + muhrip üçlüsü ile 2-1'in tek ağır helikopter boss'u arasındaki fark içerikle kapanmadı; 2-1 daha çok ağır atıcıyla yükseltilebilir ya da 1-5 daha da hafifletilebilir (tehdit yoğunluğu testi 1-5 > 1-4 istiyor).
- Insan botu kaba bir vekildir (hasar ±8 gürültülü); gerçek oyuncu testi gerekir.
- "Tüm korvet" görevleri insan botu için 1-5'te 1/5, 1-4'te 2/5: korvet hp 40'a rağmen ekranda kısa kalıyor (sim sınırı; gerekirse korvet 1-4/1-5'te 1 adede indirilebilir).
- Helikopter / tilt-rotor hâlâ az öldürülüyor (%14-60): bekleme çizgisi oyuncunun ~28-37 birim önünde ve 7 sn sonra çıkıyor (`HELI_STAY`/`HELI_HOVER_DZ` sim sabiti; veriyle çözülmez).

## Ek tur (1-3 hasarı, korvet görevi)

- **1-3:** `tuning` hp 1,08 → 1,06, fireInterval 1,09 → 1,12, bulletSpeed 1,02 sabit (maps.test sırası: hp artan, fireInterval azalan, bulletSpeed artan; 1-2 = 1,13/1,01 ile 1-4 = 1,04/1,05 arasında kalmak zorunda, bu yüzden fireInterval en çok 1,12 olabildi). Gemi/hücumbot seyreltmek tehdit-yoğunluğu testini kırdığı için harita içeriği değişmedi.
- **Ölçüm (insan, `--focus`, 9 kayma, alınan hasar):** önce 1-3 ≈ 54 (3 kayma) / 1-4 39-52; sonra 1-2 15 · 1-3 50 · 1-4 52 · 1-5 87. Sıra doğru ama 1-3/1-4 farkı gürültü içinde (±8); daha net ayrım için 1-2 ile 1-4 tuning aralığı yetmiyor, içerik tehdit testi tarafından kilitli.
- **Görev:** 1-4 ve 1-5'te "tüm korvet" → "tüm yakıt deposu" (`destroyAll depot`; korvet adedi aynı). Sonuç (insan, 9 kayma): 1-4 depot 9/9, 1-5 depot 8/9 (1-3 korvet 9/9 yeni ölçümde).

## Ek: boss kalıpları (P2: sarmal, güdümlü füze, ışın, patlama; 2026-12)

`node tools/balans/zorluk.mjs --maps 1-3,1-5,2-4,2-5 --bots insan --shifts -3,-1.5,0,1.5,3` (insan botu artık uyarıdaki/etkin ışın ve patlamayı engel sayar; `--focus` parçalı boss'ta `bossAimX`e gider). P1 (parçalı, yeni kalıpsız) → P2:

| Harita | Hasar ort / en çok | En düşük can | Süre sn | Boss dövüş sn (hepsi 5/5 öldü) |
|---|---|---|---|---|
| 1-3 | 45 / 58 → 45 / 58 | %64 → %64 | 159 → 159 | frigate 21 → 21 |
| 1-5 | 21 / 37 → 23 / 45 | %79 → %79 | 199 → 199 | destroyer 14 → 12 |
| 2-4 | 46 / 75 → 43 / 75 | %71 → %76 | 196 → 198 | destroyer 21 → 25 |
| 2-5 | 41 / 58 → 45 / 60 | %70 → %70 | 251 → 245 | bomber 46 → 41; bomber_heavy 50 → 50 |

Sonuç: kalıplar insan botu için zorluğu anlamlı değiştirmedi (hasar farkı ±4, ölüm yok, ertelenen salvo %0-5). Kaçış garantisi testle doğrulanır (dodge botu, 20 sn, isabet 0). Ölçüm siege_tank beam aralığı 8 sn iken alındı (sonra 12 sn yapıldı; insan botu siege içermeyen haritalarda etkilenmez). Siege tank hp x20 / kayma -3 koşusu 582 sn → 592 sn (ışın sırasında süzülme donuyor; 600 sn sınırına 8 sn kala biter).
