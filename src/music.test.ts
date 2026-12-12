import { describe, expect, it } from "vitest";
import {
  fmtChord, fmtNumeral, invert, keySignature, keyTonic, modeTonic, progressionChords, relativeKey,
  SOLFEGE_HIGH, SOLFEGE_LOW, solfegePattern, solfegeSyllable, spellChord,
} from "./music";
import { MODES } from "./modes";
import { ShuffleBag } from "./random";
import { DEFAULT_SETTINGS } from "./settings";

/** Deterministic RNG for repeatable tests. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

describe("key spelling", () => {
  it("uses conventional major and minor tonics", () => {
    expect(keyTonic(1, "major", "either")).toBe("Db");
    expect(keyTonic(1, "minor", "either")).toBe("C#");
    expect(keyTonic(8, "major", "either")).toBe("Ab");
    expect(keyTonic(8, "minor", "either")).toBe("G#");
    expect(keyTonic(10, "minor", "either")).toBe("Bb");
  });

  it("respects the six-accidental preference", () => {
    expect(keyTonic(6, "major", "sharp")).toBe("F#");
    expect(keyTonic(6, "major", "flat")).toBe("Gb");
    expect(keyTonic(3, "minor", "sharp")).toBe("D#");
    expect(keyTonic(3, "minor", "flat")).toBe("Eb");
  });

  it("spells mode tonics from the parent major key", () => {
    expect(modeTonic(3, "dorian", "either")).toBe("Eb"); // parent D♭, not C♯
    expect(modeTonic(1, "dorian", "either")).toBe("C#"); // parent B, not C♭
    expect(modeTonic(8, "phrygian", "either")).toBe("G#"); // parent E
    expect(modeTonic(5, "lydian", "either")).toBe("F");
    expect(modeTonic(10, "lydian", "either")).toBe("Bb"); // parent F
    // Parent G♭/F♯: the preference decides, and "either" picks one at random.
    expect(modeTonic(1, "mixolydian", "flat")).toBe("Db");
    expect(modeTonic(1, "mixolydian", "sharp")).toBe("C#");
    expect(modeTonic(1, "mixolydian", "either", () => 0)).toBe("C#");
    expect(modeTonic(1, "mixolydian", "either", () => 0.99)).toBe("Db");
    expect(modeTonic(4, "locrian", "either")).toBe("E"); // parent F
    expect(modeTonic(1, "locrian", "either")).toBe("C#"); // parent D, not D♭ locrian
  });

  it("avoids E♯ and C♭ tonics when the parent has six accidentals", () => {
    for (const pref of ["sharp", "flat", "either"] as const) {
      expect(modeTonic(5, "locrian", pref)).toBe("F"); // not E♯ (parent F♯)
      expect(modeTonic(11, "lydian", pref)).toBe("B"); // not C♭ (parent G♭)
    }
    expect(modeTonic(8, "dorian", "sharp")).toBe("G#");
    expect(modeTonic(8, "dorian", "flat")).toBe("Ab");
  });

  it("never spells a mode tonic awkwardly", () => {
    for (const mode of ["dorian", "phrygian", "lydian", "mixolydian", "locrian"] as const) {
      for (let chroma = 0; chroma < 12; chroma++) {
        for (const pref of ["sharp", "flat", "either"] as const) {
          expect(modeTonic(chroma, mode, pref)).toMatch(/^(?![EB]#|[CF]b)[A-G][#b]?$/);
        }
      }
    }
  });

  it("lists key signatures in order", () => {
    expect(keySignature("Eb", "major")).toEqual(["Bb", "Eb", "Ab"]);
    expect(keySignature("F#", "minor")).toEqual(["F#", "C#", "G#"]);
    expect(keySignature("C", "major")).toEqual([]);
    expect(relativeKey("Eb", "major")).toBe("C minor");
    expect(relativeKey("G#", "minor")).toBe("B major");
  });
});

describe("chord spelling", () => {
  it("picks the root with fewer accidentals", () => {
    expect(spellChord(1, "m").notes).toEqual(["C#", "E", "G#"]);
    expect(spellChord(1, "M").notes).toEqual(["Db", "F", "Ab"]);
    expect(spellChord(10, "m").notes).toEqual(["Bb", "Db", "F"]);
    expect(spellChord(8, "m").notes).toEqual(["G#", "B", "D#"]);
  });

  it("formats symbols", () => {
    expect(spellChord(3, "m7b5").symbol).toBe("D♯m7♭5");
    expect(spellChord(0, "dim").symbol).toBe("C°");
    expect(spellChord(0, "dim7").symbol).toBe("C°7");
    expect(spellChord(0, "mM7").symbol).toBe("Cm(maj7)");
    expect(fmtChord("Ebm7b5")).toBe("E♭m7♭5");
    expect(fmtChord("Ab")).toBe("A♭");
  });

  it("inverts by rotating", () => {
    expect(invert(["C", "E", "G", "B"], 3)).toEqual(["B", "C", "E", "G"]);
  });
});

describe("progressions", () => {
  it("resolves numerals in major and minor keys", () => {
    expect(progressionChords("Bb", ["ii7", "V7", "Imaj7"])).toEqual(["Cm7", "F7", "Bbmaj7"]);
    expect(progressionChords("A", ["i", "bVII", "bVI", "V"])).toEqual(["Am", "G", "F", "E"]);
    expect(progressionChords("C", ["IIm7b5", "V7", "i"])).toEqual(["Dm7b5", "G7", "Cm"]);
  });

  it("formats numerals", () => {
    expect(fmtNumeral("bVII")).toBe("♭VII");
    expect(fmtNumeral("IIm7b5")).toBe("iiø7");
    expect(fmtNumeral("Imaj7")).toBe("Imaj7");
  });
});

describe("solfege", () => {
  it("starts and ends on do, stays in range, never repeats a note", () => {
    const rng = seeded(42);
    for (let i = 0; i < 500; i++) {
      const length = 3 + (i % 6);
      const p = solfegePattern(length, rng);
      expect(p).toHaveLength(length);
      expect(p[0]).toBe(0);
      expect(p[p.length - 1]).toBe(0);
      expect(Math.abs(p[p.length - 2])).toBeLessThanOrEqual(2);
      for (let j = 1; j < p.length; j++) expect(p[j]).not.toBe(p[j - 1]);
      for (const x of p) {
        expect(x).toBeGreaterThanOrEqual(SOLFEGE_LOW);
        expect(x).toBeLessThanOrEqual(SOLFEGE_HIGH);
      }
    }
  });

  it("names syllables with octaves", () => {
    expect(solfegeSyllable(-3)).toEqual({ syllable: "sol", octave: -1 });
    expect(solfegeSyllable(7)).toEqual({ syllable: "do", octave: 1 });
    expect(solfegeSyllable(2)).toEqual({ syllable: "mi", octave: 0 });
  });
});

describe("ShuffleBag", () => {
  it("draws every item once per round and never repeats across rounds", () => {
    const items = ["a", "b", "c", "d", "e"];
    const bag = new ShuffleBag(items, seeded(7));
    let previous: string | undefined;
    for (let round = 0; round < 50; round++) {
      const drawn = items.map(() => bag.next()!);
      expect([...drawn].sort()).toEqual(items);
      expect(drawn[0]).not.toBe(previous);
      previous = drawn[drawn.length - 1];
    }
  });

  it("never repeats an item within a row when the pool is big enough", () => {
    const items = Array.from({ length: 6 }, (_, i) => `k${i}`);
    const bag = new ShuffleBag(items, seeded(3));
    for (let r = 0; r < 200; r++) {
      const used = new Set<string>();
      for (let i = 0; i < 4; i++) {
        const id = bag.next(used)!;
        expect(used.has(id)).toBe(false);
        used.add(id);
      }
    }
  });

  it("still fills a row when the pool is smaller than the row", () => {
    const bag = new ShuffleBag(["a", "b"], seeded(5));
    const used = new Set<string>();
    const row = [0, 1, 2, 3].map(() => {
      const id = bag.next(used)!;
      used.add(id);
      return id;
    });
    expect(row).toHaveLength(4);
    expect(new Set(row)).toEqual(new Set(["a", "b"]));
  });

  it("returns undefined when empty", () => {
    expect(new ShuffleBag([]).next()).toBeUndefined();
  });
});

describe("modes", () => {
  it("renders every prompt in every default pool without errors", () => {
    const rng = seeded(1);
    for (const mode of MODES) {
      const pool = mode.pool(DEFAULT_SETTINGS);
      expect(pool.length).toBeGreaterThan(0);
      for (const id of pool) {
        const prompt = mode.render(id, DEFAULT_SETTINGS, rng);
        expect(prompt.title).toBeTruthy();
        for (const chip of prompt.sequence ?? []) expect(chip.text).toBeTruthy();
      }
    }
  });

  it("renders modes but leaves them out of the default scale pool", () => {
    const scales = MODES.find((m) => m.id === "scales")!;
    expect(scales.pool(DEFAULT_SETTINGS)).toHaveLength(12 * 7);
    const settings = { ...DEFAULT_SETTINGS, scaleTypes: ["dorian", "lydian"] };
    expect(scales.pool(settings)).toHaveLength(12 * 2);
    expect(scales.render("3|dorian", settings).title).toBe("E♭ Dorian");
    expect(scales.render("0|harmonic minor", settings).title).toBe("C harmonic");
  });

  it("titles and spells pentatonic, blues and symmetric scales", () => {
    const scales = MODES.find((m) => m.id === "scales")!;
    const render = (id: string) => scales.render(id, DEFAULT_SETTINGS);
    expect(render("1|major pentatonic").title).toBe("D♭ major\npentatonic");
    expect(render("1|minor pentatonic").title).toBe("C♯ minor\npentatonic");
    expect(render("10|minor blues").title).toBe("B♭ blues");
    expect(render("8|whole tone").title).toBe("A♭ whole tone");
    expect(render("0|half-whole diminished")).toMatchObject({ title: "C diminished", subtitle: "Half-whole" });
    expect(render("0|whole-half diminished")).toMatchObject({ title: "C diminished", subtitle: "Whole-half" });
  });

  it("keeps sus and 6th chords in root position", () => {
    const chords = MODES.find((m) => m.id === "chords")!;
    const settings = { ...DEFAULT_SETTINGS, keys: [0], chordQualities: ["sus2", "sus4", "6", "m6"] };
    const pool = chords.pool(settings);
    expect(pool).toEqual(["0|sus2|0", "0|sus4|0", "0|6|0", "0|m6|0"]);
    expect(pool.map((id) => chords.render(id, settings).title)).toEqual(["Csus2", "Csus4", "C6", "Cm6"]);
  });

  it("only offers 3rd inversions for seventh chords", () => {
    const chords = MODES.find((m) => m.id === "chords")!;
    const pool = chords.pool(DEFAULT_SETTINGS);
    expect(pool).not.toContain("0|M|3");
    expect(pool).toContain("0|maj7|3");
    expect(pool).toHaveLength(12 * (4 * 3 + 6 * 4));
  });
});
