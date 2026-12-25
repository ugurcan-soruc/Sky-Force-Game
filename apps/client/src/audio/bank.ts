/**
 * Ses dosyaları: apps/client/assets/audio altındaki mp3'ler derlemede paketlenir (adresleri hash'li).
 * Mühimmat sesleri dışındaki dosyalar git'te yok (lisans); klasör boşsa listeler boş döner, oyun sentez seslerle ve müziksiz çalışır.
 *
 * - music/main_menu, music/ingame: klasöre atılan her parça otomatik olarak çalma listesine girer.
 * - sound_effects: dosya adındaki ayırt edici parçayla (SAMPLE_MATCH) bulunur; Pixabay'in yazar/numara ekleri önemli değil.
 */

const menuFiles = import.meta.glob('../../assets/audio/music/main_menu/*.{mp3,ogg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const gameFiles = import.meta.glob('../../assets/audio/music/ingame/*.{mp3,ogg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const sfxFiles = import.meta.glob('../../assets/audio/sound_effects/*.{mp3,ogg,wav}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Boss savaşlarına özel parça: dosya adındaki ayırt edici parça (normal görev listesinden ayrılır) */
const BOSS_TRACK_MATCH = 'bad-augmentation';
const bossEntries = Object.entries(gameFiles).filter(([path]) => path.toLowerCase().includes(BOSS_TRACK_MATCH));
const gameEntries = Object.entries(gameFiles).filter(([path]) => !path.toLowerCase().includes(BOSS_TRACK_MATCH));

export const MUSIC = {
  menu: Object.values(menuFiles),
  game: gameEntries.map(([, url]) => url),
  boss: bossEntries.map(([, url]) => url),
};

export type Playlist = keyof typeof MUSIC;

/** Örnek adı → dosya adında aranan parça */
const SAMPLE_MATCH = {
  hitA: '_bullet-hit',
  hitB: 'bulletimpact',
  clang: 'impact-metal',
  boomSmall: 'small-explosion',
  boomMid: 'medium-explosion',
  boomBig: 'loud-explosion',
  hurt: 'bulletimpact2',
  powerLost: 'damage-blowhole',
  alarm: 'severe-warning-alarm',
  lowHp: 'eas-alarm',
  oz: 'money-pickup',
  pickup: 'key-collect',
  overdrive: 'sci-fi-launch',
  roll: 'swoosh',
  radar: 'radar-ping',
  sonar: 'sonar-ping',
  success: 'powerup-success',
  radioOn: 'radio-static-86336',
  radioOff: 'radio-static-break',
  radioChirp: 'radio-wave',
  takeoff: 'jet-engine-start-up',
  victory: 'badass-victory',
  gameOver: 'gokpence-synth-game-over',
  heliLoop: 'helicopter-ambience',
  heliArrive: 'helicopter-2',
  playerShot: 'gun-shot',
  enemyShot: 'rocket-launcher',
  rocket1: '/roket-ates-1',
  rocket2: '/roket-ates-2',
  rocket3: '/roket-ates-3',
  missile1: '/fuze-ates-1',
  missile2: '/fuze-ates-2',
  heavyMissile: '/fuze-agir',
  bombDrop: '/bomba-birak',
  wingGun1: '/top-1',
  wingGun2: '/top-2',
  wingGun3: '/top-3',
  enemyMg1: '/dusman-makineli-1',
  enemyMg2: '/dusman-makineli-2',
  enemyCannon: '/dusman-top',
  enemyMissile: '/dusman-fuze',
  enemyFlak: '/dusman-ucaksavar',
  enemyBeam: '/isin',
  enemyMine: '/mayin-birak',
  click: 'sci-fi-sfx-8',
} as const;

export type SampleName = keyof typeof SAMPLE_MATCH;

export const SAMPLE_URLS: Partial<Record<SampleName, string>> = {};
for (const [name, frag] of Object.entries(SAMPLE_MATCH) as [SampleName, string][]) {
  const hit = Object.entries(sfxFiles).find(([path]) => path.includes(frag));
  if (hit) SAMPLE_URLS[name] = hit[1];
}
