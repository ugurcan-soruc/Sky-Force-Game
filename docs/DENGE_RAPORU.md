# Denge raporu

Üretim: `npm run balance` · 2026-12-07

Bot ölümsüz (god) oynar: ekrandaki en yakın düşmanın hizasına gider, düşman yoksa kristale. Gerçek oyuncu daha az ya da daha çok toplayabilir; rakamlar göreli karşılaştırma içindir.

## Görev başına gelir (TB2)

| Harita | Yükseltme | Puan | İmha | Öz (toplanan) | Kaçan Öz | Madalya | XP |
|---|---|---:|---:|---:|---:|---:|---:|
| 1-1 | yükseltmesiz | 41.350 | %97 | 175 (%72) | 67 | 4/4 (+100 Öz) | 3.268 |
| 1-1 | tam yükseltme | 42.050 | %100 | 208 (%91) | 20 | 4/4 (+100 Öz) | 3.303 |
| 1-2 | yükseltmesiz | 70.400 | %99 | 188 (%61) | 122 | 4/4 (+100 Öz) | 4.720 |
| 1-2 | tam yükseltme | 64.450 | %100 | 311 (%95) | 16 | 4/4 (+100 Öz) | 4.423 |
| 1-3 | yükseltmesiz | 49.950 | %89 | 233 (%76) | 75 | 3/4 (+75 Öz) | 3.398 |
| 1-3 | tam yükseltme | 86.850 | %99 | 513 (%95) | 29 | 4/4 (+100 Öz) | 5.543 |
| 1-4 | yükseltmesiz | 93.300 | %94 | 352 (%78) | 99 | 4/4 (+100 Öz) | 5.865 |
| 1-4 | tam yükseltme | 106.500 | %98 | 614 (%94) | 42 | 4/4 (+100 Öz) | 6.525 |
| 1-5 | yükseltmesiz | 75.300 | %82 | 367 (%79) | 100 | 3/4 (+75 Öz) | 4.665 |
| 1-5 | tam yükseltme | 181.600 | %97 | 834 (%95) | 44 | 4/4 (+100 Öz) | 10.280 |

## Yükseltme maliyetleri (kampanya ortalamasıyla)

İlk geçiş (1-1, 1-2, 1-3, 1-4, 1-5, madalyalar dahil): 275 / 288 / 308 / 452 / 442 Öz. Sonraki her görev ≈ 263 Öz, 3.303 XP (haritaların ortalaması).

| Yükseltme | Seviye | Maliyet | Toplam | Gereken görev |
|---|---:|---:|---:|---:|
| Atış Hızı | 1 | 500 | 500 | 2 |
| Atış Hızı | 2 | 1.200 | 1.700 | 5 |
| Atış Hızı | 3 | 2.500 | 4.200 | 15 |
| Atış Hızı | 4 | 5.000 | 9.200 | 34 |
| Roket Sayısı | 1 | 800 | 800 | 3 |
| Roket Sayısı | 2 | 2.000 | 2.800 | 9 |
| Roket Sayısı | 3 | 4.500 | 7.300 | 27 |
| Gövde Zırhı | 1 | 600 | 600 | 3 |
| Gövde Zırhı | 2 | 1.500 | 2.100 | 7 |
| Gövde Zırhı | 3 | 3.500 | 5.600 | 20 |
| Mühimmat Tipi | 1 | 1.500 | 1.500 | 5 |
| Mühimmat Tipi | 2 | 4.000 | 5.500 | 20 |
| Öz Mıknatısı | 1 | 400 | 400 | 2 |
| Öz Mıknatısı | 2 | 1.000 | 1.400 | 5 |
| Öz Mıknatısı | 3 | 2.400 | 3.800 | 13 |
| Yetenek Bekleme | 1 | 1.000 | 1.000 | 4 |
| Yetenek Bekleme | 2 | 2.500 | 3.500 | 12 |
| Yetenek Bekleme | 3 | 5.000 | 8.500 | 31 |
| **Hepsi** | | | 39.900 | 150 |

## Uçak açma

Pilot seviyesi asıl kapıdır. "Yarı gelirle": oyuncu gelirinin yarısını yükseltmelere, yarısını uçağa ayırırsa.

| Uçak | Pilot seviyesi | Seviyeye görev | Öz | Öze görev (tüm gelir) | Öze görev (yarı gelirle) |
|---|---:|---:|---:|---:|---:|
| Bayraktar TB2 | 1 | 1 | 0 | 1 | 1 |
| Bayraktar TB3 | 6 | 5 | 2.000 | 6 | 14 |
| Bayraktar AKINCI | 14 | 17 | 5.500 | 20 | 41 |
| Bayraktar KIZILELMA | 25 | 52 | 16.000 | 60 | 120 |

## Ayarlar (data/economy.json)

```json
{
  "ozPerPoint": 0.012,
  "dropGrowthPerMap": 0.03,
  "maxCrystalsPerKill": 5,
  "dropSpread": 0.6,
  "scatterSpeed": 3.5,
  "collectRadius": 1.2,
  "medalOz": 25,
  "xpPerPoint": 0.05,
  "medalXp": 300,
  "xpBase": 3000,
  "xpGrowth": 1.07
}
```
