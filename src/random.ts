export type Rng = () => number;

export function pick<T>(items: readonly T[], rng: Rng = Math.random): T {
  return items[Math.floor(rng() * items.length)];
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Draws every item once, in random order, before any repeats ("shuffle bag").
 * When the bag refills, the first draw is never the same as the last draw
 * of the previous round.
 */
export class ShuffleBag {
  private queue: string[] = [];
  private last: string | undefined;
  private readonly items: readonly string[];
  private readonly rng: Rng;

  constructor(items: readonly string[], rng: Rng = Math.random) {
    this.items = items;
    this.rng = rng;
  }

  get size(): number {
    return this.items.length;
  }

  /**
   * Draws the next item. Items in `avoid` (e.g. ones already in the current
   * row) are skipped when possible; if only avoided items are left in this
   * round, the next round is queued up behind them to find one.
   */
  next(avoid?: ReadonlySet<string>): string | undefined {
    if (this.items.length === 0) return undefined;
    if (this.queue.length === 0) this.refill();
    let index = this.findAllowed(avoid);
    if (index < 0 && avoid && this.items.some((item) => !avoid.has(item))) {
      this.queue = [...this.shuffled(), ...this.queue];
      index = this.findAllowed(avoid);
    }
    if (index < 0) index = this.queue.length - 1;
    const [value] = this.queue.splice(index, 1);
    this.last = value;
    return value;
  }

  private findAllowed(avoid?: ReadonlySet<string>): number {
    if (!avoid) return this.queue.length - 1;
    for (let i = this.queue.length - 1; i >= 0; i--) {
      if (!avoid.has(this.queue[i])) return i;
    }
    return -1;
  }

  private refill(): void {
    this.queue = this.shuffled();
  }

  /** A new shuffled round whose first draw differs from the last draw. */
  private shuffled(): string[] {
    const round = shuffle(this.items, this.rng);
    const top = round.length - 1;
    if (top > 0 && round[top] === this.last) {
      [round[0], round[top]] = [round[top], round[0]];
    }
    return round;
  }
}
