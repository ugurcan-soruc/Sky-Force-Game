# Gökpençe — TB3, Akıncı ve Kızılelma Özgün Yetenekleri

**Tarih:** 2026-12-05
**Durum:** Onaylandı (kullanıcı yetenek seçimini lidere bıraktı)

## 1. Amaç
Şu an yalnız TB2'nin yeteneği (Fıçı Tonosu) çalışıyor. Diğer üç uçağın `data/aircraft.json`'da yalnız adı ve açıklaması var. Her uçağa, gerçek uçağın karakterine dayanan ve oyunda farklı hissettiren bir yetenek eklenir. Tetikleme, HUD düğmesi, bekleme göstergesi ve Yetenek Bekleme yükseltmesi (−%15/sv) TB2 ile aynı altyapıyı kullanır.

## 2. Yetenekler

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
