import type { Gust } from "./wind";

/** What the finger landed on. The candles and the air around them are "air". */
export type Grab = "cake" | "air";
export function gestureFor(grab: Grab, dx: number, dy: number) {
  if (Math.hypot(dx, dy) < 10) return null;
  return grab === "cake" && Math.abs(dx) >= Math.abs(dy) ? "turn" : "wind";
}
/** `aimX` is where the swipe crossed the cake top, in cake units. */
export function gustFrom(
  dx: number,
  dy: number,
  ms: number,
  aimX: number,
): Gust | null {
  const distance = Math.hypot(dx, dy);
  const pace = distance / Math.max(ms, 1);
  if (pace < 0.25) return null;
  const x = dx / distance,
    z = dy / distance;
  const aim = Math.max(-1, Math.min(1, aimX)) * 0.5;
  return {
    x: aim * Math.abs(z) - x * 2.4,
    z: -z * 2.4,
    dx: x,
    dz: z,
    speed: Math.max(0.6, Math.min(1.35, 0.45 + pace * 0.45)),
    age: 0,
  };
}
