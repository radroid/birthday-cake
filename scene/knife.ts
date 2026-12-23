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
    draw(new Knife(pen, height));
  });
  return texture;
}
export class Knife {
  private random = dice(29);
  constructor(
    private pen: CanvasRenderingContext2D,
    private height: number,
  ) {}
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
    for (let x = x0; x <= x1 + 12; x += 12)
      pen.lineTo(
        x,
        y0 +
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
    if (crumb === "sponge") {
      scatter(area * 9, "rgba(20,4,0,.2)", 0.8, 7, 0.5);
      scatter(area * 8, "rgba(255,240,225,.13)", 0.8, 5, 0.6);
      scatter(area * 3, "rgba(15,2,0,.42)", 0.6, 3.4, 0.6);
    } else if (crumb === "crust") {
      scatter(area * 14, "rgba(60,25,5,.3)", 0.8, 5, 0.8);
      scatter(area * 12, "rgba(255,220,160,.3)", 0.8, 4.5, 0.8);
      scatter(area * 3, "rgba(40,14,2,.5)", 0.6, 3, 0.8);
    } else {
      // The blade drags soft fillings along in faint strokes.
      for (let i = 0; i < area / 3; i++) {
        pen.fillStyle =
          i % 2 ? "rgba(255,255,255,.1)" : "rgba(120,70,20,.045)";
        const long = 40 + random() * 160;
        pen.fillRect(
          x0 + random() * wide - 40,
          y0 + random() * tall,
          long,
          1 + random() * 5,
        );
      }
      scatter(
        area * (crumb === "cheese" ? 1.6 : 0.7),
        "rgba(110,60,10,.2)",
        0.5,
        2.6,
        0.7,
      );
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
  /** Ripples of sauce through a filling. */
  ripple(bottom: number, top: number, colour: string, count: number) {
    this.bits(count, bottom, top, (pen, random) => {
      pen.rotate((random() - 0.5) * 0.9);
      pen.fillStyle = colour;
      pen.globalAlpha = 0.5 + random() * 0.45;
      const long = 0.09 + random() * 0.16,
        fat = 0.012 + random() * 0.03;
      pen.beginPath();
      pen.moveTo(-long, 0);
      pen.bezierCurveTo(-long / 2, -fat * 3, 0, fat * 2, long, -fat);
      pen.bezierCurveTo(long / 2, fat * 4, -long / 3, fat, -long, 0);
      pen.fill();
    });
  }
}
