# Asset üretim yönergesi (v3 — yalnızca eksikler)

Bu dosyada **yalnızca henüz olmayan** assetler var. Bulunup oyuna eklenenler çıkarıldı. Kaynakları ve indirilen dosya adları: [ASSETS_LICENSES.md](ASSETS_LICENSES.md).

**Oyunda olanlar (burada tekrar edilmez):**
- Oyuncu: TB2.
- Düşman: sürü dronu (`swarm_drone`, 2026-12-03).
- Dekor: palmiye, 2 çalı, zeytin (`olive_2`), ev (`house_1`), 2 cami, 2 kule, 3 kayalık, küçük kaya, batık, iskele, 2 balıkçı teknesi.
- Zemin dokuları: kum, çakıllı ıslak kum, çimen.

## 1. Hangi Meshy modeli?

| Ne üretiyorsun | Meshy modeli | Kredi | Neden |
|---|---|---|---|
| **Oyuncu uçakları** ve boss'lar | **Meshy 7.5 – Flagship** | 20 | Ekranda en büyük ve sürekli görünen model; keskin detay burada fark eder. |
| **Düşmanlar** | **Meshy T2.5** | 5 | Az poligon, temiz yüzey; ekranda küçük ve kalabalıklar. |
| **Zemin dekoru** | **Meshy 6 Lite** | 5 | Zemine tepeden bir kez pişirilir; 2K doku yeterli. Beğenmezsen Flagship ile dene. |

"Otomatik" yerine modeli elle seç. Poligon ve dosya boyutu dert değil: ekleme aracı küçültür.

## 2. Genel kurallar (her modelde)

Kamera neredeyse tepeden bakıyor; model ekranda küçük görünüyor.

- **Görselden 3B (Image to 3D) tercih et.** Önce konsept görseli üret, beğendiğini 3B'ye çevir.
- Promptun sonuna hep şunu ekle:
  `single object, centered, plain white background, three-quarter top view, no ground, no base, no pedestal, no text`
- Tarz cümlesi (bütün modeller aynı oyundan çıkmış gibi görünsün):
  `semi-realistic stylized game asset, clean hand-painted PBR textures, slightly saturated colors, sunny Mediterranean lighting`
- **Tepeden okunurluk:** yukarı bakan yüzeyler (çatı, güverte, kanat üstü) detaylı ve renkli olsun. Alt taraf görünmez.
- **Taban/kaide olmasın:** tepeden bakışta disk gibi görünür. Çıkarsa tekrar üret.
- **Çok koyu doku olmasın:** ortalaması çok koyu dokuyu oyun yeterince açamıyor (gerekirse `npm run aydinlat`).
- İndirme: **GLB**, doku **açık**, dosya `assets/raw/` içine.

## 3. Oyuna ekleme

```
npm run model -- <ad> assets/raw/<dosya>.glb [boy] [dönüş-derecesi]
```

- Burun ekranda yukarı bakmıyorsa dönüş ekle (`90`, `180`, `270`).
- Dekorda aynı türden birkaç varyant: adın sonuna `_1`, `_2`... (ör. `house_2`).
- Oyunu yenile (F5). Yanlış görünen varsa söyle; boyut, ışık ve yönü ben ayarlarım.

## 4. Düşmanlar (Kovan tarafından ele geçirilmiş)

**Ortak görünüm:** Kovan adlı uzaylı yapı, insan makinelerini içeriden sarmış. Gövde koyu, üstünde mor-siyah organik şişkinlikler var. Parlayan çizgiler ve tek bir yeşil "göz" çekirdek her düşmanda aynı olsun: oyuncu düşmanı bu iki renkten tanır.

Her düşman promptunun sonuna ekle:
`infected by alien biomechanical growth, dark gunmetal and purple-black body, glowing magenta vein lines, one glowing toxic green core, no insignia, no flags, no text`

**Renk kuralı:** Düşmanlarda mavi ya da gri askerî boya kullanma. Oyuncu uçakları gri; ikisi karışmasın.

### `jet` — Avcı jet
- **Oyunda:** Ekranın yanlarından çapraz dalar, tek mermi atar. Ekranda kanat açıklığı ~2,8 birim (oyuncu uçağının yarısından biraz büyük).
- **Tepeden siluet:** keskin üçgen (delta) kanat, sivri burun. Tek bakışta "ok ucu" gibi okunmalı.
- **Ayırt edici:** kanat üstünde iki uzun mor damar, kuyrukta iki yeşil yanan egzoz.
- **Prompt:** `single-seat delta-wing fighter jet, sharp needle nose, twin engines with glowing exhausts, swept twin tail fins, organic alien growths along the spine`

### `gunboat` — Hücumbot
- **Oyunda:** Denizde kıyıya paralel ilerler, tek mermi atar, 1.000 puan. Ekranda boy ~5,8 birim.
- **Tepeden siluet:** dar, uzun, sivri burunlu tekne. Güvertede tek taret.
- **Ayırt edici:** güverteye yayılmış mor şişkinlikler, köprü üstünde yeşil göz.
- **Prompt:** `small military fast attack boat, pointed bow, single deck gun turret at the bow, low armored bridge, purple organic growths spreading over the deck`

### `helicopter` — Saldırı helikopteri
- **Oyunda:** Üstten girer, oyuncunun önünde ~7 sn asılı kalıp yana süzülür. 3 mermilik yelpaze ateş eder, sonra yandan çıkar. 400 puan. Ekranda rotor çapı ~3,8 birim.
- **Tepeden siluet:** ince uzun gövde ve uzun kuyruk. Gövdenin iki yanında kısa silah kanatçıkları var, en belirgin şekil büyük ana rotor.
- **Ayırt edici:** burun altında yeşil göz, kuyruk boyunca mor damar, kanatçık uçlarında roket kovanları.
- **Önemli:** Ana rotor modelde **ayrı bir parça** olursa oyunda döndürülür. Tek parça gelirse rotor dönmez; o zaman rotorsuz üretmek daha iyi (rotoru kod ekler).
- **Prompt:** `attack helicopter, slim tandem two-seat fuselage, long tail boom with small tail rotor, short stub wings with rocket pods, four-blade main rotor, insect-like alien growths on the cockpit`

### `corvette` — Korvet
- **Oyunda:** Haritanın sonunda gelen büyük gemi. Yavaştır ve dayanıklıdır, 3 mermilik yelpaze ateş eder, 3.000 puan. Ekranda boy ~9,5 birim: ekrandaki en büyük düşman.
- **Tepeden siluet:** hücumbottan belirgin uzun. Ön ve arkada birer taret, ortada köşeli köprü üstü ve radar direği, bir baca.
- **Ayırt edici:** güvertede çok sayıda mor şişkinlik, iki yanda boydan boya mor damar, köprü üstünde büyük yeşil göz.
- **Prompt:** `naval corvette warship, long sleek hull, two deck gun turrets fore and aft, angular superstructure bridge with radar mast, single funnel, large purple organic tumors bursting through the deck`

### M2'de gerekecek kara hedefleri (şimdiden üretilebilir)
- **Oyunda:** Kara hedefleri zeminde durur ya da yavaş gider. Tepeden bakışta taretleri dönebilir: **taret ayrı parça** olsun.

| Ad | Ekranda boy | Görünüm | Prompt |
|---|---|---|---|
| `tank` | ~3 | Kısa namlulu, geniş paletli tank. Taret üstünde yeşil göz. | `main battle tank, wide tracks, separate rotating turret with short thick cannon, alien growths covering the hull` |
| `aa_gun` | ~2,5 | Kum torbası çevrili mevzide çift namlulu uçaksavar. | `twin-barrel anti-aircraft gun emplacement, sandbag ring, separate rotating gun mount, purple alien roots spreading on the ground around it` |
| `sam` | ~3 | Kamyon üstünde 4'lü füze rampası. | `mobile surface-to-air missile launcher truck, four missile tubes on a rotating rack, alien growths on the cab` |
| `hive_node` | ~4 | Zemine kök salmış Kovan yuvası (vurulunca patlar, M2 görev hedefi). | `alien hive nest pod rooted into the ground, bulbous purple-black organic shell, glowing green core opening on top, tendrils spreading outward` |

## 5. Oyuncu uçakları (Flagship)

Gri askerî boya, gerçek uçağın şekli. Gerçeğe benzemezse gerçek uçağın üstten bir fotoğrafını görsel olarak ver (Image to 3D). Pervane ayrı parça olursa oyunda döner.

| Ad | Prompt |
|---|---|
| `tb3` | `Bayraktar TB3 style carrier-based military drone, grey naval paint, compact fuselage, shorter folding wings, V-tail, rear pusher propeller, sensor turret under nose` |
| `akinci` | `Bayraktar AKINCI style large combat drone, light grey paint, long wingspan, two turboprop engines on the wings, V-tail, four weapon pylons with missiles` |
| `kizilelma` | `Bayraktar KIZILELMA style unmanned stealth fighter jet, dark grey stealth paint, delta wing with canards, twin canted tails, single engine exhaust` |

## 6. Eksik zemin dekoru

Her türden 2–3 varyant yeterli.

| Ad | Neden eksik | Prompt |
|---|---|---|
| `house_2..4` | Şimdiki ev (`house_1`) koyu, ahşap, "ortaçağ" görünümlü. Akdeniz köyü hissi yok. | `whitewashed Aegean village house, flat roof terrace, blue wooden door and shutters` / `Mediterranean house, white walls, red terracotta tiled roof, small courtyard wall` / `two-storey stone house, terracotta roof, wooden balcony, potted plants on the roof` |
| `houseDome_1..2` | Kubbeli ev türünde model yok. | `small whitewashed chapel with a bright blue dome and a little bell tower` / `traditional white windmill, round stone tower, conical roof, wooden sails` |
| `cypress_1..2` | Servi türünde model yok; ormanda tek tip ağaç var. | `tall slender Italian cypress tree, dense dark green column-shaped foliage` |
| `olive_3..4` | Tek zeytin varyantı var, orman tekdüze. (`assets/raw/african_olive.glb` denenebilir.) | `old Mediterranean olive tree, thick twisted trunk, wide dense silver-green canopy, full and round from above` |

## 7. Eksik zemin dokuları

`npm run doku` ile eklenir (döşenebilir, tepeden çekilmiş doku olmalı; Megascans/Poly Haven "surface").

| Ad | Nerede kullanılacak |
|---|---|
| `dirt` | Köy yolları, tarla kenarları, tepelerin çıplak yamaçları |
| `rock_ground` | Yüksek tepelerin kayalık üstü (şu an düz gri renk) |

## 8. Yapay zekâ ile ÜRETME (kodla ya da hazır paketle)

| Ne | Nereden |
|---|---|
| Deniz, gökyüzü, bulut | Kodla çiziliyor |
| Patlama, duman, kıvılcım | Kodla; gerekirse Kenney Particle Pack (CC0) |
| Ses ve müzik (M7) | Hazır ücretsiz paketler; ayrıca liste verilecek |
