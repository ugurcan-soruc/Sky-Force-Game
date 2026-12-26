import { FileToolsOptions } from '@babylonjs/core/Misc/fileTools';

/** ağ hatasında yeniden deneme aralıkları (ms); liste bitince hata çağırana gider */
export const RETRY_MS: readonly number[] = [500, 1500, 4000];

/** Babylon dosya yükleyicisi (GLB ve içindeki dokular): yalnız yanıt hiç gelmediyse (durum 0) yeniden dener; 404 denenmez. -1 = vazgeç */
export const retryDelay = (_url: string, request: { status: number }, retryIndex: number): number =>
  request.status === 0 ? (RETRY_MS[retryIndex] ?? -1) : -1;

/** Babylon'un 0,5/1/2 sn'lik varsayılanı yerine yukarıdaki aralıklar */
export function installNetRetry(): void {
  FileToolsOptions.DefaultRetryStrategy = retryDelay;
}

/** fetch zinciri için aynı kural: ağ kopması fetch'te TypeError'dır; başka hata doğrudan çağırana gider */
export async function withRetry<T>(run: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await run();
    } catch (e) {
      const wait = RETRY_MS[i];
      if (!(e instanceof TypeError) || wait === undefined) throw e;
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}
