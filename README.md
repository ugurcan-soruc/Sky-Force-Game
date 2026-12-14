# Gökpençe

Dikey (9:16) ekranda, NSosyal mobil WebView'ı hedefleyen 2.5B dikey kaydırmalı web shooter: harita ekranda yukarı akar. Telefonda tam ekran; masaüstü tarayıcıda ortada 9:16 çerçevede açılır.

- **Konu:** Gökyüzünde beliren uzaylı **Kovan**, insanlığın makinelerini ele geçirdi. Enfekte olmamış son Baykar filosuyla kıyıdan Kovan'ın köküne uzanan 50 haritalık kampanyada savaşırsın.
- **Oynanış:**
  - Ateş otomatik, uçak parmağı takip eder.
  - TB2'nin yeteneği **Fıçı Tonosu**: 0,65 sn'lik 360° yatış; bu sürede dokunulmazsın ve yakındaki (3,5 birim) düşman mermileri savrulur, bekleme 6 sn. Tetikleme: ekrana çift dokunuş, Space ya da HUD'daki sağ alt buton.
  - Diğer uçakların yetenekleri: TB3 **Kanat Eri** (8 sn iki kanat eri yanında uçup ateş eder, bekleme 14 sn), Akıncı **Halı Bombardımanı** (ekran genişliğinde 7 bombalık hat, bekleme 12 sn), Kızılelma **Ses Duvarı** (1 sn süpersonik hamle ve dokunulmazlık; şok dalgası yakındaki mermileri siler ve hasar verir, bekleme 9 sn). Ayrıntı: [yetenek tasarımı](docs/superpowers/specs/2026-12-05-ucak-yetenekleri-design.md).
  - Düşman düşünce **drop** düşebilir: silah (+1 roket salvosu), overdrive (10 sn güdümlü + daha seri atış), onarım (+30 gövde).
  - Her haritada 4 görev madalyası var.
  - Düşmanlar **Öz** kristali saçar; çapı uçağın kanat açıklığı olan çembere giren kristal mıknatısla çekilip toplanır (Destek → Öz Mıknatısı çemberi büyütür). Görev sonunda Öz, pilot XP ve seviye verilir.
  - Hangar'da Öz ile TB2'ye 5 kategoride geliştirme alınır: Ana Silah (atış hızı, roket sayısı), Gövde, Mühimmat (MAM-C, MAM-L, MAM-T), Destek (Öz mıknatısı), Yetenek (bekleme).
  - Bölüm 1'in 5 haritası (1-1…1-5) oynanabilir; sırayla açılır. Tüm düşmanlar (jetler dahil) ekranın üstünden girer.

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
npm run kontrol    # bağımlılıklar yalnızca bu klasörden mi çözülüyor (dev/test/typecheck/build öncesi otomatik)
```

## Assetler (git'te yok)

Modeller, dokular ve sesler **lisans nedeniyle git'e konmaz**: Fab ve Sketchfab modelleri, Pixabay sesleri ve müzikleri oyundan ayrı dağıtılamaz. Bunlar ayrı bir yerde (ör. Drive) saklanır. `.gitignore` şunları dışarıda bırakır:

| Klasör | İçerik |
|---|---|
| `assets/raw/` | Ham modeller ve doku paketleri (indirilen/üretilen orijinaller) |
| `apps/client/public/models/**/*.glb` | Oyunun kullandığı küçültülmüş modeller |
| `apps/client/public/textures/ground/` | Zemin dokuları |
| `apps/client/assets/audio/**/*.mp3, .ogg, .wav` | Müzikler ve ses efektleri |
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
data/                 denge verisi (JSON): uçaklar, düşmanlar, puan, bölümler, haritalar (maps/<id>.json)
packages/shared/      render'dan bağımsız, deterministik oyun mantığı (sim/: dünya, arazi fonksiyonları; upgrades.ts: Hangar geliştirme kataloğu ve satın alma)
apps/client/
  src/render/         Babylon.js: sahne, arazi, su shader'ı, bulutlar, modeller, efektler, post-processing
  src/ui/             React + Motion: menü, HUD, görev bandı, sonuç, duraklatma
  src/game/           akış denetleyicisi (menü → giriş → oyun → çıkış → sonuç) ve arayüz deposu
  src/input/          sürükleme, çift dokunuş, klavye
  src/platform/       sosyal platform köprüsü (PlatformAdapter; varsayılan localStorage)
  src/dev/            geliştirici paneli
  public/models/      GLB modeller + manifest.json
assets/raw/           ham modeller ve dokular (git'te yok)
assets/dokular.json   zemin dokularının tarifi
tools/assets/         model/doku ekleme, aydınlatma, yeniden üretim (varliklar)
tools/paket/          paketleme
docs/superpowers/     specs/ (tasarım belgeleri) ve plans/ (uygulama planları)
```

**Dünya düzeni** (`packages/shared/src/sim/constants.ts`):
- `x`: yatay, `z`: ileri (kaydırma yönü), `y`: yükseklik.
- Kıyı çizgisi `coastX(z)` hem simülasyonda hem su shader'ında aynı formülle tanımlı.

## Cihazda ölçüm

Gerçek telefonda ya da NSosyal WebView'ında performans ölçmek için (ayrıntı: [cihaz testi tasarımı](docs/superpowers/specs/2026-12-05-nsosyal-cihaz-testi-design.md)):
- `?perf=1`: sağ üstte canlı panel (FPS, kare ms, render ms, draw call, üçgen, heap). Oyuncu sürümünde de açılır.
- `?perf=1&bot=1`: ölçüm turu. 1-1'i TB2 ile, ölümsüz botla 90 sn oynar, sonra rapor gösterir. Her cihazda aynı sahne ölçülür. Kayda hiçbir şey yazmaz (Öz, XP, madalya, en iyi puan değişmez).
- Dev sunucusu (`npm run dev`, yerel ağa açık) ya da `build:dev` + `vite preview --host` ile açıldıysa rapor PC'ye de yazılır: `.cache/perf/<tarih>-<cihaz>.json`. Telefon PC ile aynı Wi-Fi'de `http://<PC-IP>:5176/?perf=1&bot=1` adresini açar; Windows güvenlik duvarında 5176 portuna yerel ağ izni gerekir.
- Kıyas için geliştirici panelindeki bulut, bloom ve dekor ayarları varsayılanda olmalı.

## Geliştirici modu

`npm run dev` ortamında sol üstteki **DEV** butonuyla açılır. Oyuncu sürümünde yoktur.
- Ölümsüzlük, tek vuruş, oyun hızı, hepsini öldür, haritayı bitir.
- **Tüm uçakları aç (görünüm):** kilitli uçaklar seçilip oynanabilir, kayıt değişmez.
- FPS sayacı, bulut yoğunluğu (0 = kapalı), bloom, kamera yüksekliği/mesafesi, Babylon Inspector. FOV kaydırıcısı dikey kamerada etkisiz: görüş açısı `VISIBLE_WIDTH`'ten hesaplanır.
- Dekor ayarları (gölge, çimen/kum/çakıl dokusu), profili sıfırlama.
- Konsolda `__game`, `__renderer`, `__store`. `__game.advance(saniye)` zamanı sabit adımla ilerletir.
