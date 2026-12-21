/**
 * Hikâye tercihleri (Ayarlar): hikâye sahneleri (önsöz, ara anlatım, brifing, görev raporu) ve görev içi telsiz
 * mesajları ayrı ayrı kapatılabilir. Varsayılan ikisi de açık; tercih localStorage'da kalır (kayıt dosyasına girmez).
 */

export type StoryPref = 'story' | 'radio';

const KEY: Record<StoryPref, string> = { story: 'gokpence.story', radio: 'gokpence.radio' };

export function loadStoryPref(p: StoryPref): boolean {
  try {
    return localStorage.getItem(KEY[p]) !== 'off';
  } catch {
    return true;
  }
}

export function saveStoryPref(p: StoryPref, on: boolean): void {
  try {
    localStorage.setItem(KEY[p], on ? 'on' : 'off');
  } catch {
    // depolama kapalı: yalnız bu oturumda geçerli
  }
}
