/** Positions are on the cake top, seen from above: +x right, +z to the viewer. */
export interface Candle {
  x: number;
  z: number;
  centre: boolean;
}
export interface Wind {
  x: number;
  z: number;
  /** Unit vector. */
  dx: number;
  dz: number;
  /** 1 is a decent swipe or blow. */
  speed: number;
}
/** With an age in seconds it is one travelling puff, without it a steady jet. */
export interface Gust extends Wind {
  age?: number;
}
export interface Flame {
  lit: boolean;
  /** 1 burns fully, 0 is out. */
  heat: number;
  leanX: number;
  leanZ: number;
  swayX: number;
  swayZ: number;
  /** Seconds of warm air left from the neighbours; it relights the wick. */
  warm: number;
}

export function arrange(count: number, digits = false): Candle[] {
  if (digits)
    return Array.from({ length: count }, (_, i) => ({
      x: (i - (count - 1) / 2) * 0.66,
      z: 0,
      centre: false,
    }));
  if (count === 2)
    return [-0.42, 0.42].map((x) => ({ x, z: 0, centre: false }));
  const ring = count - 1;
  const radius = ring < 6 ? 0.68 : 0.85;
  return Array.from({ length: count }, (_, i) => {
    if (i === ring) return { x: 0, z: 0, centre: true };
    const angle = (i / ring) * Math.PI * 2 + 0.3;
    return {
      x: Math.sin(angle) * radius,
      z: Math.cos(angle) * radius,
      centre: false,
    };
  });
}
export function turn(candles: Candle[], angle: number): Candle[] {
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  return candles.map(({ x, z, centre }) => ({
    x: x * cos + z * sin,
    z: z * cos - x * sin,
    centre,
  }));
}
export function light(count: number): Flame[] {
  return Array.from({ length: count }, () => ({
    lit: true,
    heat: 1,
    leanX: 0,
    leanZ: 0,
    swayX: 0,
    swayZ: 0,
    warm: 0,
  }));
}

const puffFront = 9,
  puffLength = 0.34,
  /** A jet keeps its speed this far, then slows as 1 / distance. */
  jetCore = 1.7;
export function speedAt(wind: Gust, x: number, z: number) {
  const rx = x - wind.x,
    rz = z - wind.z;
  const along = rx * wind.dx + rz * wind.dz;
  if (along <= 0) return 0;
  const across = rx * wind.dz - rz * wind.dx;
  let pulse = 1;
  if (wind.age !== undefined) {
    const t = (wind.age - along / puffFront) / puffLength;
    if (t <= 0 || t >= 1) return 0;
    pulse = Math.sin(Math.PI * t);
  }
  const width = 0.8 + 0.3 * along;
  return (
    wind.speed *
    pulse *
    Math.min(1, jetCore / along) *
    Math.exp(-((across / width) ** 2))
  );
}
/** How much wind is left after the candles standing upwind. */
function shelter(candles: Candle[], index: number, wind: Wind, wear: number) {
  let left = 1;
  candles.forEach((other, i) => {
    if (i === index) return;
    const rx = candles[index].x - other.x,
      rz = candles[index].z - other.z;
    const along = rx * wind.dx + rz * wind.dz;
    if (along <= 0.05 || along > 2) return;
    const across = rx * wind.dz - rz * wind.dx;
    left *=
      1 - 0.65 * wear * (1 - along / 2) * Math.exp(-((across / 0.28) ** 2));
  });
  return left;
}

/**
 * Moves every flame on by `dt` and returns the ones that just went out.
 * Each swipe wears the flames down, so nobody gets stuck on the last candle.
 */
export function blow(
  flames: Flame[],
  candles: Candle[],
  winds: Gust[],
  dt: number,
  swipes: number,
): number[] {
  const wear = Math.max(0, 1 - (swipes - 1) * 0.28);
  const holdsUpTo = 0.07 + 0.17 * wear;
  const ringLit = flames.some((flame, i) => flame.lit && !candles[i].centre);
  const out: number[] = [];
  flames.forEach((flame, i) => {
    let windX = 0,
      windZ = 0;
    for (const wind of winds) {
      const speed = speedAt(wind, candles[i].x, candles[i].z);
      if (!speed) continue;
      const felt = speed * shelter(candles, i, wind, wear);
      windX += felt * wind.dx;
      windZ += felt * wind.dz;
    }
    flame.swayX += ((windX * 1.5 - flame.leanX) * 420 - flame.swayX * 13) * dt;
    flame.swayZ += ((windZ * 1.5 - flame.leanZ) * 420 - flame.swayZ * 13) * dt;
    flame.leanX += flame.swayX * dt;
    flame.leanZ += flame.swayZ * dt;
    if (!flame.lit) return;
    const felt = Math.hypot(windX, windZ);
    flame.heat += felt > holdsUpTo ? -34 * (felt - holdsUpTo) * dt : 2.6 * dt;
    flame.heat = Math.min(1, flame.heat);
    flame.warm = candles[i].centre && ringLit ? 0.45 : flame.warm - dt;
    if (flame.warm > 0) flame.heat = Math.max(0.12, flame.heat);
    if (flame.heat > 0) return;
    flame.heat = 0;
    flame.lit = false;
    out.push(i);
  });
  return out;
}
