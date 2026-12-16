# Hangar: Kristal dolabı (geliştirme tanıtımı)
Ne zaman: 1-3 tamamlandıktan sonra (Ece katılınca) hangara ilk girişte, bir kez. Geliştirmeler bu andan önce kilitli.
Kaynak: `01_world/oz.md` "Geliştirmelerin hikâyedeki karşılığı". Geliştirmeler tek tek anlatılmaz: her birinin ne işe yaradığı hangardaki satırının altında yazıyor. Rehber 6 adımdır.
Satır sonundaki `{odak: ...}` işareti rehberin o satırda vurguladığı yerdir (`aircraft`: uçağa dokun, `sheet`: geliştirme listesi); `HangarTour.tsx` bunu okur.
Rol dağılımı: Ece hangi kristalin nereye gideceğini söyler, Çaylak takar.
`npm run hikaye` bu dosyayı `data/story/hangar.json`'a çevirir.

## Diyalog
> **ECE:** Komutanım, topladığınız kristaller burada. Hepsi susmuş; ağla bağı kopmuş ama onarma huyu yerinde. Artık onları uçağa rastgele sıkıştırmayacağız.
>
> **ÇAYLAK:** *tornavidayı ağzından alıyor* He he he... Rastgele değildi ki, şey... biraz rastgeleydi >_<
>
> *Geliştirmeler için uçağa dokunun. Her geliştirme dolaptaki Öz'le ödenir.* {odak: aircraft}
>
> **ECE:** Her satır uçağın bir parçası: ateşleme, kanatlar, gövde, mühimmat, mıknatıs, batarya. Neye yaradığı altında yazıyor; Öz'ünüz hangisine yetiyorsa Damla onu takar. {odak: sheet}
>
> **ECE:** *tüpü ışığa tutuyor, bir süre gözünü ayırmadan bakıyor* Bir şeyi bilin komutanım. Bir uçağa takılan kristal yalnızca o uçağı güçlendirir; Öz o uçağa ulaşamaz. Kural da değişmedi: kristal ağa bağlı hiçbir parçaya değmeyecek. {odak: sheet}
>
> **ÇAYLAK:** Kapalı devre, kapalı devre... *eldivenlerini giyiyor* Hazırım komutanım! Hangisinden başlıyoruz? {odak: sheet}
