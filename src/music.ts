import { Chord, Key, Note, Progression, Scale } from "tonal";
import { pick, type Rng } from "./random";

export type KeyMode = "major" | "minor";
/** How to spell the two keys with six accidentals (F♯/G♭ major, D♯/E♭ minor). */
export type SixPref = "sharp" | "flat" | "either";

export const PITCH_LABELS = [
  "C", "C♯/D♭", "D", "D♯/E♭", "E", "F", "F♯/G♭", "G", "G♯/A♭", "A", "A♯/B♭", "B",
] as const;

type Spelling = string | readonly [sharp: string, flat: string];

// Conventional key spellings, indexed by pitch class (C = 0).
const MAJOR_TONICS: readonly Spelling[] = [
  "C", "Db", "D", "Eb", "E", "F", ["F#", "Gb"], "G", "Ab", "A", "Bb", "B",
];
const MINOR_TONICS: readonly Spelling[] = [
  "C", "C#", "D", ["D#", "Eb"], "E", "F", "F#", "G", "G#", "A", "Bb", "B",
];

const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

export function keyTonic(chroma: number, mode: KeyMode, pref: SixPref, rng: Rng = Math.random): string {
  const spelling = (mode === "major" ? MAJOR_TONICS : MINOR_TONICS)[chroma];
  if (typeof spelling === "string") return spelling;
  if (pref === "sharp") return spelling[0];
  if (pref === "flat") return spelling[1];
  return pick(spelling, rng);
}

/** Church modes other than major (Ionian) and minor (Aeolian): the interval from the parent major's tonic. */
export const CHURCH_MODES = {
  dorian: "2M",
  phrygian: "3M",
  lydian: "4P",
  mixolydian: "5P",
  locrian: "7M",
} as const;
export type ChurchMode = keyof typeof CHURCH_MODES;

export const isChurchMode = (type: string): type is ChurchMode => type in CHURCH_MODES;

/**
 * Spells a mode's tonic from its parent major key, so it takes the fewest
 * accidentals: E♭ Dorian (parent D♭), not D♯ Dorian (parent C♯). When the
 * parent is F♯/G♭ the six-accidental preference decides, unless one side
 * would need a tonic like E♯ or C♭.
 */
export function modeTonic(chroma: number, mode: ChurchMode, pref: SixPref, rng: Rng = Math.random): string {
  const interval = CHURCH_MODES[mode];
  const parentChroma = (chroma - Note.chroma(Note.transpose("C", interval))! + 12) % 12;
  const parent = MAJOR_TONICS[parentChroma];
  if (typeof parent === "string") return Note.transpose(parent, interval);
  const [sharp, flat] = parent.map((p) => Note.transpose(p, interval));
  const odd = (n: string) => ["E#", "B#", "Cb", "Fb"].includes(n);
  if (odd(sharp)) return flat;
  if (odd(flat)) return sharp;
  if (pref === "sharp") return sharp;
  if (pref === "flat") return flat;
  return pick([sharp, flat], rng);
}

/** "Bb" → "B♭", "F##" → "F♯♯". */
export function fmtNote(name: string): string {
  return name.charAt(0) + name.slice(1).replace(/#/g, "♯").replace(/b/g, "♭");
}

export function fmtKey(tonic: string, mode: KeyMode): string {
  return `${fmtNote(tonic)} ${mode}`;
}

const QUALITY_SYMBOLS: Record<string, string> = {
  "": "",
  M: "",
  m: "m",
  dim: "°",
  aug: "+",
  maj7: "maj7",
  "7": "7",
  m7: "m7",
  m7b5: "m7♭5",
  dim7: "°7",
  mM7: "m(maj7)",
};

/** Formats a tonal chord symbol such as "Ebm7b5" for display: "E♭m7♭5". */
export function fmtChord(symbol: string): string {
  const match = /^([A-G][#b]*)(.*)$/.exec(symbol);
  if (!match) return symbol;
  const [, root, quality] = match;
  const suffix = QUALITY_SYMBOLS[quality] ?? quality.replace(/#/g, "♯").replace(/b/g, "♭");
  return fmtNote(root) + suffix;
}

/** Roman numerals as written in templates ("bVII", "IIm7b5") → display ("♭VII", "iiø7"). */
export function fmtNumeral(numeral: string): string {
  return numeral
    .replace(/^([b#]*)([IV]+)m7b5$/, (_, acc: string, rn: string) => `${acc}${rn.toLowerCase()}ø7`)
    .replace(/^b/, "♭")
    .replace(/^#/, "♯");
}

function accidentals(notes: readonly string[]): number {
  return notes.reduce((sum, n) => sum + Math.abs(Note.get(n).alt), 0);
}

/**
 * Picks the root spelling (e.g. C♯ vs D♭) that gives the chord the fewest
 * accidentals, so you get C♯m (C♯ E G♯) rather than D♭m (D♭ F♭ A♭).
 */
export function spellChord(chroma: number, quality: string, rng: Rng = Math.random) {
  const roots = [...new Set([SHARP_NAMES[chroma], FLAT_NAMES[chroma]])];
  const candidates = roots.map((root) => {
    const notes = Chord.getChord(quality, root).notes;
    return { root, notes, score: accidentals(notes) };
  });
  const best = Math.min(...candidates.map((c) => c.score));
  const { root, notes } = pick(candidates.filter((c) => c.score === best), rng);
  return { root, notes, symbol: fmtNote(root) + (QUALITY_SYMBOLS[quality] ?? quality) };
}

export function invert<T>(notes: readonly T[], inversion: number): T[] {
  return [...notes.slice(inversion), ...notes.slice(0, inversion)];
}

const SHARP_ORDER = ["F#", "C#", "G#", "D#", "A#", "E#", "B#"];
const FLAT_ORDER = ["Bb", "Eb", "Ab", "Db", "Gb", "Cb", "Fb"];

/** The accidentals in the key signature, in standard order. */
export function keySignature(tonic: string, mode: KeyMode): string[] {
  const sig = mode === "major" ? Key.majorKey(tonic).keySignature : Key.minorKey(tonic).keySignature;
  if (!sig) return [];
  return (sig.startsWith("#") ? SHARP_ORDER : FLAT_ORDER).slice(0, sig.length);
}

export function relativeKey(tonic: string, mode: KeyMode): string {
  return mode === "major"
    ? fmtKey(Key.majorKey(tonic).minorRelative, "minor")
    : fmtKey(Key.minorKey(tonic).relativeMajor, "major");
}

export function scaleNotes(tonic: string, type: string): string[] {
  return Scale.get(`${tonic} ${type}`).notes;
}

export function progressionChords(tonic: string, numerals: readonly string[]): string[] {
  return Progression.fromRomanNumerals(tonic, [...numerals]);
}

// ---- Solfege ----

const SYLLABLES = ["do", "re", "mi", "fa", "sol", "la", "ti"];
// Step sizes in scale degrees, weighted towards stepwise motion.
const STEPS = [1, 1, 1, 1, -1, -1, -1, -1, 2, 2, -2, -2, 3, -3, 4, -4];
export const SOLFEGE_LOW = -3; // sol below do
export const SOLFEGE_HIGH = 9; // mi above high do

/**
 * A singable movable-do pattern as scale-degree positions (0 = do, 7 = high do).
 * Starts and ends on do, approaches the final do by step or third, never
 * repeats a note back-to-back and stays between low sol and high mi.
 */
export function solfegePattern(length: number, rng: Rng = Math.random): number[] {
  if (length < 3) throw new Error("Solfege patterns need at least 3 notes");
  for (;;) {
    const positions = [0];
    while (positions.length < length - 1) {
      const next = positions[positions.length - 1] + pick(STEPS, rng);
      if (next >= SOLFEGE_LOW && next <= SOLFEGE_HIGH) positions.push(next);
    }
    const penultimate = positions[positions.length - 1];
    if (penultimate !== 0 && Math.abs(penultimate) <= 2) return [...positions, 0];
  }
}

export function solfegeSyllable(position: number): { syllable: string; octave: number } {
  return {
    syllable: SYLLABLES[((position % 7) + 7) % 7],
    octave: Math.floor(position / 7),
  };
}
