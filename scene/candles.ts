import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";
import { drawing } from "./shapes";

export const candleColours = ["#ff5673", "#37b6ac", "#ff9f2e"];

const digitStrokes: Record<string, number[][]> = {
  "0": [
    [0, 0.72],
    [-0.2, 0.56],
    [-0.2, 0.2],
    [0, 0.04],
    [0.2, 0.2],
    [0.2, 0.56],
    [0, 0.72],
  ],
  "1": [
    [-0.14, 0.56],
    [-0.02, 0.64],
    [0.05, 0.72],
    [0.05, 0.4],
    [0.05, 0.04],
  ],
  "2": [
    [-0.19, 0.55],
    [-0.06, 0.72],
    [0.17, 0.62],
    [0.13, 0.4],
    [-0.19, 0.06],
    [0, 0.05],
    [0.21, 0.06],
  ],
  "3": [
    [-0.18, 0.64],
    [0.03, 0.72],
    [0.18, 0.56],
    [-0.02, 0.4],
    [0.2, 0.22],
    [0.02, 0.04],
    [-0.19, 0.13],
  ],
  "4": [
    [0.09, 0.04],
    [0.09, 0.4],
    [0.09, 0.72],
    [-0.2, 0.26],
    [0.02, 0.24],
    [0.22, 0.24],
  ],
  "5": [
    [0.18, 0.7],
    [-0.12, 0.7],
    [-0.15, 0.42],
    [0.06, 0.45],
    [0.19, 0.24],
    [0.02, 0.04],
    [-0.18, 0.11],
  ],
  "6": [
    [0.12, 0.72],
    [-0.12, 0.48],
    [-0.19, 0.2],
    [0, 0.04],
    [0.18, 0.2],
    [0.03, 0.38],
    [-0.16, 0.26],
  ],
  "7": [
    [-0.2, 0.7],
    [0, 0.7],
    [0.2, 0.7],
    [0.06, 0.38],
    [-0.05, 0.04],
  ],
  "8": [
    [0, 0.4],
    [-0.16, 0.56],
    [0, 0.72],
    [0.16, 0.56],
    [0, 0.4],
    [-0.19, 0.2],
    [0, 0.04],
    [0.19, 0.2],
    [0, 0.4],
  ],
  "9": [
    [0.17, 0.52],
    [0, 0.38],
    [-0.17, 0.55],
    [0, 0.72],
    [0.18, 0.56],
    [0.14, 0.28],
    [-0.06, 0.04],
  ],
};
export function digit(value: string) {
  const curve = new CatmullRomCurve3(
    digitStrokes[value].map(([x, y]) => new Vector3(x, y, 0)),
    false,
    "centripetal",
  );
  return new TubeGeometry(curve, 48, 0.072, 12);
}
/** Slanted stripes that meet around the wax. */
export function stripes(colour: string) {
  const texture = drawing(64, 128, (pen) => {
    pen.fillStyle = "#fffaf0";
    pen.fillRect(0, 0, 64, 128);
    pen.strokeStyle = colour;
    pen.lineWidth = 15;
    for (let y = -64; y < 192; y += 32) {
      pen.beginPath();
      pen.moveTo(-8, y + 36);
      pen.lineTo(72, y - 4);
      pen.stroke();
    }
  });
  return texture;
}
