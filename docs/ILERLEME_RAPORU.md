# İlerleme (denge) simülasyonu

Üretim: `node tools/balans/kazanc-olc.mjs` (harita kazançları), sonra `npm run ilerleme` · 2026-12-24

5 bölüm Normal kademede sırayla bir kez oynanır; ortalama oyuncu her bölümün son 2 görevini bir kez daha oynar. Kazancın bir payı sıradaki uçağa ayrılır, kalanı eldeki en yeni uçağın en ucuz geliştirmesine gider.

**Tahmin:** 5-1 – 5-10 haritaları henüz yok; kazançları bir önceki bölümün ölçümünden alındı (Öz, görev hedefinden).

Bir uçağın 25 geliştirme kademesi vardır. Geliştirmeler 1-3 bitince açılır. Uçaklar: Bayraktar TB2 Sv 1 + 0 Öz, Bayraktar TB3 Sv 8 + 10.000 Öz, Bayraktar AKINCI Sv 13 + 25.000 Öz, Bayraktar KIZILELMA Sv 18 + 45.000 Öz.

## Uçaklar nerede alınıyor

| Oyuncu | Bayraktar TB3 | Bayraktar AKINCI | Bayraktar KIZILELMA | Bölüm sonunda geliştirme (1 · 2 · 3 · 4 · 5) | Toplam Öz |
|---|---|---|---|---|---:|
| İyi oyuncu | 2-9 (Sv 14) | 4-7 (Sv 22) | alınamadı | tb2 17/25 · tb3 9/25 · tb3 24/25 · akinci 11/25 · akinci 22/25 | 93.667 |
| Ortalama oyuncu | 2-9 (Sv 13) | 4-7 (Sv 20) | alınamadı | tb2 18/25 · tb3 10/25 · tb3 24/25 · akinci 12/25 · akinci 23/25 | 98.502 |
| Ortalama oyuncu, geliştirmeye daha çok harcıyor | 2-10 (Sv 14) | 4-8 (Sv 21) | alınamadı | tb2 20/25 · tb3 9/25 · tb3 25/25 · akinci 14/25 · akinci 25/25 | 98.502 |
| Ortalama oyuncu, her bölümü Zor'da da oynuyor, 5 Kâbus görevi | 1-8 (Sv 11) | 2-6 (Sv 21) | 3-8 (Sv 29) | tb3 22/25 · akinci 17/25 · kizilelma 11/25 · kizilelma 25/25 · kizilelma 25/25 | 291.232 |

## Uçak ne zaman tam geliştirilmiş oluyor

| Oyuncu | Bayraktar TB2 (9.780 Öz) | Bayraktar TB3 (11.480 Öz) | Bayraktar AKINCI (26.980 Öz) | Bayraktar KIZILELMA (40.490 Öz) |
|---|---|---|---|---|
| İyi oyuncu | - | 4-1 | - | - |
| Ortalama oyuncu | - | 4-1 | - | - |
| Ortalama oyuncu, geliştirmeye daha çok harcıyor | 2-7 | 3-9 | 5-10 | - |
| Ortalama oyuncu, her bölümü Zor'da da oynuyor, 5 Kâbus görevi | - | 2-7 | 3-7 Zor | 4-5 Zor |

## İyi oyuncu

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 550 | 1 | 550 | 550 | tb2 | 0/25 |  |
| 2 | 1-2 | 633 | 2 | 1.183 | 1.183 | tb2 | 0/25 |  |
| 3 | 1-3 | 733 | 3 | 1.016 | 1.916 | tb2 | 8/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2 |
| 4 | 1-4 | 751 | 3 | 1.347 | 2.667 | tb2 | 10/25 | Gövde Zırhı 2, Kalkan 1 |
| 5 | 1-5 | 851 | 5 | 1.918 | 3.518 | tb2 | 11/25 | Roket Hasarı 2 |
| 6 | 1-6 | 838 | 5 | 2.446 | 4.356 | tb2 | 12/25 | Kanat Topları 2 |
| 7 | 1-7 | 924 | 6 | 2.680 | 5.280 | tb2 | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 8 | 1-8 | 854 | 6 | 3.184 | 6.134 | tb2 | 15/25 | Yetenek Bekleme 2 |
| 9 | 1-9 | 1.062 | 7 | 3.826 | 7.196 | tb2 | 16/25 | Mühimmat Tipi 1 |
| 10 | 1-10 | 1.181 | 8 | 4.587 | 8.377 | tb2 | 17/25 | Kalkan 2 |
| 11 | 2-1 | 965 | 9 | 5.062 | 9.342 | tb2 | 18/25 | Gövde Zırhı 3 |
| 12 | 2-2 | 984 | 10 | 5.416 | 10.326 | tb2 | 19/25 | Roket Hasarı 3 |
| 13 | 2-3 | 1.164 | 11 | 5.910 | 11.490 | tb2 | 20/25 | Kanat Topları 3 |
| 14 | 2-4 | 1.238 | 11 | 6.448 | 12.728 | tb2 | 21/25 | Atış Hızı 4 |
| 15 | 2-5 | 1.361 | 12 | 7.109 | 14.089 | tb2 | 22/25 | Yetenek Bekleme 3 |
| 16 | 2-6 | 990 | 12 | 8.099 | 15.079 | tb2 | 22/25 |  |
| 17 | 2-7 | 1.272 | 13 | 8.531 | 16.351 | tb2 | 23/25 | Mühimmat Tipi 2 |
| 18 | 2-8 | 1.481 | 14 | 9.172 | 17.832 | tb2 | 24/25 | Kalkan 3 |
| 19 | 2-9 | 1.326 | 14 | 118 | 19.158 | tb3 | 4/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 20 | 2-10 | 1.649 | 15 | 847 | 20.807 | tb3 | 9/25 | Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2 |
| 21 | 3-1 | 1.433 | 16 | 1.700 | 22.240 | tb3 | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 22 | 3-2 | 1.810 | 16 | 2.760 | 24.050 | tb3 | 13/25 | Kanat Topları 2, Öz Mıknatısı 3 |
| 23 | 3-3 | 1.633 | 17 | 3.573 | 25.683 | tb3 | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 24 | 3-4 | 1.792 | 17 | 4.385 | 27.475 | tb3 | 17/25 | Mühimmat Tipi 1, Kalkan 2 |
| 25 | 3-5 | 1.766 | 17 | 5.571 | 29.241 | tb3 | 18/25 | Gövde Zırhı 3 |
| 26 | 3-6 | 1.768 | 18 | 6.599 | 31.009 | tb3 | 19/25 | Roket Hasarı 3 |
| 27 | 3-7 | 1.893 | 18 | 6.882 | 32.902 | tb3 | 21/25 | Kanat Topları 3, Atış Hızı 4 |
| 28 | 3-8 | 2.112 | 19 | 8.174 | 35.014 | tb3 | 22/25 | Yetenek Bekleme 3 |
| 29 | 3-9 | 1.887 | 19 | 9.071 | 36.901 | tb3 | 23/25 | Mühimmat Tipi 2 |
| 30 | 3-10 | 2.062 | 19 | 10.143 | 38.963 | tb3 | 24/25 | Kalkan 3 |
| 31 | 4-1 | 2.201 | 20 | 11.024 | 41.164 | tb3 | 25/25 | Yetenek Bekleme 4 |
| 32 | 4-2 | 2.359 | 20 | 13.383 | 43.523 | tb3 | 25/25 |  |
| 33 | 4-3 | 2.308 | 20 | 15.691 | 45.831 | tb3 | 25/25 |  |
| 34 | 4-4 | 2.390 | 21 | 18.081 | 48.221 | tb3 | 25/25 |  |
| 35 | 4-5 | 2.382 | 21 | 20.463 | 50.603 | tb3 | 25/25 |  |
| 36 | 4-6 | 2.355 | 22 | 22.818 | 52.958 | tb3 | 25/25 |  |
| 37 | 4-7 | 2.602 | 22 | 80 | 55.560 | akinci | 2/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1, Atış Hızı 1 |
| 38 | 4-8 | 2.628 | 22 | 1.428 | 58.188 | akinci | 6/25 | Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2 |
| 39 | 4-9 | 2.654 | 23 | 2.652 | 60.842 | akinci | 9/25 | Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2 |
| 40 | 4-10 | 2.891 | 23 | 4.193 | 63.733 | akinci | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 41 | 5-1 (tahmin) | 2.711 | 23 | 6.054 | 66.444 | akinci | 12/25 | Kanat Topları 2 |
| 42 | 5-2 (tahmin) | 2.894 | 24 | 7.048 | 69.338 | akinci | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 43 | 5-3 (tahmin) | 2.817 | 24 | 8.895 | 72.155 | akinci | 15/25 | Yetenek Bekleme 2 |
| 44 | 5-4 (tahmin) | 2.905 | 24 | 10.640 | 75.060 | akinci | 16/25 | Mühimmat Tipi 1 |
| 45 | 5-5 (tahmin) | 2.881 | 25 | 12.361 | 77.941 | akinci | 17/25 | Kalkan 2 |
| 46 | 5-6 (tahmin) | 2.855 | 25 | 13.866 | 80.796 | akinci | 18/25 | Gövde Zırhı 3 |
| 47 | 5-7 (tahmin) | 3.125 | 25 | 15.251 | 83.921 | akinci | 19/25 | Roket Hasarı 3 |
| 48 | 5-8 (tahmin) | 3.144 | 26 | 16.535 | 87.065 | akinci | 20/25 | Kanat Topları 3 |
| 49 | 5-9 (tahmin) | 3.165 | 26 | 17.770 | 90.230 | akinci | 21/25 | Atış Hızı 4 |
| 50 | 5-10 (tahmin) | 3.437 | 26 | 19.277 | 93.667 | akinci | 22/25 | Yetenek Bekleme 3 |

## Ortalama oyuncu

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 462 | 1 | 462 | 462 | tb2 | 0/25 |  |
| 2 | 1-2 | 500 | 2 | 962 | 962 | tb2 | 0/25 |  |
| 3 | 1-3 | 625 | 2 | 857 | 1.587 | tb2 | 7/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 4 | 1-4 | 641 | 3 | 1.118 | 2.228 | tb2 | 9/25 | Atış Hızı 2, Gövde Zırhı 2 |
| 5 | 1-5 | 730 | 4 | 1.638 | 2.958 | tb2 | 10/25 | Kalkan 1 |
| 6 | 1-6 | 719 | 4 | 2.077 | 3.677 | tb2 | 11/25 | Roket Hasarı 2 |
| 7 | 1-7 | 795 | 4 | 2.562 | 4.472 | tb2 | 12/25 | Kanat Topları 2 |
| 8 | 1-8 | 732 | 5 | 2.604 | 5.204 | tb2 | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 9 | 1-9 | 882 | 6 | 3.136 | 6.086 | tb2 | 15/25 | Yetenek Bekleme 2 |
| 10 | 1-9 | 802 | 6 | 3.518 | 6.888 | tb2 | 16/25 | Mühimmat Tipi 1 |
| 11 | 1-10 | 988 | 7 | 4.086 | 7.876 | tb2 | 17/25 | Kalkan 2 |
| 12 | 1-10 | 908 | 8 | 4.504 | 8.784 | tb2 | 18/25 | Gövde Zırhı 3 |
| 13 | 2-1 | 796 | 9 | 5.300 | 9.580 | tb2 | 18/25 |  |
| 14 | 2-2 | 812 | 9 | 5.482 | 10.392 | tb2 | 19/25 | Roket Hasarı 3 |
| 15 | 2-3 | 973 | 10 | 5.785 | 11.365 | tb2 | 20/25 | Kanat Topları 3 |
| 16 | 2-4 | 1.073 | 10 | 6.858 | 12.438 | tb2 | 20/25 |  |
| 17 | 2-5 | 1.147 | 11 | 7.305 | 13.585 | tb2 | 21/25 | Atış Hızı 4 |
| 18 | 2-6 | 849 | 11 | 7.454 | 14.434 | tb2 | 22/25 | Yetenek Bekleme 3 |
| 19 | 2-7 | 1.068 | 12 | 8.522 | 15.502 | tb2 | 22/25 |  |
| 20 | 2-8 | 1.254 | 12 | 8.936 | 16.756 | tb2 | 23/25 | Mühimmat Tipi 2 |
| 21 | 2-9 | 1.152 | 13 | 9.248 | 17.908 | tb2 | 24/25 | Kalkan 3 |
| 22 | 2-9 | 1.072 | 13 | 70 | 18.980 | tb3 | 3/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 23 | 2-10 | 1.439 | 14 | 909 | 20.419 | tb3 | 7/25 | Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 24 | 2-10 | 1.359 | 14 | 1.568 | 21.778 | tb3 | 10/25 | Atış Hızı 2, Gövde Zırhı 2, Kalkan 1 |
| 25 | 3-1 | 1.211 | 15 | 2.089 | 22.989 | tb3 | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 26 | 3-2 | 1.547 | 15 | 2.836 | 24.536 | tb3 | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 27 | 3-3 | 1.425 | 15 | 3.851 | 25.961 | tb3 | 15/25 | Yetenek Bekleme 2 |
| 28 | 3-4 | 1.530 | 16 | 4.401 | 27.491 | tb3 | 17/25 | Mühimmat Tipi 1, Kalkan 2 |
| 29 | 3-5 | 1.539 | 16 | 5.360 | 29.030 | tb3 | 18/25 | Gövde Zırhı 3 |
| 30 | 3-6 | 1.509 | 16 | 6.129 | 30.539 | tb3 | 19/25 | Roket Hasarı 3 |
| 31 | 3-7 | 1.656 | 17 | 6.995 | 32.195 | tb3 | 20/25 | Kanat Topları 3 |
| 32 | 3-8 | 1.851 | 17 | 8.026 | 34.046 | tb3 | 21/25 | Atış Hızı 4 |
| 33 | 3-9 | 1.646 | 17 | 8.852 | 35.692 | tb3 | 22/25 | Yetenek Bekleme 3 |
| 34 | 3-9 | 1.606 | 17 | 9.468 | 37.298 | tb3 | 23/25 | Mühimmat Tipi 2 |
| 35 | 3-10 | 1.806 | 18 | 10.284 | 39.104 | tb3 | 24/25 | Kalkan 3 |
| 36 | 3-10 | 1.726 | 18 | 12.010 | 40.830 | tb3 | 24/25 |  |
| 37 | 4-1 | 1.894 | 18 | 12.584 | 42.724 | tb3 | 25/25 | Yetenek Bekleme 4 |
| 38 | 4-2 | 2.035 | 19 | 14.619 | 44.759 | tb3 | 25/25 |  |
| 39 | 4-3 | 1.990 | 19 | 16.609 | 46.749 | tb3 | 25/25 |  |
| 40 | 4-4 | 2.062 | 19 | 18.671 | 48.811 | tb3 | 25/25 |  |
| 41 | 4-5 | 2.055 | 20 | 20.726 | 50.866 | tb3 | 25/25 |  |
| 42 | 4-6 | 2.062 | 20 | 22.788 | 52.928 | tb3 | 25/25 |  |
| 43 | 4-7 | 2.250 | 20 | 38 | 55.178 | akinci | 0/25 | **Bayraktar AKINCI** |
| 44 | 4-8 | 2.273 | 21 | 1.431 | 57.451 | akinci | 4/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 45 | 4-9 | 2.297 | 21 | 2.598 | 59.748 | akinci | 7/25 | Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 46 | 4-9 | 2.217 | 21 | 3.775 | 61.965 | akinci | 9/25 | Atış Hızı 2, Gövde Zırhı 2 |
| 47 | 4-10 | 2.508 | 21 | 4.933 | 64.473 | akinci | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 48 | 4-10 | 2.428 | 22 | 6.511 | 66.901 | akinci | 12/25 | Kanat Topları 2 |
| 49 | 5-1 (tahmin) | 2.347 | 22 | 7.928 | 69.248 | akinci | 13/25 | Öz Mıknatısı 3 |
| 50 | 5-2 (tahmin) | 2.510 | 22 | 8.498 | 71.758 | akinci | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 51 | 5-3 (tahmin) | 2.442 | 22 | 9.780 | 74.200 | akinci | 16/25 | Mühimmat Tipi 1 |
| 52 | 5-4 (tahmin) | 2.520 | 23 | 11.140 | 76.720 | akinci | 17/25 | Kalkan 2 |
| 53 | 5-5 (tahmin) | 2.499 | 23 | 12.289 | 79.219 | akinci | 18/25 | Gövde Zırhı 3 |
| 54 | 5-6 (tahmin) | 2.506 | 23 | 14.795 | 81.725 | akinci | 18/25 |  |
| 55 | 5-7 (tahmin) | 2.716 | 23 | 15.771 | 84.441 | akinci | 19/25 | Roket Hasarı 3 |
| 56 | 5-8 (tahmin) | 2.733 | 24 | 16.644 | 87.174 | akinci | 20/25 | Kanat Topları 3 |
| 57 | 5-9 (tahmin) | 2.751 | 24 | 17.465 | 89.925 | akinci | 21/25 | Atış Hızı 4 |
| 58 | 5-9 (tahmin) | 2.671 | 24 | 20.136 | 92.596 | akinci | 21/25 |  |
| 59 | 5-10 (tahmin) | 2.993 | 24 | 21.199 | 95.589 | akinci | 22/25 | Yetenek Bekleme 3 |
| 60 | 5-10 (tahmin) | 2.913 | 25 | 21.792 | 98.502 | akinci | 23/25 | Mühimmat Tipi 2 |

## Ortalama oyuncu, geliştirmeye daha çok harcıyor

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 462 | 1 | 462 | 462 | tb2 | 0/25 |  |
| 2 | 1-2 | 500 | 2 | 962 | 962 | tb2 | 0/25 |  |
| 3 | 1-3 | 625 | 2 | 687 | 1.587 | tb2 | 8/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2 |
| 4 | 1-4 | 641 | 3 | 908 | 2.228 | tb2 | 10/25 | Gövde Zırhı 2, Kalkan 1 |
| 5 | 1-5 | 730 | 4 | 1.048 | 2.958 | tb2 | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 6 | 1-6 | 719 | 4 | 1.427 | 3.677 | tb2 | 13/25 | Öz Mıknatısı 3 |
| 7 | 1-7 | 795 | 4 | 1.872 | 4.472 | tb2 | 14/25 | Atış Hızı 3 |
| 8 | 1-8 | 732 | 5 | 1.834 | 5.204 | tb2 | 16/25 | Yetenek Bekleme 2, Mühimmat Tipi 1 |
| 9 | 1-9 | 882 | 6 | 2.296 | 6.086 | tb2 | 17/25 | Kalkan 2 |
| 10 | 1-9 | 802 | 6 | 2.608 | 6.888 | tb2 | 18/25 | Gövde Zırhı 3 |
| 11 | 1-10 | 988 | 7 | 2.966 | 7.876 | tb2 | 19/25 | Roket Hasarı 3 |
| 12 | 1-10 | 908 | 8 | 3.204 | 8.784 | tb2 | 20/25 | Kanat Topları 3 |
| 13 | 2-1 | 796 | 9 | 4.000 | 9.580 | tb2 | 20/25 |  |
| 14 | 2-2 | 812 | 9 | 4.112 | 10.392 | tb2 | 21/25 | Atış Hızı 4 |
| 15 | 2-3 | 973 | 10 | 4.385 | 11.365 | tb2 | 22/25 | Yetenek Bekleme 3 |
| 16 | 2-4 | 1.073 | 10 | 4.618 | 12.438 | tb2 | 23/25 | Mühimmat Tipi 2 |
| 17 | 2-5 | 1.147 | 11 | 4.925 | 13.585 | tb2 | 24/25 | Kalkan 3 |
| 18 | 2-6 | 849 | 11 | 5.774 | 14.434 | tb2 | 24/25 |  |
| 19 | 2-7 | 1.068 | 12 | 5.722 | 15.502 | tb2 | 25/25 | Yetenek Bekleme 4 |
| 20 | 2-8 | 1.254 | 12 | 6.976 | 16.756 | tb2 | 25/25 |  |
| 21 | 2-9 | 1.152 | 13 | 8.128 | 17.908 | tb2 | 25/25 |  |
| 22 | 2-9 | 1.072 | 13 | 9.200 | 18.980 | tb2 | 25/25 |  |
| 23 | 2-10 | 1.439 | 14 | 109 | 20.419 | tb3 | 5/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1 |
| 24 | 2-10 | 1.359 | 14 | 698 | 21.778 | tb3 | 9/25 | Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2 |
| 25 | 3-1 | 1.211 | 15 | 969 | 22.989 | tb3 | 12/25 | Kalkan 1, Roket Hasarı 2, Kanat Topları 2 |
| 26 | 3-2 | 1.547 | 15 | 1.716 | 24.536 | tb3 | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 27 | 3-3 | 1.425 | 15 | 2.241 | 25.961 | tb3 | 16/25 | Yetenek Bekleme 2, Mühimmat Tipi 1 |
| 28 | 3-4 | 1.530 | 16 | 2.701 | 27.491 | tb3 | 18/25 | Kalkan 2, Gövde Zırhı 3 |
| 29 | 3-5 | 1.539 | 16 | 3.500 | 29.030 | tb3 | 19/25 | Roket Hasarı 3 |
| 30 | 3-6 | 1.509 | 16 | 4.219 | 30.539 | tb3 | 20/25 | Kanat Topları 3 |
| 31 | 3-7 | 1.656 | 17 | 4.235 | 32.195 | tb3 | 22/25 | Atış Hızı 4, Yetenek Bekleme 3 |
| 32 | 3-8 | 1.851 | 17 | 5.096 | 34.046 | tb3 | 23/25 | Mühimmat Tipi 2 |
| 33 | 3-9 | 1.646 | 17 | 5.752 | 35.692 | tb3 | 24/25 | Kalkan 3 |
| 34 | 3-9 | 1.606 | 17 | 6.038 | 37.298 | tb3 | 25/25 | Yetenek Bekleme 4 |
| 35 | 3-10 | 1.806 | 18 | 7.844 | 39.104 | tb3 | 25/25 |  |
| 36 | 3-10 | 1.726 | 18 | 9.570 | 40.830 | tb3 | 25/25 |  |
| 37 | 4-1 | 1.894 | 18 | 11.464 | 42.724 | tb3 | 25/25 |  |
| 38 | 4-2 | 2.035 | 19 | 13.499 | 44.759 | tb3 | 25/25 |  |
| 39 | 4-3 | 1.990 | 19 | 15.489 | 46.749 | tb3 | 25/25 |  |
| 40 | 4-4 | 2.062 | 19 | 17.551 | 48.811 | tb3 | 25/25 |  |
| 41 | 4-5 | 2.055 | 20 | 19.606 | 50.866 | tb3 | 25/25 |  |
| 42 | 4-6 | 2.062 | 20 | 21.668 | 52.928 | tb3 | 25/25 |  |
| 43 | 4-7 | 2.250 | 20 | 23.918 | 55.178 | tb3 | 25/25 |  |
| 44 | 4-8 | 2.273 | 21 | 311 | 57.451 | akinci | 4/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 45 | 4-9 | 2.297 | 21 | 1.018 | 59.748 | akinci | 8/25 | Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2 |
| 46 | 4-9 | 2.217 | 21 | 2.075 | 61.965 | akinci | 10/25 | Gövde Zırhı 2, Kalkan 1 |
| 47 | 4-10 | 2.508 | 21 | 2.963 | 64.473 | akinci | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 48 | 4-10 | 2.428 | 22 | 3.491 | 66.901 | akinci | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 49 | 5-1 (tahmin) | 2.347 | 22 | 4.868 | 69.248 | akinci | 15/25 | Yetenek Bekleme 2 |
| 50 | 5-2 (tahmin) | 2.510 | 22 | 5.058 | 71.758 | akinci | 17/25 | Mühimmat Tipi 1, Kalkan 2 |
| 51 | 5-3 (tahmin) | 2.442 | 22 | 6.150 | 74.200 | akinci | 18/25 | Gövde Zırhı 3 |
| 52 | 5-4 (tahmin) | 2.520 | 23 | 6.930 | 76.720 | akinci | 19/25 | Roket Hasarı 3 |
| 53 | 5-5 (tahmin) | 2.499 | 23 | 9.429 | 79.219 | akinci | 19/25 |  |
| 54 | 5-6 (tahmin) | 2.506 | 23 | 10.075 | 81.725 | akinci | 20/25 | Kanat Topları 3 |
| 55 | 5-7 (tahmin) | 2.716 | 23 | 10.861 | 84.441 | akinci | 21/25 | Atış Hızı 4 |
| 56 | 5-8 (tahmin) | 2.733 | 24 | 11.664 | 87.174 | akinci | 22/25 | Yetenek Bekleme 3 |
| 57 | 5-9 (tahmin) | 2.751 | 24 | 12.095 | 89.925 | akinci | 23/25 | Mühimmat Tipi 2 |
| 58 | 5-9 (tahmin) | 2.671 | 24 | 12.446 | 92.596 | akinci | 24/25 | Kalkan 3 |
| 59 | 5-10 (tahmin) | 2.993 | 24 | 15.439 | 95.589 | akinci | 24/25 |  |
| 60 | 5-10 (tahmin) | 2.913 | 25 | 15.262 | 98.502 | akinci | 25/25 | Yetenek Bekleme 4 |

## Ortalama oyuncu, her bölümü Zor'da da oynuyor, 5 Kâbus görevi

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 462 | 1 | 462 | 462 | tb2 | 0/25 |  |
| 2 | 1-2 | 500 | 2 | 962 | 962 | tb2 | 0/25 |  |
| 3 | 1-3 | 625 | 2 | 857 | 1.587 | tb2 | 7/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 4 | 1-4 | 641 | 3 | 1.118 | 2.228 | tb2 | 9/25 | Atış Hızı 2, Gövde Zırhı 2 |
| 5 | 1-5 | 730 | 4 | 1.638 | 2.958 | tb2 | 10/25 | Kalkan 1 |
| 6 | 1-6 | 719 | 4 | 2.077 | 3.677 | tb2 | 11/25 | Roket Hasarı 2 |
| 7 | 1-7 | 795 | 4 | 2.562 | 4.472 | tb2 | 12/25 | Kanat Topları 2 |
| 8 | 1-8 | 732 | 5 | 2.604 | 5.204 | tb2 | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 9 | 1-9 | 882 | 6 | 3.136 | 6.086 | tb2 | 15/25 | Yetenek Bekleme 2 |
| 10 | 1-10 | 988 | 7 | 3.704 | 7.074 | tb2 | 16/25 | Mühimmat Tipi 1 |
| 11 | 1-1 Zor | 1.227 | 7 | 4.511 | 8.301 | tb2 | 17/25 | Kalkan 2 |
| 12 | 1-2 Zor | 1.258 | 8 | 5.279 | 9.559 | tb2 | 18/25 | Gövde Zırhı 3 |
| 13 | 1-3 Zor | 1.518 | 8 | 6.167 | 11.077 | tb2 | 19/25 | Roket Hasarı 3 |
| 14 | 1-4 Zor | 1.482 | 9 | 6.979 | 12.559 | tb2 | 20/25 | Kanat Topları 3 |
| 15 | 1-5 Zor | 1.631 | 9 | 7.210 | 14.190 | tb2 | 22/25 | Atış Hızı 4, Yetenek Bekleme 3 |
| 16 | 1-6 Zor | 1.540 | 10 | 7.910 | 15.730 | tb2 | 23/25 | Mühimmat Tipi 2 |
| 17 | 1-7 Zor | 1.653 | 10 | 8.723 | 17.383 | tb2 | 24/25 | Kalkan 3 |
| 18 | 1-8 Zor | 1.467 | 11 | 40 | 18.850 | tb3 | 2/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1 |
| 19 | 1-9 Zor | 1.732 | 12 | 872 | 20.582 | tb3 | 8/25 | Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2 |
| 20 | 1-10 Zor | 1.896 | 12 | 1.938 | 22.478 | tb3 | 11/25 | Gövde Zırhı 2, Kalkan 1, Roket Hasarı 2 |
| 21 | 1-6 Kâbus | 2.362 | 13 | 3.140 | 24.840 | tb3 | 14/25 | Kanat Topları 2, Öz Mıknatısı 3, Atış Hızı 3 |
| 22 | 1-7 Kâbus | 2.512 | 13 | 4.262 | 27.352 | tb3 | 17/25 | Yetenek Bekleme 2, Mühimmat Tipi 1, Kalkan 2 |
| 23 | 1-8 Kâbus | 2.201 | 14 | 5.883 | 29.553 | tb3 | 18/25 | Gövde Zırhı 3 |
| 24 | 1-9 Kâbus | 2.581 | 15 | 6.934 | 32.134 | tb3 | 20/25 | Roket Hasarı 3, Kanat Topları 3 |
| 25 | 1-10 Kâbus | 2.804 | 15 | 8.098 | 34.938 | tb3 | 22/25 | Atış Hızı 4, Yetenek Bekleme 3 |
| 26 | 2-1 | 796 | 16 | 8.894 | 35.734 | tb3 | 22/25 |  |
| 27 | 2-2 | 812 | 16 | 9.706 | 36.546 | tb3 | 22/25 |  |
| 28 | 2-3 | 973 | 16 | 9.689 | 37.519 | tb3 | 23/25 | Mühimmat Tipi 2 |
| 29 | 2-4 | 1.073 | 17 | 10.762 | 38.592 | tb3 | 23/25 |  |
| 30 | 2-5 | 1.147 | 17 | 10.919 | 39.739 | tb3 | 24/25 | Kalkan 3 |
| 31 | 2-6 | 849 | 17 | 11.768 | 40.588 | tb3 | 24/25 |  |
| 32 | 2-7 | 1.068 | 18 | 11.516 | 41.656 | tb3 | 25/25 | Yetenek Bekleme 4 |
| 33 | 2-8 | 1.254 | 18 | 12.770 | 42.910 | tb3 | 25/25 |  |
| 34 | 2-9 | 1.152 | 18 | 13.922 | 44.062 | tb3 | 25/25 |  |
| 35 | 2-10 | 1.439 | 19 | 15.361 | 45.501 | tb3 | 25/25 |  |
| 36 | 2-1 Zor | 1.512 | 19 | 16.873 | 47.013 | tb3 | 25/25 |  |
| 37 | 2-2 Zor | 1.507 | 20 | 18.380 | 48.520 | tb3 | 25/25 |  |
| 38 | 2-3 Zor | 1.777 | 20 | 20.157 | 50.297 | tb3 | 25/25 |  |
| 39 | 2-4 Zor | 1.925 | 20 | 22.082 | 52.222 | tb3 | 25/25 |  |
| 40 | 2-5 Zor | 2.021 | 21 | 24.103 | 54.243 | tb3 | 25/25 |  |
| 41 | 2-6 Zor | 1.483 | 21 | 16 | 55.726 | akinci | 3/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 42 | 2-7 Zor | 1.810 | 21 | 1.166 | 57.536 | akinci | 5/25 | Roket Hasarı 1, Kanat Topları 1 |
| 43 | 2-8 Zor | 2.100 | 22 | 2.026 | 59.636 | akinci | 8/25 | Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2 |
| 44 | 2-9 Zor | 1.894 | 22 | 3.340 | 61.530 | akinci | 9/25 | Gövde Zırhı 2 |
| 45 | 2-10 Zor | 2.346 | 23 | 4.336 | 63.876 | akinci | 11/25 | Kalkan 1, Roket Hasarı 2 |
| 46 | 2-6 Kâbus | 2.116 | 23 | 5.602 | 65.992 | akinci | 12/25 | Kanat Topları 2 |
| 47 | 2-7 Kâbus | 2.552 | 23 | 7.224 | 68.544 | akinci | 13/25 | Öz Mıknatısı 3 |
| 48 | 2-8 Kâbus | 2.945 | 24 | 8.229 | 71.489 | akinci | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 49 | 2-9 Kâbus | 2.637 | 24 | 9.706 | 74.126 | akinci | 16/25 | Mühimmat Tipi 1 |
| 50 | 2-10 Kâbus | 3.252 | 25 | 11.798 | 77.378 | akinci | 17/25 | Kalkan 2 |
| 51 | 3-1 | 1.211 | 25 | 11.659 | 78.589 | akinci | 18/25 | Gövde Zırhı 3 |
| 52 | 3-2 | 1.547 | 25 | 13.206 | 80.136 | akinci | 18/25 |  |
| 53 | 3-3 | 1.425 | 25 | 14.631 | 81.561 | akinci | 18/25 |  |
| 54 | 3-4 | 1.530 | 25 | 14.421 | 83.091 | akinci | 19/25 | Roket Hasarı 3 |
| 55 | 3-5 | 1.539 | 26 | 15.960 | 84.630 | akinci | 19/25 |  |
| 56 | 3-6 | 1.509 | 26 | 15.609 | 86.139 | akinci | 20/25 | Kanat Topları 3 |
| 57 | 3-7 | 1.656 | 26 | 17.265 | 87.795 | akinci | 20/25 |  |
| 58 | 3-8 | 1.851 | 26 | 17.186 | 89.646 | akinci | 21/25 | Atış Hızı 4 |
| 59 | 3-9 | 1.646 | 26 | 18.832 | 91.292 | akinci | 21/25 |  |
| 60 | 3-10 | 1.806 | 26 | 18.708 | 93.098 | akinci | 22/25 | Yetenek Bekleme 3 |
| 61 | 3-1 Zor | 1.966 | 27 | 20.674 | 95.064 | akinci | 22/25 |  |
| 62 | 3-2 Zor | 2.490 | 27 | 23.164 | 97.554 | akinci | 22/25 |  |
| 63 | 3-3 Zor | 2.260 | 27 | 23.104 | 99.814 | akinci | 23/25 | Mühimmat Tipi 2 |
| 64 | 3-4 Zor | 2.401 | 27 | 25.505 | 102.215 | akinci | 23/25 |  |
| 65 | 3-5 Zor | 2.409 | 28 | 25.594 | 104.624 | akinci | 24/25 | Kalkan 3 |
| 66 | 3-6 Zor | 2.313 | 28 | 27.907 | 106.937 | akinci | 24/25 |  |
| 67 | 3-7 Zor | 2.516 | 28 | 27.333 | 109.453 | akinci | 25/25 | Yetenek Bekleme 4 |
| 68 | 3-8 Zor | 2.788 | 28 | 30.121 | 112.241 | akinci | 25/25 |  |
| 69 | 3-9 Zor | 2.473 | 28 | 32.594 | 114.714 | akinci | 25/25 |  |
| 70 | 3-10 Zor | 2.669 | 29 | 35.263 | 117.383 | akinci | 25/25 |  |
| 71 | 3-6 Kâbus | 3.117 | 29 | 38.380 | 120.500 | akinci | 25/25 |  |
| 72 | 3-7 Kâbus | 3.376 | 29 | 41.756 | 123.876 | akinci | 25/25 |  |
| 73 | 3-8 Kâbus | 3.726 | 29 | 252 | 127.602 | kizilelma | 1/25 | **Bayraktar KIZILELMA**, Öz Mıknatısı 1 |
| 74 | 3-9 Kâbus | 3.299 | 30 | 71 | 130.901 | kizilelma | 8/25 | Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2 |
| 75 | 3-10 Kâbus | 3.532 | 30 | 703 | 134.433 | kizilelma | 11/25 | Gövde Zırhı 2, Kalkan 1, Roket Hasarı 2 |
| 76 | 4-1 | 1.894 | 30 | 1.317 | 136.327 | kizilelma | 12/25 | Kanat Topları 2 |
| 77 | 4-2 | 2.035 | 30 | 512 | 138.362 | kizilelma | 14/25 | Öz Mıknatısı 3, Atış Hızı 3 |
| 78 | 4-3 | 1.990 | 30 | 1.052 | 140.352 | kizilelma | 15/25 | Yetenek Bekleme 2 |
| 79 | 4-4 | 2.062 | 30 | 1.374 | 142.414 | kizilelma | 16/25 | Mühimmat Tipi 1 |
| 80 | 4-5 | 2.055 | 31 | 1.689 | 144.469 | kizilelma | 17/25 | Kalkan 2 |
| 81 | 4-6 | 2.062 | 31 | 1.721 | 146.531 | kizilelma | 18/25 | Gövde Zırhı 3 |
| 82 | 4-7 | 2.250 | 31 | 1.361 | 148.781 | kizilelma | 19/25 | Roket Hasarı 3 |
| 83 | 4-8 | 2.273 | 31 | 844 | 151.054 | kizilelma | 20/25 | Kanat Topları 3 |
| 84 | 4-9 | 2.297 | 31 | 241 | 153.351 | kizilelma | 21/25 | Atış Hızı 4 |
| 85 | 4-10 | 2.508 | 31 | 2.749 | 155.859 | kizilelma | 21/25 |  |
| 86 | 4-1 Zor | 2.801 | 32 | 2.650 | 158.660 | kizilelma | 22/25 | Yetenek Bekleme 3 |
| 87 | 4-2 Zor | 2.986 | 32 | 2.156 | 161.646 | kizilelma | 23/25 | Mühimmat Tipi 2 |
| 88 | 4-3 Zor | 2.894 | 32 | 1.570 | 164.540 | kizilelma | 24/25 | Kalkan 3 |
| 89 | 4-4 Zor | 2.978 | 32 | 4.548 | 167.518 | kizilelma | 24/25 |  |
| 90 | 4-5 Zor | 2.943 | 32 | 2.851 | 170.461 | kizilelma | 25/25 | Yetenek Bekleme 4 |
| 91 | 4-6 Zor | 2.950 | 32 | 5.801 | 173.411 | kizilelma | 25/25 |  |
| 92 | 4-7 Zor | 3.181 | 33 | 8.982 | 176.592 | kizilelma | 25/25 |  |
| 93 | 4-8 Zor | 3.192 | 33 | 12.174 | 179.784 | kizilelma | 25/25 |  |
| 94 | 4-9 Zor | 3.204 | 33 | 15.378 | 182.988 | kizilelma | 25/25 |  |
| 95 | 4-10 Zor | 3.479 | 33 | 18.857 | 186.467 | kizilelma | 25/25 |  |
| 96 | 4-6 Kâbus | 3.838 | 33 | 22.695 | 190.305 | kizilelma | 25/25 |  |
| 97 | 4-7 Kâbus | 4.111 | 34 | 26.806 | 194.416 | kizilelma | 25/25 |  |
| 98 | 4-8 Kâbus | 4.110 | 34 | 30.916 | 198.526 | kizilelma | 25/25 |  |
| 99 | 4-9 Kâbus | 4.111 | 34 | 35.027 | 202.637 | kizilelma | 25/25 |  |
| 100 | 4-10 Kâbus | 4.450 | 34 | 39.477 | 207.087 | kizilelma | 25/25 |  |
| 101 | 5-1 (tahmin) | 2.347 | 34 | 41.824 | 209.434 | kizilelma | 25/25 |  |
| 102 | 5-2 (tahmin) | 2.510 | 34 | 44.334 | 211.944 | kizilelma | 25/25 |  |
| 103 | 5-3 (tahmin) | 2.442 | 35 | 46.776 | 214.386 | kizilelma | 25/25 |  |
| 104 | 5-4 (tahmin) | 2.520 | 35 | 49.296 | 216.906 | kizilelma | 25/25 |  |
| 105 | 5-5 (tahmin) | 2.499 | 35 | 51.795 | 219.405 | kizilelma | 25/25 |  |
| 106 | 5-6 (tahmin) | 2.506 | 35 | 54.301 | 221.911 | kizilelma | 25/25 |  |
| 107 | 5-7 (tahmin) | 2.716 | 35 | 57.017 | 224.627 | kizilelma | 25/25 |  |
| 108 | 5-8 (tahmin) | 2.733 | 35 | 59.750 | 227.360 | kizilelma | 25/25 |  |
| 109 | 5-9 (tahmin) | 2.751 | 35 | 62.501 | 230.111 | kizilelma | 25/25 |  |
| 110 | 5-10 (tahmin) | 2.993 | 35 | 65.494 | 233.104 | kizilelma | 25/25 |  |
| 111 | 5-1 Zor (tahmin) | 3.255 | 36 | 68.749 | 236.359 | kizilelma | 25/25 |  |
| 112 | 5-2 Zor (tahmin) | 3.462 | 36 | 72.211 | 239.821 | kizilelma | 25/25 |  |
| 113 | 5-3 Zor (tahmin) | 3.347 | 36 | 75.558 | 243.168 | kizilelma | 25/25 |  |
| 114 | 5-4 Zor (tahmin) | 3.435 | 36 | 78.993 | 246.603 | kizilelma | 25/25 |  |
| 115 | 5-5 Zor (tahmin) | 3.388 | 36 | 82.381 | 249.991 | kizilelma | 25/25 |  |
| 116 | 5-6 Zor (tahmin) | 3.394 | 36 | 85.775 | 253.385 | kizilelma | 25/25 |  |
| 117 | 5-7 Zor (tahmin) | 3.646 | 36 | 89.421 | 257.031 | kizilelma | 25/25 |  |
| 118 | 5-8 Zor (tahmin) | 3.651 | 37 | 93.072 | 260.682 | kizilelma | 25/25 |  |
| 119 | 5-9 Zor (tahmin) | 3.658 | 37 | 96.730 | 264.340 | kizilelma | 25/25 |  |
| 120 | 5-10 Zor (tahmin) | 3.964 | 37 | 100.694 | 268.304 | kizilelma | 25/25 |  |
| 121 | 5-6 Kâbus (tahmin) | 4.282 | 37 | 104.976 | 272.586 | kizilelma | 25/25 |  |
| 122 | 5-7 Kâbus (tahmin) | 4.576 | 37 | 109.552 | 277.162 | kizilelma | 25/25 |  |
| 123 | 5-8 Kâbus (tahmin) | 4.569 | 37 | 114.121 | 281.731 | kizilelma | 25/25 |  |
| 124 | 5-9 Kâbus (tahmin) | 4.565 | 37 | 118.686 | 286.296 | kizilelma | 25/25 |  |
| 125 | 5-10 Kâbus (tahmin) | 4.936 | 38 | 123.622 | 291.232 | kizilelma | 25/25 |  |

## Ayarlar (data/economy.json)

```json
{
  "missionOz": {
    "first": 500,
    "last": 1000,
    "perChapter": 500,
    "tierBonus": {
      "normal": 0,
      "hard": 1000,
      "nightmare": 2000
    },
    "dropMargin": 1.2
  },
  "upgradeSetRatio": 1.35,
  "maxCrystalsPerKill": 5,
  "dropSpread": 0.3,
  "scatterSpeed": 3.5,
  "collectRadius": 1.2,
  "medalOz": 40,
  "xpPerPoint": 0.01168,
  "medalXp": 55,
  "xpBase": 3000,
  "xpGrowth": 1.07
}
```
