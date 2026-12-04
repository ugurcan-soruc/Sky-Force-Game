# Gökpençe — TB2 Sıralı Kanat Roketleri, Hangar Yükseltmeleri ve Oyun İçi Drop Tasarımı

**Tarih:** 2026-12-03
**Durum:** Onaylandı (Yaklaşım 1)

## 1. Amaç ve Bağlam
Bayraktar TB2 şu anda her `0.11 sn` aralıkla iki kanattan aynı anda roket fırlatarak oyunu aşırı seri bir ateş temposunda başlatıyor ve mevcut `Öz` para birimi ile Hangar `upgrades` altyapısı henüz işlevsel değil. Bu tasarım:
1. Başlangıçta (Sv 0) TB2'nin **sol kanat → sağ kanat** sırayla, daha ağır ve hissedilir bir tempoda (`0.36 sn` aralıkla) tek roket atmasını sağlar.
2. Oyuncunun hem **Hangar'dan `Öz` ile kalıcı** hem de **görev içinde düşmanlardan düşen paketlerle (drop) anlık** olarak atış hızını, roket sayısını (salvo) ve mühimmat tipini (MAM-C / güdümlü MAM-L / alan hasarlı MAM-T) yükseltmesine olanak tanır.

### Hedefler / Kapsam Dışı / Kaçınılacaklar
- **Hedefler:**
  - `packages/shared` simülasyonu %100 deterministik, Babylon.js ve DOM'dan bağımsız kalır.
  - Mevcut otomatik pilot `10.000+` puan ve tüm birim testleri yeşil kalır.
  - Mobil dikey WebView UX korunur (dokunma hedefleri `>= 44px`, `safe-area-inset`).
  - `@babylonjs/core/...` yalnızca alt-yol importlarıyla ağaç budama (`<= 900 kB` gzip) korunur.
- **Kapsam Dışı:** Çok oyunculu senkronizasyon, yeni uçak ekleme, ses sentezi değişikliği.
- **Kaçınılacaklar:** Harita sonu bitişinde veya duraklatmada drop'ların/overdrive süresinin takılı kalması, yükseltme alınca `oz` değerinin eksiye düşmesi.

---

## 2. Değerlendirilen Yaklaşımlar
- **Yaklaşım 1 — 3 Bağımsız Hangar Kolu + 3 Tür Oyun İçi Drop (Seçilen):**
  - Hangar'da `Atış Hızı`, `Salvo / Sayı` ve `Mühimmat Tipi` ayrı ayrı `Öz` ile yükseltilir; görev içinde `Silah +1`, `Güdümlü Aşırı Yükleme` ve `Onarım` drop'ları düşer.
  - *Artısı:* Oyuncu kendi oyun tarzına göre özelleştirme yapabilir ve Hangar'daki `Profile.upgrades` yapısıyla birebir örtüşür.
- **Yaklaşım 2 — Tek Çizgi Silah Seviyesi (Sv 1 → Sv 5) (Elendi):**
  - Daha sade olmasına karşın oyuncunun hız/güdüm/salvo arasında tercih yapmasına izin vermediği için elendi.

---

## 3. Teknik Tasarım Özeti

### 3.1 TB2 Başlangıç Atış Ritmi (Sv 0)
- `fireInterval`: `0.36 sn` (sıralı sol → sağ tekli atış).
- `bulletDamage`: `2.2` (az sayıda ama etkili vuruş; mevcut `10.000+` puan dengesi korunur).
- `barrelSpread`: `2.1` (`±1.05` birim kanat altı çıkışı, `y - 0.3`, `z + 0.15`).

### 3.2 Hangar Kalıcı Geliştirmeleri (`Profile.upgrades[aircraftId]`)
1. **`fireRate` (Atış Hızı, Sv 0 → 4):** Her seviyede atış aralığını `%15` kısaltır (`0.36 -> 0.31 -> 0.26 -> 0.22 -> 0.19s`). Maliyetler: `[500, 1200, 2500, 5000]` Öz.
2. **`salvo` (Roket Sayısı / Salvo, Sv 0 → 3):**
   - `Sv 0`: Sıralı tekli (sol → sağ dönüşümlü).
   - `Sv 1`: Çift kanat (sol + sağ aynı anda).
   - `Sv 2`: Üçlü salvo (sol + merkez + sağ).
   - `Sv 3`: Dörtlü tam pilon (2 sol + 2 sağ hafif açılı).
   Maliyetler: `[800, 2000, 4500]` Öz.
3. **`munition` (Mühimmat Tipi, Sv 0 → 2):**
   - `Sv 0`: **MAM-C** — Hızlı standart roket.
   - `Sv 1`: **MAM-L (Güdümlü)** — Önündeki en yakın hedefe yumuşak dönüşle (`turnRate`) yönelen roket.
   - `Sv 2`: **MAM-T (Alan Hasarlı)** — Vuruşta `r = 3.2` yarıçapında şok dalgası ve `%50` alan hasarı.
   Maliyetler: `[1500, 4000]` Öz.

### 3.3 Oyun İçi Drop'lar (`Pickup`)
- Düşman yok edildiğinde `World.rng` ile deterministik olasılıkla düşer (`gunboat`/`corvette`/`helicopter` için `0.65`, küçük hedefler için `0.10`).
- Yavaşça aşağı (`-z`) süzülür; oyuncuya `r <= 2.4` yaklaşınca çekilir ve toplanır:
  - **`weapon` (Turuncu):** Görev boyunca salvo seviyesini `+1` artırır (zaten `Sv 3` ise `%15` ekstra atış hızı).
  - **`overdrive` (Camgöbeği):** `10 sn` boyunca geçici güdümlü (`MAM-L`) + `%25` seri atış.
  - **`heal` (Yeşil):** `+30` Gövde yeniler (`maxHp` ile sınırlı).
- Toplandığında ekranda yüzen metin (`SİLAH +1`, `GÜDÜMLÜ`, `+30 GÖVDE`) ve HUD'da overdrive sayaç çubuğu gösterilir.
