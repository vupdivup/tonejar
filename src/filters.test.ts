import { describe, expect, it } from "vitest";
import { filterCount, filterLocked, filterState, MODES, modeById, toggleFilter } from "./modes";
import { DEFAULT_SETTINGS, type Settings } from "./settings";

const settings = (patch: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), ...patch });
const filter = (modeId: Settings["mode"], label: string) => modeById(modeId).filters.find((f) => f.label === label)!;

describe("filters", () => {
  it("only name values that their mode's settings panel offers", () => {
    for (const mode of MODES) {
      for (const f of mode.filters) {
        const offered = mode.groups.filter((g) => g.setting === f.setting).flatMap((g) => g.options.map((o) => o.value));
        expect(f.values.length).toBeGreaterThan(0);
        for (const v of f.values) expect(offered).toContain(v);
      }
    }
  });

  it("derives on, off and mixed from the selected options", () => {
    const modes = filter("scales", "Modes");
    expect(filterState(settings(), modes)).toBe("off"); // church modes are off by default
    expect(filterState(settings({ scaleTypes: ["major", "dorian"] }), modes)).toBe("mixed");
    expect(filterCount(settings({ scaleTypes: ["major", "dorian"] }), modes)).toBe(1);
    expect(filterState(settings({ scaleTypes: ["dorian", "phrygian", "lydian", "mixolydian", "locrian"] }), modes)).toBe("on");
  });

  it("covers the pentatonics and blues, on by default", () => {
    const pentatonic = filter("scales", "Pentatonic");
    expect(pentatonic.values).toEqual(["major pentatonic", "minor pentatonic", "minor blues"]);
    expect(filterState(settings(), pentatonic)).toBe("on");
  });

  it("keeps sus chords out of Triads", () => {
    expect(filter("chords", "Triads").values).toEqual(["M", "m", "dim", "aug"]);
  });

  it("turns all of its options on from off or mixed, and all off from on", () => {
    const minor = filter("scales", "Minor");
    const mixed = settings({ scaleTypes: ["major", "harmonic minor"] });
    const on = toggleFilter(mixed, minor);
    expect(on.scaleTypes).toEqual(["major", "harmonic minor", "minor", "melodic minor"]);
    expect(toggleFilter(on, minor).scaleTypes).toEqual(["major"]);
  });

  it("leaves other settings alone", () => {
    const s = settings();
    const next = toggleFilter(s, filter("chords", "Inversions"));
    expect(next.inversions).toEqual([0]);
    expect(next.chordQualities).toEqual(s.chordQualities);
    expect(s.inversions).toEqual([0, 1, 2, 3]); // not mutated
  });

  it("can't be turned off when that would leave nothing to draw", () => {
    const chords = modeById("chords");
    const triadsOnly = settings({ chordQualities: ["M", "m", "dim", "aug"] });
    expect(filterLocked(triadsOnly, chords, filter("chords", "Triads"))).toBe(true);
    expect(filterLocked(triadsOnly, chords, filter("chords", "7ths"))).toBe(false); // turning on is fine
    expect(filterLocked(settings(), chords, filter("chords", "Triads"))).toBe(false);
    // Inversions off with root position unticked in settings would empty the pool.
    expect(filterLocked(settings({ inversions: [1, 2, 3] }), chords, filter("chords", "Inversions"))).toBe(true);
    // Already empty (no keys): nothing to protect, so filters stay free.
    expect(filterLocked(settings({ keys: [], chordQualities: ["M"] }), chords, filter("chords", "Triads"))).toBe(false);
  });

  it("split progressions by key", () => {
    const major = filter("progressions", "Major");
    const minor = filter("progressions", "Minor");
    expect([...major.values, ...minor.values].sort()).toEqual([...DEFAULT_SETTINGS.progressions].sort());
  });
});
