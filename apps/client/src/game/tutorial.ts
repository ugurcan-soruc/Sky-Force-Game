import type { PickupKind, Tier } from '@gokpence/shared';

/**
 * Eğitim kartları: oyunun başında ve yeni bir şey ilk kez karşına çıktığında oyun durur, tek bir şeyi anlatır.
 * Metinler oyuncunun cihazına göre değişir (dokunmatik / klavye-fare). Her kart bir kez gösterilir (profil: storySeen).
 */

export type Device = 'touch' | 'desktop';

/** kartın aydınlattığı yer: arayüz öğesi (CSS seçici) ya da sahnedeki nokta (px) */
export type TutFocus = { sel: string } | { x: number; y: number; r: number } | null;

export interface TutCard {
  title: string;
  text: string;
  /** vurgulanan kumanda ("BOŞLUK", "ÇİFT DOKUN"...) */
  keys?: string[];
  focus: TutFocus;
}

/** ekrandaki eğitim: sıralı kartlar */
export interface TutState {
  id: number;
  cards: TutCard[];
  index: number;
}

const KEY = 'gokpence.tutorial';
/** profildeki "gösterildi" anahtarlarının öneki */
export const TUT_PREFIX = 'tut:g:';

export function loadTutorialOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveTutorialOn(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // depolama kapalı: yalnız bu oturumda geçerli
  }
}

// ---------------------------------------------------------------- cihaz

let device: Device | null = null;

/** Oyuncunun cihazı: önce ekran türü; sonra gerçekten kullandığı girdi (dokunmatikli dizüstünde klavyeye geçince değişir) */
export function currentDevice(): Device {
  device ??= typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'desktop';
  return device;
}

export function watchDevice(win: Window): void {
  win.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') device = 'touch';
  }, true);
  win.addEventListener('keydown', (e) => {
    if (/^(Key[WASD]|Arrow|Space)/.test(e.code)) device = 'desktop';
  }, true);
}

// ---------------------------------------------------------------- içerik

/** Sonsuz moda ilk giriş */
export function endlessCard(): TutCard {
  return { title: 'SONSUZ MOD', text: 'Boss düşünce harita değişir ve düşman sertleşir. Canın ve güçlendirmelerin sonraki etaba taşınır. Burada Öz ve madalya yok, yalnız skor sayılır.', focus: { sel: '.score' } };
}

/** Oyunun ilk görevi: uçuştan önce temel kumanda ve göstergeler. Sonsuz modda Öz ve madalya kartları yok. */
export function basicCards(d: Device, ship: TutFocus, endless = false): TutCard[] {
  const campaign: TutCard[] = [
    { title: 'ÖZ', text: 'Vurduğun düşmanlar kristal bırakır. Üstünden geçip topla. Yeni uçaklar ve geliştirmeler Öz ile alınır.', focus: { sel: '.oz-counter' } },
    { title: 'HEDEFLER', text: 'Her görevin madalya hedefleri var. Bir haritada bütün madalyaları alınca o haritanın bir üst zorluğu açılır.', focus: { sel: '.goals' } },
  ];
  return [
    d === 'touch'
      ? { title: 'UÇUŞ', text: 'Parmağını uçağın üstüne koy ve sürükle. Uçak parmağını izler. Parmağını kaldırırsan durur.', keys: ['SÜRÜKLE'], focus: ship }
      : { title: 'UÇUŞ', text: 'WASD ya da yön tuşlarıyla uç. İstersen fareyle uçağı tutup sürükleyebilirsin.', keys: ['W A S D', '← ↑ ↓ →', 'FARE'], focus: ship },
    { title: 'ATEŞ', text: 'Roketler kendiliğinden atılır. Senin işin düşmanın hizasına girmek ve gelen mermilerden kaçmak.', focus: ship },
    { title: 'GÖVDE', text: `Uçağının canı. ${endless ? 'Biterse koşu sona erer' : 'Biterse görev başarısız olur'}. Düşmana çarpmak da can götürür.`, focus: { sel: '.hull' } },
    ...(endless ? [] : campaign),
    {
      title: 'AYARLAR',
      text: `${d === 'touch' ? 'Bu düğmeye dokununca' : 'Bu düğmeye ya da Esc tuşuna basınca'} oyun durur. Açılan pencerede AYARLAR var: ses, görüntü ve eğitim. Eğitimi oradan kapatabilir ya da baştan izleyebilirsin.`,
      focus: { sel: '.pause-btn' },
    },
  ];
}

/** uçağın özel yeteneği: ne yapar, ne zaman kullanılır */
const ABILITY: Record<string, { what: string; when: string }> = {
  mam_l_lazer: {
    what: 'Zırhlı kara araçlarını lazerle işaretler ve 2 MAM-L bırakır.',
    when: 'Tank ve zırhlı araç gördüğünde kullan. Ekranda kara hedefi yokken çalışmaz.',
  },
  iha_122: {
    what: '2 süpersonik İHA-122, en kalabalık kara ve deniz kümelerini geniş bir alanda vurur.',
    when: 'Hedefler bir araya toplanana kadar bekle. Tek araca harcama.',
  },
  tolun_iha300: {
    what: 'TOLUN-P sığınakları deler, İHA-300 ekrandaki kara ve deniz birimlerini siler.',
    when: 'En kalabalık ana sakla. Şarjı uzun sürer.',
  },
  gokdogan_bvr: {
    what: '4 GÖKDOĞAN hava hedeflerini avlar, TEBER-82 bir kara ya da deniz hedefini vurur.',
    when: 'Jetler üstüne gelirken kullan. Radar kilidi için kısa bir süre geçer.',
  },
};

export function abilityIntro(d: Device, abilityId: string, name: string, desc: string): TutCard {
  const a = ABILITY[abilityId] ?? { what: `${desc}.`, when: '' };
  return {
    title: name.toLocaleUpperCase('tr'),
    text: `Bu uçağın özel yeteneği. ${a.what} ${a.when} Düğmedeki çubuk dolunca hazır olur.`,
    keys: abilityKeys(d),
    focus: { sel: '.ability-btn' },
  };
}

function abilityKeys(d: Device): string[] {
  return d === 'touch' ? ['DÜĞMEYE DOKUN', 'ya da ÇİFT DOKUN'] : ['BOŞLUK'];
}

export function abilityReady(d: Device, name: string): TutCard {
  return {
    title: 'YETENEK HAZIR',
    text: `${name} doldu ve ekranda hedef var. ${d === 'touch' ? 'Düğmeye dokun ya da ekrana hızlıca iki kez dokun.' : 'Boşluk tuşuna bas.'}`,
    keys: abilityKeys(d),
    focus: { sel: '.ability-btn' },
  };
}

export function shieldCard(d: Device): TutCard {
  return {
    title: 'KALKAN',
    text: 'Kısa süre hasar almazsın. Kaçacak yer kalmadığında ya da boss büyük salvo atarken aç. Sayısı sınırlı.',
    keys: [d === 'touch' ? 'KALKANA DOKUN' : 'B'],
    focus: { sel: '.sarf-shield' },
  };
}

const PICKUP: Record<PickupKind, { title: string; text: string }> = {
  weapon: { title: 'TURUNCU: ROKET +1', text: 'Atış başına bir roket ekler. Hasar alırsan bu güçten bir kademe kaybedebilirsin.' },
  overdrive: { title: 'CAMGÖBEĞİ: GÜDÜM', text: 'Roketlerin kısa süre hedefi kendisi izler. Bu sırada kaçmaya odaklan.' },
  heal: { title: 'YEŞİL: ONARIM', text: 'Gövdeyi onarır. Canın azsa önce buna yönel.' },
  power: { title: 'KIRMIZI: GÜÇLÜ MERMİ', text: 'Kısa süre daha çok hasar verirsin. Kalın zırhlı hedeflere yüklen.' },
  pierce: { title: 'MOR: DELİCİ', text: 'Roketler kısa süre bir düşmanı delip arkasındakine geçer. Sıra halinde gelenlere iyi gider.' },
  magnet: { title: 'SARI: MIKNATIS', text: 'Kısa süre ekrandaki bütün Öz kristallerini sana çeker.' },
  shield: { title: 'MAVİ: KALKAN', text: 'Kalkan sayını bir artırır.' },
};

export function pickupCard(kind: PickupKind, focus: TutFocus): TutCard {
  return { ...PICKUP[kind], text: `${PICKUP[kind].text} Almak için üstünden geç.`, focus };
}

export function repairCard(focus: TutFocus): TutCard {
  return { title: 'ONARIM BÖLGESİ', text: 'Üstünde durduğun sürece gövden onarılır. Bölge geride kalmadan yararlan.', focus };
}

export function chainCard(): TutCard {
  return { title: 'ZİNCİR', text: 'Art arda vurdukça puan çarpanın büyür. Ara verirsen çarpan düşer.', focus: { sel: '.score-wrap' } };
}

export function lowHpCard(): TutCard {
  return { title: 'GÖVDE KRİTİK', text: 'Ekranın kenarı kızarıyorsa düşmek üzeresin. Ateşi bırakıp kaçmaya bak, yeşil onarım kutusunu kolla.', focus: { sel: '.hull' } };
}

export function bossCard(parts: boolean): TutCard {
  return {
    title: 'BOSS',
    text: `${parts ? 'Üstteki noktalar bossun parçaları. Hepsini kırınca çekirdeği açılır. ' : ''}Canı azaldıkça yeni saldırılara geçer. Namlusu parlayınca salvo geliyor demektir, yana kaç.`,
    focus: { sel: '.boss' },
  };
}

/** Zor / Kâbus'a ilk çıkış */
export function tierCard(tier: Tier): TutCard | null {
  if (tier === 'normal') return null;
  return tier === 'hard'
    ? { title: 'ZOR', text: 'Düşman daha kalabalık gelir, daha sık ateş eder ve daha sert vurur. Bazı grupların arkasından takviye gelir. Geliştirme almadan çıkmak zorlar.', focus: null }
    : { title: 'KÂBUS', text: 'En kalabalık ve en sert kademe. Tam geliştirilmiş bir uçakla bile düşersin. Kalkanı ve yeteneği boşa harcama.', focus: null };
}
