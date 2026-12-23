export function breath() {
  let floor = 0,
    start: number | undefined;
  /** Strength is 0 to 1; sustained means it was no click or cough. */
  return (elapsed: number, rms: number) => {
    if (elapsed < 600) {
      floor += 0.18 * (rms - floor);
      return { strength: 0, sustained: false };
    }
    const bar = Math.max(0.035, floor * 2.1);
    if (rms < bar) {
      start = undefined;
      return { strength: 0, sustained: false };
    }
    start ??= elapsed;
    return {
      strength: Math.min(1, 0.3 + (0.7 * (rms / bar - 1)) / 3),
      sustained: elapsed - start >= 220,
    };
  };
}
