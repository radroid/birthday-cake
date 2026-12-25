import { plateTop, tableTop } from "./size";

export const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));
export const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** The short way round to an angle. */
export const turnTo = (angle: number) =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

/** The little plate: its middle, and the size of its foot, flat and rim. */
export const dish = { x: 1.75, z: 1.54, foot: 0.58, flat: 0.83, rim: 0.95 };
/** How thick the little plate is under a slice. */
const dishTop = 0.036;
/** The direction a served crust points in, which turns a cut face to you. */
const served = 1.97;
/** How far the middle of a slice's base is from its tip. */
export const reach = 0.8;
/** Far enough from the cake to be carried round it. */
const clear = 2.5;
const dishWay = Math.atan2(dish.x, dish.z),
  dishFar = Math.hypot(dish.x, dish.z);

/**
 * Where a slice is on its way from the cake (0) to the little plate (1): the
 * middle of its base, and the direction its crust points in. `way` is where
 * the cut is now, and `lift` is how much taller than usual the stand is.
 * `start` is where the cut was when the slice set off. It settles which way
 * round the slice goes, even if somebody turns the cake meanwhile.
 *
 * It comes straight out, goes round the outside and only then down, so it
 * misses the cake and the stand whichever way somebody left the cake turned.
 */
export function serve(t: number, way: number, lift: number, start = way) {
  const up = smooth(t / 0.2),
    out = smooth(t / 0.42),
    round = smooth((t - 0.28) / 0.6),
    down = smooth((t - 0.66) / 0.34);
  const far = reach + (clear - reach) * out + (dishFar - clear) * round,
    at = way + (start + turnTo(dishWay - start) - way) * round;
  const high = plateTop + lift + 0.2 * up;
  return {
    x: Math.sin(at) * far,
    y: high + (tableTop + dishTop - high) * down,
    z: Math.cos(at) * far,
    crust: way + (start + turnTo(served - start) - way) * round,
  };
}
