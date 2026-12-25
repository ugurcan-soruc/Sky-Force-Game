# Asset lisansları

Oyunda kullanılan her dış asset için bir satır eklenir; kullanımdan kalkanın satırı silinir. Atıf gerektiren bir asset eklenirse oyundaki "Emeği Geçenler" ekranında da gösterilir (M7).

| Asset | Dosya | Kaynak / araç | Lisans | Atıf |
|---|---|---|---|---|
| Chakra Petch | npm `@fontsource/chakra-petch` | Cadson Demak | SIL OFL 1.1 | Gerekmez |
| Rajdhani | npm `@fontsource/rajdhani` | Indian Type Foundry | SIL OFL 1.1 | Gerekmez |
| Share Tech Mono | npm `@fontsource/share-tech-mono` | Carrois Apostrophe | SIL OFL 1.1 | Gerekmez |
| Mühimmat sesleri (kırpılmış ve katmanlanmış; `isin` ağırlıkla sentez, az miktarda kayıt) | `apps/client/assets/audio/sound_effects/` içinde `roket-ates-*`, `fuze-*`, `top-*`, `dusman-*`, `isin` (.mp3) | USC Cinema / Sunset Editorial ses arşivi, archive.org `SSE_Library_AIRCRAFT` ve `SSE_Library_GUNS` | CC0 1.0 | Gerekmez |

## Projede üretilenler (dış lisansı yok)

- **3B modeller:** Oyuncu uçakları, mühimmatlar, düşmanlar, boss'lar ve zemin dekoru `tools/blender/` içindeki betiklerle Blender'da üretilir. Model adı ile betik eşlemesi: `tools/blender/export_ucaklar.py` içindeki `MODELS`.
- **Kodla üretilen sesler:** `apps/client/assets/audio/sound_effects/` içindeki `bomba-birak.mp3` ve `mayin-birak.mp3`.
- **Kodla üretilenler:** Yer tutucu modeller ile partikül, bulut ve gölge dokuları.
