# Gökpençe

Dikey (9:16) ekranda, NSosyal mobil WebView'ı hedefleyen 2.5B dikey kaydırmalı web shooter: harita ekranda yukarı akar. Telefonda tam ekran; masaüstü tarayıcıda ortada 9:16 çerçevede açılır.

- **Konu:** Eski bir göktaşı çukurunda bulunan yeşil kristal **Öz**, onu taşıyan *Yakamoz* gemisi Ege'de batınca denize karıştı ve ağa bağlı bütün makineleri ele geçirdi. Hiçbir ağa bağlanmamış tek filo olan **Gökpençe**'nin komutanısın: kıyıdan kratere uzanan 10 bölümlük kampanyada savaşırsın.
- **Oynanış:**
  - Ateş otomatiktir. Görev, gemiye ilk dokunuşla (ya da bir hareket tuşuyla) başlar; gemi parmağı arkadan sıçramadan takip eder.

    | Eylem | Dokunmatik | Klavye |
    |---|---|---|
    | Hareket | sürükleme | WASD / oklar |
    | Özel yetenek | çift dokunuş ya da düğme | Space |
    | Kalkan | düğme | B |
    | Duraklat | düğme | Esc / P |

  - Özel yetenek ve kalkan düğmeleri Ayarlar > Düğmeler'den ekranın soluna ya da sağına alınır (varsayılan sağ).

  - Dört uçak var; her birinin özel yeteneği farklıdır (temel bekleme 30 sn):

    | Uçak | Açılış | Yetenek |
    |---|---|---|
    | TB2 | baştan açık | **Lazer İşaretleme**: zırhlı kara araçlarını işaretler, 2 MAM-L bırakır |
    | TB3 | seviye 8 + 10.000 Öz | **İHA-122 Süpersonik Vuruş**: 2 İHA-122 en kalabalık kara/deniz kümelerini vurur |
    | AKINCI | seviye 13 + 25.000 Öz | **TOLUN-P & İHA-300**: ekrandaki sığınakları, kara ve deniz birimlerini vurur |
    | KIZILELMA | seviye 18 + 45.000 Öz | **GÖKDOĞAN & TEBER**: 4 GÖKDOĞAN hava hedeflerine, TEBER-82 bir kara/deniz hedefine gider |

  - Yetenekler ekranda vurabilecekleri hedef yokken basılamaz: TB2, TB3 ve AKINCI kara/deniz hedefi ister, KIZILELMA'ya hava hedefi de yeter; düğme "HEDEF YOK" yazar, bekleme harcanmaz.
  - Düşman düşünce **drop** düşebilir: silah (+1 roket, en çok 3; sonrası atış hızı), overdrive (8 sn güdümlü ve daha seri atış), onarım (azami canın %30'u), güçlendirilmiş mermi (8 sn, 1,5 kat hasar), delici roket (8 sn), Öz mıknatısı (8 sn) ve kalkan.
  - Her haritada 4 görev madalyası ve 3 zorluk kademesi (Normal, Zor, Kâbus) var. Bir kademede 4 madalyanın hepsi alınınca sonraki kademe açılır. Kademe, ana menüdeki ZORLUK düğmesiyle ya da haritadan seçilir.
  - **Sonsuz mod** (ana menü, baştan açık): yalnız skor için oynanır. Her etabın sonunda boss gelir, boss düşünce harita değişir ve düşman sertleşir; can ve güçlendirmeler taşınır, Öz ve madalya verilmez.
  - İlk görevde ve yeni bir şeyle ilk karşılaşmada eğitim kartları çıkar; anlatım telefona ve bilgisayara göre değişir (Ayarlar > EĞİTİM).
  - Düşmanlar **Öz** kristali saçar; çapı uçağın kanat açıklığı olan çembere giren kristal mıknatısla çekilip toplanır (Destek → Öz Mıknatısı çemberi büyütür). Görev sonunda Öz, pilot XP ve seviye verilir.
  - Hangar'da her uçak Öz ile ayrı geliştirilir; geliştirmeler 1-3 bitince açılır. 6 kategori: Ana Silah (atış hızı, roket hasarı, kanat topları), Gövde (zırh), Mühimmat (alan hasarı, güdümlü füze rampası), Destek (Öz mıknatısı), Yetenek (bekleme), Sarf (kalkan).
  - İlk 4 bölümün 40 haritası oynanabilir ve sırayla açılır: Kıyı (1-1…1-10), Takımada (2-1…2-10), Bozkır (3-1…3-10), Orman-Dağ (4-1…4-10). Her haritada boss var. Bölüm 5-10'un haritaları henüz yok.

Tasarım ve yol haritası: [docs/MVP_PLAN.md](docs/MVP_PLAN.md) · Değişiklikler: [docs/CHANGELOG.md](docs/CHANGELOG.md) · Asset promptları: [docs/ASSET_PROMPTS.md](docs/ASSET_PROMPTS.md) · Tasarım belgeleri ve uygulama planları: [docs/superpowers/](docs/superpowers/)

## Komutlar

```
npm install
npm run dev        # http://localhost:5176 (geliştirici modu açık)
npm test           # oyun mantığı testleri (Vitest)
npm run typecheck
npm run build      # oyuncu sürümü (geliştirici modu kapalı)
npm run build:dev  # ?dev=1 ile geliştirici modu açılabilen sürüm
npm run paket      # release/Gokpence.zip (Windows başlatıcısıyla)
npm run model -- <ad> <dosya.glb> [boy] [dönüş]   # yapay zekâ ile üretilen modeli oyuna ekler
npm run doku -- <ad> <resim|glb> [malzeme] [px]   # zemin dokusu ekler (public/textures/ground/<ad>.jpg)
npm run aydinlat -- <model.glb> [100]              # çok koyu dokulu modeli aydınlatır (yerinde)
npm run varliklar  # assets/raw'daki ham dosyalardan eksik modelleri ve dokuları üretir (--hepsi: hepsini baştan üretir)
npm run lod        # uzun 3B dekorların düşük üçgenli sürümlerini üretir (models/decor/lod/)
npm run hikaye     # docs/hikaye/gokpence/05_scenes/*.md → data/story/*.json (JSON'lar elle düzenlenmez)
npm run balance    # denge raporu: Öz/XP geliri ve maliyetler (docs/DENGE_RAPORU.md)
npm run ilerleme   # kampanya ilerleme simülasyonu
npm run zorluk     # haritaları botlarla oynatıp zorluğu ölçer
npm run bosluk     # haritalardaki düşmansız uzun aralıkları listeler
npm run kontrol    # bağımlılıklar yalnızca bu klasörden mi çözülüyor (dev/test/typecheck/build öncesi otomatik)
```

## Assetler (git'te yok)

Modeller, dokular ve sesler **lisans nedeniyle git'e konmaz**: Fab ve Sketchfab modelleri, Pixabay sesleri ve müzikleri oyundan ayrı dağıtılamaz. Bunlar ayrı bir yerde (ör. Drive) saklanır. `.gitignore` şunları dışarıda bırakır:

| Klasör | İçerik |
|---|---|
| `assets/raw/` | Ham modeller ve doku paketleri (indirilen/üretilen orijinaller) |
| `apps/client/public/models/**/*.glb` | Oyunun kullandığı küçültülmüş modeller |
| `apps/client/public/textures/ground/` | Zemin dokuları |
| `apps/client/assets/audio/**/*.mp3, .ogg, .wav` | Müzikler ve ses efektleri (mühimmat sesleri hariç: onlar git'te) |
| `assets/referance_images/` | Model üretimi için referans resimler |

Git'te yalnızca **tarifler** var:
- `apps/client/public/models/manifest.json`: her modelin kaynak dosyası, boyu, dönüşü, ışık ayarı (`light`), aydınlatma hedefi (`aydinlat`).
- `assets/dokular.json`: her zemin dokusunun kaynağı ve işleme ayarları (kırpma, aynalama, karşıtlık).

**Yeni bilgisayarda kurulum:**
1. `npm install`
2. Ham dosyaları `assets/raw/` içine koyun. Ya da saklanan küçültülmüş halleri doğrudan `apps/client/public/models/` ve `apps/client/public/textures/ground/` içine koyun; bu daha hızlı.
3. `npm run varliklar`: eksik olan model ve dokuları ham dosyalardan üretir. Hangi ham dosyanın eksik olduğunu da listeler. `npm run varliklar -- --hepsi` var olanları da baştan üretir.
4. Ses dosyalarını aşağıdaki düzende `apps/client/assets/audio/` içine koyun. Dönüştürme gerekmez, `npm run dev` kendiliğinden bulur.

**Ses dosyaları:**

```
apps/client/assets/audio/
  music/main_menu/      menü müzikleri (karışık sırayla çalar)
  music/ingame/         görev müzikleri (karışık sırayla çalar)
  sound_effects/        ses efektleri
```

- Müzik klasörlerine istenen adla istenen kadar dosya konabilir.
- Ses efektleri **dosya adındaki bir parçayla** eşleşir (ör. adında `small-explosion` geçen dosya dron patlaması olur). Hangi efektin hangi parçayı aradığı: `apps/client/src/audio/bank.ts` (`SAMPLE_MATCH`). Yeni bir dosya koyarken adında o parça geçsin.
- Her efektin ses düzeyi, başlangıç noktası ve süresi: `apps/client/src/audio/tuning.ts`.
- Bir efektin dosyası yoksa oyun yine açılır: o ses kodla üretilen yedek sesle (varsa) çalar ya da hiç çalmaz; müzik dosyası yoksa müzik çalmaz.

**Notlar:**
- Küçültme `npm run dev` ya da `build` sırasında otomatik yapılmaz. Yeni model `npm run model` ile eklenir ve `manifest.json`'a kendiliğinden yazılır. Yeni doku `npm run doku` ile eklenir ama tarife kendiliğinden yazılmaz: `assets/dokular.json`'a elle bir satır ekleyin.
- Dosyalar yoksa oyun yine açılır: uçak ve düşmanlar kodla çizilen yer tutucularla, zemin düz renkle, dekorsuz gelir.
- Baştan üretilen modeller, eski araç ayarlarıyla üretilmiş olanlardan biraz farklı olabilir (sadeleştirme oranı, WebP doku). Görünüm aynıdır.
- Lisanslar ve indirilen dosya adları: [docs/ASSETS_LICENSES.md](docs/ASSETS_LICENSES.md).


## Yapı

```
data/                 denge verisi (JSON): uçaklar, düşmanlar, puan, ekonomi, bölümler, haritalar (maps/<id>.json), hikâye (story/<id>.json, üretilir)
packages/shared/      render'dan bağımsız, deterministik oyun mantığı (sim/: dünya, arazi fonksiyonları; upgrades.ts: Hangar geliştirme kataloğu ve satın alma)
apps/client/
  src/render/         Babylon.js: sahne, arazi, su shader'ı, bulutlar, modeller, efektler, post-processing
  src/ui/             React + Motion: menü, dünya haritası, Hangar, hikâye, HUD, sonuç, ayarlar
  src/game/           akış denetleyicisi (menü → giriş → oyun → çıkış → sonuç) ve arayüz deposu
  src/input/          sürükleme, çift dokunuş, klavye
  src/audio/          müzik ve ses efektleri
  src/perf/           cihazda ölçüm (?perf=1)
  src/platform/       sosyal platform köprüsü (PlatformAdapter; varsayılan localStorage)
  src/dev/            geliştirici paneli
  public/models/      GLB modeller + manifest.json
assets/raw/           ham modeller ve dokular (git'te yok)
assets/dokular.json   zemin dokularının tarifi
tools/assets/         model/doku ekleme, aydınlatma, yeniden üretim (varliklar)
tools/balans/         denge, zorluk, ilerleme ve boşluk ölçümleri
tools/blender/        modelleri üreten Blender betikleri
tools/hikaye/         hikâye metnini oyun verisine çevirme
tools/harita/, karakter/, ses/, kontrol/   harita özellikleri, portreler, ses üretimi, bağımlılık denetimi
tools/paket/          paketleme
docs/hikaye/          hikâye metinleri
docs/superpowers/     specs/ (tasarım belgeleri) ve plans/ (uygulama planları)
```

**Dünya düzeni** (`packages/shared/src/sim/constants.ts`):
- `x`: yatay, `z`: ileri (kaydırma yönü), `y`: yükseklik.
- Kıyı çizgisi `coastX(z)` hem simülasyonda hem su shader'ında aynı formülle tanımlı.

## Cihazda ölçüm

Gerçek telefonda ya da NSosyal WebView'ında performans ölçmek için:
- `?perf=1`: sağ üstte canlı panel (FPS, kare ms, render ms, draw call, üçgen, heap). Oyuncu sürümünde de açılır.
- `?perf=1&bot=1`: ölçüm turu. 1-1'i TB2 ile, ölümsüz botla harita bitene dek (en çok 6 dk) oynar, sonra rapor gösterir; `&map=2-1` başka harita seçer. Her cihazda aynı sahne ölçülür. Kayda hiçbir şey yazmaz (Öz, XP, madalya, en iyi puan değişmez).
- Dev sunucusu (`npm run dev`, yerel ağa açık) ya da `build:dev` + `vite preview --host` ile açıldıysa rapor PC'ye de yazılır: `.cache/perf/<tarih>-<cihaz>.json`. Telefon PC ile aynı Wi-Fi'de `http://<PC-IP>:5176/?perf=1&bot=1` adresini açar; Windows güvenlik duvarında 5176 portuna yerel ağ izni gerekir.
- Kıyas için geliştirici panelindeki bulut, bloom ve dekor ayarları varsayılanda olmalı.

## Geliştirici modu

`npm run dev` ortamında sol üstteki **DEV** butonuyla açılır. Oyuncu sürümünde yoktur.
- Ölümsüzlük, tek vuruş, oyun hızı, hepsini öldür, haritayı bitir.
- Görevde güçlendirme verme; sonraki görev için geliştirme seviyelerini deneme (kayıt değişmez).
- **Tüm uçakları aç (görünüm):** kilitli uçaklar seçilip oynanabilir, kayıt değişmez.
- FPS sayacı, bulut yoğunluğu (0 = kapalı), bloom, kamera yüksekliği/mesafesi, Babylon Inspector. FOV kaydırıcısı dikey kamerada etkisiz: görüş açısı `VISIBLE_WIDTH`'ten hesaplanır.
- Dekor ayarları (gölge, çimen/kum/çakıl dokusu), profili sıfırlama.
- Konsolda `__game`, `__renderer`, `__store`. `__game.advance(saniye)` zamanı sabit adımla ilerletir.
