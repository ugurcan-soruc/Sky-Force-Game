# Gökpençe — Düşman Uçuş Dinamiği ve Görsel Hareket Tasarımı

**Tarih:** 2026-12-03
**Durum:** Yaklaşım 1 (Gerçek Uçuş Hızı + Kavisli Manevra + 3B Görsel Dinamizm)

## 1. Sorun
Mevcut oyunda `SCROLL_SPEED = 6.0` birim/sn iken:
- `jet.speed = 4.7`, `swarm_drone.speed = 4.4` değerindedir.
- `e.vz = e.hz * e.def.speed + SCROLL_SPEED` formülü nedeniyle burunları aşağı (`hz < 0`) bakan jet ve dronlar zemine göre **geriye doğru kaymakta (`vz > 0`)**, bu da havada iple asılıymış hissi vermektedir.
- Ayrıca [renderer.ts](file:///c:/Users/103018/Desktop/Baykar_Projeler/Sky-Force-Game/apps/client/src/render/renderer.ts) içinde tüm hava düşmanları sabit `0.12` burun eğimiyle, yan yatış (`bank`) sadece keskin dönüşlerde tetiklenerek donuk görünmektedir.

## 2. Yaklaşımlar
- **Yaklaşım 1 — Gerçek Uçuş Hızı + Kavisli Manevra + 3B Dinamizm (Seçilen):**
  - `swarm_drone.speed = 7.5`, `jet.speed = 10.5` yapılarak tüm uçan düşmanların zemine göre ileri (`vz < 0`) uçması sağlanır.
  - Jetlere (`pass`) hafif kavisli dalış, gövdeye hız/dönüş tabanlı kanat yatışı (`bank`), burun eğimi (`pitch`), irtifa salınımı ve jet egzoz alevi (`afterburner`) eklenir.
- **Yaklaşım 2 — Sadece Görsel Dinamizm (Elendi):**
  - Zemine göre geriye kayma sorununu çözmediği için elendi.

## 3. Teknik Detaylar
- `data/enemies.json`: `swarm_drone.speed: 7.5`, `jet.speed: 10.5`.
- `packages/shared/src/sim/world.ts`: `pass` davranışında hafif sinüzoidal/kavisli `hx`/`hz` yönelimi; `helicopter` (`hover`) ve `10.000+` otomatik pilot testleri yeşil kalır.
- `apps/client/src/render/models.ts`: `jet` modeline arkadan parlayan konik `afterburner` alevi eklenir.
- `apps/client/src/render/renderer.ts`: `syncEnemies()` içinde `e.vx` + yön değişimine bağlı gerçekçi `bank`, ileri hıza bağlı `pitch`, hafif `y` hava akımı salınımı ve `afterburner` titreşimi uygulanır.
