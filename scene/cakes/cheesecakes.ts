import { Color, DoubleSide, type Object3D } from "three";
import type { Kit, Recipe } from "../kit";
import type { Knife } from "../knife";
import {
  blend,
  cookie,
  crumbs,
  cube,
  diced,
  dot,
  pearl,
  raspberry,
  rod,
  rosette,
  shaving,
  strawberry,
  strawberrySkin,
} from "../pantry";
import { along, drawing, drum, uneven, type Skin } from "../shapes";
import { cakeRadius } from "../size";
import { dripping } from "./drip";

const colour = (hex: string) => new Color(hex);
const ivory = {
    on: "plaque",
    chocolate: "#f8e8cc",
    colour: "#7a2230",
  } as const,
  dark = { on: "plaque", chocolate: "#3a180f", colour: "#fff0d8" } as const;
const candy = [
  "#f2355b",
  "#ff9a1f",
  "#ffd23c",
  "#21b36b",
  "#1f8fe0",
  "#8c4fd6",
];

interface Baked {
  base: string;
  dark: string;
  light: string;
}
const graham: Baked = { base: "#a5692f", dark: "#6e3d14", light: "#d59a55" },
  cocoa: Baked = { base: "#2e1712", dark: "#150806", light: "#59362a" },
  coconut: Baked = { base: "#cf9f60", dark: "#9a6429", light: "#f4dcae" };

/** Crumbs pressed up the side of the tin, with a ragged top edge. */
function crust(kit: Kit, top: number, look: Baked) {
  const map = kit.texture(crumbs(look.base, look.dark, look.light));
  const wall = along([
    [cakeRadius - 0.03, 0],
    [cakeRadius, 0.03],
    [cakeRadius, 0.5],
    [cakeRadius, 0.97],
    [cakeRadius - 0.025, 1],
    [cakeRadius - 0.09, 0.985],
  ]);
  kit.skin(
    (angle, v) => {
      const [r, y] = wall(v);
      const ragged =
        top + 0.022 * uneven(angle * 9, 1) + 0.014 * uneven(angle * 33, 4);
      const grit =
        0.01 * uneven(angle * 26, y * 14) +
        0.006 * uneven(angle * 70, y * 40, 5);
      return [r + grit, y * ragged];
    },
    kit.matte({ map, bumpMap: map, bumpScale: 3, roughness: 0.95 }),
    { columns: 260, rows: 26 },
  );
}
/** The set filling above and inside a crust. */
function filling(from: number, top: number, radius = 1.43, round = 0.07): Skin {
  const wall = along(drum(radius, from, top, round));
  return (angle, v) => {
    const [r, y] = wall(v);
    const wave =
      0.006 * uneven(Math.sin(angle) * r * 3, Math.cos(angle) * r * 3, 2);
    return [r, y + (y > top - 0.02 ? wave : 0)];
  };
}
/** Everything inside the crust, for the knife. */
function outline(crustTop: number, top: number): Skin {
  const edge = along([
    [cakeRadius - 0.02, 0],
    [cakeRadius, 0.03],
    [cakeRadius, crustTop - 0.03],
    [cakeRadius - 0.05, crustTop],
    ...drum(1.43, crustTop, top, 0.07),
  ]);
  return (_, v) => edge(v);
}
/** Puts one piece of `ring` in every tenth of the cake, `beside` its middle. */
function perSlice(
  kit: Kit,
  i: number,
  at: Object3D,
  r: number,
  y: number,
  beside = 0,
) {
  kit.set(at, kit.round(i, 10) + beside, r, y);
}
function pipe(
  kit: Kit,
  look: {
    colour: string;
    y: number;
    r?: number;
    size?: number;
    beside?: number;
    roughness?: number;
  },
) {
  const { colour: color, y, r = 1.22, size = 1, beside = 0 } = look;
  kit.many(
    rosette(),
    kit.matte({
      color,
      vertexColors: true,
      roughness: look.roughness ?? 0.5,
    }),
    10,
    (i, at) => {
      perSlice(kit, i, at, r, y, beside);
      at.rotation.y += i * 1.9;
      at.scale.setScalar(size);
    },
  );
}
/** Spread with a palette knife: low swirls on top, soft waves on the side. */
function frosted(height: number, rough = 1): Skin {
  const wall = along(drum(cakeRadius, 0, height - 0.02, 0.1));
  return (angle, v) => {
    const [r, y] = wall(v);
    if (y < height - 0.12)
      return [
        r +
          rough *
            (0.016 * uneven(angle * 5, y * 5) +
              0.008 * uneven(angle * 16, y * 12, 3)),
        y,
      ];
    const swirl = Math.sin(r * 15 + angle * 2 + uneven(angle, r * 2) * 2);
    return [r, y + rough * 0.02 * swirl * Math.min(1, r * 2)];
  };
}
function confettiBits(knife: Knife, bottom: number, top: number, count = 26) {
  knife.bits(count, bottom + 0.02, top - 0.02, (pen, random, i) => {
    pen.fillStyle = candy[i % candy.length];
    pen.globalAlpha = 0.85;
    pen.rotate(random() * 3);
    pen.fillRect(-0.014, -0.006, 0.028, 0.012);
  });
}

const strawberries: Recipe = {
  height: 0.84,
  bake(kit) {
    const top = this.height,
      edge = 0.7;
    crust(kit, edge, graham);
    const cream = filling(edge - 0.12, top);
    kit.skin(cream, kit.matte({ color: "#fff4e2", roughness: 0.42 }), {
      columns: 90,
    });
    kit.inside(outline(edge, top), (knife) => {
      knife.layer(0, top, "cheese", "#fff3dc");
      knife.layer(top - 0.09, top, "cream", "#fffaf0");
      knife.layer(0, 0.085, "crust", graham.base, 0.016);
      knife.wall(0.075, 0, edge, "crust", graham.base);
    });
    pipe(kit, { colour: "#fffdf8", y: top - 0.02, size: 0.74, beside: -0.165 });
    const inner = 5;
    const place = (i: number, at: Object3D) => {
      if (i < 10) perSlice(kit, i, at, 1.2, top - 0.01, 0.15);
      else kit.set(at, kit.round(i - 9.5, inner), 0.36, top - 0.01);
      const { x, z } = at.position;
      at.rotation.y += i * 2.1;
      at.scale.setScalar(0.94 + 0.08 * Math.sin(i * 5));
      return kit.free(x, z, 0.14);
    };
    kit.many(
      strawberry(),
      kit.glossy({ map: kit.texture(strawberrySkin()), roughness: 0.2 }),
      10 + inner,
      (i, at) => place(i, at) && undefined,
    );
    // Glaze that ran off the berries.
    kit.many(
      pearl(),
      kit.glossy({ color: "#8d0412", roughness: 0.15 }),
      10 + inner,
      (i, at) => {
        if (!place(i, at)) return false;
        at.scale.set(8.8, 0.8, 8.8);
      },
      false,
    );
    return ivory;
  },
};
const classic: Recipe = {
  height: 0.8,
  bake(kit) {
    const top = this.height,
      edge = 0.6;
    crust(kit, edge, graham);
    const gold = [colour("#e0b45e"), colour("#d6a24a"), colour("#99591a")];
    // It rises at the rim and sinks in the middle as it cools.
    const base = filling(edge - 0.1, top, 1.45, 0.1);
    const sink = (r: number, y: number): [number, number] => [
      r,
      y > top - 0.08 ? y - 0.05 * (1 - (r / 1.45) ** 3) : y,
    ];
    kit.skin(
      (angle, v) => sink(...base(angle, v)),
      kit.matte({ vertexColors: true, roughness: 0.36 }),
      {
        columns: 120,
        rows: 34,
        paint(color, { r, x, y, z }) {
          const spots =
            uneven(x * 2.4, z * 2.4) * 0.12 + uneven(x * 9, z * 9) * 0.05;
          const rim = Math.max(0, r - 0.75) / 0.7;
          blend(
            color,
            [
              [0, gold[0]],
              [0.55, gold[1]],
              [1.05, gold[2]],
            ],
            y < top - 0.16 ? 0 : rim + spots,
          );
        },
      },
    );
    const rim = outline(edge, top);
    kit.inside(
      (angle, v) => sink(...rim(angle, v)),
      (knife) => {
        knife.layer(0, top, "cheese", "#fff0cd");
        knife.layer(top - 0.035, top, "cream", "#dba04c", 0.006);
        knife.layer(0, 0.085, "crust", graham.base, 0.016);
        knife.wall(0.075, 0, edge, "crust", graham.base);
      },
    );
    pipe(kit, { colour: "#fffdf8", y: top - 0.03, r: 1.17, size: 1.12 });
    const { random } = kit;
    kit.many(
      cube(0.016),
      kit.matte({ color: graham.base, roughness: 1 }),
      220,
      (_, at) => {
        const near = kit.round(Math.floor(random() * 10), 10);
        kit.set(
          at,
          near + (random() - 0.5) * 0.5,
          1.2 + (random() - 0.5) * 0.42,
          top + 0.004,
        );
        at.rotation.set(random() * 3, random() * 3, 0);
        at.scale.setScalar(0.5 + random());
      },
      false,
    );
    return dark;
  },
};
const redVelvet: Recipe = {
  height: 1.2,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const icing = "#fff7e6";
    const coat = frosted(top);
    kit.skin(coat, kit.matte({ color: icing, roughness: 0.52 }), {
      columns: 150,
      rows: 56,
    });
    kit.inside(coat, (knife) => {
      knife.layer(0, top, "cream", icing);
      knife.layer(0.015, 0.24, "sponge", "#83101b", 0.014);
      knife.layer(0.5, 0.75, "sponge", "#83101b", 0.014);
      knife.wall(0.075, 0, top, "cream", icing);
    });
    // Curls of white chocolate pressed into the side.
    kit.many(
      shaving(),
      kit.matte({ color: "#fff3da", roughness: 0.4, side: DoubleSide }),
      620,
      (i, at) => {
        const angle = random() * Math.PI * 2;
        const rim = i > 520;
        kit.set(
          at,
          angle,
          rim ? 1.38 + random() * 0.12 : 1.505,
          rim ? top + 0.01 : 0.03 + random() * (top - 0.1),
        );
        at.rotation.x = random() * 6;
        at.rotation.z = random() * 6;
        at.scale.setScalar(0.55 + random() * 0.65);
      },
    );
    pipe(kit, { colour: icing, y: top - 0.03, r: 1.15, size: 1.12 });
    kit.many(
      cube(0.019),
      kit.matte({ color: "#8c0f1d", roughness: 1 }),
      900,
      (i, at) => {
        if (i >= 260) {
          // Cake crumbs pressed round the foot, thinning out upwards.
          kit.set(
            at,
            random() * Math.PI * 2,
            1.515,
            0.01 + random() ** 2.6 * 0.4,
          );
          at.rotation.set(random() * 3, random() * 3, 0);
          at.scale.setScalar(0.5 + random() * 1.1);
          return;
        }
        const on = i < 120;
        const angle = on
          ? kit.round(i % 10, 10) + (random() - 0.5) * 0.2
          : random() * Math.PI * 2;
        const r = on
          ? 1.14 + (random() - 0.5) * 0.22
          : 0.72 + random() ** 2 * 0.22;
        const near = on ? 0.19 + 0.12 * (1 - Math.abs(r - 1.14) / 0.11) : 0.012;
        kit.set(at, angle, r, top + near);
        at.rotation.set(random() * 3, random() * 3, 0);
        at.scale.setScalar(0.4 + random());
      },
      false,
    );
    return dark;
  },
};
const cookies: Recipe = {
  height: 1.2,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const fudge = "#3b1a10";
    const coat = frosted(top, 1.5);
    kit.skin(
      (angle, v) => {
        const [r, y] = coat(angle, v);
        // Pulled round with a comb.
        return [y < top - 0.13 ? r + 0.014 * Math.sin(y * 62) : r, y];
      },
      kit.matte({ color: fudge, roughness: 0.34 }),
      { columns: 150, rows: 90 },
    );
    /** Broken cookies: ragged dark pieces, some still holding their cream. */
    const chunk = (
      pen: CanvasRenderingContext2D,
      next: () => number,
      i: number,
    ) => {
      pen.rotate((next() - 0.5) * 0.9);
      const wide = 0.05 + next() * 0.1,
        thick = 0.02 + next() * 0.014;
      const wafer = (y: number, long: number) => {
        pen.fillStyle = "#1b0e0b";
        pen.beginPath();
        const edge = 26;
        for (let n = 0; n <= edge; n++) {
          const turn = (n / edge) * Math.PI * 2;
          // Flat top and bottom, rough all round.
          const x = Math.sign(Math.cos(turn)) * Math.abs(Math.cos(turn)) ** 0.5;
          const up =
            Math.sign(Math.sin(turn)) * Math.abs(Math.sin(turn)) ** 0.6;
          pen.lineTo(
            x * long * (0.9 + next() * 0.16),
            y + up * thick * (0.75 + next() * 0.5),
          );
        }
        pen.fill();
      };
      if (i % 3) {
        pen.fillStyle = "#fbf4ea";
        pen.fillRect(-wide * 0.85, -thick, wide * 1.6, thick * 1.7);
        wafer(-thick * 1.7, wide);
        wafer(thick * 1.7, wide * (0.6 + next() * 0.4));
      } else wafer(0, wide * 0.7);
      pen.fillStyle = "#1b0e0b";
      for (let n = 0; n < 16; n++) {
        const size = 0.003 + next() ** 2 * 0.011;
        pen.fillRect(
          (next() - 0.5) * 0.42,
          (next() - 0.5) * 0.2,
          size,
          size * 0.8,
        );
      }
    };
    kit.inside(coat, (knife) => {
      knife.layer(0, top, "cream", fudge);
      knife.layer(0.015, 0.21, "sponge", "#30150e", 0.012);
      knife.layer(0.25, 0.66, "cheese", "#fdeabd", 0.014);
      knife.bits(7, 0.33, 0.58, chunk, 0.2);
      knife.layer(0.66, 1.08, "cream", "#cdbcb6", 0.014);
      knife.bits(9, 0.73, 1.01, chunk, 0.2);
      knife.layer(1.08, top, "cream", fudge, 0.012);
      knife.wall(0.06, 0, top, "cream", fudge);
    });
    pipe(kit, {
      colour: "#4a2417",
      y: top - 0.03,
      r: 1.16,
      size: 1.08,
      roughness: 0.36,
    });
    kit.many(
      cookie(),
      kit.matte({ vertexColors: true, roughness: 0.7 }),
      10,
      (i, at) => {
        perSlice(kit, i, at, 1.13, top + 0.16);
        at.rotation.x = -0.32;
        at.rotation.z = Math.sin(i * 3) * 0.2;
      },
    );
    kit.many(
      cube(0.05),
      kit.matte({ color: "#1c0e0b", roughness: 1 }),
      330,
      (i, at) => {
        const angle = random() * Math.PI * 2;
        if (i < 230) kit.set(at, angle, 1.51, 0.02 + random() ** 2 * 0.3);
        else kit.set(at, angle, 0.62 + random() ** 0.5 * 0.3, top + 0.01);
        at.rotation.set(random() * 3, random() * 3, 0);
        at.scale.set(0.3 + random(), 0.3 + random() * 0.7, 0.3 + random());
      },
    );
    return ivory;
  },
};
const confetti: Recipe = {
  height: 1.2,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const icing = "#fff8ea";
    const wall = along(drum(cakeRadius, 0, top - 0.03, 0.1));
    const coat: Skin = (angle, v) => {
      const [r, y] = wall(v);
      if (y < top - 0.13)
        return [r + 0.03 * uneven(angle * 24, y * 16) + 0.01, y];
      // Ridges left by a serrated spreader.
      const x = Math.sin(angle) * r;
      const ridge = Math.abs(Math.sin(x * 9 + Math.cos(angle) * r * 0.8));
      return [r, y + 0.035 * ridge * Math.min(1, (1.5 - r) * 6)];
    };
    kit.skin(coat, kit.matte({ color: icing, roughness: 0.5 }), {
      columns: 190,
      rows: 60,
    });
    kit.inside(coat, (knife) => {
      knife.layer(0, top, "cream", icing);
      knife.layer(0.01, 0.13, "sponge", "#efe0c6");
      confettiBits(knife, 0.01, 0.13);
      knife.layer(0.13, 0.31, "cream", "#ff9db6");
      knife.layer(0.31, 0.44, "cheese", "#fff0cf");
      knife.layer(0.44, 0.6, "cream", "#c9a08c");
      knife.layer(0.6, 0.77, "sponge", "#efe0c6");
      confettiBits(knife, 0.6, 0.77);
      knife.layer(0.77, 0.94, "cream", "#58cfe0");
      knife.layer(0.94, top, "cheese", "#fff3d8");
      knife.wall(0.06, 0, top, "cream", icing);
    });
    const beads = 900;
    kit.many(
      pearl(),
      kit.matte({ roughness: 0.4 }),
      beads,
      (i, at) => {
        kit.set(
          at,
          random() * Math.PI * 2,
          1.525,
          0.015 + random() ** 1.15 * (top - 0.12),
        );
        at.scale.setScalar(0.65 + random() * 0.6);
        return i % 3 ? "#fffaf0" : candy[i % candy.length];
      },
      false,
    );
    kit.many(
      rod(),
      kit.matte({ roughness: 0.4 }),
      420,
      (i, at) => {
        kit.set(
          at,
          random() * Math.PI * 2,
          1.53,
          0.015 + random() ** 1.15 * (top - 0.12),
        );
        at.rotation.z = random() * 3;
        return candy[i % candy.length];
      },
      false,
    );
    pipe(kit, { colour: "#fffdf6", y: top - 0.04, r: 1.18, size: 1.1 });
    kit.many(
      dot(),
      kit.matte({ roughness: 0.4 }),
      150,
      (i, at) => {
        const on = i < 60;
        const angle = on
          ? kit.round(i % 10, 10) + (random() - 0.5) * 0.22
          : random() * Math.PI * 2;
        const r = on
          ? 1.2 + (random() - 0.5) * 0.28
          : Math.sqrt(random()) * 0.95;
        const bump = on ? 0.32 - Math.abs(r - 1.2) * 1.2 : 0.012;
        kit.set(at, angle, r, top + bump);
        at.rotation.set(
          (random() - 0.5) * (on ? 1.6 : 0.4),
          random() * 3,
          (random() - 0.5) * (on ? 1.6 : 0.4),
        );
        return candy[i % candy.length];
      },
      false,
    );
    return dark;
  },
};
const lemon: Recipe = {
  height: 0.98,
  bake(kit) {
    const top = this.height,
      edge = 0.68;
    crust(kit, edge, graham);
    kit.skin(
      filling(edge - 0.12, 0.8),
      kit.glossy({ color: "#ffce2e", roughness: 0.3 }),
      { columns: 80 },
    );
    const white = colour("#fffaf0"),
      tan = colour("#e2a050"),
      burnt = colour("#7d3f16");
    // Piped back and forth, then browned with a torch.
    const rope = (x: number, z: number) =>
      Math.sqrt(Math.abs(Math.sin(x * 7.4 + 0.3 * Math.sin(z * 9))));
    const wall = along(drum(1.4, 0.77, top - 0.07, 0.09));
    const meringue: Skin = (angle, v) => {
      const [r, y] = wall(v);
      const x = Math.sin(angle) * r,
        z = Math.cos(angle) * r;
      const rise = Math.min(1, (y - 0.77) / 0.12);
      return [
        r + 0.045 * rope(x, z) * rise,
        y + 0.1 * rope(x, z) * rise * Math.min(1, 0.35 + (1.45 - r) * 3),
      ];
    };
    kit.skin(meringue, kit.matte({ vertexColors: true, roughness: 0.5 }), {
      columns: 220,
      rows: 64,
      paint(color, { x, z, y }) {
        const crest = rope(x, z) ** 5;
        const flame =
          crest * (0.75 + 0.5 * uneven(x * 5, z * 5)) +
          0.25 * uneven(x * 24, z * 24);
        blend(
          color,
          [
            [0.38, white],
            [0.72, tan],
            [1.12, burnt],
          ],
          y < 0.84 ? 0 : flame,
        );
      },
    });
    const cut: Skin = (angle, v) => {
      if (v < 0.5) return outline(edge, 0.8)(angle, v);
      return meringue(angle, (v - 0.5) * 2);
    };
    kit.inside(cut, (knife) => {
      knife.layer(0, top, "cream", "#fffaf0");
      knife.layer(0, 0.8, "cream", "#ffcf3a");
      knife.layer(0, 0.7, "cheese", "#fff4c4");
      knife.ripple(0.15, 0.62, "#ffd23a", 11);
      knife.layer(0, 0.085, "crust", graham.base, 0.016);
      knife.wall(0.075, 0, edge, "crust", graham.base);
    });
    // Kisses round the rim, browned at the tip.
    const kiss = rosette();
    const spot = kiss.getAttribute("position"),
      paint = kiss.getAttribute("color");
    const color = new Color();
    for (let i = 0; i < spot.count; i++) {
      const height = spot.getY(i) + uneven(i * 0.2, 1) * 0.02;
      blend(
        color,
        [
          [0.2, white],
          [0.29, tan],
          [0.4, burnt],
        ],
        height,
      );
      paint.setXYZ(
        i,
        color.r * paint.getX(i),
        color.g * paint.getY(i),
        color.b * paint.getZ(i),
      );
    }
    kit.many(
      kiss,
      kit.matte({ vertexColors: true, roughness: 0.5 }),
      10,
      (i, at) => {
        perSlice(kit, i, at, 1.18, top - 0.06);
        at.rotation.y += i * 1.9;
        at.scale.setScalar(1.05);
      },
    );
    return dark;
  },
};
const caramel: Recipe = {
  height: 0.88,
  bake(kit) {
    const top = this.height,
      edge = 0.72,
      { random } = kit;
    crust(kit, edge, graham);
    kit.skin(
      filling(edge - 0.12, top - 0.02),
      kit.matte({ color: "#f3d3a0", roughness: 0.5 }),
      { columns: 80 },
    );
    const sauce = kit.glossy({
      // Strong orange washes out to pink in daylight, so sauces start darker.
      color: "#8a4a08",
      roughness: 0.4,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.3,
    });
    kit.skin(
      dripping({
        top: top - 0.02,
        radius: 1.47,
        runs: 24,
        long: 0.3,
        clearFront: false,
        seed: 97,
      }),
      sauce,
      { columns: 280, rows: 22 },
    );
    kit.skin(
      (angle, v) => {
        const r = 1.03 * (1 - v) + 0.001;
        // Slow ripples where it folded over itself.
        const fold = Math.sin(r * 19 + uneven(angle * 1.2, r * 2) * 3);
        return [r, top + 0.014 + 0.013 * fold * Math.min(1, v * 6)];
      },
      sauce,
      { columns: 100, rows: 40, cast: false },
    );
    kit.inside(outline(edge, top), (knife) => {
      knife.layer(0, top, "cheese", "#fdebc8");
      knife.ripple(0.2, 0.66, "#b8640f", 12);
      knife.layer(top - 0.07, top, "cream", "#a24d0c", 0.008);
      knife.layer(0.085, 0.13, "cream", "#8f430d", 0.012);
      knife.layer(0, 0.09, "crust", graham.base, 0.016);
      knife.wall(0.075, 0, edge, "crust", graham.base);
    });
    pipe(kit, { colour: "#fff8ea", y: top, r: 1.16, size: 1.1 });
    kit.many(
      pearl(),
      kit.glossy({ color: "#94520c", roughness: 0.3, envMapIntensity: 0.4 }),
      70,
      (i, at) => {
        const angle = kit.round(i % 10, 10) + (random() - 0.5) * 0.2;
        const r = 1.17 + (random() - 0.5) * 0.24;
        kit.set(at, angle, r, top + 0.36 - Math.abs(r - 1.17) * 1.3);
        at.scale.setScalar(1 + random() * 0.8);
      },
    );
    // Flakes of sea salt.
    kit.many(
      cube(0.028),
      kit.matte({ color: "#ffffff", roughness: 0.15 }),
      170,
      (_, at) => {
        kit.set(
          at,
          random() * Math.PI * 2,
          Math.sqrt(random()) * 1.4,
          top + 0.035,
        );
        at.rotation.set(random() * 3, random() * 3, 0);
        at.scale.set(0.4 + random() * 0.8, 0.3, 0.4 + random() * 0.8);
      },
      false,
    );
    return ivory;
  },
};
const whiteRaspberry: Recipe = {
  height: 0.98,
  bake(kit) {
    const top = this.height,
      edge = 0.72,
      { random } = kit;
    crust(kit, edge, cocoa);
    const golden = [colour("#f5d694"), colour("#fffaf1")];
    kit.skin(
      filling(edge - 0.12, top),
      kit.matte({ vertexColors: true, roughness: 0.48 }),
      {
        columns: 100,
        rows: 26,
        paint: (color, { y }) =>
          blend(
            color,
            [
              [0.76, golden[0]],
              [0.82, golden[1]],
            ],
            y,
          ),
      },
    );
    kit.inside(outline(edge, top), (knife) => {
      knife.layer(0, top, "cream", "#fffaf1");
      knife.layer(0, 0.78, "cheese", "#fff3df", 0.014);
      knife.ripple(0.16, 0.7, "#a30d35", 24);
      knife.layer(0, 0.085, "crust", cocoa.base, 0.016);
      knife.wall(0.075, 0, edge, "crust", cocoa.base);
    });
    kit.many(
      shaving(),
      kit.matte({ color: "#fff1d3", roughness: 0.4, side: DoubleSide }),
      330,
      (_, at) => {
        const angle = random() * Math.PI * 2;
        const r = Math.sqrt(random()) * 1.32;
        kit.set(at, angle, r, top + 0.02 + random() * 0.03);
        at.rotation.set(random() * 6, random() * 6, random() * 6);
        at.scale.setScalar(0.7 + random() * 0.8);
        return kit.free(at.position.x, at.position.z, 0) && undefined;
      },
    );
    pipe(kit, { colour: "#fffdf8", y: top - 0.02, size: 0.74, beside: -0.165 });
    kit.many(
      raspberry(),
      kit.glossy({ color: "#970a2b", roughness: 0.5, clearcoat: 0.4 }),
      30 + 5,
      (i, at) => {
        if (i < 30) {
          // Three to a slice, in a little heap.
          const third = i % 3;
          perSlice(
            kit,
            Math.floor(i / 3),
            at,
            third === 2 ? 1.05 : 1.27,
            top,
            third === 1 ? 0.235 : third === 2 ? 0.14 : 0.075,
          );
        } else kit.set(at, kit.round(i - 29.5, 5), 0.3, top);
        at.rotation.set(random() * 0.5, random() * 6, random() * 0.5);
        at.scale.setScalar(0.92 + random() * 0.15);
        return kit.free(at.position.x, at.position.z, 0.08) && undefined;
      },
    );
    return dark;
  },
};
const tuxedo: Recipe = {
  height: 1.14,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const ganache = "#2b120b";
    const wall = along(drum(cakeRadius, 0, top, 0.05));
    const shell: Skin = (angle, v) => {
      const [r, y] = wall(v);
      return [r + 0.006 * uneven(angle * 6, y * 5), y];
    };
    kit.skin(
      (angle, v) => shell(angle, v * 0.75),
      kit.glossy({ color: ganache, roughness: 0.4, clearcoat: 0.6 }),
      { columns: 120, rows: 30 },
    );
    // White chocolate pulled through dark with the tip of a knife.
    const web = kit.texture(
      drawing(1024, 1024, (pen) => {
        pen.fillStyle = ganache;
        pen.fillRect(0, 0, 1024, 1024);
        pen.strokeStyle = "#fff1dc";
        pen.lineCap = "round";
        for (let ring = 1; ring <= 7; ring++) {
          pen.lineWidth = 5 + (ring % 3) * 2.5;
          pen.beginPath();
          for (let i = 0; i <= 720; i++) {
            const angle = (i / 720) * Math.PI * 2;
            const pull =
              Math.abs((((angle * 10) / (Math.PI * 2) + 0.25) % 1) - 0.5) * 2;
            const flip = Math.floor((angle * 20) / (Math.PI * 2) + 0.5) % 2;
            const r = ring * 66 + (flip ? 1 : -1) * (1 - pull) ** 1.6 * 34;
            const x = 512 + Math.sin(angle) * r,
              y = 512 + Math.cos(angle) * r;
            if (i) pen.lineTo(x, y);
            else pen.moveTo(x, y);
          }
          pen.stroke();
        }
      }),
    );
    web.repeat.set(1 / 3, 1 / 3);
    web.offset.set(0.5, 0.5);
    kit.skin(
      (_, v) => [1.46 * (1 - v) + 0.001, top + 0.002],
      kit.glossy({ map: web, roughness: 0.3 }),
      { columns: 60, rows: 6, flat: true, cast: false },
    );
    kit.inside(shell, (knife) => {
      knife.layer(0, top, "cream", ganache);
      knife.layer(0.012, 0.34, "sponge", "#33160e", 0.012);
      knife.layer(0.34, 0.64, "cream", "#8d5335", 0.012);
      knife.layer(0.64, 1.07, "cheese", "#fbeedb", 0.014);
      knife.bits(90, 0.67, 1.04, (pen, next) => {
        pen.rotate(next() * 3);
        pen.fillStyle = "#3a1c12";
        pen.fillRect(
          -0.02,
          -0.007,
          0.015 + next() * 0.035,
          0.01 + next() * 0.014,
        );
      });
      knife.layer(1.07, top, "cream", ganache, 0.006);
      knife.wall(0.045, 0, top, "cream", ganache);
    });
    pipe(kit, { colour: "#fffaf0", y: top - 0.01, r: 1.18, size: 1.12 });
    // A square of chocolate leaning on every rosette.
    kit.many(
      cube(0.24),
      kit.glossy({ color: "#3a1a10", roughness: 0.3 }),
      10,
      (i, at) => {
        perSlice(kit, i, at, 1.12, top + 0.39);
        at.scale.set(1, 1, 0.13);
        at.rotation.x = -0.42;
        at.rotation.z = Math.PI / 4 + Math.sin(i * 7) * 0.12;
      },
    );
    kit.many(
      shaving(),
      kit.matte({ color: "#4a2415", roughness: 0.4, side: DoubleSide }),
      260,
      (_, at) => {
        kit.set(
          at,
          random() * Math.PI * 2,
          1.505,
          0.02 + random() ** 2.4 * 0.36,
        );
        at.rotation.x = random() * 6;
        at.rotation.z = random() * 6;
        at.scale.setScalar(0.5 + random() * 0.6);
      },
    );
    return ivory;
  },
};
const mango: Recipe = {
  height: 0.94,
  bake(kit) {
    const top = this.height,
      edge = 0.3,
      { random } = kit;
    crust(kit, edge, coconut);
    const side = filling(edge - 0.1, top - 0.04, 1.47, 0.03);
    const pale = colour("#fff2cf"),
      deep = colour("#ffd36b");
    kit.skin(side, kit.matte({ vertexColors: true, roughness: 0.5 }), {
      columns: 100,
      rows: 30,
      paint: (color, { angle, y }) =>
        blend(
          color,
          [
            [0.5, pale],
            [0.62, deep],
          ],
          y + 0.012 * uneven(angle * 8, 2),
        ),
    });
    kit.skin(
      (angle, v) => {
        const wall = along(drum(1.485, top - 0.09, top, 0.05))(v);
        return [wall[0] + 0.004 * uneven(angle * 7, 3), wall[1]];
      },
      kit.glossy({
        color: "#b27400",
        roughness: 0.4,
        clearcoatRoughness: 0.03,
        envMapIntensity: 0.3,
      }),
      { columns: 120, rows: 24 },
    );
    const edgeLine = along([
      [cakeRadius - 0.02, 0],
      [cakeRadius, 0.03],
      [cakeRadius, edge],
      ...drum(1.485, edge + 0.01, top, 0.05),
    ]);
    kit.inside(
      (_, v) => edgeLine(v),
      (knife) => {
        knife.layer(0, top, "cream", "#ff9f12");
        knife.layer(0, 0.86, "cream", "#ffcf5e", 0.01);
        knife.layer(0, 0.58, "cheese", "#fff5dc", 0.016);
        knife.ripple(0.2, 0.52, "#ffae1c", 12);
        knife.layer(0, 0.1, "crust", coconut.base, 0.016);
        knife.wall(0.06, 0, edge, "crust", coconut.base);
      },
    );
    pipe(kit, { colour: "#fffdf8", y: top - 0.01, size: 0.76, beside: -0.165 });
    const heap = 40;
    kit.many(
      diced(0.14),
      kit.glossy({
        roughness: 0.3,
        clearcoat: 0.7,
        // Ripe mango glows a little, as light passes through it.
        emissive: "#ff9a00",
        emissiveIntensity: 0.07,
        envMapIntensity: 0.3,
      }),
      heap,
      (i, at) => {
        const n = i % 4;
        perSlice(
          kit,
          Math.floor(i / 4),
          at,
          [1.29, 1.13, 1.19, 1.21][n],
          top + (n === 3 ? 0.17 : 0.06),
          [0.09, 0.13, 0.225, 0.15][n],
        );
        at.rotation.set(random() * 0.3, random() * 3, random() * 0.3);
        at.scale.setScalar(0.85 + random() * 0.3);
        return i % 3 ? "#b87a00" : "#c48a06";
      },
    );
    // Toasted coconut along the bottom.
    kit.many(
      shaving(),
      kit.matte({ roughness: 0.8, side: DoubleSide }),
      420,
      (i, at) => {
        kit.set(at, random() * Math.PI * 2, 1.5, 0.02 + random() ** 1.6 * 0.34);
        at.rotation.x = random() * 6;
        at.rotation.z = random() * 6;
        at.scale.set(0.35, 0.5 + random() * 0.6, 0.35);
        return i % 4 ? "#fff3da" : "#d79a4e";
      },
    );
    return dark;
  },
};

export const cheesecakes = {
  strawberries,
  confetti,
  "red-velvet": redVelvet,
  cookies,
  lemon,
  caramel,
  raspberry: whiteRaspberry,
  tuxedo,
  mango,
  classic,
} satisfies Record<string, Recipe>;
