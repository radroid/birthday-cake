export function revealTiming(count: number, reduced: boolean) {
  const step = reduced
    ? 0
    : Math.min(125, Math.floor(780 / Math.max(1, count - 1)));
  const delays = Array.from({ length: count }, (_, i) => i * step);
  return { delays, revealAt: reduced ? 0 : delays[count - 1] + 490 };
}
