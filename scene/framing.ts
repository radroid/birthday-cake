import { dish, reach } from "./serving";
import {
  cakeHeight,
  cakeRadius,
  candleHeight,
  plateTop,
  standRadius,
  tableTop,
} from "./size";

type Point = [number, number, number];
const flame = 0.4;

/** The outermost points of a cake with its slice already served. */
export const servedCake: Point[] = [];
for (let i = 0; i < 24; i++) {
  const x = Math.sin((i / 24) * Math.PI * 2),
    z = Math.cos((i / 24) * Math.PI * 2);
  const cakeTop = plateTop + cakeHeight + candleHeight + flame,
    sliceTop = tableTop + cakeHeight + candleHeight + flame;
  const plate = dish.rim + 0.01,
    stand = standRadius + 0.02,
    ring = cakeRadius * 0.75;
  servedCake.push(
    [dish.x + x * plate, tableTop + 0.1, dish.z + z * plate],
    [x * stand, plateTop + 0.09, z * stand],
    [x * ring, cakeTop, z * ring],
    // The slice's candle stands somewhere on the slice.
    [dish.x + x * reach * 0.4, sliceTop, dish.z + z * reach * 0.4],
  );
}
/** What the camera looks at to have all of that around the middle. */
export const servedMiddle = { x: 0.4, y: 2.45 };

/**
 * How far away a camera has to be to see every point. It looks at `x`, `y`
 * from `pitch` above, and sees `wide` and `tall` to each side of the middle,
 * one unit ahead.
 */
export function distance(
  points: Point[],
  { x, y }: { x: number; y: number },
  pitch: number,
  wide: number,
  tall: number,
) {
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  let far = 0;
  for (const point of points) {
    const across = point[0] - x,
      up = (point[1] - y) * cos - point[2] * sin,
      nearer = (point[1] - y) * sin + point[2] * cos;
    far = Math.max(
      far,
      nearer + Math.abs(across) / wide,
      nearer + Math.abs(up) / tall,
    );
  }
  return far;
}
