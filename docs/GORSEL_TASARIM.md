# Gökpençe: Düşman ve Hangar Tasarımları

Oyunun görsel kayıt belgesi. Bütün görseller Blender Python betikleriyle üretilir (`tools/blender/`).

## 0. Ortak görsel dil
- **Biçem:** düşük poligon, düz renkli yüzeyler, keskin kenarlar. Uçak ve gemi modelleriyle aynı aile.
- **Bulaşma (her ele geçirilmiş makinede):**
  - mor-siyah, kabarcıklı şişkinlik `#4a2a5c`,
  - parlayan magenta damarlar `#d940ff`,
  - tek yeşil "göz" `#8cff40` (düşman ağına bağlı).
- **Temiz taraf (filo):** zeytin yeşili, lacivert, turuncu iş tulumu; sıcak hangar ışığı.
- **Gerçek kişi, kurum, arma yok.** Yama ve yazılar kurgusal ("Gökpençe Filosu", pençe simgesi).

Üretim:
```
blender -b --factory-startup --python tools/blender/hangar_sahne.py
blender -b --factory-startup --python tools/blender/build_all.py -- <oyun_adı> --render <MUTLAK yol> --top
```
Çıktılar:
- Hangar: `apps/client/public/ui/hangar.jpg` (1080×1920, 9:16).
- Düşmanlar: `assets/raw/<ad>_blender.glb` → `npm run model -- <ad> assets/raw/<ad>_blender.glb`.

## 3. Hangar içi (arka plan)
Dikey 9:16 kare; oyun hangar ekranında uçağı **önüne, orta-alt bölgeye** koyar, o yüzden orta alan boş bırakılır.
- **Mimari:** dağa oyulmuş beton tonoz (yarım silindir), kalın kaburgalar, tavandan sarkan sıcak lambalar.
- **Arka duvar:** dev kapı, aralık; aralıktan soğuk mavi gün ışığı. Kapıda sarı-siyah şerit ve "BOYA YAŞ" levhası.
- **Sol:** Teknisyen tezgâhı: alet panosu, mengene, etiketli parça sandıkları ("BATTANIYE", "GULUMSE", "KAFEIN").
- **Sağ:** Laboratuvarın camlı dolabı: parlayan yeşil **Öz kristalleri**.
- **Zemin:** beton, sarı park çizgisi, ortada pençe amblemi.
- Işık: sıcak sarı tavan lambaları + kapıdan soğuk mavi; hafif sis.

## 4. Düşmanlar (Bölüm 1-3)
Kurallar (mevcut gemilerle aynı): `taret_N` ayrı nesne (oyun oyuncuya çevirir), `rotor_*` dikey eksende döner.
Kara modelleri zemine oturur (z=0 taban), deniz modelleri su hattı z=0.

| Oyun adı | Betik | Ad | Boy (m) | Bütçe (üçgen) | Tepeden siluet | Hareketli parça | Bulaşma izi |
|---|---|---|---|---|---|---|---|
| `tank` | `dusman_tank.py` | Tank | ~7 | ≤ 2.5k | Paletli dikdörtgen, ortada yuvarlak kule, uzun namlu | `taret_1` | kulede göz, motor kapağında şişkinlik |
| `apc` | `dusman_zirhli.py` | Zırhlı araç | ~6.5 | ≤ 2k | Sivri burunlu, 8 tekerlekli kutu | `taret_1` (küçük top) | sırtta damar ağı, kapakta göz |
| `aa_gun` | `dusman_ucaksavar.py` | Uçaksavar | ~4 | ≤ 1.8k | Kum torbalı çember içinde ikiz namlu | `taret_1` | kaidede şişkinlik, nişangâhta göz |
| `artillery` | `dusman_topcu.py` | Topçu | ~8 | ≤ 2.5k | Paletli gövde, çok uzun namlu | `taret_1` | namlu boyunca damar |
| `radar` | `dusman_radar.py` | Radar | ~4 | ≤ 1.5k | Kafes kule, dönen çanak | `rotor_radar` | çanağın ortası göz |
| `bunker` | `dusman_siginak.py` | Sığınak | ~5 | ≤ 1.2k | Altıgen beton kubbe, mazgal | – | çatıda büyük şişkinlik, mazgalda göz |
| `depot` | `dusman_depo.py` | Yakıt deposu | ~6 | ≤ 1.5k | Üç silindir tank, boru | – | tanklara sarılmış damarlar |
| `submarine` | `dusman_denizalti.py` | Denizaltı | ~16 | ≤ 2k | Uzun puro, ortada kule | – | kulede göz, sırtta spor kabarcıkları |
| `sea_mine` | `dusman_mayin.py` | Deniz mayını | ~1.6 | ≤ 600 | Boynuzlu küre | – | mor kabuk, tek göz |
| `spore_relay` | `dusman_role.py` | Spor rölesi | ~6 | ≤ 2k | Kayaya kök salmış dev kabarcık + anten | `rotor_role` (anten halkası) | rölenin kendisi bir ağ düğümü: iri göz |
| `hive_carrier` | `dusman_tasiyici.py` | Kovan taşıyıcısı (Bölüm 2 boss) | ~34 | ≤ 9k | Düz uçuş güverteli dev gemi, güvertede kovan kütlesi | `taret_1..4` | güvertenin yarısı şişkinlik, ortada dev göz |
| `walker_fortress` | `dusman_kale.py` | Yürüyen kale (Bölüm 3 boss) | ~18 | ≤ 8k | Dört bacaklı kale gövdesi, burçlar | `taret_1..3` | tepede tohum kapsülü (yeşil), damarlı bacaklar |

> `tank`, `aa_gun`, `radar`, `bunker`, `depot` oyunda zaten var (kod yer tutucusu); GLB manifest'e eklenince yerlerini alır.
> `apc`, `artillery`, `submarine`, `sea_mine`, `spore_relay`, `hive_carrier`, `walker_fortress` için `data/enemies.json` kaydı teknik ekipte; modelleri hazır bekler.
