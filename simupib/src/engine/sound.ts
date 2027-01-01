export type SoundKey =
  | 'click'
  | 'build'
  | 'demolish'
  | 'cash'
  | 'bus'
  | 'truck'
  | 'train'
  | 'ship'
  | 'plane'
  | 'crossing'
  | 'gavel';

const SOUND_MAP: Record<SoundKey, string> = {
  click: './sounds/click.wav',
  build: './sounds/jackhammer.wav',
  demolish: './sounds/explosion.wav',
  cash: './sounds/cash.wav',
  bus: './sounds/bus.wav',
  truck: './sounds/truck.wav',
  train: './sounds/diesel.wav',
  ship: './sounds/boat-horn.wav',
  plane: './sounds/comet-jet.wav',
  crossing: './sounds/crossing.wav',
  gavel: './sounds/gavel.wav',
};

let soundEnabled = true;
const lastPlayed = new Map<SoundKey, number>();

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function playSimSound(key: SoundKey, volume = 0.22, minCooldownMs = 450): void {
  if (!soundEnabled || typeof window === 'undefined') return;
  const now = performance.now();
  const prev = lastPlayed.get(key) ?? 0;
  if (now - prev < minCooldownMs) return;
  lastPlayed.set(key, now);

  try {
    const audio = new Audio(SOUND_MAP[key]);
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.play().catch(() => {
      // Browser autoplay policy until first user interaction — silently ignore
    });
  } catch {
    // Ignore audio errors in headless environments
  }
}
