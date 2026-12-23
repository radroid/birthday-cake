import {
  BoxGeometry,
  BufferAttribute,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  RepeatWrapping,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { around, dice, drawing, lathe, painted } from "./shapes";

/** Piped cream: one ridged rope coiled up to a peak, about 0.42 wide. */
export function rosette(steps = 72, sides = 21) {
  const ridges = 7;
  const geometry = around(sides, steps, (u, t) => {
    const turn = t * Math.PI * 2 * 2.7;
    const coil = 0.112 * Math.pow(1 - t, 0.75);
    const rise = 0.07 + 0.3 * Math.pow(t, 1.15);
    const rope = 0.102 * Math.pow(1 - t, 0.45) + 0.004;
    const around = -u * Math.PI * 2;
    const ridge = 1 + 0.2 * Math.cos(around * ridges + t * 9);
    const out = coil + Math.cos(around) * rope * ridge;
    return [
      Math.sin(turn) * out,
      Math.max(0, rise + Math.sin(around) * rope * ridge),
      Math.cos(turn) * out,
    ];
  });
  // The folds stay a touch darker, as light does not reach them.
  const uv = geometry.getAttribute("uv");
  const shade = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) {
    const fold = Math.cos(-uv.getX(i) * Math.PI * 2 * ridges + uv.getY(i) * 9);
    const deep = Math.max(0, -fold) * 0.2;
    shade.set([1 - deep, 1 - deep * 1.15, 1 - deep * 1.4], i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(shade, 3));
  return geometry;
}
/** A plain, light swirl. The trees in the garden are made of these. */
export function swirl(columns = 35, rows = 14) {
  return around(columns, rows, (u, v) => {
    const angle = u * Math.PI * 2;
    const rings = 1 + 0.07 * Math.sin(v * 19);
    const star = 1 + 0.17 * Math.cos(7 * angle);
    const r = 0.205 * Math.pow(1 - v, 0.62) * star * rings * (v ? 1 : 0.8);
    const twisted = angle + v * 2.4;
    return [Math.sin(twisted) * r, v * 0.3, Math.cos(twisted) * r];
  });
}
/** Baked crumbs, as colour and as bumps. One tile is one unit wide. */
export function crumbs(base: string, dark: string, light: string, seed = 7) {
  const random = dice(seed);
  const texture = drawing(256, 256, (pen) => {
    pen.fillStyle = base;
    pen.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      pen.fillStyle = i % 5 < 2 ? dark : i % 5 < 4 ? light : base;
      pen.globalAlpha = 0.25 + random() * 0.5;
      const size = 1 + random() ** 4 * 5;
      pen.fillRect(random() * 256, random() * 256, size, size * 0.8);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
export function strawberrySkin() {
  const texture = drawing(256, 256, (pen) => {
    const ripe = pen.createLinearGradient(0, 0, 0, 256);
    ripe.addColorStop(0, "#c70a1e");
    ripe.addColorStop(0.75, "#d4101f");
    ripe.addColorStop(1, "#e8604a");
    pen.fillStyle = ripe;
    pen.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 11; row++)
      for (let i = 0; i < 12; i++) {
        const x = (i + (row % 2) / 2) * (256 / 12) + 6,
          y = row * 23 + 12;
        pen.fillStyle = "rgba(110,0,16,.55)";
        pen.beginPath();
        pen.ellipse(x, y, 4, 6.5, 0, 0, 7);
        pen.fill();
        pen.fillStyle = "rgba(255,196,96,.8)";
        pen.beginPath();
        pen.ellipse(x, y + 1, 1.7, 3.6, 0, 0, 7);
        pen.fill();
      }
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}
/** Sitting on its shoulders with the point up, 0.36 tall. */
export function strawberry() {
  return around(22, 14, (u, v) => {
    const angle = u * Math.PI * 2;
    const y = v * 0.36;
    const wide =
      0.148 *
      Math.pow(Math.sin(Math.min(1, v * 1.32 + 0.3) * (Math.PI / 2)), 0.7) *
      Math.pow(Math.max(0, 1 - Math.pow(v, 2.6)), 0.62);
    const r = wide * (1 + 0.05 * Math.sin(angle * 3 + v * 2));
    return [Math.sin(angle) * r, y, Math.cos(angle) * r];
  });
}
export function raspberry() {
  const parts: BufferGeometry[] = [];
  const rows = [
    [0, 0.082, 9],
    [0.045, 0.086, 9],
    [0.09, 0.07, 8],
    [0.13, 0.042, 5],
    [0.152, 0, 1],
  ];
  for (const [y, r, count] of rows)
    for (let i = 0; i < count; i++) {
      const angle = ((i + (y * 100) / 9) / count) * Math.PI * 2;
      const drop = new SphereGeometry(0.034, 7, 5);
      drop.translate(Math.sin(angle) * r, y + 0.03, Math.cos(angle) * r);
      parts.push(drop);
    }
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}
/** A chocolate sandwich cookie, standing on its edge, 0.4 across. */
export function cookie() {
  const wafer = (z: number) => {
    const disc = around(60, 5, (u, v) => {
      const angle = u * Math.PI * 2;
      const notch = 1 + 0.018 * Math.sign(Math.sin(angle * 30));
      const [r, y] = [
        [0.001, 0],
        [0.19 * notch, 0],
        [0.2 * notch, 0.012],
        [0.2 * notch, 0.03],
        [0.186, 0.042],
        [0.001, 0.042],
      ][Math.round(v * 5)];
      return [Math.sin(angle) * r, y, Math.cos(angle) * r];
    });
    // Rings and studs pressed into the face.
    const parts: [BufferGeometry, string][] = [[disc, "#21110d"]];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const stud = new CylinderGeometry(0.011, 0.013, 0.012, 7);
      stud.translate(Math.sin(angle) * 0.14, 0.045, Math.cos(angle) * 0.14);
      parts.push([stud, "#352019"]);
    }
    for (const r of [0.05, 0.1]) {
      parts.push([
        lathe(
          [
            [r + 0.008, 0.042],
            [r + 0.004, 0.05],
            [r - 0.004, 0.05],
            [r - 0.008, 0.042],
          ],
          30,
        ),
        "#352019",
      ]);
    }
    const whole = painted(parts);
    whole.translate(0, z, 0);
    return whole;
  };
  const back = wafer(0.03);
  const front = wafer(0.03);
  front.rotateX(Math.PI);
  const cream = painted([
    [new CylinderGeometry(0.178, 0.178, 0.062, 30), "#fbf3e6"],
  ]);
  const all = mergeGeometries([back, front, cream]);
  [back, front, cream].forEach((part) => part.dispose());
  all.rotateX(Math.PI / 2);
  all.translate(0, 0.2, 0);
  return all;
}
export function cherryStem() {
  return new TubeGeometry(
    new CatmullRomCurve3([
      new Vector3(0, 0.12, 0),
      new Vector3(0.02, 0.26, 0),
      new Vector3(0.1, 0.4, 0.02),
    ]),
    10,
    0.011,
    6,
  );
}
/** A thin curl shaved off a block of chocolate. */
export function shaving() {
  const curl = new CylinderGeometry(0.035, 0.03, 0.1, 7, 1, true, 0, 4);
  curl.scale(1, 1, 0.75);
  return curl;
}
export const rod = () => new CapsuleGeometry(0.014, 0.052, 2, 5);
export const dot = () => new CylinderGeometry(0.036, 0.036, 0.012, 12);
export const pearl = () => new SphereGeometry(0.021, 7, 5);
export const cube = (size: number) => new BoxGeometry(size, size, size);
/** Mixes several colours by where a surface is. */
export function blend(
  color: Color,
  stops: [at: number, colour: Color][],
  value: number,
) {
  let i = 1;
  while (i < stops.length - 1 && stops[i][0] < value) i++;
  const [from, a] = stops[i - 1],
    [to, b] = stops[i];
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return color.lerpColors(a, b, t * t * (3 - 2 * t));
}
