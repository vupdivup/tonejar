import { describe, expect, it } from "vitest";
import {
  fmtChord, fmtNumeral, invert, keySignature, keyTonic, progressionChords, relativeKey,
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
        for (const row of prompt.reveal) {
          expect(row.chips.length).toBeGreaterThan(0);
          for (const chip of row.chips) expect(chip.text).toBeTruthy();
        }
      }
    }
  });

  it("only offers 3rd inversions for seventh chords", () => {
    const chords = MODES.find((m) => m.id === "chords")!;
    const pool = chords.pool(DEFAULT_SETTINGS);
    expect(pool).not.toContain("0|M|3");
    expect(pool).toContain("0|maj7|3");
    expect(pool).toHaveLength(12 * (4 * 3 + 4 * 4));
  });
});
