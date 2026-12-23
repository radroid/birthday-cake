export function breath() {
  let floor = 0,
    start: number | undefined;
  return (elapsed: number, rms: number) => {
    if (elapsed < 600) {
      floor += 0.18 * (rms - floor);
      return false;
    }
    if (rms < Math.max(0.035, floor * 2.1)) {
      start = undefined;
      return false;
    }
    start ??= elapsed;
    return elapsed - start >= 220;
  };
}
