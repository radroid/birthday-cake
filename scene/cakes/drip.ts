import { CapsuleGeometry, Color, SphereGeometry } from "three";
import {
  cherryStem,
  raspberry,
  rosette,
  strawberry,
  strawberrySkin,
} from "../pantry";
import { along, dice, drum, type Skin } from "../shapes";
import { cakeHeight as height, cakeRadius } from "../size";
import type { Recipe } from "../kit";

/** Icing that ran over the edge and set. Shorter at the front, for a name. */
export function dripping(options: {
  top: number;
  radius?: number;
  runs?: number;
  long?: number;
  clearFront?: boolean;
  seed?: number;
}): Skin {
  const {
    top,
    radius = cakeRadius,
    runs = 21,
    long = 0.42,
    clearFront = true,
    seed = 41,
  } = options;
  const random = dice(seed);
  const drops = Array.from({ length: runs }, (_, i) => {
    const at = (i + random() * 0.5) / runs;
    const front = clearFront && Math.min(at, 1 - at) < 0.15;
    return {
      at,
      wide: (0.34 + random() * 0.19) / runs,
      long: front ? 0.04 + random() * 0.12 : long * (0.38 + random()),
    };
  });
  const length = (angle: number) => {
    const u = (((angle / (Math.PI * 2)) % 1) + 1) % 1;
    let far = 0;
    for (const drop of drops) {
      const off = Math.abs(((u - drop.at + 1.5) % 1) - 0.5) / drop.wide;
      const body = off < 1 ? Math.pow(1 - off * off, 0.62) * drop.long : 0;
      far = Math.max(far, body + 0.05 * Math.exp(-(off * off) / 2.2));
    }
    return far;
  };
  return (angle, v) => {
    if (v > 0.8) return [radius - 0.14 - ((v - 0.8) / 0.2) * 0.34, top + 0.035];
    if (v > 0.55) {
      const bend = ((0.8 - v) / 0.25) * (Math.PI / 2);
      return [
        radius - 0.14 + 0.19 * Math.sin(bend),
        top - 0.155 + 0.19 * Math.cos(bend),
      ];
    }
    const far = length(angle) + 0.05;
    const down = (0.55 - v) / 0.55;
    const bead = Math.min(0.045, far * 0.09);
    const round = down > 0.78 ? Math.sqrt(1 - ((down - 0.78) / 0.22) ** 2) : 1;
    return [
      radius - 0.02 + (0.07 + bead * Math.max(0, down - 0.35)) * round,
      top - 0.155 - down * far,
    ];
  };
}

interface Look {
  frosting: string[];
  sponge: string;
  filling: string;
  drip: string;
  cream: string;
  fruit: "cherry" | "strawberry" | "gumball" | "raspberry";
  writing: string;
  edge: string;
  sprinkles: string[];
}
function dripCake(look: Look): Recipe {
  return {
    height,
    bake(kit) {
      const { random } = kit;
      const wall = along(drum(cakeRadius, 0, height, 0.12));
      const side: Skin = (angle, v) => {
        const [r, y] = wall(v);
        const comb = y < height - 0.12 ? 1 : 0;
        return [
          r + comb * (0.011 * Math.sin(y * 47) + 0.006 * Math.sin(angle * 9)),
          y,
        ];
      };
      const bands = look.frosting.map((colour) => new Color(colour));
      kit.skin(side, kit.matte({ vertexColors: true, roughness: 0.62 }), {
        columns: 80,
        rows: 40,
        paint(color, { y }) {
          const level = Math.min(0.999, y / height) * bands.length;
          const band = Math.floor(level);
          const next = bands[Math.min(bands.length - 1, band + 1)];
          color.lerpColors(
            bands[band],
            next,
            Math.max(0, (level - band - 0.72) / 0.28),
          );
        },
      });
      kit.skin(
        dripping({ top: height }),
        kit.matte({ color: look.drip, roughness: 0.16 }),
        { columns: 270, rows: 22 },
      );
      kit.skin(
        (_, v) => [1.12 * (1 - v) + 0.001, height + 0.036],
        kit.matte({ color: look.drip, roughness: 0.6, envMapIntensity: 0.25 }),
        { columns: 60, rows: 2, cast: false },
      );
      // The icing on top is part of the slice as well.
      const whole: Skin = (angle, v) => {
        const [r, y] = side(angle, v);
        return [r, y + 0.036 * Math.max(0, (y - height + 0.12) / 0.12)];
      };
      kit.inside(whole, (knife) => {
        const tiers = look.frosting.length > 1 ? look.frosting : undefined;
        knife.layer(0, height, "cream", look.filling);
        const tall = tiers ? 1.12 / tiers.length : 0.28;
        for (let i = 0; i < (tiers?.length ?? 4); i++)
          knife.layer(
            i * tall + (tiers ? 0.014 : 0.03),
            (i + 1) * tall - (tiers ? 0.014 : 0.03),
            "sponge",
            tiers?.[i] ?? look.sponge,
          );
        knife.wall(0.06, 0, height, "cream", look.frosting[0]);
        knife.layer(height - 0.035, height, "cream", look.drip, 0.004);
      });

      const cream = kit.matte({
        color: look.cream,
        vertexColors: true,
        roughness: 0.5,
      });
      kit.many(rosette(), cream, 10, (i, at) => {
        kit.set(at, kit.round(i, 10), 1.22, height + 0.02);
        at.rotation.y *= 3;
        at.scale.setScalar(1);
      });
      kit.many(rosette(22, 14), cream, 30, (i, at) => {
        kit.set(at, kit.round(i, 30), 1.5, 0.06);
        at.rotation.x = 1.1;
        at.scale.set(0.62, 0.5, 0.62);
      });
      const onCream = (i: number, at: Parameters<typeof kit.set>[0]) => {
        kit.set(at, kit.round(i, 10), 1.22, height + 0.33);
        at.rotation.set(
          random() * 0.5 - 0.25,
          random() * 6,
          random() * 0.5 - 0.25,
        );
      };
      if (look.fruit === "strawberry")
        kit.many(
          strawberry(),
          kit.glossy({ map: kit.texture(strawberrySkin()) }),
          10,
          (i, at) => {
            onCream(i, at);
            at.position.y -= 0.02;
          },
        );
      else if (look.fruit === "raspberry")
        kit.many(raspberry(), kit.glossy({ color: "#c4123a" }), 10, onCream);
      else {
        const cherry = look.fruit === "cherry";
        const spots: [number, number, number][] = [];
        kit.many(
          new SphereGeometry(0.135, 24, 18),
          kit.glossy({ color: cherry ? "#b80a26" : "#ffffff", roughness: 0.2 }),
          10,
          (i, at) => {
            onCream(i, at);
            at.position.y += 0.07;
            spots.push([at.rotation.x, at.rotation.y, at.rotation.z]);
            return cherry
              ? undefined
              : look.sprinkles[i % look.sprinkles.length];
          },
        );
        if (cherry)
          kit.many(
            cherryStem(),
            kit.matte({ color: "#6d7a2c" }),
            10,
            (i, at) => {
              onCream(i, at);
              at.position.y += 0.07;
              at.rotation.set(...spots[i]);
            },
          );
      }

      const pressed = 190;
      kit.many(
        new CapsuleGeometry(0.017, 0.062, 2, 5),
        kit.matte({ roughness: 0.35 }),
        pressed + 90,
        (i, at) => {
          const angle = random() * Math.PI * 2;
          if (i < pressed) {
            const up = 0.16 + random() ** 2.2 * 0.34;
            const front = Math.abs(
              ((angle + Math.PI) % (Math.PI * 2)) - Math.PI,
            );
            // Keep the writing clear.
            kit.set(
              at,
              angle,
              1.515,
              front < 0.95 ? 0.14 + (up - 0.16) * 0.25 : up,
            );
            at.rotation.z = random() * Math.PI;
          } else {
            kit.set(at, angle, Math.sqrt(random()) * 1.0, height + 0.05);
            at.rotation.set(Math.PI / 2, 0, random() * Math.PI);
          }
          return look.sprinkles[i % look.sprinkles.length];
        },
        false,
      );
      return { on: "side", colour: look.writing, edge: look.edge, at: 0.52 };
    },
  };
}
export const dripCakes = {
  chocolate: dripCake({
    frosting: ["#7d3f26"],
    sponge: "#4a2014",
    filling: "#9a5a3a",
    drip: "#2b0f0b",
    cream: "#ffe6c9",
    fruit: "cherry",
    writing: "#fff0da",
    edge: "#4a1c10",
    sprinkles: ["#fff0da", "#ff7f94", "#ffc94d"],
  }),
  vanilla: dripCake({
    frosting: ["#ffe9bd"],
    sponge: "#f3cf86",
    filling: "#fff6e0",
    drip: "#b9570f",
    cream: "#fffaf0",
    fruit: "strawberry",
    writing: "#c2183f",
    edge: "#fff8e8",
    sprinkles: ["#ff6d84", "#ffb52e", "#43b7a8"],
  }),
  strawberry: dripCake({
    frosting: ["#ff93ab"],
    sponge: "#ffc2c9",
    filling: "#fff4ee",
    drip: "#fff1e6",
    cream: "#ffd9df",
    fruit: "raspberry",
    writing: "#fffaf4",
    edge: "#c21f51",
    sprinkles: ["#fffaf4", "#e3264f", "#ffc94d"],
  }),
  rainbow: dripCake({
    frosting: [
      "#a98bf0",
      "#6fc6f2",
      "#7fe0b0",
      "#ffe07a",
      "#ffab7a",
      "#ff8fb0",
    ],
    sponge: "#ffffff",
    filling: "#fffaf6",
    drip: "#fffaf6",
    cream: "#fffaf6",
    fruit: "gumball",
    writing: "#ffffff",
    edge: "#5a1f7d",
    sprinkles: ["#ff5f7f", "#ffb52e", "#43c7a8", "#5aa7f0", "#9a6bea"],
  }),
} satisfies Record<string, Recipe>;
