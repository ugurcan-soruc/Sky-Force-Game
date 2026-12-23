# İlerleme (denge) simülasyonu

Üretim: `node tools/balans/kazanc-olc.mjs` (harita kazançları), sonra `npm run ilerleme` · 2026-12-23

5 bölüm Normal kademede sırayla bir kez oynanır; ortalama oyuncu her bölümün son 2 görevini bir kez daha oynar. Kazancın bir payı sıradaki uçağa ayrılır, kalanı eldeki en yeni uçağın en ucuz geliştirmesine gider.

**Tahmin:** 5-1 – 5-10 haritaları henüz yok; kazançları bir önceki bölümün ölçümünden alındı (Öz, harita çarpanıyla büyütüldü).

Bir uçağın bütün geliştirmeleri: 25 kademe, 34.900 Öz. Geliştirmeler 1-3 bitince açılır. Uçaklar: Bayraktar TB2 Sv 1 + 0 Öz, Bayraktar TB3 Sv 8 + 7.500 Öz, Bayraktar AKINCI Sv 13 + 18.000 Öz, Bayraktar KIZILELMA Sv 18 + 28.000 Öz.

## Uçaklar nerede alınıyor

| Oyuncu | Bayraktar TB3 | Bayraktar AKINCI | Bayraktar KIZILELMA | Bölüm sonunda geliştirme (1 · 2 · 3 · 4 · 5) | Toplam Öz |
|---|---|---|---|---|---:|
| İyi oyuncu | 1-10 (Sv 8) | 3-3 (Sv 16) | 4-6 (Sv 20) | tb3 4/25 · tb3 17/25 · akinci 18/25 · kizilelma 22/25 · kizilelma 25/25 | 182.418 |
| Ortalama oyuncu | 2-2 (Sv 8) | 3-7 (Sv 16) | 4-10 (Sv 20) | tb2 11/25 · tb3 15/25 · akinci 15/25 · kizilelma 11/25 · kizilelma 25/25 | 155.233 |
| Ortalama oyuncu, geliştirmeye daha çok harcıyor | 2-5 (Sv 10) | 4-1 (Sv 18) | 5-9 (Sv 23) | tb2 12/25 · tb3 15/25 · tb3 24/25 · akinci 22/25 · kizilelma 22/25 | 155.233 |

## İyi oyuncu

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 719 | 1 | 719 | 719 | tb2 | 0/25 |  |
| 2 | 1-2 | 586 | 2 | 1.305 | 1.305 | tb2 | 0/25 |  |
| 3 | 1-3 | 1.025 | 2 | 1.180 | 2.330 | tb2 | 4/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 4 | 1-4 | 962 | 3 | 1.692 | 3.292 | tb2 | 5/25 | Kanat Topları 1 |
| 5 | 1-5 | 2.257 | 4 | 2.949 | 5.549 | tb2 | 7/25 | Öz Mıknatısı 2, Yetenek Bekleme 1 |
| 6 | 1-6 | 973 | 5 | 3.322 | 6.522 | tb2 | 8/25 | Atış Hızı 2 |
| 7 | 1-7 | 1.221 | 5 | 4.543 | 7.743 | tb2 | 8/25 |  |
| 8 | 1-8 | 1.372 | 6 | 5.165 | 9.115 | tb2 | 9/25 | Gövde Zırhı 2 |
| 9 | 1-9 | 1.776 | 7 | 6.191 | 10.891 | tb2 | 10/25 | Kalkan 1 |
| 10 | 1-10 | 2.906 | 8 | 447 | 13.797 | tb3 | 4/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 11 | 2-1 | 1.303 | 8 | 800 | 15.100 | tb3 | 6/25 | Kanat Topları 1, Öz Mıknatısı 2 |
| 12 | 2-2 | 1.445 | 9 | 1.745 | 16.545 | tb3 | 7/25 | Yetenek Bekleme 1 |
| 13 | 2-3 | 2.204 | 10 | 2.599 | 18.749 | tb3 | 9/25 | Atış Hızı 2, Gövde Zırhı 2 |
| 14 | 2-4 | 3.041 | 11 | 4.890 | 21.790 | tb3 | 10/25 | Kalkan 1 |
| 15 | 2-5 | 3.241 | 11 | 6.031 | 25.031 | tb3 | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 16 | 2-6 | 1.673 | 12 | 6.504 | 26.704 | tb3 | 13/25 | Öz Mıknatısı 3 |
| 17 | 2-7 | 2.371 | 13 | 8.875 | 29.075 | tb3 | 13/25 |  |
| 18 | 2-8 | 2.474 | 13 | 10.099 | 31.549 | tb3 | 14/25 | Atış Hızı 3 |
| 19 | 2-9 | 2.455 | 14 | 11.304 | 34.004 | tb3 | 15/25 | Yetenek Bekleme 2 |
| 20 | 2-10 | 5.539 | 15 | 13.843 | 39.543 | tb3 | 17/25 | Mühimmat Tipi 1, Kalkan 2 |
| 21 | 3-1 | 2.727 | 15 | 14.820 | 42.270 | tb3 | 18/25 | Gövde Zırhı 3 |
| 22 | 3-2 | 2.418 | 15 | 17.238 | 44.688 | tb3 | 18/25 |  |
| 23 | 3-3 | 3.027 | 16 | 165 | 47.715 | akinci | 6/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2 |
| 24 | 3-4 | 3.913 | 16 | 2.228 | 51.628 | akinci | 9/25 | Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2 |
| 25 | 3-5 | 2.898 | 17 | 4.376 | 54.526 | akinci | 10/25 | Kalkan 1 |
| 26 | 3-6 | 3.217 | 17 | 5.493 | 57.743 | akinci | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 27 | 3-7 | 3.888 | 17 | 8.181 | 61.631 | akinci | 13/25 | Öz Mıknatısı 3 |
| 28 | 3-8 | 4.110 | 18 | 9.791 | 65.741 | akinci | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 29 | 3-9 | 5.218 | 18 | 12.009 | 70.959 | akinci | 17/25 | Mühimmat Tipi 1, Kalkan 2 |
| 30 | 3-10 | 4.984 | 18 | 15.243 | 75.943 | akinci | 18/25 | Gövde Zırhı 3 |
| 31 | 4-1 | 3.116 | 19 | 16.109 | 79.059 | akinci | 19/25 | Roket Hasarı 3 |
| 32 | 4-2 | 3.947 | 19 | 17.656 | 83.006 | akinci | 20/25 | Kanat Topları 3 |
| 33 | 4-3 | 3.981 | 20 | 21.637 | 86.987 | akinci | 20/25 |  |
| 34 | 4-4 | 4.243 | 20 | 23.380 | 91.230 | akinci | 21/25 | Atış Hızı 4 |
| 35 | 4-5 | 4.379 | 20 | 25.259 | 95.609 | akinci | 22/25 | Yetenek Bekleme 3 |
| 36 | 4-6 | 4.111 | 20 | 220 | 99.720 | kizilelma | 4/25 | **Bayraktar KIZILELMA**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 37 | 4-7 | 5.399 | 21 | 1.069 | 105.119 | kizilelma | 11/25 | Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2, Kalkan 1, Roket Hasarı 2 |
| 38 | 4-8 | 5.182 | 21 | 1.451 | 110.301 | kizilelma | 15/25 | Kanat Topları 2, Öz Mıknatısı 3, Atış Hızı 3, Yetenek Bekleme 2 |
| 39 | 4-9 | 5.749 | 22 | 200 | 116.050 | kizilelma | 19/25 | Mühimmat Tipi 1, Kalkan 2, Gövde Zırhı 3, Roket Hasarı 3 |
| 40 | 4-10 | 7.771 | 22 | 571 | 123.821 | kizilelma | 22/25 | Kanat Topları 3, Atış Hızı 4, Yetenek Bekleme 3 |
| 41 | 5-1 (tahmin) | 3.887 | 22 | 1.458 | 127.708 | kizilelma | 23/25 | Mühimmat Tipi 2 |
| 42 | 5-2 (tahmin) | 4.910 | 23 | 3.368 | 132.618 | kizilelma | 24/25 | Kalkan 3 |
| 43 | 5-3 (tahmin) | 4.928 | 23 | 4.296 | 137.546 | kizilelma | 25/25 | Yetenek Bekleme 4 |
| 44 | 5-4 (tahmin) | 5.231 | 23 | 9.527 | 142.777 | kizilelma | 25/25 |  |
| 45 | 5-5 (tahmin) | 5.385 | 23 | 14.912 | 148.162 | kizilelma | 25/25 |  |
| 46 | 5-6 (tahmin) | 5.041 | 24 | 19.953 | 153.203 | kizilelma | 25/25 |  |
| 47 | 5-7 (tahmin) | 6.581 | 24 | 26.534 | 159.784 | kizilelma | 25/25 |  |
| 48 | 5-8 (tahmin) | 6.290 | 24 | 32.824 | 166.074 | kizilelma | 25/25 |  |
| 49 | 5-9 (tahmin) | 6.956 | 25 | 39.780 | 173.030 | kizilelma | 25/25 |  |
| 50 | 5-10 (tahmin) | 9.388 | 25 | 49.168 | 182.418 | kizilelma | 25/25 |  |

## Ortalama oyuncu

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 479 | 1 | 479 | 479 | tb2 | 0/25 |  |
| 2 | 1-2 | 390 | 1 | 869 | 869 | tb2 | 0/25 |  |
| 3 | 1-3 | 683 | 2 | 802 | 1.552 | tb2 | 3/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 4 | 1-4 | 641 | 2 | 1.443 | 2.193 | tb2 | 3/25 |  |
| 5 | 1-5 | 1.504 | 3 | 2.097 | 3.697 | tb2 | 5/25 | Roket Hasarı 1, Kanat Topları 1 |
| 6 | 1-6 | 648 | 4 | 2.245 | 4.345 | tb2 | 6/25 | Öz Mıknatısı 2 |
| 7 | 1-7 | 814 | 4 | 3.059 | 5.159 | tb2 | 6/25 |  |
| 8 | 1-8 | 888 | 5 | 3.447 | 6.047 | tb2 | 7/25 | Yetenek Bekleme 1 |
| 9 | 1-9 | 1.184 | 5 | 4.031 | 7.231 | tb2 | 8/25 | Atış Hızı 2 |
| 10 | 1-9 | 1.104 | 6 | 4.385 | 8.335 | tb2 | 9/25 | Gövde Zırhı 2 |
| 11 | 1-10 | 1.911 | 7 | 5.546 | 10.246 | tb2 | 10/25 | Kalkan 1 |
| 12 | 1-10 | 1.831 | 7 | 6.377 | 12.077 | tb2 | 11/25 | Roket Hasarı 2 |
| 13 | 2-1 | 868 | 8 | 7.245 | 12.945 | tb2 | 11/25 |  |
| 14 | 2-2 | 936 | 8 | 231 | 13.881 | tb3 | 2/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1 |
| 15 | 2-3 | 1.443 | 9 | 974 | 15.324 | tb3 | 4/25 | Gövde Zırhı 1, Roket Hasarı 1 |
| 16 | 2-4 | 2.027 | 9 | 2.051 | 17.351 | tb3 | 6/25 | Kanat Topları 1, Öz Mıknatısı 2 |
| 17 | 2-5 | 2.134 | 10 | 3.085 | 19.485 | tb3 | 8/25 | Yetenek Bekleme 1, Atış Hızı 2 |
| 18 | 2-6 | 1.115 | 11 | 3.450 | 20.600 | tb3 | 9/25 | Gövde Zırhı 2 |
| 19 | 2-7 | 1.554 | 11 | 4.254 | 22.154 | tb3 | 10/25 | Kalkan 1 |
| 20 | 2-8 | 1.623 | 12 | 5.877 | 23.777 | tb3 | 10/25 |  |
| 21 | 2-9 | 1.636 | 12 | 6.513 | 25.413 | tb3 | 11/25 | Roket Hasarı 2 |
| 22 | 2-9 | 1.556 | 13 | 6.969 | 26.969 | tb3 | 12/25 | Kanat Topları 2 |
| 23 | 2-10 | 3.693 | 13 | 9.462 | 30.662 | tb3 | 13/25 | Öz Mıknatısı 3 |
| 24 | 2-10 | 3.613 | 14 | 10.575 | 34.275 | tb3 | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 25 | 3-1 | 1.818 | 14 | 12.393 | 36.093 | tb3 | 15/25 |  |
| 26 | 3-2 | 1.612 | 14 | 12.505 | 37.705 | tb3 | 16/25 | Mühimmat Tipi 1 |
| 27 | 3-3 | 2.018 | 15 | 13.023 | 39.723 | tb3 | 17/25 | Kalkan 2 |
| 28 | 3-4 | 2.582 | 15 | 15.605 | 42.305 | tb3 | 17/25 |  |
| 29 | 3-5 | 1.919 | 15 | 15.774 | 44.224 | tb3 | 18/25 | Gövde Zırhı 3 |
| 30 | 3-6 | 2.118 | 16 | 17.892 | 46.342 | tb3 | 18/25 |  |
| 31 | 3-7 | 2.579 | 16 | 371 | 48.921 | akinci | 6/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2 |
| 32 | 3-8 | 2.740 | 16 | 2.011 | 51.661 | akinci | 8/25 | Yetenek Bekleme 1, Atış Hızı 2 |
| 33 | 3-9 | 3.465 | 16 | 3.976 | 55.126 | akinci | 10/25 | Gövde Zırhı 2, Kalkan 1 |
| 34 | 3-9 | 3.425 | 17 | 5.301 | 58.551 | akinci | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 35 | 3-10 | 3.323 | 17 | 7.424 | 61.874 | akinci | 13/25 | Öz Mıknatısı 3 |
| 36 | 3-10 | 3.243 | 17 | 8.167 | 65.117 | akinci | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 37 | 4-1 | 2.051 | 18 | 10.218 | 67.168 | akinci | 15/25 |  |
| 38 | 4-2 | 2.604 | 18 | 11.322 | 69.772 | akinci | 16/25 | Mühimmat Tipi 1 |
| 39 | 4-3 | 2.627 | 18 | 12.449 | 72.399 | akinci | 17/25 | Kalkan 2 |
| 40 | 4-4 | 2.802 | 18 | 13.501 | 75.201 | akinci | 18/25 | Gövde Zırhı 3 |
| 41 | 4-5 | 2.919 | 19 | 16.420 | 78.120 | akinci | 18/25 |  |
| 42 | 4-6 | 2.727 | 19 | 16.897 | 80.847 | akinci | 19/25 | Roket Hasarı 3 |
| 43 | 4-7 | 3.573 | 19 | 18.070 | 84.420 | akinci | 20/25 | Kanat Topları 3 |
| 44 | 4-8 | 3.428 | 20 | 21.498 | 87.848 | akinci | 20/25 |  |
| 45 | 4-9 | 3.806 | 20 | 22.804 | 91.654 | akinci | 21/25 | Atış Hızı 4 |
| 46 | 4-9 | 3.726 | 20 | 24.030 | 95.380 | akinci | 22/25 | Yetenek Bekleme 3 |
| 47 | 4-10 | 5.181 | 20 | 61 | 100.561 | kizilelma | 4/25 | **Bayraktar KIZILELMA**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 48 | 4-10 | 5.101 | 21 | 612 | 105.662 | kizilelma | 11/25 | Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2, Kalkan 1, Roket Hasarı 2 |
| 49 | 5-1 (tahmin) | 2.565 | 21 | 877 | 108.227 | kizilelma | 13/25 | Kanat Topları 2, Öz Mıknatısı 3 |
| 50 | 5-2 (tahmin) | 3.246 | 21 | 123 | 111.473 | kizilelma | 16/25 | Atış Hızı 3, Yetenek Bekleme 2, Mühimmat Tipi 1 |
| 51 | 5-3 (tahmin) | 3.259 | 21 | 132 | 114.732 | kizilelma | 18/25 | Kalkan 2, Gövde Zırhı 3 |
| 52 | 5-4 (tahmin) | 3.460 | 21 | 1.342 | 118.192 | kizilelma | 19/25 | Roket Hasarı 3 |
| 53 | 5-5 (tahmin) | 3.590 | 22 | 32 | 121.782 | kizilelma | 21/25 | Kanat Topları 3, Atış Hızı 4 |
| 54 | 5-6 (tahmin) | 3.347 | 22 | 879 | 125.129 | kizilelma | 22/25 | Yetenek Bekleme 3 |
| 55 | 5-7 (tahmin) | 4.361 | 22 | 2.240 | 129.490 | kizilelma | 23/25 | Mühimmat Tipi 2 |
| 56 | 5-8 (tahmin) | 4.167 | 22 | 3.407 | 133.657 | kizilelma | 24/25 | Kalkan 3 |
| 57 | 5-9 (tahmin) | 4.610 | 23 | 4.017 | 138.267 | kizilelma | 25/25 | Yetenek Bekleme 4 |
| 58 | 5-9 (tahmin) | 4.530 | 23 | 8.547 | 142.797 | kizilelma | 25/25 |  |
| 59 | 5-10 (tahmin) | 6.258 | 23 | 14.805 | 149.055 | kizilelma | 25/25 |  |
| 60 | 5-10 (tahmin) | 6.178 | 23 | 20.983 | 155.233 | kizilelma | 25/25 |  |

## Ortalama oyuncu, geliştirmeye daha çok harcıyor

| # | Harita | Öz (+madalya) | Seviye | Kasada Öz | Toplam kazanılan | Uçak | Geliştirme | Alınanlar |
|---:|---|---:|---:|---:|---:|---|---:|---|
| 1 | 1-1 | 479 | 1 | 479 | 479 | tb2 | 0/25 |  |
| 2 | 1-2 | 390 | 1 | 869 | 869 | tb2 | 0/25 |  |
| 3 | 1-3 | 683 | 2 | 802 | 1.552 | tb2 | 3/25 | Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1 |
| 4 | 1-4 | 641 | 2 | 1.043 | 2.193 | tb2 | 4/25 | Roket Hasarı 1 |
| 5 | 1-5 | 1.504 | 3 | 1.597 | 3.697 | tb2 | 6/25 | Kanat Topları 1, Öz Mıknatısı 2 |
| 6 | 1-6 | 648 | 4 | 1.745 | 4.345 | tb2 | 7/25 | Yetenek Bekleme 1 |
| 7 | 1-7 | 814 | 4 | 1.959 | 5.159 | tb2 | 8/25 | Atış Hızı 2 |
| 8 | 1-8 | 888 | 5 | 2.847 | 6.047 | tb2 | 8/25 |  |
| 9 | 1-9 | 1.184 | 5 | 2.531 | 7.231 | tb2 | 10/25 | Gövde Zırhı 2, Kalkan 1 |
| 10 | 1-9 | 1.104 | 6 | 3.635 | 8.335 | tb2 | 10/25 |  |
| 11 | 1-10 | 1.911 | 7 | 4.546 | 10.246 | tb2 | 11/25 | Roket Hasarı 2 |
| 12 | 1-10 | 1.831 | 7 | 5.277 | 12.077 | tb2 | 12/25 | Kanat Topları 2 |
| 13 | 2-1 | 868 | 8 | 4.945 | 12.945 | tb2 | 13/25 | Öz Mıknatısı 3 |
| 14 | 2-2 | 936 | 8 | 5.881 | 13.881 | tb2 | 13/25 |  |
| 15 | 2-3 | 1.443 | 9 | 6.074 | 15.324 | tb2 | 14/25 | Atış Hızı 3 |
| 16 | 2-4 | 2.027 | 9 | 6.851 | 17.351 | tb2 | 15/25 | Yetenek Bekleme 2 |
| 17 | 2-5 | 2.134 | 10 | 335 | 19.485 | tb3 | 4/25 | **Bayraktar TB3**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1 |
| 18 | 2-6 | 1.115 | 11 | 500 | 20.600 | tb3 | 6/25 | Kanat Topları 1, Öz Mıknatısı 2 |
| 19 | 2-7 | 1.554 | 11 | 954 | 22.154 | tb3 | 8/25 | Yetenek Bekleme 1, Atış Hızı 2 |
| 20 | 2-8 | 1.623 | 12 | 1.827 | 23.777 | tb3 | 9/25 | Gövde Zırhı 2 |
| 21 | 2-9 | 1.636 | 12 | 2.713 | 25.413 | tb3 | 10/25 | Kalkan 1 |
| 22 | 2-9 | 1.556 | 13 | 3.269 | 26.969 | tb3 | 11/25 | Roket Hasarı 2 |
| 23 | 2-10 | 3.693 | 13 | 4.662 | 30.662 | tb3 | 13/25 | Kanat Topları 2, Öz Mıknatısı 3 |
| 24 | 2-10 | 3.613 | 14 | 5.775 | 34.275 | tb3 | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 25 | 3-1 | 1.818 | 14 | 6.093 | 36.093 | tb3 | 16/25 | Mühimmat Tipi 1 |
| 26 | 3-2 | 1.612 | 14 | 7.705 | 37.705 | tb3 | 16/25 |  |
| 27 | 3-3 | 2.018 | 15 | 8.223 | 39.723 | tb3 | 17/25 | Kalkan 2 |
| 28 | 3-4 | 2.582 | 15 | 9.055 | 42.305 | tb3 | 18/25 | Gövde Zırhı 3 |
| 29 | 3-5 | 1.919 | 15 | 8.724 | 44.224 | tb3 | 19/25 | Roket Hasarı 3 |
| 30 | 3-6 | 2.118 | 16 | 10.842 | 46.342 | tb3 | 19/25 |  |
| 31 | 3-7 | 2.579 | 16 | 11.021 | 48.921 | tb3 | 20/25 | Kanat Topları 3 |
| 32 | 3-8 | 2.740 | 16 | 13.761 | 51.661 | tb3 | 20/25 |  |
| 33 | 3-9 | 3.465 | 16 | 14.726 | 55.126 | tb3 | 21/25 | Atış Hızı 4 |
| 34 | 3-9 | 3.425 | 17 | 15.651 | 58.551 | tb3 | 22/25 | Yetenek Bekleme 3 |
| 35 | 3-10 | 3.323 | 17 | 15.974 | 61.874 | tb3 | 23/25 | Mühimmat Tipi 2 |
| 36 | 3-10 | 3.243 | 17 | 16.217 | 65.117 | tb3 | 24/25 | Kalkan 3 |
| 37 | 4-1 | 2.051 | 18 | 68 | 67.168 | akinci | 1/25 | **Bayraktar AKINCI**, Öz Mıknatısı 1 |
| 38 | 4-2 | 2.604 | 18 | 1.272 | 69.772 | akinci | 5/25 | Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1 |
| 39 | 4-3 | 2.627 | 18 | 2.299 | 72.399 | akinci | 8/25 | Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2 |
| 40 | 4-4 | 2.802 | 18 | 3.601 | 75.201 | akinci | 10/25 | Gövde Zırhı 2, Kalkan 1 |
| 41 | 4-5 | 2.919 | 19 | 4.420 | 78.120 | akinci | 12/25 | Roket Hasarı 2, Kanat Topları 2 |
| 42 | 4-6 | 2.727 | 19 | 5.947 | 80.847 | akinci | 13/25 | Öz Mıknatısı 3 |
| 43 | 4-7 | 3.573 | 19 | 7.020 | 84.420 | akinci | 15/25 | Atış Hızı 3, Yetenek Bekleme 2 |
| 44 | 4-8 | 3.428 | 20 | 7.448 | 87.848 | akinci | 17/25 | Mühimmat Tipi 1, Kalkan 2 |
| 45 | 4-9 | 3.806 | 20 | 9.504 | 91.654 | akinci | 18/25 | Gövde Zırhı 3 |
| 46 | 4-9 | 3.726 | 20 | 10.980 | 95.380 | akinci | 19/25 | Roket Hasarı 3 |
| 47 | 4-10 | 5.181 | 20 | 13.761 | 100.561 | akinci | 20/25 | Kanat Topları 3 |
| 48 | 4-10 | 5.101 | 21 | 13.862 | 105.662 | akinci | 22/25 | Atış Hızı 4, Yetenek Bekleme 3 |
| 49 | 5-1 (tahmin) | 2.565 | 21 | 16.427 | 108.227 | akinci | 22/25 |  |
| 50 | 5-2 (tahmin) | 3.246 | 21 | 16.673 | 111.473 | akinci | 23/25 | Mühimmat Tipi 2 |
| 51 | 5-3 (tahmin) | 3.259 | 21 | 16.932 | 114.732 | akinci | 24/25 | Kalkan 3 |
| 52 | 5-4 (tahmin) | 3.460 | 21 | 20.392 | 118.192 | akinci | 24/25 |  |
| 53 | 5-5 (tahmin) | 3.590 | 22 | 19.982 | 121.782 | akinci | 25/25 | Yetenek Bekleme 4 |
| 54 | 5-6 (tahmin) | 3.347 | 22 | 23.329 | 125.129 | akinci | 25/25 |  |
| 55 | 5-7 (tahmin) | 4.361 | 22 | 27.690 | 129.490 | akinci | 25/25 |  |
| 56 | 5-8 (tahmin) | 4.167 | 22 | 31.857 | 133.657 | akinci | 25/25 |  |
| 57 | 5-9 (tahmin) | 4.610 | 23 | 36.467 | 138.267 | akinci | 25/25 |  |
| 58 | 5-9 (tahmin) | 4.530 | 23 | 997 | 142.797 | kizilelma | 16/25 | **Bayraktar KIZILELMA**, Öz Mıknatısı 1, Atış Hızı 1, Gövde Zırhı 1, Roket Hasarı 1, Kanat Topları 1, Öz Mıknatısı 2, Yetenek Bekleme 1, Atış Hızı 2, Gövde Zırhı 2, Kalkan 1, Roket Hasarı 2, Kanat Topları 2, Öz Mıknatısı 3, Atış Hızı 3, Yetenek Bekleme 2, Mühimmat Tipi 1 |
| 59 | 5-10 (tahmin) | 6.258 | 23 | 1.755 | 149.055 | kizilelma | 19/25 | Kalkan 2, Gövde Zırhı 3, Roket Hasarı 3 |
| 60 | 5-10 (tahmin) | 6.178 | 23 | 533 | 155.233 | kizilelma | 22/25 | Kanat Topları 3, Atış Hızı 4, Yetenek Bekleme 3 |

## Ayarlar (data/economy.json)

```json
{
  "ozPerPoint": 0.0221,
  "dropGrowthPerMap": 0.12,
  "maxCrystalsPerKill": 5,
  "dropSpread": 0.6,
  "scatterSpeed": 3.5,
  "collectRadius": 1.2,
  "medalOz": 40,
  "xpPerPoint": 0.01168,
  "medalXp": 55,
  "xpBase": 3000,
  "xpGrowth": 1.07
}
```
