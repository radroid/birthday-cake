import { cakeRadius } from "./size";
import { dice, drawing } from "./shapes";

type Crumb = "sponge" | "cheese" | "cream" | "crust";
const scale = 512;

/**
 * Paints what the knife shows, from the middle of the cake (x = 0) to its edge.
 * Distances are the cake's own, with y = 0 on the plate.
 */
export function cutFace(height: number, draw: (knife: Knife) => void) {
  const texture = drawing(cakeRadius * scale, height * scale, (pen) => {
    const knife = new Knife(pen, height);
    draw(knife);
    knife.finish();
  });
  return texture;
}
/** Fine speckle, so no filling is ever one flat colour. */
function grain(pen: CanvasRenderingContext2D, random: () => number) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const dots = tile.getContext("2d");
  if (!dots) return null;
  for (let i = 0; i < 9000; i++) {
    dots.fillStyle = i % 2 ? "#000" : "#fff";
    dots.globalAlpha = random() * 0.5;
    const size = random() < 0.1 ? 2.4 : 1.2;
    dots.fillRect(random() * 128, random() * 128, size, size);
  }
  return pen.createPattern(tile, "repeat");
}
export class Knife {
  private random = dice(29);
  private readonly grain: CanvasPattern | null;
  constructor(
    private pen: CanvasRenderingContext2D,
    private height: number,
  ) {
    this.grain = grain(pen, this.random);
  }
  private y(at: number) {
    return (this.height - at) * scale;
  }
  /** Fills a hand-cut looking block with one kind of crumb. */
  private block(
    left: number,
    right: number,
    bottom: number,
    top: number,
    crumb: Crumb,
    colour: string,
    wobble: number,
  ) {
    const { pen, random } = this;
    const x0 = left * scale,
      x1 = right * scale,
      y0 = this.y(top),
      y1 = this.y(bottom),
      by = wobble * scale;
    pen.save();
    pen.beginPath();
    pen.moveTo(x0, y1 + by);
    const phase = random() * 9;
    // The top layer runs past the edge, whatever shape the cake's top has.
    const up = top >= this.height ? scale : 0;
    for (let x = x0; x <= x1 + 12; x += 12)
      pen.lineTo(
        x,
        y0 -
          up +
          Math.sin(x * 0.021 + phase) * by * 0.7 +
          Math.sin(x * 0.067 + phase * 2) * by * 0.35,
      );
    pen.lineTo(x1, y1 + by);
    pen.closePath();
    pen.fillStyle = colour;
    pen.fill();
    pen.clip();
    const wide = x1 - x0,
      tall = y1 - y0;
    const scatter = (
      count: number,
      paint: string,
      small: number,
      big: number,
      flat: number,
    ) => {
      pen.fillStyle = paint;
      for (let i = 0; i < count; i++) {
        const size = small + random() ** 3 * (big - small);
        pen.beginPath();
        pen.ellipse(
          x0 + random() * wide,
          y0 + random() * tall,
          size,
          size * flat,
          (random() - 0.5) * 0.7,
          0,
          7,
        );
        pen.fill();
      }
    };
    const area = (wide * tall) / 1000;
    // Cloudy patches: a filling is never perfectly even.
    for (let i = 0; i < 4 + area / 9; i++) {
      const x = x0 + random() * wide,
        y = y0 + random() * tall,
        r = 30 + random() * 90;
      const cloud = pen.createRadialGradient(x, y, 0, x, y, r);
      const tone = i % 2 ? "255,250,235" : "90,40,10";
      const strength =
        crumb === "sponge" || crumb === "crust" ? 0.05 : i % 2 ? 0.14 : 0.07;
      cloud.addColorStop(0, `rgba(${tone},${strength})`);
      cloud.addColorStop(1, `rgba(${tone},0)`);
      pen.fillStyle = cloud;
      pen.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (crumb === "sponge") {
      // Holes left by air, each with a lit lower lip.
      for (let i = 0; i < area * 7; i++) {
        const x = x0 + random() * wide,
          y = y0 + random() * tall,
          size = 0.9 + random() ** 4 * 8;
        const flat = 0.35 + random() * 0.4,
          tilt = (random() - 0.5) * 0.9;
        pen.fillStyle = "rgba(255,226,205,.24)";
        pen.beginPath();
        pen.ellipse(x, y + size * 0.5, size, size * flat, tilt, 0, 7);
        pen.fill();
        pen.fillStyle = `rgba(18,3,0,${0.28 + random() * 0.4})`;
        pen.beginPath();
        pen.ellipse(x, y, size, size * flat, tilt, 0, 7);
        pen.fill();
      }
      scatter(area * 5, "rgba(255,236,220,.16)", 0.8, 5, 0.6);
    } else if (crumb === "crust") {
      scatter(area * 14, "rgba(60,25,5,.34)", 0.8, 7, 0.8);
      scatter(area * 12, "rgba(255,220,160,.34)", 0.8, 6, 0.8);
      scatter(area * 4, "rgba(40,14,2,.55)", 0.6, 3.4, 0.8);
    } else {
      // The blade drags soft fillings along in faint strokes.
      for (let i = 0; i < area / 2; i++) {
        pen.fillStyle =
          i % 2 ? "rgba(255,255,255,.07)" : "rgba(120,70,20,.018)";
        const long = 30 + random() * 130;
        pen.fillRect(
          x0 + random() * wide - 40,
          y0 + random() * tall,
          long,
          1 + random() * 4,
        );
      }
      scatter(
        area * (crumb === "cheese" ? 2.4 : 0.9),
        "rgba(110,60,10,.26)",
        0.5,
        3,
        0.7,
      );
    }
    if (this.grain) {
      pen.globalCompositeOperation = "soft-light";
      pen.globalAlpha = crumb === "sponge" || crumb === "crust" ? 0.75 : 0.35;
      pen.fillStyle = this.grain;
      pen.fillRect(x0, y0 - by - up, wide, tall + by * 2 + up);
      pen.globalCompositeOperation = "source-over";
      pen.globalAlpha = 1;
    }
    // A little shade where one layer meets the next.
    const shade = pen.createLinearGradient(0, y0, 0, y0 + 12);
    shade.addColorStop(0, "rgba(40,10,0,.22)");
    shade.addColorStop(1, "rgba(40,10,0,0)");
    pen.fillStyle = shade;
    pen.fillRect(x0, y0 - by, wide, 12 + by);
    pen.restore();
  }
  layer(
    bottom: number,
    top: number,
    crumb: Crumb,
    colour: string,
    wobble = 0.01,
  ) {
    this.block(0, cakeRadius, bottom, top, crumb, colour, wobble);
  }
  /** Something standing against the outside, such as a crust or frosting. */
  wall(
    thick: number,
    bottom: number,
    top: number,
    crumb: Crumb,
    colour: string,
  ) {
    this.block(
      cakeRadius - thick,
      cakeRadius,
      bottom,
      top,
      crumb,
      colour,
      0.004,
    );
  }
  /** Draws things stirred into a layer. Sizes are in the cake's own units. */
  bits(
    count: number,
    bottom: number,
    top: number,
    draw: (
      pen: CanvasRenderingContext2D,
      random: () => number,
      i: number,
    ) => void,
    edge = 0.08,
  ) {
    const { pen, random } = this;
    for (let i = 0; i < count; i++) {
      pen.save();
      pen.translate(
        ((i + random()) / count) * (cakeRadius - edge) * scale,
        this.y(bottom + random() * (top - bottom)),
      );
      pen.scale(scale, scale);
      draw(pen, random, i);
      pen.restore();
    }
  }
  /** Sauce marbled through a filling: ribbons that swell, thin out and bleed. */
  ripple(bottom: number, top: number, colour: string, count: number) {
    this.bits(count, bottom, top, (pen, random) => {
      const long = 0.07 + random() * 0.17,
        fat = 0.008 + random() * 0.026,
        curl = (random() - 0.5) * 0.17,
        bend = (random() - 0.5) * 0.09,
        phase = random() * 6;
      pen.rotate((random() - 0.5) * 0.5);
      pen.shadowColor = pen.fillStyle = colour;
      pen.shadowBlur = 9;
      pen.globalAlpha = 0.62 + random() * 0.3;
      const steps = 30;
      const edge = (t: number, side: number): [number, number] => {
        const middle =
          curl * Math.sin(t * Math.PI) +
          bend * Math.sin(t * Math.PI * 2.4 + phase);
        const swell =
          Math.sin(t * Math.PI) ** 0.8 *
          (0.62 + 0.38 * Math.sin(t * 11 + phase));
        return [(t - 0.5) * 2 * long, middle + side * fat * swell];
      };
      pen.beginPath();
      for (let i = 0; i <= steps; i++) pen.lineTo(...edge(i / steps, -1));
      for (let i = steps; i >= 0; i--) pen.lineTo(...edge(i / steps, 1));
      pen.fill();
      // A few drops that came loose.
      for (let i = 0; i < 4; i++) {
        pen.beginPath();
        pen.ellipse(
          (random() - 0.5) * long * 2.4,
          (random() - 0.5) * 0.12,
          0.004 + random() * 0.012,
          0.003 + random() * 0.006,
          0,
          0,
          7,
        );
        pen.fill();
      }
    });
  }
  /** Softer light low down and against the outside, as in a real slice. */
  finish() {
    const { pen } = this;
    const { width, height } = pen.canvas;
    const low = pen.createLinearGradient(0, height * 0.35, 0, height);
    low.addColorStop(0, "rgba(70,25,5,0)");
    low.addColorStop(1, "rgba(70,25,5,.15)");
    pen.fillStyle = low;
    pen.fillRect(0, 0, width, height);
    const out = pen.createLinearGradient(width * 0.86, 0, width, 0);
    out.addColorStop(0, "rgba(70,25,5,0)");
    out.addColorStop(1, "rgba(70,25,5,.12)");
    pen.fillStyle = out;
    pen.fillRect(0, 0, width, height);
  }
}
