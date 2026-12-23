import {
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  Vector3,
  type MeshPhysicalMaterial,
} from "three";
import type { Style } from "../lib/flavours";
import { sliceHalf, sliceMiddle } from "../lib/slice";
import type { Candle } from "../lib/wind";
import { recipes } from "./cakes";
import { candleColours, digit, stripes } from "./candles";
import { Kit, type Writing } from "./kit";
import { drawing, fit, lathe, painted } from "./shapes";
import { cakeHeight, candleHeight, standRadius } from "./size";

export interface CakeLook {
  flavour: Style;
  candles: Candle[];
  digits?: string;
}
export interface CakeModel {
  /** The cake on its stand, without the slice. */
  group: Group;
  /** Sits exactly in its gap when it is placed like `group`. */
  slice: Group;
  /** The direction the slice points in, and how far above the stand it sits. */
  middle: number;
  lift: number;
  /** Where each flame sits, in the cake's own space. */
  wicks: Vector3[];
  /** Whether a candle leaves with the slice. */
  leaves: boolean[];
  /** Shows the insides once the slice moves. */
  part(apart: boolean): void;
  /** Puts a name on the front. */
  write(text: string, family: string): void;
  dispose(): void;
}

/** The foot always stands on the table, and the neck is as long as it needs. */
function stand(lift: number) {
  return painted([
    [
      lathe(
        [
          [0.001, -0.62],
          [0.95, -0.62],
          [0.98, -0.56],
          [0.55, -0.48],
          [0.26, -0.36],
          [0.23, lift - 0.2],
          [0.5, lift - 0.1],
          [standRadius - 0.23, lift - 0.07],
          [standRadius - 0.04, lift + 0.02],
          [standRadius, lift + 0.06],
          [standRadius - 0.04, lift + 0.07],
          [standRadius - 0.18, lift],
          [0.001, lift],
        ],
        72,
      ),
      "#bfeadd",
    ],
    [
      lathe(
        [
          [standRadius - 0.025, lift + 0.045],
          [standRadius + 0.015, lift + 0.06],
          [standRadius + 0.01, lift + 0.085],
          [standRadius - 0.03, lift + 0.085],
          [standRadius - 0.04, lift + 0.06],
        ],
        72,
      ),
      "#f5b93f",
    ],
  ]);
}
/** A little tablet of chocolate, leaning on the front. */
function plaque() {
  const wide = 0.82,
    tall = 0.27,
    round = 0.09;
  const shape = new Shape();
  shape.moveTo(-wide + round, -tall);
  shape.lineTo(wide - round, -tall);
  shape.absarc(wide - round, -tall + round, round, -Math.PI / 2, 0, false);
  shape.lineTo(wide, tall - round);
  shape.absarc(wide - round, tall - round, round, 0, Math.PI / 2, false);
  shape.lineTo(-wide + round, tall);
  shape.absarc(-wide + round, tall - round, round, Math.PI / 2, Math.PI, false);
  shape.lineTo(-wide, -tall + round);
  shape.absarc(
    -wide + round,
    -tall + round,
    round,
    Math.PI,
    Math.PI * 1.5,
    false,
  );
  return new ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelSize: 0.022,
    bevelThickness: 0.022,
    bevelSegments: 4,
    curveSegments: 8,
  });
}

export function bakeCake(look: CakeLook): CakeModel {
  const recipe = recipes[look.flavour];
  const lift = cakeHeight - recipe.height;
  const middle = sliceMiddle(look.candles);
  const kit = new Kit(recipe.height, look.candles, middle);
  const writing: Writing = recipe.bake(kit);
  kit.part(false);

  const letters = kit.matte({
    transparent: true,
    // Pale icing stays readable by candlelight.
    emissive: "#ffffff",
    emissiveIntensity: 0.42,
    roughness: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  if (writing.on === "side") {
    const wide = 1.72;
    const icing = kit.add(
      new CylinderGeometry(1.527, 1.527, 0.66, 40, 1, true, -wide / 2, wide),
      letters,
      false,
    );
    icing.position.y = writing.at;
  } else {
    const tablet: MeshPhysicalMaterial = kit.glossy({
      color: writing.chocolate,
      roughness: 0.32,
      clearcoat: 0.6,
    });
    const card = new Group();
    kit.add(plaque(), tablet, true, card);
    const text = kit.add(new PlaneGeometry(1.6, 0.5), letters, false, card);
    text.position.z = 0.062;
    card.position.set(0, 0.3, 1.63);
    card.rotation.x = -0.2;
    kit.body.add(card);
  }

  const group = new Group(),
    slice = new Group();
  kit.body.position.y = kit.slice.position.y = lift;
  group.add(kit.body);
  slice.add(kit.slice);
  const plate = kit.add(
    stand(lift),
    kit.matte({ vertexColors: true, roughness: 0.22 }),
    true,
    group,
  );
  plate.name = "plate";

  const wicks: Vector3[] = [];
  const leaves = look.candles.map(({ x, z }) => {
    const off = Math.atan2(x, z) - middle;
    return (
      Math.hypot(x, z) > 0.1 &&
      Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < sliceHalf
    );
  });
  const wick = kit.matte({ color: "#3a1a1f", roughness: 1 });
  const wickShape = new CylinderGeometry(0.011, 0.011, 0.1, 6);
  const top = cakeHeight + 0.03;
  // Candles go a little way into the cake, however uneven the top is.
  const deep = 0.12;
  const wax = new CylinderGeometry(0.052, 0.056, candleHeight + deep, 18);
  const striped = [...candleColours, "#f0a818"].map(
    (colour) =>
      new MeshStandardMaterial({
        map: kit.keep(stripes(colour)),
        roughness: 0.42,
      }),
  );
  look.candles.forEach(({ x, z, centre }, i) => {
    const on = leaves[i] ? slice : group;
    const value = look.digits?.[i];
    if (value) {
      const number = kit.add(
        digit(value),
        kit.matte({ color: candleColours[i % 3], roughness: 0.32 }),
        true,
        on,
      );
      number.position.set(x, top, z);
      const peak =
        value === "4" ? 0.09 : value === "1" ? 0.05 : value === "6" ? 0.12 : 0;
      wicks.push(new Vector3(x + peak, top + 0.86, z));
    } else {
      const candle = kit.add(wax, striped[centre ? 3 : i % 3], true, on);
      candle.position.set(x, top + (candleHeight - deep) / 2, z);
      wicks.push(new Vector3(x, top + candleHeight + 0.07, z));
    }
    const thread = kit.add(wickShape, wick, false, on);
    thread.position.copy(wicks[i]);
    thread.position.y -= 0.03;
    on.children.at(-1)!.name = on.children.at(-2)!.name = "candle";
  });

  return {
    group,
    slice,
    middle,
    lift,
    wicks,
    leaves,
    part: (apart) => kit.part(apart),
    write(text, family) {
      letters.map?.dispose();
      letters.map = drawing(1024, writing.on === "side" ? 260 : 320, (pen) => {
        const tall = pen.canvas.height;
        const { size, lines } = fit(pen, text, family, 900, tall * 0.72);
        const type = Math.min(size, 190);
        pen.font = `${type}px ${family}`;
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.lineJoin = "round";
        if (writing.on === "plaque") {
          // A fine piped border, on browsers that can draw one.
          pen.strokeStyle = writing.colour;
          pen.lineWidth = 5;
          pen.beginPath();
          pen.roundRect?.(12, 12, 1000, tall - 24, 34);
          pen.stroke();
        }
        lines.forEach((line, i) => {
          const y = tall * 0.515 + (i - (lines.length - 1) / 2) * type * 1.08;
          if (writing.on === "side") {
            pen.strokeStyle = writing.edge;
            pen.lineWidth = 16;
            pen.strokeText(line, 512, y + 5);
          }
          pen.strokeStyle = pen.fillStyle = writing.colour;
          pen.lineWidth = 5;
          pen.strokeText(line, 512, y);
          pen.fillText(line, 512, y);
        });
      });
      letters.emissiveMap = letters.map;
      letters.needsUpdate = true;
    },
    dispose() {
      letters.map?.dispose();
      striped.forEach((material) => material.dispose());
      kit.dispose();
      group.removeFromParent();
      slice.removeFromParent();
    },
  };
}
