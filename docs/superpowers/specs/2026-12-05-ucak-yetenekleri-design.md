# Gökpençe — TB3, Akıncı ve Kızılelma Özgün Yetenekleri

**Tarih:** 2026-12-05
**Durum:** Onaylandı (kullanıcı yetenek seçimini lidere bıraktı); 2026-12-21'de İHA mühimmat güçleriyle değiştirildi (bkz. 0. bölüm)

## 0. Güncel durum (2026-12-21): İHA mühimmat güçleri
Her uçağın varsayılan gücü (`data/aircraft.json` → `ability.id`) artık gerçek mühimmatına dayanan bir İHA gücü. Sabitler `packages/shared/src/sim/constants.ts`, mantık `World.tickAbility` / `firePendingAbility` / `abilImpact` / `abilBossHit`.

| Uçak | Güç (`ability.id`) | Mühimmat | Hedef | Boss payı | Bekleme |
|---|---|---|---|---|---|
| TB2 | Lazer İşaretleme (`mam_l_lazer`) | 0,5 sn lazer işaretlemesinden sonra 2 MAM-L | Kara/deniz; önce en yakın zırhlı kara araçları (`ARMORED_VEHICLES`: tank, apc, rocket_truck, artillery, spaa, sam_site, aa_gun), sonra diğer kara (yapılar dahil), sonra deniz | %3 | 15 sn |
| TB3 | İHA-122 Süpersonik Vuruş (`iha_122`) | 2 süpersonik İHA-122 (MAM-L'nin ~3 katı hız) | Kara/deniz; en kalabalık iki kümenin merkezi, 6 birim alan (düşman gövde kenarına kadar) | %4,5 | 17 sn |
| Akıncı | TOLUN-P & İHA-300 (`tolun_iha300`) | Ekrandaki her yapıya/sığınağa birer TOLUN-P; 0,6 sn sonra ekranın üstünden düşen İHA-300 | TOLUN-P: bütün yapılar; İHA-300: ekrandaki bütün kara/deniz birimleri | %6 + %25 olasılıkla parça kırma | 19 sn |
| Kızılelma | GÖKDOĞAN & TEBER (`gokdogan_bvr`) | 0,4 sn MURAD AESA kilidinden sonra 4 GÖKDOĞAN + dahili yuvadan 1 TEBER-82 | GÖKDOĞAN: hava boss'u ya da ekran içi ve dışı hava düşmanları (önce ekrandakiler, yakından uzağa); TEBER: kara/deniz boss'u ya da ekrandaki en yüksek canlı kara/deniz düşmanı | %7,5 + %35 olasılıkla parça kırma | 21 sn |

- Boss olmayan hedef tek vuruşta ölür. Boss'a kullanım başına toplam pay = oran × boss azami canı; o boss'a atanan mühimmatlara eşit bölünür. Parça kırma zarı tutarsa ilk parça isabeti parçayı tamamen kırar.
- Boss girişinde güç kullanılamaz (bekleme harcanmaz); bekleyen fırlatma boss girişi ya da oyuncu ölümünde iptal olur.
- Ekran dışı hedefe giden GÖKDOĞAN, 3 sn içinde ya da alandan çıkınca hedefini vurmuş sayılır.
- Görsel: lazer (TB2) ve radar (Kızılelma) işaretleri, İHA-300 çarpma flaşı; 6 mühimmat modeli (MAM-L, İHA-122, TOLUN-P, İHA-300, GÖKDOĞAN, TEBER) Blender'da üretildi.
- **Yetenek Bekleme yükseltmesi:** seviye başına beklemeyi 1 sn kısaltır (`ABILITY_CD_CUT`; 3. seviyede 15/17/19/21 → 12/14/16/18). `abilityCdMul` (0,9^sv) yalnız bölüm başındaki 15 sn'lik şarja (`ABILITY_START_CHARGE`) uygulanır.
- Aşağıdaki 1-5. bölümler 2026-12-05 tasarımıdır (tarihçe). Oradaki yetenekler ve sonradan eklenenler (Fıçı Tonosu, Kanat Eri, Halı Bombardımanı, Ses Duvarı, Elektronik Harp, Hedef İşaretleme, K2 Kamikaze) **eskidir**: kodda duruyor, `World` seçeneği `opts.ability` ile seçilebilir.

## 1. Amaç
Şu an yalnız TB2'nin yeteneği (Fıçı Tonosu) çalışıyor. Diğer üç uçağın `data/aircraft.json`'da yalnız adı ve açıklaması var. Her uçağa, gerçek uçağın karakterine dayanan ve oyunda farklı hissettiren bir yetenek eklenir. Tetikleme, HUD düğmesi, bekleme göstergesi ve Yetenek Bekleme yükseltmesi (−%15/sv) TB2 ile aynı altyapıyı kullanır.

## 2. Yetenekler (eski; `opts.ability` ile erişilebilir)

| Uçak | Yetenek (`ability.id`) | Süre | Bekleme | Etki | Gerçek dayanak |
|---|---|---|---|---|---|
| TB2 | Fıçı Tonosu (`fici_tonosu`) | 0,65 sn | 6 sn | Değişmez | — |
| TB3 | Kanat Eri (`kanat_eri`) | 8 sn | 14 sn | Uçağın iki yanında (x ±2,6, z −1,2) iki kanat eri belirir, oyuncuyla birlikte hareket eder, oyuncunun atış aralığıyla aynı anda tek roket atar (oyuncu roket hasarının %60'ı, MAM-C, güdümsüz). Dokunulmazdır, vurulmaz. Ekran kenarında `field.halfW` içine kıstırılır. | Gemiden kalkan, sürü hâlinde çalışan TB3 |
| Akıncı | Halı Bombardımanı (`hali_bombardimani`) | 0,6 sn (bırakma) | 12 sn | Uçağın `BOMB_LEAD` önünde, ekran genişliğine eşit aralıklı 7 bomba; soldan sağa 0,07 sn arayla bırakılır. Her biri mevcut bomba sistemiyle (`bombs`, `BOMB_FALL`, `BOMB_RADIUS`) düşer; hasar `BOMB_DAMAGE × 1,2`, kara + deniz + hava hedeflerini vurur (hava hedefi için patlama anında yarıçap içindekiler). `bombsUsed`'a ve "Hiç bomba kullanma" görevine SAYILMAZ. | 1,5 t faydalı yük, ağır mühimmat |
| Kızılelma | Ses Duvarı (`ses_duvari`) | 1,0 sn | 9 sn | Süre boyunca tam dokunulmazlık ve ileri (+z) hamle: oyuncunun z'si 1 sn'de +7 birim ileri itilip sonra alan sınırına yumuşakça döner (alan sınırı `field.maxDz` aşılmaz). Tetiklendiği anda şok dalgası: 6 birim yarıçaptaki düşman mermileri silinir, düşmanlara 14 hasar (boss'lara 7), sürü dronları ölür. | Jet motorlu, süpersonik hedefli insansız savaş uçağı |

Bekleme süreleri `abilityCdMul` (Yetenek Bekleme yükseltmesi) ile çarpılır.

## 3. Sim arayüzü (packages/shared)
- `World.abilityId` dört değerden biri. `player.abilityMaxCd` her uçağın kendi beklemesi × `abilityCdMul`.
- `player.abilityTimer`: etkin yeteneğin kalan süresi (TB2 için mevcut `rollTimer` aynen kalır; Fıçı Tonosu davranışı değişmez).
- `World.wingmen: { x: number; y: number; z: number }[]` — Kanat Eri etkinken 2 öğe, değilse boş.
- Olaylar (`WorldEvent`): `{ type: 'ability'; id: string; x; y; z }` tetiklemede; `{ type: 'shockwave'; x; y; z; r }` Ses Duvarı'nda. Halı Bombardımanı bombaları mevcut `bombs` ve bomba patlama olaylarını kullanır.
- Determinizm korunur; yeni rastgelelik gerekiyorsa `World.rng` sırasını bozmamak için ayrı tohum.

## 4. İstemci (apps/client)
- HUD: yetenek düğmesi tüm uçaklarda görünür (`abilityName`), `abilityReady` = bekleme bitti ve etkin değil.
- Render: kanat erleri oyuncu modelinin %70 ölçekli kopyaları (hafif saydam cyan iz); Halı Bombardımanı mevcut bomba görseli; Ses Duvarı'nda koni biçimli buhar halkası (sonic boom) ve genişleyen şok halkası, kısa ekran sarsıntısı.

## 5. Doğrulama
- Testler: her yetenek tetiklenir, bekleme ve süre doğru, yükseltme beklemeyi kısaltır; Kanat Eri ek atış üretir; Halı Bombardımanı 7 bomba bırakır ve `bombsUsed` artmaz; Ses Duvarı yarıçaptaki mermileri siler, düşmana hasar verir, süre boyunca hasar alınmaz.
- `npm run balance` (TB2) değişmez.
