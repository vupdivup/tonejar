import type { KeyMode, SixPref } from "./music";

export type ModeId = "keys" | "scales" | "chords" | "progressions" | "solfege";

export interface Settings {
  mode: ModeId;
  /** Pitch classes (C = 0) that any mode may use. */
  keys: number[];
  sixPref: SixPref;
  keyModes: KeyMode[];
  scaleTypes: string[];
  chordQualities: string[];
  inversions: number[];
  progressions: string[];
  /** Per mode: how many items each row shows, or for solfege how many notes its melody has. */
  counts: Record<ModeId, number>;
}

const ROW_COUNTS = [1, 2, 3, 4, 6, 8];

/** The choices the count picker offers, per mode. Solfege patterns need at least 3 notes. */
export const COUNT_OPTIONS: Record<ModeId, number[]> = {
  keys: ROW_COUNTS,
  scales: ROW_COUNTS,
  chords: ROW_COUNTS,
  progressions: ROW_COUNTS,
  solfege: [3, 4, 5, 6, 7, 8],
};

export const DEFAULT_SETTINGS: Settings = {
  mode: "keys",
  keys: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  sixPref: "either",
  keyModes: ["major", "minor"],
  scaleTypes: ["major", "minor", "harmonic minor", "melodic minor", "major pentatonic", "minor pentatonic", "minor blues"],
  chordQualities: ["M", "m", "dim", "aug", "maj7", "7", "m7", "m7b5", "dim7", "mM7"],
  inversions: [0, 1, 2, 3],
  progressions: [
    "I-IV-V-I", "ii-V-I", "I-V-vi-IV", "I-vi-IV-V", "vi-IV-I-V", "blues",
    "i-iv-V-i", "minor-ii-V-i", "i-bVI-bIII-bVII", "andalusian",
  ],
  counts: { keys: 4, scales: 2, chords: 4, progressions: 1, solfege: 5 },
};

const STORAGE_KEY = "tone-jar:settings:v1";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const saved = JSON.parse(raw) as Partial<Settings>;
    const merged = { ...structuredClone(DEFAULT_SETTINGS) } as Record<string, unknown>;
    // Only accept saved values whose type matches the default, so an old or
    // hand-edited entry cannot break the app.
    for (const [key, fallback] of Object.entries(DEFAULT_SETTINGS)) {
      const value = (saved as Record<string, unknown>)[key];
      if (value !== undefined && Array.isArray(value) === Array.isArray(fallback) && typeof value === typeof fallback) {
        merged[key] = value;
      }
    }
    // Merge per-mode counts so modes added later get their default.
    const counts = { ...DEFAULT_SETTINGS.counts };
    for (const [mode, n] of Object.entries(saved.counts ?? {})) {
      if (mode in counts && COUNT_OPTIONS[mode as ModeId].includes(n)) counts[mode as ModeId] = n;
    }
    merged.counts = counts;
    return merged as unknown as Settings;
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable (private mode, quota); settings then last for the session.
  }
}
