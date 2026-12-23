import type { Candle } from "./wind";

/** A cake cuts into ten. Rings of 10, 30 or 50 pieces never meet the knife. */
export const sliceHalf = Math.PI / 10;
/** Behind the name, on the right. */
const wanted = Math.PI * 0.75;

/**
 * Which way the slice points. It takes one whole candle of a ring with it, so
 * the knife passes between candles however many there are.
 */
export function sliceMiddle(candles: Candle[]) {
  const ring = candles.some((candle) => candle.centre)
    ? candles.filter((candle) => !candle.centre)
    : [];
  let best = wanted,
    off = Infinity;
  for (const { x, z } of ring) {
    const angle = (Math.atan2(x, z) + Math.PI * 2) % (Math.PI * 2);
    if (Math.abs(angle - wanted) >= off) continue;
    off = Math.abs(angle - wanted);
    best = angle;
  }
  return best;
}
