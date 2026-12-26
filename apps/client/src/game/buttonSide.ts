/** Görev içi düğmelerin (özel yetenek, kalkan) tarafı (Ayarlar). Varsayılan sağ; tercih localStorage'da kalır. */

const KEY = 'gokpence.buttons';

export function loadButtonsLeft(): boolean {
  try {
    return localStorage.getItem(KEY) === 'left';
  } catch {
    return false;
  }
}

export function saveButtonsLeft(left: boolean): void {
  try {
    localStorage.setItem(KEY, left ? 'left' : 'right');
  } catch {
    // depolama kapalı: yalnız bu oturumda geçerli
  }
}
