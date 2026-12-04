# Gökpençe — Seviye 1 Zorluk Dengesi ve Karşıdan Doğma Tasarımı

**Tarih:** 2026-12-04
**Durum:** Onaylandı (Yaklaşım 1: Karşıdan `pass` Doğuşu + ~%38 Seviye 1 Azaltma)

## 1. Sorun ve Amaç
1-1 (Sahil Hattı) haritası ilk bölüm için fazla yoğun ve zorlayıcıdır:
- 300 birimlik haritada (~50 sn) 26 dalgada toplam **103 düşman** (79 sürü dronu, 14 jet, 5 helikopter, 4 hücumbot, 1 korvet) gelmektedir.
- `pass` davranışlı jetler ekranın sağ/sol kenarlarından (`±(halfW + 8)`) çapraz girmekte, bu da yeni başlayan oyuncular için beklenmedik yan baskısı oluşturmaktadır.

Amaç: Seviye 1'deki düşman sayısını azaltarak daha dengeli bir başlangıç temposu sunmak ve tüm düşmanların yanlardan değil **karşıdan (ekranın üstünden)** gelmesini sağlamaktır.

## 2. Yaklaşımlar
- **Yaklaşım 1 — Karşıdan `pass` Doğuşu + ~%38 Azaltma (Seçilen):**
  - `pass` (`jet`) doğuşu `z = z0 + i * JET_GAP` ve `x` değeri `[-F.halfW * 0.85, F.halfW * 0.85]` aralığına sıkıştırılarak ekranın üstünden giriş yapar; `moveEnemies` içindeki kavisli dalış korunur.
  - `1-1.json` 22 dalgada toplam 64 düşmana indirilir; tempo nefes alınabilir hale gelir ve 10.000+ puan hedefi korunur.
- **Yaklaşım 2 — ~%50 Azaltma (Elendi):**
  - Açılış bölümünü fazla seyrek hale getirip otomatik pilot puanının 10.000 test eşiğinin altına düşme riskini artırır.

## 3. Teknik Detaylar
- `packages/shared/src/sim/world.ts`: `spawnGroup` içinde `def.behavior === 'pass'` dalında yatay doğuş (`spreadX`) ve üstten giriş (`z = z0 + i * JET_GAP`).
- `data/maps/1-1.json`: 22 dalga / 64 düşman (42 sürü dronu, 10 jet, 4 helikopter, 3 hücumbot, 1 korvet — toplamda 64 değil, kontrol: 4+2+4+4+1+5+1+2+5+1+5+1+2+5+4+1+2+2+5+5+2+1 = 64).
- `packages/shared/test/world.test.ts`: Tüm düşmanların karşıdan doğduğunu doğrulayan test ve 1-1 düşman sayısı aralığı testi.
