# Denge raporu

Üretim: `npm run balance` · 2026-12-04

Bot ölümsüz (god) oynar: ekrandaki en yakın düşmanın hizasına gider, düşman yoksa kristale. Gerçek oyuncu daha az ya da daha çok toplayabilir; rakamlar göreli karşılaştırma içindir.

## Görev başına gelir (TB2)

| Harita | Yükseltme | Puan | İmha | Öz (toplanan) | Kaçan Öz | Madalya | XP |
|---|---|---:|---:|---:|---:|---:|---:|
| 1-1 | yükseltmesiz | 46.850 | %99 | 157 (%62) | 98 | 4/4 (+100 Öz) | 3.543 |
| 1-1 | tam yükseltme | 47.150 | %99 | 206 (%73) | 77 | 4/4 (+100 Öz) | 3.558 |

## Yükseltme maliyetleri (1-1 tekrarıyla)

İlk görev: 257 Öz (madalyalar dahil), sonraki her tekrar ≈ 157 Öz, 2.343 XP.

| Yükseltme | Seviye | Maliyet | Toplam | Gereken görev |
|---|---:|---:|---:|---:|
| Atış Hızı | 1 | 500 | 500 | 3 |
| Atış Hızı | 2 | 1.200 | 1.700 | 11 |
| Atış Hızı | 3 | 2.500 | 4.200 | 27 |
| Atış Hızı | 4 | 5.000 | 9.200 | 58 |
| Roket Sayısı | 1 | 800 | 800 | 5 |
| Roket Sayısı | 2 | 2.000 | 2.800 | 18 |
| Roket Sayısı | 3 | 4.500 | 7.300 | 46 |
| Gövde Zırhı | 1 | 600 | 600 | 4 |
| Gövde Zırhı | 2 | 1.500 | 2.100 | 13 |
| Gövde Zırhı | 3 | 3.500 | 5.600 | 36 |
| Mühimmat Tipi | 1 | 1.500 | 1.500 | 9 |
| Mühimmat Tipi | 2 | 4.000 | 5.500 | 35 |
| Öz Mıknatısı | 1 | 400 | 400 | 2 |
| Öz Mıknatısı | 2 | 1.000 | 1.400 | 9 |
| Öz Mıknatısı | 3 | 2.400 | 3.800 | 24 |
| Yetenek Bekleme | 1 | 1.000 | 1.000 | 6 |
| Yetenek Bekleme | 2 | 2.500 | 3.500 | 22 |
| Yetenek Bekleme | 3 | 5.000 | 8.500 | 54 |
| **Hepsi** | | | 39.900 | 254 |

## Uçak açma

| Uçak | Pilot seviyesi | Seviyeye görev | Öz | Öze görev |
|---|---:|---:|---:|---:|
| Bayraktar TB2 | 1 | 1 | 0 | 1 |
| Bayraktar TB3 | 6 | 7 | 15.000 | 95 |
| Bayraktar AKINCI | 14 | 26 | 60.000 | 382 |
| Bayraktar KIZILELMA | 25 | 74 | 150.000 | 955 |

## Ayarlar (data/economy.json)

```json
{
  "ozPerPoint": 0.012,
  "dropGrowthPerMap": 0.03,
  "maxCrystalsPerKill": 5,
  "dropSpread": 0.6,
  "scatterSpeed": 6,
  "magnetRadius": 2.2,
  "collectRadius": 0.8,
  "medalOz": 25,
  "xpPerPoint": 0.05,
  "medalXp": 300,
  "xpBase": 3000,
  "xpGrowth": 1.07
}
```
