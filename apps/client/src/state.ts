import { createProfile, migrateProfile, type Profile } from '@gokpence/shared';
import { createPlatform } from './platform';

export const platform = createPlatform();

function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

/** Kalıcı profil. Platform adaptörü üzerinden yüklenir/kaydedilir. */
class Store {
  profile: Profile = createProfile('yerel', Date.now());

  async init(): Promise<void> {
    await platform.init();
    const raw = await platform.loadSave();
    const user = platform.getUser();
    this.profile = migrateProfile(raw, user?.id ?? (raw as Profile | null)?.id ?? newId(), platform.now());
    if (user?.name) this.profile.name = user.name;
    this.save();
  }

  save(): void {
    void platform.save(this.profile);
  }

  reset(): void {
    this.profile = createProfile(this.profile.id, platform.now());
    this.save();
  }
}

export const store = new Store();
