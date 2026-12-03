# Gökkubbe (çalışma adı)

Yatay (16:9) ekranda oynanan 2.5B dikey kaydırmalı web shooter: harita ekranda yukarı akar.

- **Konu:** Gökyüzünde beliren uzaylı **Kovan**, insanlığın makinelerini ele geçirdi. Enfekte olmamış son Baykar filosuyla kıyıdan Kovan'ın köküne uzanan 50 haritalık kampanyada savaşırsın.
- **Oynanış:**
  - Ateş otomatik, uçak parmağı takip eder.
  - Her haritada 4 görev madalyası var.
  - Düşmanlar Öz düşürür; Öz ile uçağa özel geliştirmeler alınır.

Tasarım ve yol haritası: [docs/MVP_PLAN.md](docs/MVP_PLAN.md) · Değişiklikler: [docs/CHANGELOG.md](docs/CHANGELOG.md) · Asset promptları: [docs/ASSET_PROMPTS.md](docs/ASSET_PROMPTS.md)

## Komutlar

```
npm install
npm run dev        # http://localhost:5176 (geliştirici modu açık)
npm test           # oyun mantığı testleri (Vitest)
npm run typecheck
npm run build      # oyuncu sürümü (geliştirici modu kapalı)
npm run build:dev  # ?dev=1 ile geliştirici modu açılabilen sürüm
npm run paket      # release/Gokkubbe.zip (Windows başlatıcısıyla)
npm run model -- <ad> <dosya.glb> [boy] [dönüş]   # yapay zekâ ile üretilen modeli oyuna ekler
npm run doku -- <ad> <resim|glb> [malzeme] [px]   # zemin dokusu ekler (public/textures/ground/<ad>.jpg)
npm run aydinlat -- <model.glb> [100]              # çok koyu dokulu modeli aydınlatır (yerinde)
npm run varliklar  # assets/raw'daki ham dosyalardan eksik modelleri ve dokuları üretir (--hepsi: hepsini baştan üretir)
npm run kontrol    # bağımlılıklar yalnızca bu klasörden mi çözülüyor (dev/test/typecheck/build öncesi otomatik)
```

## Assetler (git'te yok)

Modeller ve dokular **lisans nedeniyle git'e konmaz**: Fab ve Sketchfab modelleri oyundan ayrı dağıtılamaz. Bunlar ayrı bir yerde (ör. Drive) saklanır. `.gitignore` şunları dışarıda bırakır:

| Klasör | İçerik |
|---|---|
| `assets/raw/` | Ham modeller ve doku paketleri (indirilen/üretilen orijinaller) |
| `apps/client/public/models/**/*.glb` | Oyunun kullandığı küçültülmüş modeller |
| `apps/client/public/textures/ground/` | Zemin dokuları |

Git'te yalnızca **tarifler** var:
- `apps/client/public/models/manifest.json`: her modelin kaynak dosyası, boyu, dönüşü, ışık ayarı (`light`), aydınlatma hedefi (`aydinlat`).
- `assets/dokular.json`: her zemin dokusunun kaynağı ve işleme ayarları (kırpma, aynalama, karşıtlık).

**Yeni bilgisayarda kurulum:**
1. `npm install`
2. Ham dosyaları `assets/raw/` içine koyun. Ya da saklanan küçültülmüş halleri doğrudan `apps/client/public/models/` ve `apps/client/public/textures/ground/` içine koyun; bu daha hızlı.
3. `npm run varliklar`: eksik olan model ve dokuları ham dosyalardan üretir. Hangi ham dosyanın eksik olduğunu da listeler. `npm run varliklar -- --hepsi` var olanları da baştan üretir.

**Notlar:**
- Küçültme `npm run dev` ya da `build` sırasında otomatik yapılmaz. Yeni model `npm run model` ile eklenir ve `manifest.json`'a kendiliğinden yazılır. Yeni doku `npm run doku` ile eklenir ama tarife kendiliğinden yazılmaz: `assets/dokular.json`'a elle bir satır ekleyin.
- Dosyalar yoksa oyun yine açılır: uçak ve düşmanlar kodla çizilen yer tutucularla, zemin düz renkle, dekorsuz gelir.
- Baştan üretilen modeller, eski araç ayarlarıyla üretilmiş olanlardan biraz farklı olabilir (sadeleştirme oranı, WebP doku). Görünüm aynıdır.
- Lisanslar ve indirilen dosya adları: [docs/ASSETS_LICENSES.md](docs/ASSETS_LICENSES.md).


## Yapı

```
data/                 denge verisi (JSON): uçaklar, düşmanlar, puan, bölümler, haritalar (maps/<id>.json)
packages/shared/      render'dan bağımsız, deterministik oyun mantığı (sim/: dünya, arazi fonksiyonları)
apps/client/
  src/render/         Babylon.js: sahne, arazi, su shader'ı, bulutlar, modeller, efektler, post-processing
  src/ui/             React + Motion: menü, HUD, görev bandı, sonuç, duraklatma
  src/game/           akış denetleyicisi (menü → giriş → oyun → çıkış → sonuç) ve arayüz deposu
  src/input/          sürükleme + klavye
  src/platform/       sosyal platform köprüsü (PlatformAdapter; varsayılan localStorage)
  src/dev/            geliştirici paneli
  public/models/      GLB modeller + manifest.json
assets/raw/           ham modeller ve dokular (git'te yok)
assets/dokular.json   zemin dokularının tarifi
tools/assets/         model/doku ekleme, aydınlatma, yeniden üretim (varliklar)
tools/paket/          paketleme
```

**Dünya düzeni** (`packages/shared/src/sim/constants.ts`):
- `x`: yatay, `z`: ileri (kaydırma yönü), `y`: yükseklik.
- Kıyı çizgisi `coastX(z)` hem simülasyonda hem su shader'ında aynı formülle tanımlı.

## Geliştirici modu

`npm run dev` ortamında sol üstteki **DEV** butonuyla açılır. Oyuncu sürümünde yoktur.
- Ölümsüzlük, tek vuruş, oyun hızı, hepsini öldür, haritayı bitir.
- **Tüm uçakları aç (görünüm):** kilitli uçaklar seçilip oynanabilir, kayıt değişmez.
- Bulut yoğunluğu (0 = kapalı), bloom, kamera yüksekliği/mesafesi/FOV, Babylon Inspector.
- Konsolda `__game`, `__renderer`, `__store`. `__game.advance(saniye)` zamanı sabit adımla ilerletir.
