"""K2 kamikaze İHA (oyun adı: k2): Kızılelma'nın özel yeteneğinde fırlatılan dost mühimmat.
Referans: Baykar K2 üstten, önden ve yandan fotoğrafları (kullanıcının gönderdiği görseller).
Siluet: tombul, yuvarlak burunlu kısa gövde; burunda düz, kısa ön kanat (kanard); gövdenin arka yarısından çıkan,
boyun ~2,5 katı açıklıkta, geriye oklu (~27°), uca doğru incelen ana kanat ve kök dolgusu; kanat uçlarında dikey
dikmeler, kanat altında iki küçük dikey kanatçık; sırtta uzun kapak; arkada itici pervane.
Renk: açık gri (oyuncu uçaklarıyla aynı aile), koyu panel hatları, sol kanatta kırmızı-beyaz rozet.
Burun +f. Boy ~2,6 m, açıklık ~6,3 m (oyunda manifest boyuna ölçeklenir)."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam
from boss_ortak import box, top_z, tube
from lib import F

NAME = 'K2'

# ana kanat: gövde içindeki kök dolgusu → kök → uç (x, f_hücum, z, veter, kalınlık)
W_FILLET = (0.0, 0.42, 0.06, 1.42, 0.10)
W_ROOT = (0.30, 0.10, 0.06, 1.02, 0.09)
W_TIP = (3.12, -1.42, 0.02, 0.34, 0.07)
# burun kanardı: düz, hafif sivrilen
C_ROOT = (0.0, 1.16, 0.04, 0.52, 0.08)
C_TIP = (1.02, 1.10, 0.04, 0.40, 0.07)
# kanat ucu dikmesi: uçta aşağı ve biraz yukarı uzanan ince plaka
TIP_LOW = (3.13, -1.36, -0.30, 0.30, 0.07)
TIP_HIGH = (3.13, -1.44, 0.16, 0.26, 0.07)
# kanat altı dikey kanatçıklar (kökten ~0,7 m dışarıda)
VF_TOP = (0.70, -0.30, 0.04, 0.46, 0.08)
VF_LOW = (0.70, -0.40, -0.20, 0.30, 0.08)


def mats():
    return {
        'body': lib.mat('gp_k2_govde', '#b4b9be', rough=0.55, metal=0.15),
        'wing': lib.mat('gp_k2_kanat', '#c2c7cb', rough=0.55, metal=0.1),
        'dark': lib.mat('gp_k2_koyu', '#3a4148', rough=0.6, metal=0.3),
        'metal': lib.mat('gp_k2_metal', '#70787f', rough=0.35, metal=0.7),
        'red': lib.mat('gp_k2_kirmizi', '#c8231d', rough=0.45),
        'white': lib.mat('gp_k2_beyaz', '#eef0f2', rough=0.5),
        'lamp': lib.mat('gp_k2_lamba', '#ff3a2a', rough=0.4, emit='#ff2a18', strength=2.4),
        'lampg': lib.mat('gp_k2_lamba_y', '#3aff6a', rough=0.4, emit='#20ff50', strength=2.0),
        'prop': lib.mat('gp_k2_pervane', '#1e2329', rough=0.7),
        'cam': lib.mat('gp_k2_cam', '#0d1620', rough=0.15, metal=0.5),
    }


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('PL_' + NAME)
    rt = lib.root(NAME, col)
    M = mats()

    parts = []
    # gövde: yuvarlak burun → tombul orta → itici pervaneye daralan kuyruk (üstten genişliği referanstan)
    secs = [
        (1.30, 0, 0.04, 0.00, 0.00),
        (1.27, 0, 0.04, 0.12, 0.10),
        (1.18, 0, 0.04, 0.21, 0.17),
        (1.00, 0, 0.04, 0.25, 0.20),
        (0.55, 0, 0.05, 0.26, 0.21),
        (0.00, 0, 0.05, 0.24, 0.20),
        (-0.60, 0, 0.05, 0.21, 0.18),
        (-1.00, 0, 0.05, 0.16, 0.14),
        (-1.14, 0, 0.05, 0.10, 0.09),
    ]
    parts.append(lib.loft('govde', secs, M['body'], col, rt, n=12, sharp=40))
    # burun altı sensör camı ve önde ince harp başlığı şeridi
    parts.append(lib.sphere('sensor', (0, 1.08, -0.10), 0.07, M['cam'], col, rt, seg=8, rings=5, scale=(1, 1.2, 0.7)))
    parts.append(lib.loft('baslik_serit', [
        (0.96, 0, 0.04, 0.252, 0.202),
        (0.90, 0, 0.04, 0.256, 0.206),
    ], M['red'], col, rt, n=12))

    # kanatlar
    parts.append(lib.wing('kanat', [W_FILLET, W_ROOT, W_TIP], M['wing'], col, rt, lower=0.6))
    parts.append(lib.wing('kanard', [C_ROOT, C_TIP], M['wing'], col, rt, lower=0.8))
    parts.append(lib.wing('uc_dikme', [TIP_LOW, TIP_HIGH], M['body'], col, rt, lower=1.0))
    parts.append(lib.wing('alt_kanatcik', [VF_TOP, VF_LOW], M['body'], col, rt, lower=1.0))

    # sırt kapağı: gövde boyunca uzun, hafif kabarık panel ve kenar hatları
    z_top = top_z(secs, 0.2)
    parts.append(box('sirt_kapak', -0.075, 0.075, -0.45, 0.85, z_top - 0.03, z_top + 0.025, M['body'], col, rt,
                     shrink_f1=0.7))
    for i, f in enumerate((0.85, 0.30, -0.45)):
        parts.append(seam(f'kapak_hat_{i}', -0.08, 0.08, f - 0.007, f + 0.007, top_z(secs, f) - 0.03, M['dark'], col,
                          rt, h=0.04))
    parts.append(tube('anten', [(0, -0.62, top_z(secs, -0.62) - 0.01), (0, -0.72, top_z(secs, -0.62) + 0.12)],
                      [0.012, 0.006], M['dark'], col, rt, n=4))
    parts.append(cyl('gps', 0, 0.55, top_z(secs, 0.55) + 0.01, top_z(secs, 0.55) + 0.04, 0.05, M['dark'], col, rt,
                     n=8))

    # itici pervane: metal göbek ve iki kanatlı koyu pervane (referansta tepeden yalnız ince bir çizgi görünür;
    # opak dönüş diski yandan koca bir kapak gibi duruyordu)
    parts.append(lib.loft('gobek', [
        (-1.12, 0, 0.05, 0.08, 0.08),
        (-1.24, 0, 0.05, 0.07, 0.07),
        (-1.32, 0, 0.05, 0.02, 0.02),
    ], M['metal'], col, rt, n=8))
    parts.append(box('pervane', -0.40, 0.40, -1.23, -1.19, 0.03, 0.09, M['prop'], col, rt))

    for s in (1, -1):
        # ana kanat: firar kenarı kontrol yüzeyi menteşesi ve iki panel hattı
        parts.append(kanat_cizgi(f'mentese_{s}', W_ROOT, W_TIP, [(0.10, 0.78), (0.55, 0.76), (0.95, 0.74)], s,
                                 M['dark'], col, rt, r=0.014, lift=0.002))
        parts.append(kanat_cizgi(f'panel_{s}', W_ROOT, W_TIP, [(0.45, 0.05), (0.45, 0.74)], s, M['dark'], col, rt,
                                 r=0.010, lift=0.002))
        # kanard menteşesi
        parts.append(kanat_cizgi(f'kanard_mentese_{s}', C_ROOT, C_TIP, [(0.25, 0.75), (0.95, 0.75)], s, M['dark'],
                                 col, rt, r=0.012, lift=0.002))
        # seyrüsefer lambaları: sol kırmızı, sağ yeşil (dikme dibinde)
        parts.append(lib.sphere(f'lamba_{s}', (3.10 * s, -1.30, 0.05), 0.035, M['lamp'] if s < 0 else M['lampg'],
                                col, rt, seg=6, rings=4))

    # sol kanat rozeti: kırmızı daire, beyaz halka, kırmızı merkez (üstten görünür)
    rx, rf = -1.75, -0.70
    rz = W_ROOT[2] + (W_TIP[2] - W_ROOT[2]) * ((abs(rx) - W_ROOT[0]) / (W_TIP[0] - W_ROOT[0])) + 0.045
    parts.append(lib.disc('rozet_dis', (rx, rf, rz), (0, 0, 1), 0.17, M['red'], col, rt, segs=20, offset=0.004))
    parts.append(lib.disc('rozet_halka', (rx, rf, rz), (0, 0, 1), 0.12, M['white'], col, rt, segs=20, offset=0.008))
    parts.append(lib.disc('rozet_ic', (rx, rf, rz), (0, 0, 1), 0.06, M['red'], col, rt, segs=16, offset=0.012))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
