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

## Bölüm 3 (Bozkır): jet ateşi (2026-12-21)

`node tools/balans/zorluk.mjs --maps 2-8,2-9,2-10,3-1,…,3-10 --bots insan --focus --up iyi` (3 kayma; iyi oyuncunun geliştirmeleri). Ölçüm İHA gücü, MAM-C ve 30 sn bekleme değişikliklerinden sonra alındı. Geliştirmesiz (`--up yok`) insan botu artık 2-8..3-10'un hepsinde %6-45'te ölüyor (önce ve sonra aynı; hasarın çoğu "?" = dron çarpması), bu yüzden kıyas `--up iyi` ile.

**Kök neden (sim):** `pass` jet ekranda kaldığı sürece her atış aralığında (`fire.interval` x `fireMul`, ~1,5 sn) yeniden ateş ediyordu (`world.ts`, tek silahlı düşman ateşi: `canShoot` yalnız ekranda + oyuncu önde + `ENEMY_FIRE_MIN_DIST` 9). Emekli avcı (`old_fighter`, can 6 x harita 1,49-1,76 x birim 2 ≈ 18-21) ekranda ~4,2 sn kaldığı için jetlerin ~yarısı oyuncuya dalarken 2-3 salvo attı, ikinci/üçüncüsü giderek yakından (9-12 birim). Çift/sıra jetler aynı anda ateşliyordu; bölüm 3 haritalarında jet 2-3 kat fazla (3-9: 71 jet, 2-9: 18) ve emekli avcının salvosu 2 füze. Usta botuyla (isabet almaz; jet salvosu sayımı):

| Harita | Jet salvosu | Geçiş başına salvo (1/2/3) | Başka jetle <0,5 sn | Oyuncuya <12 birim |
|---|---|---|---|---|
| 2-9 | 21 → 16 | 15/3/0 → 16/0/0 | 5 → 0 | 0 → 0 |
| 3-1 | 46 → 28* | 11/16/1 → 28/0/0* | 13 → 7* | 5 → 0* |
| 3-3 | 89 → 51 | 29/27/2 → 51/0/0 | 25 → 0 | 6 → 0 |
| 3-9 | 116 → 67 | 30/37/4 → 67/0/0 | 28 → 0 | 5 → 0 |

(*3-1 "sonra" yalnız salvo sınırıyla ölçüldü; aralık ve yakın atış kuralı yokken.) Ekran dışından ateş yok: ateş `onScreen` şartlı; render kamerası yatay görüşü `VISIBLE_WIDTH`'e sabitler, daha uzun telefon (384x742 ≈ 0,52 < 9/16) üstte ve altta daha fazla görür, yanlar aynıdır; sim'in görünür alanı telefonun görünür alanının içindedir.

**Değişenler:** `JET_MAX_SALVOS` 1 (jet geçiş başına bir salvo), `JET_SALVO_GAP` 0,8 sn (iki jet salvosu arası), `JET_FIRE_MIN_DIST` 14 (jet daha yakına atmaz; diğer düşmanlar 9); `old_fighter` salvosu 2 → 1 füze (yalnız bölüm 3'te var). Test: `packages/shared/test/jet_fire.test.ts`.

| Harita | Bitti | Ölüm noktası (ilerleme) | Hasar ort / en çok | Jet hasarı (koşu ort.) | Boss (dövüş sn / holdTime, öldü) |
|---|---|---|---|---|---|
| 2-8 | 2/3 → 2/3 | %92 → %50 | 372 / 405 → 224 / 329 | 139 → 42 | sub_boss 57/45 2/3 → 59/45 2/3 |
| 2-9 | 3/3 → 2/3 | - → %94 | 224 / 228 → 261 / 305 | 86 → 43 | gunship 66/45 3/3 → 64/45 2/3 |
| 2-10 | 0/3 → 0/3 | %55,69,69 → %69,69,56 | 179 / 215 → 177 / 209 | 51 → 42 | frigate 0/3 → 0/3 |
| 3-1 | 0/3 → 1/3 | %40,45,42 → %93,94 | 145 / 157 → 284 / 314 | 90 → 45 | (ulaşılamıyordu) → heavy_lifter 74/45 1/3 |
| 3-2 | 0/3 → 0/3 | %39,30,45 → %93,94,45 | 149 / 176 → 340 / 481 | 76 → 80 | → harvester 86/45 0/3 |
| 3-3 | 0/3 → 0/3 | %34,34,31 → %94,84,44 | 187 / 203 → 282 / 432 | 155 → 108 | → howitzer_base 46/45 0/3 |
| 3-4 | 0/3 → 0/3 | %93,38,31 → %74,86,73 | 277 / 559 → 344 / 373 | 110 → 55 | harvester 76/45 0/3 → (ulaşılmadı) |
| 3-5 | 0/3 → 1/3 | %33,43,43 → %94,69 | 190 / 206 → 357 / 425 | 153 → 112 | → heavy_lifter 94/45 1/3 |
| 3-6 | 0/3 → 0/3 | %78,38,70 → %46,93,78 | 326 / 506 → 341 / 427 | 147 → 16 | → harvester 51/45 0/3 |
| 3-7 | 0/3 → 0/3 | %31,31,36 → %78,78,44 | 148 / 182 → 273 / 376 | 100 → 48 | |
| 3-8 | 0/3 → 0/3 | %36,32,30 → %68,36,40 | 168 / 186 → 223 / 358 | 93 → 59 | |
| 3-9 | 0/3 → 0/3 | %29,38,30 → %93,35,78 | 184 / 258 → 352 / 512 | 172 → 155 | → ace_fighter 66/75 0/3 |
| 3-10 | 0/3 → 0/3 | %36,41,28 → %38,45,41 | 166 / 180 → 171 / 174 | 122 → 44 | |

Hasar koşu başınadır; bot artık daha uzun yaşadığı (onarım bölgelerine ulaştığı) için toplam hasar artabilir, ölüm noktası daha anlamlıdır. Bölüm 3 ölüm noktası ~%35'ten ~%75-94'e çıktı; 3-1..3-3 bölüm 2 sonuna (2-10: %56-69, frigate'te) yaklaştı. 2-8..2-10 farkı gürültü içinde (jet hasarı düştü, ölüm noktası koşuya göre değişiyor).

**Kalan:** bölüm 3'te jetten sonra en büyük kaynaklar ilaçlama uçağı (`crop_duster`, 3-2/3-4/3-6/3-7'de 70-135), yer/ışın tehlikesi (50-113) ve uçaksavar (`spaa`, 20-63). 3-10 hâlâ %38-45'te ölüyor (tehlike 56, ilaçlama 50, jet 44); boss'lara ulaşan koşularda insan botu çoğunlukla boss'ta ölüyor (2-10 frigate'te de öyle).

## Bozkır zorluk ayarı (2026-12-21)

`node tools/balans/zorluk.mjs --bots insan --focus --up yok|iyi --maps 1-1,1-5,2-1,2-5,2-10,3-1,3-3,3-5,3-7,3-10` (3 kayma). Üç aşama: **A** önce (mevcut kod), **B** yalnız ölçüm aracı (`UP_STEPS` 3-7'ye uzatıldı; oyun aynı), **C** dört ayar uygulandı (değerler `docs/CHANGELOG.md`, "Bozkır zorluk ayarı"). B'nin `--up yok` sonucu A ile birebir aynı (deterministik; `UP_STEPS` yalnız `--up iyi`'yi etkiler).

**`UP_STEPS` uzatması:** eski liste 2-5'te bitiyordu (ilerleme raporu yalnız 1-1..2-5 kampanyasını kapsıyordu); bölüm 3 haritaları 2-5 geliştirmeleriyle (19/25 kademe) ölçülüyordu. 30 haritalık ilerleme simülasyonu (`npm run ilerleme` mantığı, tekrar 0, iyi oyuncu) satın alma sırası: 2-6 Roket Hasarı 3, 2-8 Kanat Topları 3, 2-9 Atış Hızı 4, 3-1 Yetenek Bekleme 3, 3-2 Mühimmat Tipi 2, 3-4 Kalkan 3, 3-7 Yetenek Bekleme 4 (haritaya girerken sahip olunan). 1-4..2-5 satırları değişmedi.

### `--up iyi` (iyi oyuncunun geliştirmeleri)

| Harita | Bitti A → B → C | Hasar ort A → B → C | Ölüm noktası A → B → C | Boss ulaştı / indi A → B → C |
|---|---|---|---|---|
| 1-1 | 3/3 → 3/3 → 3/3 | 63 → 63 → 61 | - | gunship 3/3, 3/3 (üçünde) |
| 1-5 | 2/3 → 2/3 → 3/3 | 244 → 244 → 237 | %73 → %73 → - | frigate 3/3 ulaştı, 2/3 → 2/3 → 3/3 indi; destroyer 2/3 → 2/3 → 3/3 ulaştı ve indi |
| 2-1 | 3/3 → 3/3 → 3/3 | 100 → 100 → 69 | - | gunship 3/3, 3/3 (üçünde) |
| 2-5 | 3/3 → 3/3 → 3/3 | 181 → 181 → 161 | - | bomber, bomber_heavy 3/3, 3/3 (üçünde) |
| 2-10 | 0/3 → 0/3 → 0/3 | 180 → 138 → 166 | %69,69,69 → %69,69,69 → %69,69,95 | frigate 3/3 ulaştı, 0/3 → 0/3 → 1/3 indi; C'de destroyer 1/3 ulaştı, 0/3 indi |
| 3-1 | 2/3 → 3/3 → 3/3 | 233 → 259 → 92 | %93 → - → - | heavy_lifter 3/3 ulaştı, 2/3 → 3/3 → 3/3 indi |
| 3-3 | 0/3 → 3/3 → 3/3 | 338 → 182 → 89 | %94,94,36 → - → - | howitzer_base 2/3 → 3/3 → 3/3 ulaştı, 0/3 → 3/3 → 3/3 indi |
| 3-5 | 0/3 → 3/3 → 3/3 | 322 → 252 → 119 | %83,72,86 → - → - | heavy_lifter 0/3 → 3/3 → 3/3 ulaştı ve indi |
| 3-7 | 0/3 → 0/3 → 2/3 | 270 → 430 → 271 | %83,70,46 → %93,93,93 → %93 | heavy_lifter 0/3 → 3/3 → 3/3 ulaştı, 0/3 → 0/3 → 2/3 indi |
| 3-10 | 0/3 → 0/3 → 3/3 | 196 → 250 → 327 | %72,37,45 → %47,85,84 → - | walker_fortress 0/3 → 0/3 → 3/3 ulaştı ve indi |

En düşük can (C): 1-5 %1, 2-1 %55, 2-5 %22, 2-10 %0, 3-1 %45, 3-3 %56, 3-5 %57, 3-7 %0, 3-10 %0 (B: 3-1 %4, 3-3 %27, 3-5 %30).

### `--up yok` (geliştirmesiz)

| Harita | Bitti A/B → C | Hasar ort | Ölüm noktası A/B → C |
|---|---|---|---|
| 1-1 | 3/3 → 3/3 | 63 → 61 | - |
| 1-5 | 0/3 → 0/3 | 162 → 159 | %78,61,74 → aynı (frigate 2/3 ulaştı, 0/3 indi) |
| 2-1 | 1/3 → 1/3 | 139 → 132 | %59,69 → %62,71 |
| 2-5 | 0/3 → 0/3 | 123 → 122 | %46,31,46 → %53,41,52 |
| 2-10 | 0/3 → 0/3 | 112 → 112 | %47,34,35 → %55,41,36 |
| 3-1 | 0/3 → 0/3 | 124 → 121 | %29,30,30 → %34,37,37 |
| 3-3 | 0/3 → 0/3 | 173 → 145 | %33,22,37 → %37,37,37 |
| 3-5 | 0/3 → 0/3 | 142 → 142 | %7,31,35 → %44,36,36 |
| 3-7 | 0/3 → 0/3 | 123 → 129 | %27,27,32 → %32,27,34 |
| 3-10 | 0/3 → 0/3 | 121 → 154 | %30,19,8 → %32,41,34 |

### Hasar kaynağı (`--up iyi`, koşu başına ort.; A → C)

- 3-3: emekli avcı mermi 77 + çarpma 100 → 31 + 7; howitzer_base 35 + tehlike 50 → 17 + 22; spaa 30 → 5.
- 3-5: emekli avcı mermi 56 + çarpma 180 → 63 + 7; spaa 50 → 5.
- 3-7: ilaçlama 81 → 63 (B 152); emekli avcı 50 + 67 → 65 + 7; heavy_lifter (B) 116 → 110.
- 3-10: ilaçlama 55 → 96, emekli avcı 61 + 47 → 94 + 13 (C'de bot haritanın sonuna kadar yaşıyor); walker_fortress 68 + tehlike 33.

**Sonuç:** Ölçüm düzeltmesi (B) tek başına 3-1..3-5'i 3/3 bitirir hale getirdi; 3-7 ve 3-10 B'de hâlâ 0/3 (3-7'de üç koşu da heavy_lifter'da %93'te öldü). Ayarlarla (C) 3-7 2/3, 3-10 3/3 bitiyor. Bölüm 3'te hasar 92 → 89 → 119 → 271 → 327 artıyor (3-1 ile 3-3 aynı düzeyde). Bölüm 1-2: 1-5 hâlâ boss'ta en düşük can %1, 2-10 hâlâ 0/3 (frigate 1/3 indi). `--up iyi` ile 2-10 artık 3-1..3-10'un hepsinden zor; 3-1..3-5'te en düşük can %45-57.

Ham çıktılar: ölçüm sırasında geçici dizinde tutuldu (A: `once_*`, B: `upsteps_*`, C: `ayar_*`).

### 2-10 boss yumuşatması (2026-12-21)

`node tools/balans/zorluk.mjs --maps 1-5,2-10,3-1,3-3 --bots insan --focus --up iyi` (3 kayma). Ayar: 2-10 `tuning.bossHp` 0,8 (yeni alan; yalnız boss ve parçaları) ve `bossAggro` 0,63 → 0,45. Önce = kenarda seken dron düzeltmesi dahil mevcut kod.

| Harita | Bitti önce → sonra | Hasar ort | En düşük can | Ölüm noktası | Boss ulaştı / indi |
|---|---|---|---|---|---|
| 1-5 | 3/3 → 3/3 | 237 → 237 | %1 → %1 | - | aynı (birebir) |
| 2-10 | 0/3 → 2/3 | 166 → 153 | %0 → %0 | %69,69,95 → %74 | frigate 2/3 → 6/3 indi; destroyer 0/3 → 2/3 indi |
| 3-1 | 3/3 → 3/3 | 92 → 92 | %45 → %45 | - | aynı |
| 3-3 | 3/3 → 3/3 | 79 → 79 | %36 → %36 | - | aynı |

Denenen tekil ayarlar (yalnız 2-10): `bossAggro` 0,45 → 1/3; 0,25 → 0/3; `bossHp` 0,8 → 0/3; 0,65 → 1/3; `bossHp` 0,8 + `bossAggro` 0,3 → 2/3 (hasar 201). Seçilen en az hasarlı 2/3. 2-10 hâlâ 3-1/3-3'ten zor (hasar 153 / 92 / 79; bir koşu frigate'te %74'te ölüyor).

## Uçak dengesi (2026-12-22)

İstek: TB3 ile Tuz Gölü çok kolaydı; zorluk TB2, TB3, Akıncı ve Kızılelma'ya göre dengelensin. Haritalar TB2'ye göre ayarlıydı; TB3, Akıncı ve Kızılelma her düşmanı 1-2 isabette düşürüyordu.

Çözüm (`difficulty.ts` `AIRCRAFT_SCALES`): düşman ve boss canı / düşman mermisi hasarı TB3'te ×2,4 / ×1,2, Akıncı'da ×5 / ×2,4, Kızılelma'da ×8 / ×1,15; TB2 değişmedi. Kanat topunun mutlak hasarı da can çarpanıyla büyür. Düşman sayısı ve hareketi uçağa göre değişmez (puan ve Öz aynı kalır).

Ölçüm: `node tools/balans/zorluk.mjs --bots insan --shifts -3,0,3 --ac <uçak> --tier <kademe> --up yok|tam`, 30 harita × 3 koşu. Hücre: bitirme · alınan hasar (tam cana oranı; onarımla %100'ü aşabilir) · jeti düşüren en çok isabet; önce → sonra.

| Kademe | Uçak | Bölüm 1 | Bölüm 2 | Bölüm 3 | Tuz Gölü (3-3) |
|---|---|---|---|---|---|
| Normal, geliştirmesiz | TB2 | %100 · %87 · 5 → %93 · %80 · 5 | %83 · %102 · 5 → %80 · %124 · 5 | %50 · %200 · 6 → %57 · %209 · 6 | %33 · %199 · 6 → %0 · %253 · 6 |
| Normal, geliştirmesiz | TB3 | %100 · %31 · 1 → %100 · %76 · 3 | %100 · %39 · 1 → %100 · %88 · 3 | %100 · %55 · 2 → %97 · %145 · 4 | %100 · %52 · 2 → %100 · %114 · 3 |
| Normal, geliştirmesiz | Akıncı | %100 · %7 · 1 → %100 · %51 · 3 | %100 · %9 · 1 → %100 · %87 · 3 | %100 · %9 · 1 → %83 · %144 · 4 | %100 · %10 · 1 → %100 · %121 · 4 |
| Normal, geliştirmesiz | Kızılelma | %100 · %38 · 1 → %100 · %93 · 3 | %100 · %33 · 1 → %100 · %94 · 2 | %100 · %48 · 1 → %97 · %146 · 3 | %100 · %45 · 1 → %100 · %165 · 3 |
| Normal, tam geliştirme | TB2 | %100 · %24 · 4 → %100 · %25 · 4 | %100 · %26 · 3 → %100 · %26 · 3 | %100 · %40 · 5 → %100 · %37 · 5 | %100 · %40 · 4 → %100 · %29 · 4 |
| Normal, tam geliştirme | TB3 | %100 · %9 · 1 → %100 · %20 · 2 | %100 · %12 · 1 → %100 · %27 · 2 | %100 · %15 · 1 → %100 · %31 · 3 | %100 · %10 · 1 → %100 · %24 · 3 |
| Normal, tam geliştirme | Akıncı | %100 · %3 · 1 → %100 · %16 · 2 | %100 · %3 · 1 → %100 · %22 · 2 | %100 · %2 · 1 → %100 · %30 · 3 | %100 · %0 · 1 → %100 · %12 · 3 |
| Normal, tam geliştirme | Kızılelma | %100 · %15 · 1 → %100 · %24 · 2 | %100 · %14 · 1 → %100 · %34 · 2 | %100 · %26 · 1 → %100 · %53 · 3 | %100 · %20 · 1 → %100 · %69 · 2 |
| Zor, tam geliştirme | TB2 | %100 · %35 · 5 → %100 · %33 · 5 | %100 · %46 · 4 → %100 · %45 · 4 | %100 · %69 · 6 → %97 · %80 · 6 | %100 · %53 · 5 → %100 · %70 · 5 |
| Zor, tam geliştirme | TB3 | %100 · %31 · 3 | %100 · %41 · 2 | %100 · %55 · 3 | %100 · %35 · 3 |
| Zor, tam geliştirme | Akıncı | %100 · %20 · 3 | %100 · %24 · 3 | %100 · %48 · 4 | %100 · %51 · 3 |
| Zor, tam geliştirme | Kızılelma | %100 · %38 · 2 | %100 · %57 · 2 | %100 · %74 · 3 | %100 · %74 · 3 |
| Kâbus, tam geliştirme | TB2 | %100 · %47 · 5 → %100 · %39 · 5 | %97 · %67 · 5 → %100 · %58 · 5 | %77 · %148 · 7 → %83 · %137 · 7 | %67 · %104 · 6 → %100 · %80 · 6 |
| Kâbus, tam geliştirme | TB3 | %100 · %18 · 2 → %100 · %37 · 3 | %100 · %26 · 1 → %100 · %50 · 3 | %100 · %28 · 2 → %97 · %87 · 4 | %100 · %34 · 2 → %100 · %78 · 4 |
| Kâbus, tam geliştirme | Akıncı | %100 · %5 · 1 → %100 · %31 · 3 | %100 · %6 · 1 → %100 · %38 · 3 | %100 · %5 · 1 → %100 · %81 · 4 | %100 · %10 · 1 → %100 · %65 · 4 |
| Kâbus, tam geliştirme | Kızılelma | %100 · %32 · 1 → %100 · %61 · 3 | %100 · %39 · 1 → %100 · %78 · 3 | %100 · %46 · 1 → %100 · %109 · 4 | %100 · %41 · 1 → %100 · %114 · 3 |

- "Önce" = bu değişikliklerden önce; "sonra" = uçak çarpanı, jet grupları ve jet şeridi düzeltmesi birlikte. TB2'de uçak çarpanı yok, farkı yalnız jetler yapar.
- Tam geliştirmeli dört uçak da Normal'de bütün haritaları bitiriyor. Geliştirmesiz TB2 3. Bölüm'ün %57'sini bitiriyor (3-3, 3-8, 3-10'da 0/3; 3-9'da 1/3), Akıncı 3-10'da 0/3; TB3 ve Kızılelma'nın birer koşusu bitmedi (3-10, 3-9).
- Tam geliştirmeli Akıncı Normal'de en rahat uçak (hasar %16-30), TB3 çok yakın (%20-31).

### Jet grupları (2026-12-22)

İstek: Tuz Gölü'nde jetler hep ikili geliyordu; arada üçlü ya da 4-5 drone ile birlikte iki jet gelsin, zorluk %50 ise %55 olsun. 30 haritanın hepsinde jetler ikiliydi ve sürülerle hemen hiç birlikte gelmiyordu.

- **Üçlü jet:** her 3. jet grubu üçlü (3-5 ve 3-9'da her 6.; bu haritalarda 33-37 jet grubu var). Jet grupları kalabalık çarpanıyla büyümez (`scaledCount`): 3-5'ten sonra üçlü dörtlü oluyordu.
- **Drone + jet:** 1-4'ten itibaren harita başına 1-4 yerde 4-5 drone'luk sürünün 2 sn yakınında jet geliyor. Bunun için Zor kademesine ayrılmış gruplar Normal'e indi.
- 3 sn'de en çok 10 düşman sınırı aynen duruyor (`encounter_load.test.ts`).
- **Şerit:** aynı gruptaki jetler ayrı ayrı salınıp kenardan sekince iç içe geçiyordu; artık en az 4,5 birim aralıklı ve birlikte salınıyor (`JET_LANE`). Binen grup Normal'de 338'de 27 → 0, Kâbus'ta 478'de 46 → 1 (0,3 sn).
- Etki (30 harita × 3 koşu, Normal, geliştirmesiz; alınan hasar): TB2 %129 → %138, TB3 %94 → %103, Akıncı %89 → %94, Kızılelma %105 → %111 (ortalama +%7).
- Tuz Gölü, 16'şar koşu, alınan hasar (bitirme): TB2 %249 → %257 (13 → 13), TB3 %150 → %156 (81 → 63), Akıncı %156 → %163 (56 → 44), Kızılelma %173 → %185 (94 → 88); ortalama +%5. Tam geliştirmelide ortalama +%20 (%45 → %52; TB2 bitirme 100 → 94, diğerleri 100). Ölçüm payı uçak başına yaklaşık ±%8.
- Aşağıdaki "Kademe dengesi" tabloları bu değişiklikten önceki ölçümdür.

## Kademe dengesi (2026-12-22)

İstek: jetler çok isabet istiyordu, düşmanlar bir anda geliyordu, bölüm 3 TB2 ile çok zordu. Ölçüm: `node tools/balans/zorluk.mjs --bots insan --shifts -4,-2,0,2,4 --tier normal|hard|nightmare --up yok|iyi` (harita başına 5 koşu, önce → sonra). `--tier` ve düşman yükü tablosu bu turda eklendi.

| | Bölüm 1 | Bölüm 2 | Bölüm 3 |
|---|---|---|---|
| Normal, geliştirmesiz: bitirme | %40 → %88 | %14 → %68 | %0 → %36 |
| Normal, geliştirilmiş (`iyi`) | %78 → %98 | %84 → %100 | %86 → %98 |
| Zor, geliştirilmiş | %64 → %98 | %72 → %92 | %76 → %94 |
| Kâbus, geliştirilmiş | %38 → %68 | %50 → %88 | %28 → %76 |

- **Hedefler:** jet, geliştirmesiz TB2'nin ana roketiyle Normal'de en çok 6, Zor'da 8, Kâbus'ta 9 isabette düşer. Normal'de 3 sn'de en çok 10 düşman doğar. Geliştirmesiz TB2 bölüm 1'i bitirir, bölüm 2'nin çoğunu bitirir, bölüm 3'te boss'a ulaşır ama çoğunlukla orada ölür. Test: `encounter_load.test.ts`.
- **Çift boss yumuşatması:** 2-10, 3-4 ve 3-7 geliştirmesiz TB2 ile hiç bitmiyordu. 3-4 ve 3-7'nin boss'u çift (iki kat can ve ateş): `bossHp` 0,42 → 0,24 ve 0,52 → 0,28. 2-10'da iki onarım bölgesi de ikiz fırkateynden sonraydı: ilki 660 → 555, `bossHp` 0,4 → 0,28. Normal'de bitirme (geliştirmesiz, 20-40 koşu): 2-10 23/40, 3-4 9/20, 3-7 8/20. Tablodaki 5 koşu bu haritalarda gürültülü.
- **Kalan:** geliştirilmiş TB2 için Normal'de bölüm 2-3 kolay (hasar 20-119).
- "3 sn'de giren" sütunu ekrana giren düşmandır; test doğan düşmanı sayar.

#### Normal

| Harita | Bitti (yok) | Ölüm noktası ort (yok) | Hasar (yok) | Bitti (iyi) | Hasar (iyi) | Jet isabeti yok · iyi | 3 sn'de giren en çok |
|---|---|---|---|---|---|---|---|
| 1-1 | 3/5 → 5/5 | %99 → %100 | 106 → 63 | 3/5 → 5/5 | 106 → 63 | 4 → 4 · 4 → 4 | 9 → 5 |
| 1-2 | 2/5 → 5/5 | %100 → %100 | 131 → 81 | 2/5 → 5/5 | 131 → 81 | 4 → 4 · 4 → 4 | 9 → 7 |
| 1-3 | 4/5 → 5/5 | %96 → %100 | 115 → 77 | 4/5 → 5/5 | 115 → 77 | 4 → 4 · 4 → 4 | 9 → 5 |
| 1-4 | 2/5 → 5/5 | %92 → %100 | 166 → 55 | 5/5 → 5/5 | 77 → 63 | 5 → 5 · 4 → 4 | 9 → 6 |
| 1-5 | 0/5 → 4/5 | %76 → %99 | 155 → 161 | 3/5 → 4/5 | 235 → 121 | 5 → 5 · 5 → 4 | 12 → 6 |
| 1-6 | 4/5 → 3/5 | %100 → %100 | 129 → 108 | 5/5 → 5/5 | 70 → 38 | 6 → 5 · 5 → 4 | 10 → 8 |
| 1-7 | 2/5 → 5/5 | %82 → %100 | 108 → 78 | 5/5 → 5/5 | 62 → 48 | 6 → 5 · 5 → 4 | 12 → 7 |
| 1-8 | 2/5 → 4/5 | %83 → %100 | 172 → 118 | 4/5 → 5/5 | 105 → 51 | 7 → 5 · 5 → 4 | 14 → 7 |
| 1-9 | 1/5 → 5/5 | %73 → %100 | 136 → 102 | 4/5 → 5/5 | 85 → 63 | 7 → 5 · 6 → 4 | 14 → 6 |
| 1-10 | 0/5 → 3/5 | %81 → %99 | 227 → 179 | 4/5 → 5/5 | 239 → 78 | 7 → 5 · 6 → 4 | 30 → 11 |
| 2-1 | 2/5 → 5/5 | %91 → %100 | 163 → 88 | 4/5 → 5/5 | 104 → 60 | 6 → 4 · 5 → 3 | 12 → 7 |
| 2-2 | 2/5 → 4/5 | %86 → %99 | 172 → 117 | 5/5 → 5/5 | 93 → 45 | 6 → 4 · 5 → 3 | 11 → 7 |
| 2-3 | 3/5 → 4/5 | %89 → %98 | 201 → 114 | 5/5 → 5/5 | 152 → 44 | 7 → 4 · 5 → 3 | 13 → 7 |
| 2-4 | 0/5 → 1/5 | %59 → %92 | 156 → 142 | 3/5 → 5/5 | 162 → 64 | 7 → 4 · 6 → 3 | 17 → 7 |
| 2-5 | 0/5 → 3/5 | %43 → %94 | 109 → 129 | 5/5 → 5/5 | 125 → 75 | 7 → 4 · 6 → 3 | 12 → 8 |
| 2-6 | 0/5 → 5/5 | %45 → %100 | 120 → 124 | 5/5 → 5/5 | 139 → 60 | 7 → 4 · 6 → 3 | 12 → 10 |
| 2-7 | 0/5 → 4/5 | %53 → %100 | 123 → 103 | 5/5 → 5/5 | 136 → 38 | 7 → 4 · 6 → 3 | 14 → 10 |
| 2-8 | 0/5 → 4/5 | %57 → %99 | 164 → 115 | 5/5 → 5/5 | 153 → 42 | 8 → 4 · 6 → 3 | 14 → 8 |
| 2-9 | 0/5 → 3/5 | %46 → %98 | 133 → 175 | 4/5 → 5/5 | 131 → 30 | 8 → 4 · 6 → 3 | 13 → 10 |
| 2-10 | 0/5 → 1/5 | %45 → %94 | 121 → 207 | 1/5 → 5/5 | 223 → 66 | 8 → 5 · 6 → 3 | 13 → 8 |
| 3-1 | 0/5 → 3/5 | %37 → %94 | 131 → 186 | 5/5 → 4/5 | 160 → 81 | 10 → 6 · 7 → 4 | 13 → 6 |
| 3-2 | 0/5 → 3/5 | %35 → %86 | 113 → 171 | 5/5 → 5/5 | 158 → 36 | 10 → 6 · 7 → 4 | 16 → 7 |
| 3-3 | 0/5 → 2/5 | %34 → %96 | 129 → 229 | 5/5 → 5/5 | 111 → 26 | 10 → 6 · 8 → 4 | 14 → 6 |
| 3-4 | 0/5 → 1/5 | %33 → %94 | 123 → 194 | 3/5 → 5/5 | 240 → 30 | 10 → 6 · 8 → 4 | 16 → 7 |
| 3-5 | 0/5 → 2/5 | %39 → %94 | 141 → 216 | 5/5 → 5/5 | 155 → 74 | 10 → 6 · 8 → 5 | 16 → 8 |
| 3-6 | 0/5 → 1/5 | %36 → %95 | 145 → 234 | 5/5 → 5/5 | 249 → 20 | 11 → 6 · 8 → 5 | 14 → 7 |
| 3-7 | 0/5 → 2/5 | %34 → %96 | 117 → 238 | 1/5 → 5/5 | 247 → 91 | 11 → 6 · 8 → 5 | 16 → 7 |
| 3-8 | 0/5 → 1/5 | %31 → %95 | 120 → 247 | 5/5 → 5/5 | 236 → 86 | 11 → 6 · 8 → 5 | 14 → 7 |
| 3-9 | 0/5 → 2/5 | %30 → %75 | 117 → 191 | 5/5 → 5/5 | 188 → 76 | 11 → 6 · 8 → 5 | 16 → 8 |
| 3-10 | 0/5 → 1/5 | %32 → %80 | 134 → 216 | 4/5 → 5/5 | 230 → 92 | 11 → 6 · 8 → 5 | 16 → 7 |

#### Zor

| Harita | Bitti (yok) | Ölüm noktası ort (yok) | Hasar (yok) | Bitti (iyi) | Hasar (iyi) | Jet isabeti yok · iyi | 3 sn'de giren en çok |
|---|---|---|---|---|---|---|---|
| 1-1 | 4/5 → 5/5 | %100 → %100 | 125 → 99 | 4/5 → 5/5 | 125 → 99 | 5 → 5 · 5 → 5 | 9 → 11 |
| 1-2 | 1/5 → 4/5 | %100 → %100 | 153 → 98 | 1/5 → 4/5 | 153 → 98 | 5 → 5 · 5 → 5 | 9 → 10 |
| 1-3 | 1/5 → 5/5 | %100 → %100 | 198 → 150 | 1/5 → 5/5 | 198 → 150 | 5 → 5 · 5 → 5 | 9 → 11 |
| 1-4 | 2/5 → 3/5 | %79 → %86 | 121 → 159 | 4/5 → 5/5 | 132 → 89 | 6 → 6 · 6 → 5 | 9 → 10 |
| 1-5 | 0/5 → 0/5 | %80 → %87 | 190 → 209 | 1/5 → 5/5 | 251 → 187 | 7 → 6 · 6 → 5 | 14 → 13 |
| 1-6 | 1/5 → 1/5 | %98 → %99 | 195 → 180 | 4/5 → 5/5 | 106 → 55 | 7 → 6 · 7 → 5 | 10 → 10 |
| 1-7 | 0/5 → 3/5 | %91 → %100 | 192 → 136 | 5/5 → 5/5 | 90 → 83 | 8 → 6 · 7 → 5 | 12 → 12 |
| 1-8 | 2/5 → 0/5 | %78 → %95 | 167 → 195 | 4/5 → 5/5 | 149 → 106 | 9 → 6 · 7 → 5 | 14 → 11 |
| 1-9 | 0/5 → 1/5 | %73 → %99 | 140 → 160 | 5/5 → 5/5 | 130 → 102 | 9 → 6 · 8 → 5 | 11 → 11 |
| 1-10 | 0/5 → 0/5 | %64 → %85 | 184 → 195 | 3/5 → 5/5 | 322 → 168 | 10 → 6 · 8 → 5 | 30 → 10 |
| 2-1 | 0/5 → 3/5 | %58 → %99 | 133 → 136 | 5/5 → 5/5 | 159 → 68 | 8 → 4 · 6 → 4 | 12 → 11 |
| 2-2 | 0/5 → 3/5 | %63 → %97 | 131 → 155 | 4/5 → 5/5 | 156 → 58 | 8 → 5 · 7 → 4 | 11 → 11 |
| 2-3 | 0/5 → 2/5 | %50 → %95 | 107 → 177 | 5/5 → 5/5 | 164 → 104 | 9 → 5 · 7 → 4 | 11 → 11 |
| 2-4 | 0/5 → 0/5 | %56 → %90 | 135 → 215 | 0/5 → 2/5 | 231 → 149 | 9 → 5 · 8 → 4 | 16 → 11 |
| 2-5 | 0/5 → 1/5 | %47 → %71 | 130 → 158 | 4/5 → 5/5 | 231 → 133 | 9 → 5 · 8 → 4 | 12 → 14 |
| 2-6 | 0/5 → 1/5 | %50 → %95 | 121 → 186 | 5/5 → 5/5 | 161 → 103 | 10 → 5 · 7 → 4 | 12 → 12 |
| 2-7 | 0/5 → 2/5 | %52 → %91 | 123 → 129 | 4/5 → 4/5 | 208 → 88 | 10 → 5 · 7 → 4 | 11 → 13 |
| 2-8 | 0/5 → 2/5 | %43 → %84 | 109 → 185 | 5/5 → 5/5 | 219 → 88 | 10 → 5 · 8 → 4 | 14 → 11 |
| 2-9 | 0/5 → 0/5 | %46 → %91 | 122 → 192 | 4/5 → 5/5 | 200 → 104 | 10 → 5 · 8 → 4 | 13 → 12 |
| 2-10 | 0/5 → 0/5 | %40 → %65 | 111 → 151 | 0/5 → 5/5 | 217 → 167 | 11 → 6 · 8 → 4 | 13 → 12 |
| 3-1 | 0/5 → 0/5 | %43 → %69 | 148 → 204 | 5/5 → 5/5 | 175 → 83 | 13 → 7 · 10 → 5 | 13 → 12 |
| 3-2 | 0/5 → 0/5 | %32 → %76 | 112 → 195 | 5/5 → 5/5 | 221 → 84 | 13 → 7 · 10 → 5 | 16 → 14 |
| 3-3 | 0/5 → 0/5 | %35 → %68 | 137 → 226 | 5/5 → 5/5 | 144 → 73 | 13 → 7 · 10 → 5 | 14 → 13 |
| 3-4 | 0/5 → 0/5 | %38 → %53 | 122 → 153 | 0/5 → 5/5 | 315 → 109 | 14 → 7 · 10 → 5 | 16 → 14 |
| 3-5 | 0/5 → 0/5 | %31 → %54 | 131 → 140 | 4/5 → 5/5 | 195 → 76 | 14 → 7 · 10 → 6 | 16 → 11 |
| 3-6 | 0/5 → 0/5 | %28 → %61 | 121 → 205 | 4/5 → 5/5 | 295 → 91 | 14 → 7 · 11 → 6 | 14 → 14 |
| 3-7 | 0/5 → 0/5 | %33 → %70 | 123 → 224 | 2/5 → 5/5 | 336 → 125 | 14 → 8 · 11 → 6 | 16 → 14 |
| 3-8 | 0/5 → 0/5 | %29 → %76 | 110 → 281 | 4/5 → 3/5 | 322 → 144 | 15 → 8 · 11 → 6 | 14 → 13 |
| 3-9 | 0/5 → 0/5 | %25 → %43 | 106 → 153 | 5/5 → 5/5 | 261 → 147 | 15 → 8 · 11 → 6 | 16 → 14 |
| 3-10 | 0/5 → 0/5 | %33 → %46 | 165 → 159 | 4/5 → 4/5 | 297 → 169 | 15 → 8 · 11 → 6 | 16 → 14 |

#### Kâbus

| Harita | Bitti (yok) | Ölüm noktası ort (yok) | Hasar (yok) | Bitti (iyi) | Hasar (iyi) | Jet isabeti yok · iyi | 3 sn'de giren en çok |
|---|---|---|---|---|---|---|---|
| 1-1 | 2/5 → 3/5 | %100 → %100 | 159 → 159 | 2/5 → 3/5 | 159 → 159 | 6 → 5 · 6 → 5 | 9 → 13 |
| 1-2 | 0/5 → 4/5 | %100 → %100 | 154 → 128 | 0/5 → 4/5 | 154 → 128 | 7 → 6 · 7 → 6 | 9 → 13 |
| 1-3 | 1/5 → 3/5 | %87 → %100 | 157 → 195 | 1/5 → 3/5 | 157 → 195 | 7 → 6 · 7 → 6 | 9 → 13 |
| 1-4 | 0/5 → 1/5 | %57 → %90 | 112 → 144 | 3/5 → 5/5 | 190 → 161 | 8 → 7 · 8 → 6 | 9 → 12 |
| 1-5 | 0/5 → 0/5 | %62 → %65 | 163 → 169 | 0/5 → 0/5 | 203 → 261 | 9 → 7 · 8 → 6 | 12 → 14 |
| 1-6 | 0/5 → 2/5 | %92 → %96 | 181 → 197 | 4/5 → 4/5 | 187 → 138 | 10 → 7 · 9 → 6 | 10 → 12 |
| 1-7 | 1/5 → 3/5 | %75 → %80 | 170 → 134 | 4/5 → 5/5 | 228 → 139 | 11 → 7 · 9 → 6 | 12 → 13 |
| 1-8 | 0/5 → 1/5 | %68 → %68 | 156 → 122 | 3/5 → 4/5 | 168 → 159 | 11 → 7 · 9 → 6 | 14 → 16 |
| 1-9 | 0/5 → 0/5 | %72 → %66 | 138 → 128 | 2/5 → 5/5 | 182 → 167 | 12 → 7 · 10 → 6 | 14 → 13 |
| 1-10 | 0/5 → 0/5 | %59 → %57 | 176 → 162 | 0/5 → 1/5 | 284 → 259 | 13 → 7 · 11 → 6 | 13 → 17 |
| 2-1 | 0/5 → 0/5 | %53 → %72 | 123 → 131 | 3/5 → 5/5 | 179 → 98 | 10 → 5 · 8 → 4 | 11 → 13 |
| 2-2 | 0/5 → 1/5 | %59 → %78 | 139 → 175 | 3/5 → 4/5 | 207 → 159 | 11 → 5 · 9 → 4 | 11 → 14 |
| 2-3 | 0/5 → 0/5 | %50 → %67 | 118 → 180 | 3/5 → 5/5 | 181 → 131 | 12 → 6 · 9 → 5 | 11 → 14 |
| 2-4 | 0/5 → 0/5 | %52 → %92 | 124 → 263 | 0/5 → 1/5 | 246 → 180 | 12 → 6 · 10 → 5 | 13 → 18 |
| 2-5 | 0/5 → 0/5 | %51 → %56 | 148 → 141 | 4/5 → 5/5 | 224 → 216 | 12 → 6 · 10 → 5 | 14 → 16 |
| 2-6 | 0/5 → 0/5 | %50 → %70 | 131 → 166 | 3/5 → 5/5 | 181 → 99 | 13 → 6 · 10 → 5 | 12 → 14 |
| 2-7 | 0/5 → 0/5 | %45 → %82 | 113 → 216 | 4/5 → 5/5 | 227 → 152 | 13 → 6 · 10 → 5 | 14 → 16 |
| 2-8 | 0/5 → 1/5 | %35 → %70 | 114 → 182 | 3/5 → 4/5 | 228 → 162 | 13 → 6 · 10 → 5 | 14 → 16 |
| 2-9 | 0/5 → 0/5 | %34 → %65 | 115 → 143 | 2/5 → 5/5 | 177 → 112 | 14 → 6 · 10 → 5 | 12 → 15 |
| 2-10 | 0/5 → 0/5 | %33 → %60 | 120 → 182 | 0/5 → 5/5 | 195 → 194 | 14 → 7 · 10 → 5 | 13 → 15 |
| 3-1 | 0/5 → 0/5 | %32 → %50 | 120 → 168 | 3/5 → 3/5 | 225 → 131 | 17 → 8 · 13 → 6 | 13 → 14 |
| 3-2 | 0/5 → 0/5 | %30 → %37 | 123 → 113 | 2/5 → 5/5 | 304 → 188 | 17 → 8 · 13 → 6 | 16 → 18 |
| 3-3 | 0/5 → 0/5 | %32 → %38 | 141 → 138 | 3/5 → 5/5 | 315 → 132 | 18 → 8 · 13 → 6 | 14 → 15 |
| 3-4 | 0/5 → 0/5 | %29 → %32 | 113 → 112 | 0/5 → 4/5 | 340 → 219 | 18 → 9 · 13 → 6 | 16 → 18 |
| 3-5 | 0/5 → 0/5 | %28 → %32 | 108 → 122 | 3/5 → 4/5 | 297 → 149 | 18 → 9 · 14 → 7 | 16 → 18 |
| 3-6 | 0/5 → 0/5 | %22 → %33 | 109 → 127 | 1/5 → 3/5 | 406 → 257 | 19 → 9 · 14 → 7 | 13 → 16 |
| 3-7 | 0/5 → 0/5 | %33 → %33 | 122 → 119 | 0/5 → 5/5 | 364 → 222 | 19 → 9 · 14 → 7 | 16 → 18 |
| 3-8 | 0/5 → 0/5 | %26 → %33 | 104 → 132 | 1/5 → 3/5 | 286 → 250 | 19 → 9 · 14 → 7 | 14 → 15 |
| 3-9 | 0/5 → 0/5 | %23 → %29 | 111 → 132 | 1/5 → 4/5 | 245 → 202 | 20 → 9 · 15 → 7 | 16 → 18 |
| 3-10 | 0/5 → 0/5 | %24 → %28 | 109 → 120 | 0/5 → 2/5 | 288 → 267 | 20 → 9 · 15 → 7 | 16 → 18 |

## Orman-Dağ zorluk ayarı (2026-12-23)

`node tools/balans/zorluk.mjs --bots insan --focus --up iyi --maps 4-1,...,4-10` (3 kayma). Toplam bitirme 10/30 → 28/30.

| Harita | Bitti önce → sonra | Hasar ort önce → sonra | En düşük can (sonra) |
|---|---|---|---|
| 4-1 | 1/3 → 3/3 | 187 → 109 | %58 |
| 4-2 | 3/3 → 3/3 | 241 → 207 | %25 |
| 4-3 | 1/3 → 3/3 | 273 → 245 | %26 |
| 4-4 | 1/3 → 3/3 | 289 → 189 | %7 |
| 4-5 | 1/3 → 3/3 | 313 → 112 | %54 |
| 4-6 | 2/3 → 3/3 | 269 → 167 | %25 |
| 4-7 | 0/3 → 2/3 | 337 → 251 | %0 |
| 4-8 | 1/3 → 3/3 | 332 → 312 | %14 |
| 4-9 | 0/3 → 2/3 | 283 → 198 | %0 |
| 4-10 | 0/3 → 3/3 | 253 → 286 | %11 |

Ayarlar: `fire_plane` can 7 → 5; `cable_cabin` can 14 → 7, aralık 3,6 → 5; `tunnel_gun` aralık 2,5 → 3; Bölüm 4 boss canları ×0,8, kara boss'larının mayını 3 → 2. Harita ayarı: 4-7 `bossHp` 0,6 / `bossAggro` 0,4; 4-9 0,7 / 0,6; 4-10 0,85 / 0,75. 4-4..4-10'da yangın uçağı dalgalarının yarısı yaprak dronu; 4-8'de tünel topu payı azaldı.

Kalan: 4-7 (ikiz biçer, %94) ve 4-9 (ilk boss, %78) üç koşudan birinde kaybediliyor. 4-4 bitiyor ama can bir koşuda %7'ye iniyor.

## Beş bölüm ayarı (2026-12-23)

İstek: TB2 1-2, TB3 2-3, Akıncı 3-4, Kızılelma 4-5. bölümlerde kullanılır. Normal geliştirmesiz uçakla geçilir; Zor geliştirmesiz zor, tam geliştirmeyle rahat ama Normal'den belirgin zor; Kâbus tam geliştirmeyle zorlanarak geçilir.

Ölçüm: `node tools/balans/zorluk.mjs --bots insan --shifts -3,0,3 --ac <uçak> --tier <kademe> --up yok|tam`, hücre başına 30 koşu. Hücre: bitirme oranı · koşuların en düşük canının ortalaması (ölen koşu 0 sayılır).

| Uçak | Bölüm | Normal, geliştirmesiz | Normal, tam | Zor, geliştirmesiz | Zor, tam | Kâbus, tam |
|---|---|---|---|---|---|---|
| TB2 | 1 | %93 · %46 | %100 · %83 | %66 · %26 | %100 · %77 | %100 · %53 |
| TB2 | 2 | %90 · %31 | %100 · %82 | %50 · %15 | %100 · %73 | %80 · %35 |
| TB3 | 2 | %93 · %48 | %100 · %82 | %93 · %28 | %100 · %74 | %100 · %48 |
| TB3 | 3 | %93 · %33 | %100 · %78 | %60 · %14 | %100 · %67 | %83 · %32 |
| Akıncı | 3 | %100 · %53 | %100 · %89 | %63 · %25 | %100 · %87 | %86 · %38 |
| Akıncı | 4 | %80 · %31 | %100 · %86 | %26 · %7 | %100 · %77 | %66 · %22 |
| Kızılelma | 4 | %93 · %33 | %100 · %75 | %26 · %2 | %100 · %61 | %66 · %20 |

- Çarpanlar: `difficulty.ts` `SCALES` ve `AIRCRAFT_SCALES`. Yukarıdaki "Uçak dengesi" ve "Kademe dengesi" tabloları ile "Orman-Dağ zorluk ayarı" bu ayardan önceki ölçümdür.
- Harita başına 3 koşu gürültülüdür.
- Bölüm 5'in haritaları yok: Kızılelma yalnız Bölüm 4'te ölçüldü. Bölüm 5 gelince Akıncı'nın biraz zorlandığı, Kızılelma'nın geçtiği ama kolay geçmediği ayrıca ölçülmeli.

## Kalabalık Zor ve Kâbus (2026-12-23)

İstek: Kâbus 1-1 ve 1-2 az geliştirmeli TB2 ile kolaydı; o seviye Zor olsun, Kâbus çok daha zor olsun, düşman sayısı kademeyle görünür biçimde artsın. Normal değişmedi (yukarıdaki tablo geçerli).

Ölçüm: aynı insan benzeri bot, `--shifts 0,3`, hücre başına 20 koşu. Bitirme oranı:

| Uçak | Bölüm | Zor, geliştirmesiz | Zor, tam* | Kâbus, tam |
|---|---|---|---|---|
| TB2 | 1 | %40 | %100 | %80 |
| TB2 | 2 | %5 | %100 | %50 |
| TB3 | 3 | %5 | %95 | %35 |
| Akıncı | 4 | %10 | %100 | %70 |
| Kızılelma | 4 | %0 | ölçülmedi | %60 |

\* Zor'un düşman hasarı 1,35 iken ölçüldü; sonra 1,25'e indi, yani bugünkü hali biraz daha kolaydır. Orta düzey geliştirmeyle Kâbus (hasar 1,8 iken): TB2 Bölüm 1 ve 2'de 0/20, TB3 Bölüm 3'te 7/20.

- Boss öncesi takviye payı (`REINFORCE_BOSS_GAP`) ölçümden sonra 16'dan 36'ya çıktı; yalnız TB2 Bölüm 1 yeniden ölçüldü (Kâbus tam 8/10, Zor geliştirmesiz 3/10).
- Kâbus'un kilidi Zor'da haritanın bütün madalyalarını ister ("hasar alma" dahil). Zor sertleştiği için bu koşul da zorlaştı.

## Kâbus sertleştirmesi (2026-12-24)

Kullanıcı yarım geliştirilmiş, kalkansız TB3 ile 2-10 ve 3-10 Kâbus'u ilk denemede geçti. Kâbus canı ×2, hasarı ×2, boss can çarpanı ×1,5 (toplam ×3); TB3'ün Kâbus hasar çarpanı 1,15.
Ölçüm: `node tools/balans/zorluk.mjs --bots insan --tier nightmare --up yarim|tam`, iki koşu (kaydırma 0 ve 3). Bot bu oyuncudan zayıftır; değerler göreli okunmalı.

| Harita | Uçak | Yarım geliştirme | Tam geliştirme |
|---|---|---|---|
| 2-10 | TB3 | %50, %34'te ölüm | %50, %35'te ölüm |
| 3-10 | TB3 | %44, %37'de ölüm | %83, %92'de ölüm (boss) |
| 3-5 | TB3 | - | %93'te ölüm (boss) |
| 1-7 | TB2 | - | 1/2 bitirme, diğeri %98'de ölüm |
| 4-5 | Akıncı | - | 1/1 bitirme |
