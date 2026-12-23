import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  SRGBColorSpace,
  Vector2,
  LatheGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Point = [number, number, number];

/** A surface that closes on itself around `u`, with no visible seam. */
export function around(
  columns: number,
  rows: number,
  at: (u: number, v: number) => Point,
) {
  const position: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (let row = 0; row <= rows; row++)
    for (let column = 0; column <= columns; column++) {
      const u = column / columns,
        v = row / rows;
      position.push(...at(column === columns ? 0 : u, v));
      uv.push(u, v);
    }
  const wide = columns + 1;
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const a = row * wide + column;
      index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(position), 3),
  );
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute("normal");
  for (let row = 0; row <= rows; row++) {
    const a = row * wide,
      b = a + columns;
    const x = normal.getX(a) + normal.getX(b),
      y = normal.getY(a) + normal.getY(b),
      z = normal.getZ(a) + normal.getZ(b);
    const length = Math.hypot(x, y, z) || 1;
    for (const i of [a, b])
      normal.setXYZ(i, x / length, y / length, z / length);
  }
  return geometry;
}
/** Profile points run from the bottom up. */
export function lathe(points: [number, number][], segments = 48) {
  return new LatheGeometry(
    points.map(([r, y]) => new Vector2(r, y)),
    segments,
  );
}
type Paint = string | ((x: number, y: number, z: number) => Color);
/** One mesh from many parts, each with its own colour. */
export function painted(parts: [BufferGeometry, Paint][]) {
  const color = new Color();
  const ready = parts.map(([part, paint]) => {
    const spot = part.getAttribute("position");
    const colors = new Float32Array(spot.count * 3);
    if (typeof paint === "string") color.set(paint);
    for (let i = 0; i < spot.count; i++) {
      if (typeof paint === "function")
        color.copy(paint(spot.getX(i), spot.getY(i), spot.getZ(i)));
      color.toArray(colors, i * 3);
    }
    part.setAttribute("color", new BufferAttribute(colors, 3));
    return part;
  });
  const merged = mergeGeometries(ready);
  ready.forEach((part) => part.dispose());
  return merged;
}
export function drawing(
  width: number,
  height: number,
  draw: (pen: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (!pen) throw Error("This browser cannot draw the cake.");
  draw(pen);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
/** Repeatable "random" numbers, so every phone draws the same cake. */
export function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
/** Breaks text into at most two lines and finds the largest size that fits. */
export function fit(
  pen: CanvasRenderingContext2D,
  text: string,
  family: string,
  width: number,
  height: number,
) {
  const words = text.trim().split(/\s+/);
  const layouts = [[words.join(" ")]];
  for (let i = 1; i < words.length; i++)
    layouts.push([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
  let best = { size: 0, lines: layouts[0] };
  pen.font = `100px ${family}`;
  for (const lines of layouts) {
    const widest = Math.max(...lines.map((l) => pen.measureText(l).width), 1);
    const size = Math.min(
      (width / widest) * 100,
      height / (lines.length * 1.12),
    );
    if (size > best.size) best = { size, lines };
  }
  return best;
}
function hash(x: number, y: number, z: number) {
  let n =
    Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 974711);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
}
/** Smooth, repeatable unevenness between -1 and 1, one bump per unit. */
export function uneven(x: number, y: number, z = 0) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const fx = ease(x - ix),
    fy = ease(y - iy),
    fz = ease(z - iz);
  let sum = 0;
  for (let c = 0; c < 8; c++) {
    const a = c & 1,
      b = (c >> 1) & 1,
      d = c >> 2;
    const weight = (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (d ? fz : 1 - fz);
    if (weight) sum += weight * hash(ix + a, iy + b, iz + d);
  }
  return sum;
}

/**
 * A surface around the cake's middle: how far out and how high it is, looking
 * towards `angle`, with `v` running from its lower edge (0) to its upper (1).
 */
export type Skin = (angle: number, v: number) => [r: number, y: number];
/** Follows straight lines between points, at an even pace. */
export function along(points: [number, number][]) {
  const steps = [0];
  for (let i = 1; i < points.length; i++)
    steps.push(
      steps[i - 1] +
        Math.hypot(
          points[i][0] - points[i - 1][0],
          points[i][1] - points[i - 1][1],
        ),
    );
  const all = steps[steps.length - 1];
  return (v: number): [number, number] => {
    const at = Math.min(1, Math.max(0, v)) * all;
    let i = 1;
    while (i < steps.length - 1 && steps[i] < at) i++;
    const t = (at - steps[i - 1]) / (steps[i] - steps[i - 1] || 1);
    return [
      points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t,
      points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t,
    ];
  };
}
/** Up a wall, over a rounded edge and in to the middle. */
export function drum(
  radius: number,
  from: number,
  height: number,
  round: number,
): [number, number][] {
  const points: [number, number][] = [[radius, from]];
  for (let i = 0; i <= 8; i++) {
    const bend = (i / 8) * (Math.PI / 2);
    points.push([
      radius - round + round * Math.cos(bend),
      height - round + round * Math.sin(bend),
    ]);
  }
  points.push([0.002, height]);
  return points;
}
export interface Spot {
  angle: number;
  v: number;
  r: number;
  x: number;
  y: number;
  z: number;
}
/**
 * Rough skins do not come round to where they began. This eases the last of
 * the way round into the start, so both sides of a cut at `from` meet.
 */
export function closed(skin: Skin, from: number): Skin {
  const ease = 0.5,
    round = Math.PI * 2;
  return (angle, v) => {
    const near = Math.min(1, (angle - from - round) / ease + 1);
    if (near <= 0) return skin(angle, v);
    const t = near * near * (3 - 2 * near);
    const [r, y] = skin(angle, v),
      [startR, startY] = skin(angle - round, v);
    return [r + (startR - r) * t, y + (startY - y) * t];
  };
}
/** Part of a skin. Its edges shade as if the rest were still there. */
export function sheet(
  skin: Skin,
  from: number,
  to: number,
  columns: number,
  rows: number,
  options: {
    paint?: (color: Color, spot: Spot) => void;
    /** Lay textures flat on the top instead of wrapping them round the side. */
    flat?: boolean;
  } = {},
) {
  const count = (columns + 1) * (rows + 1);
  const position = new Float32Array(count * 3),
    normal = new Float32Array(count * 3),
    uv = new Float32Array(count * 2),
    index: number[] = [];
  const paint = options.paint && new Float32Array(count * 3);
  const color = new Color();
  const at = (angle: number, v: number): Point => {
    const [r, y] = skin(angle, v);
    return [Math.sin(angle) * r, y, Math.cos(angle) * r];
  };
  let i = 0;
  for (let row = 0; row <= rows; row++)
    for (let column = 0; column <= columns; column++, i++) {
      const v = row / rows,
        angle = from + ((to - from) * column) / columns;
      const [r, y] = skin(angle, v);
      const x = Math.sin(angle) * r,
        z = Math.cos(angle) * r;
      position.set([x, y, z], i * 3);
      const a = at(angle + 0.004, v),
        b = at(angle - 0.004, v),
        c = at(angle, Math.min(1, v + 0.004)),
        d = at(angle, Math.max(0, v - 0.004));
      const ax = a[0] - b[0],
        ay = a[1] - b[1],
        az = a[2] - b[2],
        cx = c[0] - d[0],
        cy = c[1] - d[1],
        cz = c[2] - d[2];
      const nx = ay * cz - az * cy,
        ny = az * cx - ax * cz,
        nz = ax * cy - ay * cx;
      const long = Math.hypot(nx, ny, nz);
      normal.set(
        long > 1e-9 ? [nx / long, ny / long, nz / long] : [0, 1, 0],
        i * 3,
      );
      uv.set(options.flat ? [x, z] : [angle * 1.5, y], i * 2);
      if (options.paint && paint) {
        options.paint(color, { angle, v, r, x, y, z });
        color.toArray(paint, i * 3);
      }
    }
  const wide = columns + 1;
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const a = row * wide + column;
      index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  if (paint) geometry.setAttribute("color", new BufferAttribute(paint, 3));
  geometry.setIndex(index);
  return geometry;
}
