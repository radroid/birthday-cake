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
