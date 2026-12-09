import {
  fmtKey, fmtNote, fmtNumeral, invert, isChurchMode, keyTonic, modeTonic, PITCH_LABELS,
  solfegePattern, solfegeSyllable, spellChord, type KeyMode,
} from "./music";
import type { Rng } from "./random";
import type { ModeId, Settings } from "./settings";

export interface Chip {
  text: string;
  /** For solfege: -1 below do's octave, 1 above. */
  octave?: number;
}

export interface Prompt {
  kind: string;
  title: string;
  subtitle?: string;
  sequence?: Chip[];
}

export interface Option<V> {
  value: V;
  label: string;
}

/** A multi-select group in the settings panel, bound to an array setting. */
export interface OptionGroup {
  setting: keyof Settings;
  label: string;
  options: Option<string | number>[];
}

export interface Mode {
  id: ModeId;
  label: string;
  groups: OptionGroup[];
  /** The count picker sets the notes in one prompt instead of the prompts in a row. */
  countsNotes?: boolean;
  /** Every combination the current settings allow, as string ids. */
  pool(s: Settings): string[];
  render(id: string, s: Settings, rng?: Rng): Prompt;
}

const chips = (items: string[]): Chip[] => items.map((text) => ({ text }));

function product(...lists: (string | number)[][]): string[] {
  return lists.reduce<string[]>(
    (acc, list) => acc.flatMap((prefix) => list.map((v) => (prefix ? `${prefix}|${v}` : String(v)))),
    [""],
  ).filter((id) => id !== "");
}

// ---- Option data ----

export const KEY_OPTIONS: Option<number>[] = PITCH_LABELS.map((label, value) => ({ value, label }));

const KEY_MODE_OPTIONS: Option<KeyMode>[] = [
  { value: "major", label: "Major" },
  { value: "minor", label: "Minor" },
];

const SCALE_TYPES: Option<string>[] = [
  { value: "major", label: "Major" },
  { value: "minor", label: "Minor" },
  { value: "harmonic minor", label: "Harmonic" },
  { value: "melodic minor", label: "Melodic" },
];

const CHURCH_MODE_OPTIONS: Option<string>[] = [
  { value: "dorian", label: "Dorian" },
  { value: "phrygian", label: "Phrygian" },
  { value: "lydian", label: "Lydian" },
  { value: "mixolydian", label: "Mixolydian" },
  { value: "locrian", label: "Locrian" },
];

const QUALITIES: (Option<string> & { size: number })[] = [
  { value: "M", label: "Major", size: 3 },
  { value: "m", label: "Minor", size: 3 },
  { value: "dim", label: "Diminished", size: 3 },
  { value: "aug", label: "Augmented", size: 3 },
  { value: "maj7", label: "Major 7th", size: 4 },
  { value: "7", label: "Dominant 7th", size: 4 },
  { value: "m7", label: "Minor 7th", size: 4 },
  { value: "m7b5", label: "Half-diminished", size: 4 },
];

const INVERSIONS: Option<number>[] = [
  { value: 0, label: "Root" },
  { value: 1, label: "1st" },
  { value: 2, label: "2nd" },
  { value: 3, label: "3rd (7ths)" },
];

interface Template {
  id: string;
  label: string;
  mode: KeyMode;
  numerals: string[];
}

const TEMPLATES: Template[] = [
  { id: "I-IV-V-I", label: "I–IV–V–I", mode: "major", numerals: ["I", "IV", "V", "I"] },
  { id: "ii-V-I", label: "ii–V–I (jazz)", mode: "major", numerals: ["ii7", "V7", "Imaj7"] },
  { id: "I-V-vi-IV", label: "I–V–vi–IV (pop)", mode: "major", numerals: ["I", "V", "vi", "IV"] },
  { id: "I-vi-IV-V", label: "I–vi–IV–V (50s)", mode: "major", numerals: ["I", "vi", "IV", "V"] },
  { id: "vi-IV-I-V", label: "vi–IV–I–V", mode: "major", numerals: ["vi", "IV", "I", "V"] },
  {
    id: "blues", label: "12-bar blues", mode: "major",
    numerals: ["I7", "I7", "I7", "I7", "IV7", "IV7", "I7", "I7", "V7", "IV7", "I7", "V7"],
  },
  { id: "i-iv-V-i", label: "i–iv–V–i", mode: "minor", numerals: ["i", "iv", "V", "i"] },
  { id: "minor-ii-V-i", label: "Minor ii–V–i", mode: "minor", numerals: ["IIm7b5", "V7", "i"] },
  { id: "i-bVI-bIII-bVII", label: "i–♭VI–♭III–♭VII", mode: "minor", numerals: ["i", "bVI", "bIII", "bVII"] },
  { id: "andalusian", label: "Andalusian i–♭VII–♭VI–V", mode: "minor", numerals: ["i", "bVII", "bVI", "V"] },
];

const labelOf = <V>(options: Option<V>[], value: V) => options.find((o) => o.value === value)?.label ?? String(value);

// ---- Modes ----

const keysMode: Mode = {
  id: "keys",
  label: "Keys",
  groups: [{ setting: "keyModes", label: "Major / minor", options: KEY_MODE_OPTIONS }],
  pool: (s) => product(s.keys, s.keyModes),
  render(id, s, rng) {
    const [chroma, mode] = id.split("|");
    const tonic = keyTonic(Number(chroma), mode as KeyMode, s.sixPref, rng);
    return { kind: "Key", title: fmtKey(tonic, mode as KeyMode) };
  },
};

const scalesMode: Mode = {
  id: "scales",
  label: "Scales",
  groups: [
    { setting: "scaleTypes", label: "Scale types", options: SCALE_TYPES },
    { setting: "scaleTypes", label: "Modes", options: CHURCH_MODE_OPTIONS },
  ],
  pool: (s) => product(s.keys, s.scaleTypes),
  render(id, s, rng) {
    const [chroma, type] = id.split("|");
    if (isChurchMode(type)) {
      const tonic = modeTonic(Number(chroma), type, s.sixPref, rng);
      return { kind: "Scale", title: `${fmtNote(tonic)} ${labelOf(CHURCH_MODE_OPTIONS, type)}` };
    }
    const tonic = keyTonic(Number(chroma), type === "major" ? "major" : "minor", s.sixPref, rng);
    return {
      kind: "Scale",
      title: `${fmtNote(tonic)} ${labelOf(SCALE_TYPES, type).toLowerCase()}`,
    };
  },
};

const chordsMode: Mode = {
  id: "chords",
  label: "Chords",
  groups: [
    { setting: "chordQualities", label: "Chord qualities", options: QUALITIES },
    { setting: "inversions", label: "Inversions", options: INVERSIONS },
  ],
  pool: (s) =>
    s.keys.flatMap((chroma) =>
      QUALITIES.filter((q) => s.chordQualities.includes(q.value)).flatMap((q) =>
        s.inversions.filter((inv) => inv < q.size).map((inv) => `${chroma}|${q.value}|${inv}`),
      ),
    ),
  render(id, _s, rng) {
    const [chroma, quality, inversion] = id.split("|");
    const inv = Number(inversion);
    const chord = spellChord(Number(chroma), quality, rng);
    const voiced = invert(chord.notes, inv).map(fmtNote);
    return {
      kind: "Chord",
      title: chord.symbol,
      subtitle: inv === 0 ? "Root position" : `${labelOf(INVERSIONS, inv).replace(" (7ths)", "")} inv · ${voiced[0]} bass`,
    };
  },
};

const progressionsMode: Mode = {
  id: "progressions",
  label: "Progressions",
  groups: [{ setting: "progressions", label: "Progressions", options: TEMPLATES.map((t) => ({ value: t.id, label: t.label })) }],
  pool: (s) => product(s.keys, TEMPLATES.filter((t) => s.progressions.includes(t.id)).map((t) => t.id)),
  render(id, s, rng) {
    const [chroma, templateId] = id.split("|");
    const template = TEMPLATES.find((t) => t.id === templateId)!;
    const tonic = keyTonic(Number(chroma), template.mode, s.sixPref, rng);
    return {
      kind: "Progression",
      title: fmtKey(tonic, template.mode),
      subtitle: template.label,
      sequence: chips(template.numerals.map(fmtNumeral)),
    };
  },
};

const solfegeMode: Mode = {
  id: "solfege",
  label: "Solfege",
  groups: [],
  countsNotes: true,
  pool: (s) => s.keys.map(String),
  render(id, s, rng) {
    const tonic = keyTonic(Number(id), "major", s.sixPref, rng);
    const positions = solfegePattern(s.counts.solfege, rng);
    return {
      kind: "Solfege",
      title: fmtKey(tonic, "major"),
      subtitle: `Do = ${fmtNote(tonic)}`,
      sequence: positions.map((p) => {
        const { syllable, octave } = solfegeSyllable(p);
        return { text: syllable, octave };
      }),
    };
  },
};

export const MODES: Mode[] = [keysMode, scalesMode, chordsMode, progressionsMode, solfegeMode];

export const modeById = (id: ModeId): Mode => MODES.find((m) => m.id === id) ?? MODES[0];
