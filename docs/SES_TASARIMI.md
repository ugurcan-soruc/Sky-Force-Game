# Gökpençe: Ses tasarımı rehberi (seslendirme, efekt, müzik)

Durum: taslak, 2026-12-10. Araç ve fiyat bilgileri hızlı değişir; seçimden önce her birinin güncel sürümü, Türkçe kalitesi ve **ticari lisansı** yeniden kontrol edilmeli (aşağıda "doğrula" işaretli).

## 0. İlkeler
- **İnsan gibi ve karaktere özgü.** Her karakterin tek, sabit bir sesi olur. Aynı ses başka karaktere verilmez.
- **Türkçe önce.** Bir araç Türkçe vurguyu, ünlü uyumunu ve "ğ"yi doğal okumuyorsa ne kadar iyi olursa olsun elenir.
- **Gerçek kişi taklidi yok.** Ünlü bir oyuncunun, seslendirmenin ya da tanıdığın birinin sesini klonlamak ya da "X gibi konuşsun" diye istemek yok. Klon ancak sesin sahibinin yazılı izniyle.
- **Her ses dosyasının kaynağı kayıtlı.** Araç, model, tarih, istem (prompt), lisans: `docs/ses/kaynaklar.md`. Ham üretimler git'e girmez (modellerdeki gibi); kayıt girer.
- **60 FPS bozulmaz.** Sık çalan efektler (atış, vuruş) prosedürel kalır ya da kısa, önceden çözülmüş tamponlardan çalar; ses yüzünden kare düşmez.

## 1. Envanter
### 1.1 Seslendirme (Bölge 1, `data/story/*.json`'dan sayıldı)
| Karakter | Diyalog satırı | Telsiz satırı | Karakter sayısı |
|---|---:|---:|---:|
| Kontrol | 37 | 55 | 8.325 |
| Koca | 29 | 70 | 6.238 |
| Çaylak | 32 | 54 | 5.227 |
| Ece | 21 | 32 | 4.044 |
| Usta | 25 | 27 | 2.502 |
| Kurtarma | 3 | 20 | 2.036 |
| Deniz | 1 | 1 | 103 |
| **Toplam** | **148** | **259** | **~28.500** |

Sahne yönergeleri (`*çay bardağını bırakıyor*`) okunmaz; sayıma girmedi. 10 bölge için kaba tahmin: ~4.000 satır, ~285.000 karakter. Bütçe ve araç seçimi buna göre yapılır.

Önsöz ve ara anlatımlar (düzyazı) için iki yol: seslendirmesiz bırakmak ya da tek bir **anlatıcı** sesi. Öneri: şimdilik seslendirmesiz, kararı Bölge 1 bitince ver.

### 1.2 Efektler
Mühimmat ve düşman silahı sesleri dosyadan çalar (eşleme `sfx.ts`, düzeyler `tuning.ts`, lisans `ASSETS_LICENSES.md`).

Bugün `apps/client/src/audio/sfx.ts` sekiz efekti WebAudio ile sentezliyor: oyuncu atışı, düşman vuruşu, düşman atışı, patlama (3 boy), oyuncu hasarı, boss uyarısı, Öz toplama, boss ölümü. Eksikler:
- **Oyun içi:** kamikaze dron vızıltısı ve dalış ıslığı, bomba düşüşü ve infazı, fıçı tonosu "vuuş"u, mermi savuşturma, pickup (silah, overdrive, can), overdrive döngüsü, kalkan/dokunulmazlık, uçak motoru döngüsü (uçak başına), kurtarma helikopteri rotoru, düşük can alarmı.
- **Telsiz:** açılış "kşşt" (squelch), kapanış tıkı, hafif statik.
- **Arayüz:** düğme, geri, kaydırma, kilitli düğme, yazı makinesi tıkırtısı (hikâye ekranı), madalya, seviye atlama, Öz sayacı, satın alma/geliştirme takma, uçak açma.
- **Ortam:** hangar (yağmur, lamba vızıltısı, uzak alet sesleri), kıyı rüzgârı, deniz, sis, fırtına; Öz kristallerinin uğultusu (camlı dolap).

### 1.3 Müzik
| Parça | Kullanım | Not |
|---|---|---|
| Ana tema | Ana menü, önsöz | Filo motifi (umutlu, Anadolu tınısı) |
| Hangar | Hangar, tanıtım | Sakin, sıcak; Öz motifi hafifçe |
| Görev (biyom başına) | Kıyı, ada, şehir... | Döngülü, **katmanlı**: sakin / çatışma / yoğun |
| Boss | Boss savaşları | Bölge başına varyasyon |
| Zafer / yenilgi | Sonuç ekranı | 3–6 sn kısa vuruş (stinger) |
| Hikâye | Brifing, rapor, ara anlatım | Duygu başına 3–4 kısa döngü (gergin, hüzünlü, sıcak, gizemli) |

İki motif bütün müziği bağlar: **Gökpençe** (filo, insan) ve **Öz** (yeşil kristal, onaran ama tehlikeli). Öz motifi hikâyede Ece'nin "o" dediği şeyin sesidir.

## 2. Karakter ses kartları
Ses kartları `docs/hikaye/gokpence/02_characters/` ile uyumlu olmalı; oradaki bir şey değişirse burası da değişir. "Ses tasarımı" istemi (voice design) olarak araca bu açıklamalar verilir, gerçek kişi adı verilmez.

| Karakter | Yaş / tını | Tempo ve tavır | Dikkat |
|---|---|---|---|
| **Kontrol** | Orta yaş, düz, net, sıcaklığı az | Ölçülü, kısa cümleler, hiç acele yok | Telsizde en çok konuşan; yorulmayan bir ses |
| **Koca** | 40'lar, kalın, gür, gülen | Hızlı, takılan, "Ha ha ha!" doğal olmalı | Kahkaha sentetik duyulursa ayrı kaydedilmiş kahkaha parçası |
| **Çaylak (Damla)** | 19, ince, enerjik | Hızlı, kekeleyen ("E-e-emredersiniz"), heyecanda tiz | Kekeleme ve ">_<" metinden temizlenmeden araca uygun biçime çevrilir |
| **Usta** | 60'lar, derin, hafif pürüzlü | Yavaş, az söz, kesin | Sessizlikleri ve "çocuklar" hitabı |
| **Ece (Doktor)** | 40'lar, sakin, açık | Doktor gibi: düz hükümler, yumuşatmasız | Duygusunu az gösterir; abartılı tonlama elenir |
| **Kurtarma** | Pilot, sakin profesyonel | Telsiz usulü, kısa | Arkada rotor sesi (oyunda eklenir) |
| **Deniz** | Çocuk | | Çocuk sesi için yalnızca tamamen sentetik ses; gerçek bir çocuğun sesi klonlanmaz |

## 3. Araç seçenekleri (doğrula)
Seçim, aynı 5 satırın her karakter için 2–3 araçta üretilip **kör dinlenmesiyle** yapılır (bkz. §6 P0).

**Seslendirme (TTS)**
| Araç | Türkçe | Karakter sesi | Duygu kontrolü | Lisans / maliyet | Not |
|---|---|---|---|---|---|
| ElevenLabs (çok dilli modeller, Voice Design) | Var | Metinden yeni ses tasarlama; sabit ses kimliği | Ses etiketleri ([fısıldar], [güler]) ve ayarlar | Ücretli planda ticari kullanım | Kalite için ilk aday |
| OpenAI TTS (talimatla yönlendirilebilen model) | Var | Hazır sesler; kişilik talimatla | Serbest metin talimat ("yorgun, alçak sesle") | API ücreti | Sahne yönergeleri doğrudan talimat olabilir |
| Azure AI Speech (tr-TR nöral sesler) | Güçlü | Sınırlı sayıda Türkçe ses | SSML (hız, perde, vurgu) | Kullandıkça öde | Telaffuz en tutarlı; duygu sınırlı |
| Açık kaynak, yerel (ör. Chatterbox çok dilli) | Model listesine bak | Örnek sesten klon | Sınırlı | Model lisansı tek tek okunmalı | Ücretsiz, internet gerekmez; kalite değişken |

Elenenler: Kokoro (ücretsiz ama Türkçe sesi yok); XTTS-v2 (Türkçe var ama lisansı ticari kullanıma kapalı).

**Efekt:** ElevenLabs Sound Effects, Stable Audio (sürüm başına lisans farklı), ayrıca hazır CC0 kütüphaneler (Kenney, Freesound'da yalnız CC0 olanlar). Üretilen efekt de olsa kayıt (§0) tutulur.
**Müzik:** Suno / Udio / ElevenLabs Music (yalnız ticari hakkı veren ücretli planlarla), ya da bir besteciye ısmarlama. Yapay zekâ müziğinde katman (stem) almak zordur; katmanlı görev müziği için ya stem dışa aktarımı olan araç ya da ısmarlama gerekir.

## 4. Seslendirme hattı (pipeline)
1. **Kaynak aynı kalır:** `05_scenes/*.md` → `npm run hikaye` → `data/story/*.json`.
2. **Sabit satır kimliği:** her satıra değişmeyen bir kimlik (`1-3.briefing.04`, `1-3.radio.mapStart.1`) verilir. Metni değişen satır yeniden üretilir; değişmeyene dokunulmaz (metin özeti/hash önbelleği).
3. **Okunacak metni hazırla** (`tools/ses/`):
   - Sahne yönergesi okunmaz ama **talimat** olur: `*sesini alçaltıyor*` → "alçak sesle" (OpenAI talimatı / ElevenLabs etiketi).
   - `>_<`, `:)` gibi işaretler atılır; "He he he..." gülme olarak işaretlenir.
   - BÜYÜK HARF bağırma talimatına, "Ko-komutanım" kekelemeye çevrilir.
   - Sayılar ve kısaltmalar okunuşa açılır: "MAM-T" → "mam te", "1-3" → "bir üç".
   - Telaffuz sözlüğü: Gökpençe, Öz, Yakamoz, Karayel, MAM-L, TB2 ("te be iki") vb.
4. **Üret:** karakterin sabit ses kimliği ve ayarlarıyla, satır başına bir dosya. 2–3 aday üretip en iyisini seçmek için basit bir dinleme sayfası.
5. **İşle:** ffmpeg ile ses düzeyi eşitleme (diyalog için yaklaşık -16 LUFS), baş-son sessizliği kırpma, mono.
6. **Kodla:** web için Opus/OGG (~48 kbps mono); Safari için AAC/M4A yedeği. Dosyalar `apps/client/public/audio/vo/<kimlik>.ogg`, ham üretimler `assets/raw/audio/` (git dışı).
7. **Manifest:** `vo.json` → kimlik, dosya, süre. Oyun:
   - telsiz satırının ekranda kalma süresini (`lineTime`) **ses süresinden** alır;
   - yazı makinesini sese eşler (satır sesle aynı anda biter);
   - telsiz sesine çalışma anında filtre uygular (bant geçiren 300–3.000 Hz, hafif bozulma, squelch). Böylece aynı kayıt hem brifingde temiz hem telsizde "telsiz" duyulur.
8. **Eksikse sessiz çalış:** dosyası olmayan satır bugünkü gibi yalnız yazıyla gösterilir. Seslendirme parça parça eklenebilir.

## 5. Karıştırma (mix)
- Dört kanal (bus): **müzik, efekt, ses, arayüz.** Ayarlar ekranında her biri için ayrı ses düzeyi; mevcut sessize alma korunur.
- **Ducking:** konuşma varken müzik yaklaşık 6 dB, efektler 3 dB alçalır.
- Eşzamanlı ses sınırı ve tür başına aralık (`MIN_GAP`) korunur; patlama yağmurunda telsiz duyulur kalmalı.
- Mobil: ses dosyaları göreve girerken önceden yüklenir; kısa efektler tek dosyada birleştirilir (audio sprite). Toplam ses bütçesi hedefi: Bölge 1 için ~10–15 MB.

## 6. Aşamalar
| Aşama | İş | Çıktı |
|---|---|---|
| **P0 Pilot** | 7 karakter × 5 satır, 2–3 araçta; kör dinleme | Araç ve her karakterin ses kimliği seçilir |
| **P1 Telsiz** | `tools/ses/` hattı, 1-1'in bütün satırları, telsiz filtresi, ses süresine göre `lineTime` | 1-1 tamamen seslendirilmiş |
| **P2 Efekt paketi** | §1.2 eksikleri; prosedürel/örnek ayrımı; kanal ve ducking | Oyun içi + arayüz efektleri |
| **P3 Müzik** | Ana tema, hangar, kıyı görevi (katmanlı), boss, zafer/yenilgi | Bölge 1 müziği |
| **P4 Bölge 1** | Bütün brifing, rapor ve telsizler | Bölge 1 tam sesli |

## 7. Senin kararın gereken yerler
1. Bütçe: ücretli araç (kalite) mi, yerel/ücretsiz (maliyetsiz, kalite değişken) mi?
2. Önsöz ve ara anlatımlar seslendirilsin mi (anlatıcı sesi)?
3. Müzik: yapay zekâ mı, ısmarlama mı, karışık mı (ana tema ısmarlama, gerisi yapay zekâ)?
4. Ses dosyaları da modeller gibi git dışında mı tutulsun, yoksa kendi ürettiklerimiz git'e girsin mi?
