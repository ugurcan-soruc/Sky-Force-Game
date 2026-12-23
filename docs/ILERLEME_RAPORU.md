# İlerleme (denge) simülasyonu

Üretim: `node tools/balans/kazanc-olc.mjs` (harita kazançları), sonra `npm run ilerleme` · 2026-12-23

5 bölüm Normal kademede sırayla bir kez oynanır; ortalama oyuncu her bölümün son 2 görevini bir kez daha oynar. Kazancın bir payı sıradaki uçağa ayrılır, kalanı eldeki en yeni uçağın en ucuz geliştirmesine gider.

**Tahmin:** 5-1 – 5-10 haritaları henüz yok; kazançları bir önceki bölümün ölçümünden alındı (Öz, harita çarpanıyla büyütüldü).

Bir uçağın bütün geliştirmeleri: 25 kademe, 34.900 Öz. Geliştirmeler 1-3 bitince açılır. Uçaklar: Bayraktar TB2 Sv 1 + 0 Öz, Bayraktar TB3 Sv 8 + 7.500 Öz, Bayraktar AKINCI Sv 13 + 18.000 Öz, Bayraktar KIZILELMA Sv 18 + 28.000 Öz.

## Uçaklar nerede alınıyor

| Oyuncu | Bayraktar TB3 | Bayraktar AKINCI | Bayraktar KIZILELMA | Bölüm sonunda geliştirme (1 · 2 · 3 · 4 · 5) | Toplam Öz |
|---|---|---|---|---|---:|
| İyi oyuncu | 2-1 (Sv 8) | 3-4 (Sv 15) | 4-7 (Sv 20) | tb2 12/25 · tb3 16/25 · akinci 16/25 · kizilelma 20/25 · kizilelma 25/25 | 177.195 |
| Ortalama oyuncu | 2-2 (Sv 8) | 3-7 (Sv 15) | 4-10 (Sv 20) | tb2 11/25 · tb3 14/25 · akinci 12/25 · kizilelma 5/25 · kizilelma 25/25 | 149.997 |
| Ortalama oyuncu, geliştirmeye daha çok harcıyor | 2-6 (Sv 9) | 4-3 (Sv 18) | 5-10 (Sv 23) | tb2 12/25 · tb3 13/25 · tb3 22/25 · akinci 21/25 · kizilelma 20/25 | 149.997 |

## İyi oyuncu

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 604 | 1 | 604 | 604 | tb2 | 0/25 |  |
| 2 | 1-2 | 650 | 2 | 1.254 | 1.254 | tb2 | 0/25 |  |
| 3 | 1-3 | 767 | 3 | 1.271 | 2.021 | tb2 | 3/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 4 | 1-4 | 1.126 | 3 | 1.997 | 3.147 | tb2 | 4/25 | Roket Hasarı 1 |
| 5 | 1-5 | 2.559 | 4 | 3.106 | 5.706 | tb2 | 7/25 | Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 6 | 1-6 | 937 | 5 | 3.443 | 6.643 | tb2 | 8/25 | Atış Hızı 2 |
| 7 | 1-7 | 1.221 | 5 | 4.664 | 7.864 | tb2 | 8/25 |  |
| 8 | 1-8 | 1.468 | 6 | 5.382 | 9.332 | tb2 | 9/25 | Gövde Zırhı 2 |
| 9 | 1-9 | 1.911 | 6 | 6.543 | 11.243 | tb2 | 10/25 | Kalkan 1 |
| 10 | 1-10 | 2.624 | 7 | 7.067 | 13.867 | tb2 | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 11 | 2-1 | 1.394 | 8 | 211 | 15.261 | tb3 | 3/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 12 | 2-2 | 1.390 | 8 | 751 | 16.651 | tb3 | 5/25 | Roket Hasarı 1, Kanat Topları 1 |
| 13 | 2-3 | 1.448 | 9 | 1.699 | 18.099 | tb3 | 6/25 | Öz Mıknatısı 2 |
| 14 | 2-4 | 2.609 | 9 | 3.208 | 20.708 | tb3 | 8/25 | Yetenek Bekleme 1, Atış Hızı 2 |
| 15 | 2-5 | 2.885 | 10 | 4.593 | 23.593 | tb3 | 10/25 | Gövde Zırhı 2, Kalkan 1 |
| 16 | 2-6 | 1.873 | 11 | 5.466 | 25.466 | tb3 | 11/25 | Roket Hasarı 2 |
| 17 | 2-7 | 2.407 | 11 | 6.773 | 27.873 | tb3 | 12/25 | Kanat Topları 2 |
| 18 | 2-8 | 2.344 | 12 | 7.917 | 30.217 | tb3 | 13/25 | Öz Mıknatısı 3 |
| 19 | 2-9 | 2.508 | 12 | 9.175 | 32.725 | tb3 | 14/25 | Atış Hızı 3 |
| 20 | 2-10 | 4.621 | 13 | 11.046 | 37.346 | tb3 | 16/25 | Yetenek Bekleme 2, Mühimmat Tipi 1 |
| 21 | 3-1 | 2.497 | 14 | 13.543 | 39.843 | tb3 | 16/25 |  |
| 22 | 3-2 | 2.850 | 14 | 14.893 | 42.693 | tb3 | 17/25 | Kalkan 2 |
| 23 | 3-3 | 2.449 | 15 | 15.592 | 45.142 | tb3 | 18/25 | Gövde Zırhı 3 |
| 24 | 3-4 | 3.283 | 15 | 125 | 48.425 | akinci | 3/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 25 | 3-5 | 3.156 | 16 | 1.931 | 51.581 | akinci | 6/25 | Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2 |
| 26 | 3-6 | 3.456 | 16 | 3.537 | 55.037 | akinci | 9/25 | Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2 |
| 27 | 3-7 | 4.167 | 17 | 5.954 | 59.204 | akinci | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 28 | 3-8 | 3.857 | 17 | 7.511 | 63.061 | akinci | 13/25 | Kanat Topları 2, Öz Mıknatısı 3 |
| 29 | 3-9 | 4.606 | 17 | 10.867 | 67.667 | akinci | 14/25 | Atış Hızı 3 |
| 30 | 3-10 | 4.627 | 18 | 12.744 | 72.294 | akinci | 16/25 | Yetenek Bekleme 2, Mühimmat Tipi 1 |
| 31 | 4-1 | 3.034 | 18 | 14.278 | 75.328 | akinci | 17/25 | Kalkan 2 |
| 32 | 4-2 | 3.450 | 19 | 15.978 | 78.778 | akinci | 18/25 | Gövde Zırhı 3 |
| 33 | 4-3 | 3.953 | 19 | 17.681 | 82.731 | akinci | 19/25 | Roket Hasarı 3 |
| 34 | 4-4 | 4.047 | 19 | 19.328 | 86.778 | akinci | 20/25 | Kanat Topları 3 |
| 35 | 4-5 | 4.025 | 20 | 23.353 | 90.803 | akinci | 20/25 |  |
| 36 | 4-6 | 4.250 | 20 | 25.103 | 95.053 | akinci | 21/25 | Atış Hızı 4 |
| 37 | 4-7 | 5.431 | 20 | 434 | 100.484 | kizilelma | 6/25 | **Bayraktar KIZILELMA**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2 |
| 38 | 4-8 | 5.691 | 21 | 225 | 106.175 | kizilelma | 13/25 | Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2, Kalkan 1, Roket Hasarı 2, Kanat Topları 2, Öz Mıknatısı 3 |
| 39 | 4-9 | 5.701 | 21 | 426 | 111.876 | kizilelma | 17/25 | Atış Hızı 3, Yetenek Bekleme 2, Mühimmat Tipi 1, Kalkan 2 |
| 40 | 4-10 | 7.611 | 21 | 1.637 | 119.487 | kizilelma | 20/25 | Gövde Zırhı 3, Roket Hasarı 3, Kanat Topları 3 |
| 41 | 5-1 (tahmin) | 3.783 | 22 | 420 | 123.270 | kizilelma | 22/25 | Atış Hızı 4, Yetenek Bekleme 3 |
| 42 | 5-2 (tahmin) | 4.287 | 22 | 1.707 | 127.557 | kizilelma | 23/25 | Mühimmat Tipi 2 |
| 43 | 5-3 (tahmin) | 4.894 | 22 | 3.601 | 132.451 | kizilelma | 24/25 | Kalkan 3 |
| 44 | 5-4 (tahmin) | 4.988 | 23 | 4.589 | 137.439 | kizilelma | 25/25 | Yetenek Bekleme 4 |
| 45 | 5-5 (tahmin) | 4.939 | 23 | 9.528 | 142.378 | kizilelma | 25/25 |  |
| 46 | 5-6 (tahmin) | 5.195 | 23 | 14.723 | 147.573 | kizilelma | 25/25 |  |
| 47 | 5-7 (tahmin) | 6.620 | 23 | 21.343 | 154.193 | kizilelma | 25/25 |  |
| 48 | 5-8 (tahmin) | 6.912 | 24 | 28.255 | 161.105 | kizilelma | 25/25 |  |
| 49 | 5-9 (tahmin) | 6.897 | 24 | 35.152 | 168.002 | kizilelma | 25/25 |  |
| 50 | 5-10 (tahmin) | 9.193 | 24 | 44.345 | 177.195 | kizilelma | 25/25 |  |

## Ortalama oyuncu

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 402 | 1 | 402 | 402 | tb2 | 0/25 |  |
| 2 | 1-2 | 406 | 1 | 808 | 808 | tb2 | 0/25 |  |
| 3 | 1-3 | 484 | 2 | 842 | 1.292 | tb2 | 2/25 | Öz Mıknatısı 1, Atış Hızı 1 |
| 4 | 1-4 | 737 | 2 | 1.279 | 2.029 | tb2 | 3/25 | Gövde Zırhı 1 |
| 5 | 1-5 | 1.706 | 3 | 2.135 | 3.735 | tb2 | 5/25 | Roket Hasarı 1, Kanat Topları 1 |
| 6 | 1-6 | 625 | 4 | 2.260 | 4.360 | tb2 | 6/25 | Öz Mıknatısı 2 |
| 7 | 1-7 | 814 | 4 | 3.074 | 5.174 | tb2 | 6/25 |  |
| 8 | 1-8 | 978 | 5 | 3.552 | 6.152 | tb2 | 7/25 | Yetenek Bekleme 1 |
| 9 | 1-9 | 1.274 | 5 | 4.226 | 7.426 | tb2 | 8/25 | Atış Hızı 2 |
| 10 | 1-9 | 1.194 | 6 | 4.670 | 8.620 | tb2 | 9/25 | Gövde Zırhı 2 |
| 11 | 1-10 | 1.749 | 6 | 5.669 | 10.369 | tb2 | 10/25 | Kalkan 1 |
| 12 | 1-10 | 1.669 | 7 | 6.338 | 12.038 | tb2 | 11/25 | Roket Hasarı 2 |
| 13 | 2-1 | 929 | 7 | 7.267 | 12.967 | tb2 | 11/25 |  |
| 14 | 2-2 | 913 | 8 | 230 | 13.880 | tb3 | 2/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1 |
| 15 | 2-3 | 965 | 8 | 495 | 14.845 | tb3 | 4/25 | Gövde Zırhı 1, Roket Hasarı 1 |
| 16 | 2-4 | 1.726 | 8 | 1.771 | 16.571 | tb3 | 5/25 | Kanat Topları 1 |
| 17 | 2-5 | 1.923 | 9 | 2.694 | 18.494 | tb3 | 7/25 | Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 18 | 2-6 | 1.235 | 9 | 3.329 | 19.729 | tb3 | 8/25 | Atış Hızı 2 |
| 19 | 2-7 | 1.604 | 10 | 4.183 | 21.333 | tb3 | 9/25 | Gövde Zırhı 2 |
| 20 | 2-8 | 1.549 | 10 | 4.982 | 22.882 | tb3 | 10/25 | Kalkan 1 |
| 21 | 2-9 | 1.658 | 11 | 5.640 | 24.540 | tb3 | 11/25 | Roket Hasarı 2 |
| 22 | 2-9 | 1.618 | 11 | 6.158 | 26.158 | tb3 | 12/25 | Kanat Topları 2 |
| 23 | 2-10 | 3.080 | 12 | 8.038 | 29.238 | tb3 | 13/25 | Öz Mıknatısı 3 |
| 24 | 2-10 | 3.000 | 12 | 9.788 | 32.238 | tb3 | 14/25 | Atış Hızı 3 |
| 25 | 3-1 | 1.638 | 13 | 10.176 | 33.876 | tb3 | 15/25 | Yetenek Bekleme 2 |
| 26 | 3-2 | 1.900 | 13 | 12.076 | 35.776 | tb3 | 15/25 |  |
| 27 | 3-3 | 1.606 | 13 | 12.182 | 37.382 | tb3 | 16/25 | Mühimmat Tipi 1 |
| 28 | 3-4 | 2.189 | 14 | 12.871 | 39.571 | tb3 | 17/25 | Kalkan 2 |
| 29 | 3-5 | 2.077 | 14 | 14.948 | 41.648 | tb3 | 17/25 |  |
| 30 | 3-6 | 2.304 | 14 | 15.502 | 43.952 | tb3 | 18/25 | Gövde Zırhı 3 |
| 31 | 3-7 | 2.751 | 15 | 53 | 46.703 | akinci | 1/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1 |
| 32 | 3-8 | 2.571 | 15 | 1.674 | 49.274 | akinci | 4/25 | Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 33 | 3-9 | 3.044 | 16 | 3.268 | 52.318 | akinci | 7/25 | Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 34 | 3-9 | 2.964 | 16 | 4.882 | 55.282 | akinci | 9/25 | Atış Hızı 2, Gövde Zırhı 2 |
| 35 | 3-10 | 3.058 | 16 | 6.190 | 58.340 | akinci | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 36 | 3-10 | 2.978 | 17 | 8.068 | 61.318 | akinci | 12/25 | Kanat Topları 2 |
| 37 | 4-1 | 1.996 | 17 | 8.864 | 63.314 | akinci | 13/25 | Öz Mıknatısı 3 |
| 38 | 4-2 | 2.273 | 17 | 9.887 | 65.587 | akinci | 14/25 | Atış Hızı 3 |
| 39 | 4-3 | 2.609 | 18 | 11.246 | 68.196 | akinci | 15/25 | Yetenek Bekleme 2 |
| 40 | 4-4 | 2.671 | 18 | 12.417 | 70.867 | akinci | 16/25 | Mühimmat Tipi 1 |
| 41 | 4-5 | 2.657 | 18 | 13.574 | 73.524 | akinci | 17/25 | Kalkan 2 |
| 42 | 4-6 | 2.807 | 19 | 16.381 | 76.331 | akinci | 17/25 |  |
| 43 | 4-7 | 3.594 | 19 | 18.225 | 79.925 | akinci | 18/25 | Gövde Zırhı 3 |
| 44 | 4-8 | 3.767 | 19 | 19.742 | 83.692 | akinci | 19/25 | Roket Hasarı 3 |
| 45 | 4-9 | 3.774 | 19 | 21.116 | 87.466 | akinci | 20/25 | Kanat Topları 3 |
| 46 | 4-9 | 3.694 | 20 | 22.310 | 91.160 | akinci | 21/25 | Atış Hızı 4 |
| 47 | 4-10 | 5.074 | 20 | 24.884 | 96.234 | akinci | 22/25 | Yetenek Bekleme 3 |
| 48 | 4-10 | 4.994 | 20 | 278 | 101.228 | kizilelma | 5/25 | **Bayraktar KIZILELMA**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1 |
| 49 | 5-1 (tahmin) | 2.495 | 20 | 423 | 103.723 | kizilelma | 9/25 | Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2 |
| 50 | 5-2 (tahmin) | 2.831 | 21 | 404 | 106.554 | kizilelma | 12/25 | Kalkan 1, Roket Hasarı 2, Kanat Topları 2 |
| 51 | 5-3 (tahmin) | 3.236 | 21 | 1.190 | 109.790 | kizilelma | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 52 | 5-4 (tahmin) | 3.298 | 21 | 238 | 113.088 | kizilelma | 17/25 | Yetenek Bekleme 2, Mühimmat Tipi 1, Kalkan 2 |
| 53 | 5-5 (tahmin) | 3.266 | 21 | 1.754 | 116.354 | kizilelma | 18/25 | Gövde Zırhı 3 |
| 54 | 5-6 (tahmin) | 3.436 | 22 | 540 | 119.790 | kizilelma | 20/25 | Roket Hasarı 3, Kanat Topları 3 |
| 55 | 5-7 (tahmin) | 4.386 | 22 | 2.426 | 124.176 | kizilelma | 21/25 | Atış Hızı 4 |
| 56 | 5-8 (tahmin) | 4.581 | 22 | 1.507 | 128.757 | kizilelma | 23/25 | Yetenek Bekleme 3, Mühimmat Tipi 2 |
| 57 | 5-9 (tahmin) | 4.571 | 22 | 3.078 | 133.328 | kizilelma | 24/25 | Kalkan 3 |
| 58 | 5-9 (tahmin) | 4.491 | 22 | 3.569 | 137.819 | kizilelma | 25/25 | Yetenek Bekleme 4 |
| 59 | 5-10 (tahmin) | 6.129 | 23 | 9.698 | 143.948 | kizilelma | 25/25 |  |
| 60 | 5-10 (tahmin) | 6.049 | 23 | 15.747 | 149.997 | kizilelma | 25/25 |  |

## Ortalama oyuncu, geliştirmeye daha çok harcıyor

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 402 | 1 | 402 | 402 | tb2 | 0/25 |  |
| 2 | 1-2 | 406 | 1 | 808 | 808 | tb2 | 0/25 |  |
| 3 | 1-3 | 484 | 2 | 542 | 1.292 | tb2 | 3/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 4 | 1-4 | 737 | 2 | 879 | 2.029 | tb2 | 4/25 | Roket Hasarı 1 |
| 5 | 1-5 | 1.706 | 3 | 1.635 | 3.735 | tb2 | 6/25 | Kanat Topları 1, Öz Mıknatısı 2 |
| 6 | 1-6 | 625 | 4 | 1.760 | 4.360 | tb2 | 7/25 | Yetenek Bekleme 1 |
| 7 | 1-7 | 814 | 4 | 1.974 | 5.174 | tb2 | 8/25 | Atış Hızı 2 |
| 8 | 1-8 | 978 | 5 | 2.202 | 6.152 | tb2 | 9/25 | Gövde Zırhı 2 |
| 9 | 1-9 | 1.274 | 5 | 2.726 | 7.426 | tb2 | 10/25 | Kalkan 1 |
| 10 | 1-9 | 1.194 | 6 | 3.920 | 8.620 | tb2 | 10/25 |  |
| 11 | 1-10 | 1.749 | 6 | 4.669 | 10.369 | tb2 | 11/25 | Roket Hasarı 2 |
| 12 | 1-10 | 1.669 | 7 | 5.238 | 12.038 | tb2 | 12/25 | Kanat Topları 2 |
| 13 | 2-1 | 929 | 7 | 4.967 | 12.967 | tb2 | 13/25 | Öz Mıknatısı 3 |
| 14 | 2-2 | 913 | 8 | 5.880 | 13.880 | tb2 | 13/25 |  |
| 15 | 2-3 | 965 | 8 | 5.595 | 14.845 | tb2 | 14/25 | Atış Hızı 3 |
| 16 | 2-4 | 1.726 | 8 | 6.071 | 16.571 | tb2 | 15/25 | Yetenek Bekleme 2 |
| 17 | 2-5 | 1.923 | 9 | 6.494 | 18.494 | tb2 | 16/25 | Mühimmat Tipi 1 |
| 18 | 2-6 | 1.235 | 9 | 29 | 19.729 | tb3 | 1/25 | **Bayraktar TB3**, Öz Mıknatısı 1 |
| 19 | 2-7 | 1.604 | 10 | 683 | 21.333 | tb3 | 4/25 | Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 20 | 2-8 | 1.549 | 10 | 1.282 | 22.882 | tb3 | 6/25 | Kanat Topları 1, Öz Mıknatısı 2 |
| 21 | 2-9 | 1.658 | 11 | 1.840 | 24.540 | tb3 | 8/25 | Yetenek Bekleme 1, Atış Hızı 2 |
| 22 | 2-9 | 1.618 | 11 | 2.708 | 26.158 | tb3 | 9/25 | Gövde Zırhı 2 |
| 23 | 2-10 | 3.080 | 12 | 4.038 | 29.238 | tb3 | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 24 | 2-10 | 3.000 | 12 | 4.738 | 32.238 | tb3 | 13/25 | Kanat Topları 2, Öz Mıknatısı 3 |
| 25 | 3-1 | 1.638 | 13 | 5.126 | 33.876 | tb3 | 14/25 | Atış Hızı 3 |
| 26 | 3-2 | 1.900 | 13 | 5.776 | 35.776 | tb3 | 15/25 | Yetenek Bekleme 2 |
| 27 | 3-3 | 1.606 | 13 | 7.382 | 37.382 | tb3 | 15/25 |  |
| 28 | 3-4 | 2.189 | 14 | 8.071 | 39.571 | tb3 | 16/25 | Mühimmat Tipi 1 |
| 29 | 3-5 | 2.077 | 14 | 8.648 | 41.648 | tb3 | 17/25 | Kalkan 2 |
| 30 | 3-6 | 2.304 | 14 | 9.202 | 43.952 | tb3 | 18/25 | Gövde Zırhı 3 |
| 31 | 3-7 | 2.751 | 15 | 9.703 | 46.703 | tb3 | 19/25 | Roket Hasarı 3 |
| 32 | 3-8 | 2.571 | 15 | 12.274 | 49.274 | tb3 | 19/25 |  |
| 33 | 3-9 | 3.044 | 16 | 12.918 | 52.318 | tb3 | 20/25 | Kanat Topları 3 |
| 34 | 3-9 | 2.964 | 16 | 13.382 | 55.282 | tb3 | 21/25 | Atış Hızı 4 |
| 35 | 3-10 | 3.058 | 16 | 13.940 | 58.340 | tb3 | 22/25 | Yetenek Bekleme 3 |
| 36 | 3-10 | 2.978 | 17 | 16.918 | 61.318 | tb3 | 22/25 |  |
| 37 | 4-1 | 1.996 | 17 | 15.914 | 63.314 | tb3 | 23/25 | Mühimmat Tipi 2 |
| 38 | 4-2 | 2.273 | 17 | 18.187 | 65.587 | tb3 | 23/25 |  |
| 39 | 4-3 | 2.609 | 18 | 196 | 68.196 | akinci | 7/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 40 | 4-4 | 2.671 | 18 | 1.517 | 70.867 | akinci | 9/25 | Atış Hızı 2, Gövde Zırhı 2 |
| 41 | 4-5 | 2.657 | 18 | 2.424 | 73.524 | akinci | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 42 | 4-6 | 2.807 | 19 | 2.931 | 76.331 | akinci | 13/25 | Kanat Topları 2, Öz Mıknatısı 3 |
| 43 | 4-7 | 3.594 | 19 | 5.275 | 79.925 | akinci | 14/25 | Atış Hızı 3 |
| 44 | 4-8 | 3.767 | 19 | 6.292 | 83.692 | akinci | 16/25 | Yetenek Bekleme 2, Mühimmat Tipi 1 |
| 45 | 4-9 | 3.774 | 19 | 6.816 | 87.466 | akinci | 18/25 | Kalkan 2, Gövde Zırhı 3 |
| 46 | 4-9 | 3.694 | 20 | 8.260 | 91.160 | akinci | 19/25 | Roket Hasarı 3 |
| 47 | 4-10 | 5.074 | 20 | 10.934 | 96.234 | akinci | 20/25 | Kanat Topları 3 |
| 48 | 4-10 | 4.994 | 20 | 13.428 | 101.228 | akinci | 21/25 | Atış Hızı 4 |
| 49 | 5-1 (tahmin) | 2.495 | 20 | 13.423 | 103.723 | akinci | 22/25 | Yetenek Bekleme 3 |
| 50 | 5-2 (tahmin) | 2.831 | 21 | 16.254 | 106.554 | akinci | 22/25 |  |
| 51 | 5-3 (tahmin) | 3.236 | 21 | 16.490 | 109.790 | akinci | 23/25 | Mühimmat Tipi 2 |
| 52 | 5-4 (tahmin) | 3.298 | 21 | 16.788 | 113.088 | akinci | 24/25 | Kalkan 3 |
| 53 | 5-5 (tahmin) | 3.266 | 21 | 20.054 | 116.354 | akinci | 24/25 |  |
| 54 | 5-6 (tahmin) | 3.436 | 22 | 19.490 | 119.790 | akinci | 25/25 | Yetenek Bekleme 4 |
| 55 | 5-7 (tahmin) | 4.386 | 22 | 23.876 | 124.176 | akinci | 25/25 |  |
| 56 | 5-8 (tahmin) | 4.581 | 22 | 28.457 | 128.757 | akinci | 25/25 |  |
| 57 | 5-9 (tahmin) | 4.571 | 22 | 33.028 | 133.328 | akinci | 25/25 |  |
| 58 | 5-9 (tahmin) | 4.491 | 22 | 37.519 | 137.819 | akinci | 25/25 |  |
| 59 | 5-10 (tahmin) | 6.129 | 23 | 398 | 143.948 | kizilelma | 18/25 | **Bayraktar KIZILELMA**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2, Kalkan 1, Roket Hasarı 2, Kanat Topları 2, Öz Mıknatısı 3, Atış Hızı 3, Yetenek Bekleme 2, Mühimmat Tipi 1, Kalkan 2, Gövde Zırhı 3 |
| 60 | 5-10 (tahmin) | 6.049 | 23 | 1.797 | 149.997 | kizilelma | 20/25 | Roket Hasarı 3, Kanat Topları 3 |

## Ayarlar (data/economy.json)

```json
{
  "ozPerPoint": 0.017,
  "dropGrowthPerMap": 0.12,
  "maxCrystalsPerKill": 5,
  "dropSpread": 0.6,
  "scatterSpeed": 3.5,
  "collectRadius": 1.2,
  "medalOz": 40,
  "xpPerPoint": 0.0095,
  "medalXp": 55,
  "xpBase": 3000,
  "xpGrowth": 1.07
}
```
