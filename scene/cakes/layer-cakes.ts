import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  IcosahedronGeometry,
  RepeatWrapping,
  TorusGeometry,
  Vector3,
  type Material,
} from "three";
import { sliceHalf } from "../../lib/slice";
import type { Kit, Recipe } from "../kit";
import type { Knife } from "../knife";
import {
  coconut,
  crumbs,
  cube,
  dollop,
  pipedCarrot,
  pipedLeaf,
  scroll,
  shaving,
  shell,
  sliver,
  strawberryHalf,
  strawberryHalfSkin,
} from "../pantry";
import { along, drawing, drum, uneven, type Skin } from "../shapes";
import { cakeRadius } from "../size";

const ivory = { on: "plaque", chocolate: "#f8e8cc", colour: "#7a2230" } as const,
  dark = { on: "plaque", chocolate: "#3a180f", colour: "#fff0d8" } as const;
/** `kit.inside` follows its outline this finely, so these skins meet it. */
const cutSteps = 48;
const pick = <T>(from: T[], i: number) => from[i % from.length];

/** How far inside the slice a spot is. Below zero it is outside. */
function inSlice(kit: Kit, { x, z }: { x: number; z: number }) {
  const off = Math.atan2(x, z) - kit.middle;
  return (
    Math.hypot(x, z) *
    Math.sin(sliceHalf - Math.abs(Math.atan2(Math.sin(off), Math.cos(off))))
  );
}
/** Whether something this wide on the slice would hang over its cut side. */
function overhangs(kit: Kit, at: { x: number; z: number }, radius: number) {
  const inside = inSlice(kit, at);
  return inside > 0 && inside < radius;
}

/** Coarse crumb: holes, and bits that catch the light. */
function crumb(
  knife: Knife,
  bottom: number,
  top: number,
  colours: string[],
  count = 420,
  edge = 0.06,
) {
  knife.bits(
    count,
    bottom + 0.012,
    top - 0.012,
    (pen, random, i) => {
      pen.rotate(random() * 3);
      pen.globalAlpha = 0.25 + random() * 0.5;
      pen.fillStyle = pick(colours, i);
      const size = 0.004 + random() ** 3 * 0.02;
      pen.beginPath();
      pen.ellipse(0, 0, size, size * (0.4 + random() * 0.5), 0, 0, 7);
      pen.fill();
    },
    edge,
  );
}
/** Crumbs the knife dragged over the line between two layers. */
function ragged(knife: Knife, y: number, colour: string, edge = 0.06) {
  knife.bits(
    90,
    y - 0.01,
    y + 0.008,
    (pen, random) => {
      pen.rotate((random() - 0.5) * 0.8);
      pen.fillStyle = colour;
      const size = 0.008 + random() ** 2 * 0.026;
      pen.beginPath();
      pen.ellipse(0, 0, size, size * 0.45, 0, 0, 7);
      pen.fill();
    },
    edge,
  );
}
/** A bead of something piped along `path`, in links the knife can part. */
function bead(kit: Kit, path: Vector3[], radius: number, material: Material) {
  const up = new Vector3(0, 1, 0),
    along = new Vector3();
  kit.many(
    new CylinderGeometry(radius, radius, 1, 10),
    material,
    path.length - 1,
    (i, at) => {
      along.subVectors(path[i + 1], path[i]);
      at.position.addVectors(path[i], path[i + 1]).multiplyScalar(0.5);
      at.scale.y = along.length() * 1.3;
      at.quaternion.setFromUnitVectors(up, along.normalize());
    },
  );
}

const shortcake: Recipe = {
  height: 1.14,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const cream = "#fffbe9",
      cake = "#f2dfa6";
    const wall = along(drum(1.46, 0, top, 0.09));
    const coat: Skin = (angle, v) => {
      const [r, y] = wall(v);
      return y < top - 0.1
        ? [r + 0.012 * uneven(angle * 9, y * 8), y]
        : [r, y + 0.012 * uneven(Math.sin(angle) * r * 5, Math.cos(angle) * r * 5)];
    };
    kit.skin(coat, kit.matte({ color: cream, roughness: 0.55 }), {
      rows: cutSteps,
    });
    kit.inside(coat, (knife) => {
      const sponges = [
        [0.015, 0.27],
        [0.42, 0.65],
        [0.8, 1.0],
      ];
      knife.layer(0, top, "cream", cream);
      for (const [bottom, up] of sponges) {
        knife.layer(bottom, up, "cheese", cake, 0.012);
        crumb(knife, bottom, up, ["#d9b878", "#fff6dc", "#c99f5c"], 260, 0.3);
        // Browned where it touched the tin.
        knife.wall(0.31, bottom, up, "sponge", "#c98a44");
        knife.wall(0.275, bottom - 0.02, up + 0.03, "cream", cream);
      }
      // Chopped berries folded into the cream, most of them in the middle.
      for (const bottom of [0.27, 0.65])
        for (const [count, edge] of [
          [46, 0.45],
          [30, 0.95],
        ])
          knife.bits(
            count,
            bottom + 0.02,
            bottom + 0.135,
            (pen, next, i) => {
              pen.rotate((next() - 0.5) * 2);
              pen.fillStyle = pick(
                ["#c4183a", "#f2a0a6", "#a80f2c", "#d93450", "#f9cfca"],
                i,
              );
              pen.globalAlpha = 0.75 + next() * 0.25;
              const wide = 0.014 + next() ** 2 * 0.05;
              pen.beginPath();
              for (let n = 0; n < 7; n++) {
                const turn = (n / 7) * Math.PI * 2,
                  far = wide * (0.55 + next() * 0.6);
                pen.lineTo(Math.cos(turn) * far, Math.sin(turn) * far * 0.6);
              }
              pen.fill();
            },
            edge,
          );
    });
    const white = kit.matte({ roughness: 0.45, side: DoubleSide });
    kit.many(shaving(), white, 1900, (i, at) => {
      const rim = i > 1680;
      kit.set(
        at,
        random() * Math.PI * 2,
        rim ? 1.38 + random() * 0.09 : 1.47,
        rim ? top - 0.01 : 0.02 + random() * (top - 0.07),
      );
      at.rotation.x = random() * 6;
      at.rotation.z = random() * 6;
      at.scale.setScalar(0.65 + random() * 0.8);
      return pick(["#fffbe6", "#fff6cf", "#fffdf0"], i);
    });
    kit.many(
      dollop({ wide: 0.46, tall: 0.24, ridges: 14, twist: 1.5, full: 2.2 }),
      kit.matte({ color: cream, roughness: 0.5 }),
      10,
      (i, at) => {
        kit.set(at, kit.round(i, 10) - 0.157, 1.2, top - 0.02);
        at.rotation.y += i * 1.9;
      },
    );
    kit.many(
      strawberryHalf(),
      kit.glossy({
        map: kit.texture(strawberryHalfSkin()),
        roughness: 0.3,
        side: DoubleSide,
      }),
      10,
      (i, at) => {
        kit.set(at, kit.round(i, 10) + 0.157, 1.17, top - 0.03);
        at.rotation.x = -0.28 + 0.14 * Math.sin(i * 5);
        at.rotation.z = 0.2 * Math.sin(i * 3);
        at.scale.setScalar(1.32 + 0.12 * Math.sin(i * 7));
      },
    );
    // A heap of big curls, lower towards its edge.
    const heap = (rolls: number, radius: number, long: number, count: number) =>
      kit.many(scroll(rolls, radius, long), white, count, (i, at) => {
        // The slice gets its share of the tight rolls, laid along it.
        const own = rolls > 1 && i < 3;
        const angle = own ? kit.middle : random() * Math.PI * 2;
        const r = own ? 0.52 + i * 0.2 : 0.06 + Math.sqrt(random()) * 0.8;
        const level = random();
        kit.set(at, angle, r, top + 0.07 + level * 0.3 * (1.1 - r));
        at.rotation.set(
          Math.PI / 2 + (random() - 0.5) * (own ? 0.2 : 0.7),
          own ? angle : random() * 6,
          random() * 6,
        );
        at.scale.setScalar(0.75 + random() * 0.4);
        if (!kit.free(at.position.x, at.position.z, long * 0.36)) return false;
        if (!own && overhangs(kit, at.position, long * 0.62)) return false;
        return pick(["#fffadc", "#fff5c8", "#fffdf0"], i);
      });
    heap(1.35, 0.1, 0.5, 62);
    heap(0.4, 0.2, 0.36, 60);
    return dark;
  },
};

const truffle: Recipe = {
  height: 1.16,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const glaze = "#25130b";
    const wall = along(drum(1.46, 0, top, 0.05));
    const shell: Skin = (angle, v) => {
      const [r, y] = wall(v);
      return [r + 0.008 * uneven(angle * 7, y * 6), y];
    };
    kit.skin(
      (angle, v) => shell(angle, v * 0.75),
      kit.glossy({ color: glaze, roughness: 0.45, clearcoat: 0.4 }),
      { rows: 24 },
    );
    // White lines, combed one way and then the other with a skewer.
    const feathers = kit.texture(
      drawing(1024, 1024, (pen) => {
        pen.fillStyle = glaze;
        pen.fillRect(0, 0, 1024, 1024);
        pen.strokeStyle = "#fbeed6";
        pen.lineWidth = 12;
        pen.lineJoin = "round";
        const column = 86,
          row = 58;
        for (let y = -row; y < 1024 + row; y += row) {
          pen.beginPath();
          for (let x = 0; x <= 1024; x += 4) {
            const at = x / column,
              near = Math.round(at),
              pull = (1 - 2 * Math.abs(at - near)) ** 1.7;
            pen.lineTo(x, y + (near % 2 ? 1 : -1) * pull * 34);
          }
          pen.stroke();
        }
      }),
    );
    feathers.repeat.set(1 / 3, 1 / 3);
    feathers.offset.set(0.5, 0.5);
    kit.skin(
      (_, v) => [1.43 * (1 - v) + 0.001, top + 0.002],
      kit.matte({ map: feathers, roughness: 0.5, envMapIntensity: 0.35 }),
      { columns: 60, rows: 6, flat: true, cast: false },
    );
    kit.inside(shell, (knife) => {
      knife.layer(0, top, "cream", glaze);
      knife.layer(0.66, top - 0.045, "cream", "#8b6347", 0.006);
      crumb(knife, 0.68, top - 0.06, ["#6d4a33", "#a58063"], 150);
      knife.layer(0.38, 0.68, "cream", "#fbf3d6", 0.02);
      knife.layer(0.012, 0.4, "sponge", "#1f110a", 0.016);
      crumb(knife, 0.012, 0.4, ["#080302", "#47301f", "#080302"], 1000);
      ragged(knife, 0.4, "#1f110a");
      knife.wall(0.05, 0, top, "cream", glaze);
    });
    kit.many(
      scroll(1.3, 0.034, 0.14),
      kit.matte({ roughness: 0.45, side: DoubleSide }),
      1300,
      (i, at) => {
        const rim = i > 1080;
        kit.set(
          at,
          random() * Math.PI * 2,
          rim ? 1.36 + random() * 0.1 : 1.475,
          rim ? top + 0.015 : 0.03 + random() ** 0.85 * (top - 0.05),
        );
        at.rotation.x = rim ? 1.3 + random() * 0.5 : (random() - 0.5) * 1.2;
        at.rotation.z = random() * 6;
        at.scale.setScalar(0.7 + random() * 0.5);
        if (overhangs(kit, at.position, 0.03)) return false;
        return pick(["#fffae0", "#f9eec8", "#fffdf0"], i);
      },
    );
    return ivory;
  },
};

/** A round layer with soft edges: how far out it reaches, and its outline. */
interface Puck {
  radius: number;
  from: number;
  to: number;
  low: number;
  high: number;
  /** How uneven its edge is, and how closely spaced the bumps are. */
  rough: number;
  grain: number;
}
const wobble = ({ rough, grain, from }: Puck, angle: number, y: number) =>
  rough * uneven(angle * grain, y * grain * 0.7, from * 9);
function reach(puck: Puck, y: number) {
  const { radius, from, to, low, high } = puck;
  if (y < from || y > to) return 0;
  const dip = Math.max(0, from + low - y) / low,
    rise = Math.max(0, y - to + high) / high;
  return (
    radius -
    low * (1 - Math.sqrt(1 - Math.min(1, dip) ** 2)) -
    high * (1 - Math.sqrt(1 - Math.min(1, rise) ** 2))
  );
}
function edgeOf(puck: Puck): Skin {
  const { from, to } = puck;
  const points: [number, number][] = [[1.1, from]];
  for (let i = 0; i <= 18; i++) {
    const y = from + ((to - from) * (1 - Math.cos((i / 18) * Math.PI))) / 2;
    points.push([reach(puck, y), y]);
  }
  points.push([1.1, to]);
  const line = along(points);
  return (angle, v) => {
    const [r, y] = line(v);
    return [r + wobble(puck, angle, y), y];
  };
}
const caramelCrunch: Recipe = {
  height: 1.18,
  bake(kit) {
    const top = this.height;
    const caramel = "#a96d35",
      cream = "#fff8e0",
      biscuit = "#cbab84";
    const disc = { low: 0.1, high: 0.1, rough: 0.035, grain: 7 },
      soft = { low: 0.1, high: 0.1, rough: 0.03, grain: 3 },
      sauce = { low: 0.035, high: 0.045, rough: 0.07, grain: 3 };
    const layers: (Puck & { is: "disc" | "soft" | "sauce" })[] = [
      { is: "disc", radius: 1.47, from: 0, to: 0.24, ...disc },
      { is: "sauce", radius: 1.42, from: 0.2, to: 0.29, ...sauce },
      { is: "soft", radius: 1.42, from: 0.26, to: 0.5, ...soft },
      { is: "disc", radius: 1.48, from: 0.46, to: 0.71, ...disc },
      { is: "sauce", radius: 1.47, from: 0.68, to: 0.8, ...sauce },
    ];
    const pores = kit.texture(
      drawing(512, 512, (pen) => {
        pen.fillStyle = biscuit;
        pen.fillRect(0, 0, 512, 512);
        const { random } = kit;
        for (let i = 0; i < 2600; i++) {
          pen.globalAlpha = 0.2 + random() * 0.5;
          pen.fillStyle = pick(["#e6c8a2", "#a87c52", "#5f3a20"], i);
          const size = 0.8 + random() ** 5 * 6;
          pen.beginPath();
          pen.ellipse(
            random() * 512,
            random() * 512,
            size * 1.3,
            size,
            random() * 3,
            0,
            7,
          );
          pen.fill();
        }
      }),
    );
    pores.wrapS = pores.wrapT = RepeatWrapping;
    const looks = {
      disc: kit.matte({
        map: pores,
        bumpMap: pores,
        bumpScale: 3,
        roughness: 0.9,
      }),
      soft: kit.matte({ color: cream, roughness: 0.5 }),
      sauce: kit.glossy({ color: caramel, roughness: 0.3, clearcoat: 0.7 }),
    };
    for (const layer of layers)
      kit.skin(edgeOf(layer), looks[layer.is], { columns: 150, rows: 16 });

    const lid: Puck = {
      radius: 1.41,
      from: 0.77,
      to: top,
      low: 0.16,
      high: 0.24,
      rough: 0.03,
      grain: 2.5,
    };
    const shoulder = top - lid.high;
    const over: [number, number][] = [];
    for (let i = 0; i <= 10; i++) {
      const y = shoulder + lid.high * Math.sin((i / 10) * (Math.PI / 2));
      over.push([reach(lid, y), y]);
    }
    over.push([0.002, top]);
    const dome = along(over);
    const under = along([
      [1.1, lid.from],
      ...Array.from({ length: 9 }, (_, i): [number, number] => {
        const y = lid.from + ((shoulder - lid.from) * i) / 8;
        return [reach(lid, y), y];
      }),
    ]);
    kit.skin(
      (angle, v) => {
        const [r, y] = v < 0.4 ? under(v / 0.4) : dome((v - 0.4) / 0.6);
        return [r + wobble(lid, angle, y) * Math.min(1, r), y];
      },
      looks.soft,
      { columns: 150, rows: 48 },
    );
    kit.inside(
      (angle, v) => {
        if (v > 0.66) {
          const [r, y] = dome((v - 0.66) / 0.34);
          return [r + wobble(lid, angle, y) * Math.min(1, r), y];
        }
        const y = (v / 0.66) * shoulder;
        return [
          Math.max(
            ...[...layers, lid].map(
              (layer) => reach(layer, y) + wobble(layer, angle, y),
            ),
          ),
          y,
        ];
      },
      (knife) => {
        knife.layer(0, top, "cream", cream);
        crumb(knife, 0.02, top, ["#ecdfc0", "#ffffff", "#e4d3ae"], 900, 0);
        for (const y of [0, 0.47]) {
          knife.layer(y + 0.2, y + 0.275, "cream", caramel, 0.014);
          knife.layer(y, y + 0.23, "sponge", "#a98a63", 0.018);
          crumb(knife, y, y + 0.23, ["#6e4d30", "#d3b78f", "#4d331d"], 700, 0);
          ragged(knife, y + 0.23, "#a98a63", 0);
        }
      },
    );

    // Caramel zigzagged over the top, hanging down the side where it turns.
    const down = [
      ...over.toReversed(),
      [1.44, 0.8],
      [1.53, 0.7],
      [1.53, 0.4],
    ] as [number, number][];
    const surface = along(down);
    let long = 0;
    down.forEach(([r, y], i) => {
      if (i) long += Math.hypot(r - down[i - 1][0], y - down[i - 1][1]);
    });
    const turns: Vector3[] = [];
    const passes = 9;
    for (let i = 0; i < passes; i++) {
      const x = -1.27 + (i / (passes - 1)) * 2.54;
      const side = i % 2 ? 1 : -1;
      const half = Math.sqrt(1.42 ** 2 - x * x);
      const hang = (n: number) => half + 0.1 + 0.17 * (1 + Math.sin(n * 2.4));
      turns.push(
        new Vector3(x, 0, -side * hang(i)),
        new Vector3(x + 0.03, 0, -side * half * 0.5),
        new Vector3(x - 0.02, 0, side * half * 0.5),
        new Vector3(x, 0, side * hang(i + 1)),
      );
    }
    const path = new CatmullRomCurve3(turns, false, "catmullrom", 0.35)
      .getSpacedPoints(560)
      .map(({ x, z }) => {
        const far = Math.hypot(x, z),
          [r, y] = surface(Math.min(1, far / long));
        return new Vector3((x / far) * (r + 0.004), y + 0.004, (z / far) * (r + 0.004));
      });
    bead(kit, path, 0.048, looks.sauce);
    return dark;
  },
};

const carrot: Recipe = {
  height: 1.14,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const icing = "#fff7d9";
    const wall = along(drum(1.46, 0, top, 0.07));
    const coat: Skin = (angle, v) => {
      const [r, y] = wall(v);
      return y < top - 0.08
        ? [r + 0.014 * uneven(angle * 14, y * 12), y]
        : [r, y + 0.005 * uneven(r * 4, angle * 3)];
    };
    kit.skin(coat, kit.matte({ color: icing, roughness: 0.5 }), {
      rows: cutSteps,
    });
    const strands = kit.texture(coconut());
    kit.skin(
      (angle, v) => [
        1.478 + 0.02 * uneven(angle * 24, v * 18),
        0.004 + v * (top - 0.09 + 0.02 * uneven(angle * 20, 1)),
      ],
      kit.matte({ map: strands, bumpMap: strands, bumpScale: 4, roughness: 0.9 }),
      { columns: 180, rows: 14 },
    );
    kit.inside(coat, (knife) => {
      const cake = "#66401f";
      knife.layer(0, top, "cream", icing);
      for (const y of [0.012, 0.37, 0.73]) {
        knife.layer(y, y + 0.29, "sponge", cake, 0.014);
        crumb(knife, y, y + 0.29, ["#38200c", "#97693a", "#4a2c13"], 620);
        knife.bits(30, y + 0.03, y + 0.27, (pen, next, i) => {
          pen.rotate((next() - 0.5) * 2.4);
          const wide = 0.012 + next() * 0.026;
          // Carrot, walnut and raisin.
          pen.fillStyle = pick(["#e08a2c", "#cfa873", "#d97f24", "#1f0f07"], i);
          pen.beginPath();
          for (let n = 0; n < 6; n++) {
            const turn = (n / 6) * Math.PI * 2,
              far = wide * (0.7 + next() * 0.5);
            pen.lineTo(
              Math.cos(turn) * far,
              Math.sin(turn) * far * (i % 2 ? 0.65 : 0.22),
            );
          }
          pen.fill();
        });
        ragged(knife, y + 0.29, cake);
      }
      knife.wall(0.045, 0, top, "cream", icing);
    });
    // Toasted coconut all the way up.
    kit.many(
      shaving(),
      kit.matte({ roughness: 0.8, side: DoubleSide }),
      1500,
      (i, at) => {
        kit.set(at, random() * Math.PI * 2, 1.49, 0.02 + random() * (top - 0.06));
        at.rotation.x = random() * 6;
        at.rotation.z = random() * 6;
        at.scale.set(0.42, 0.7 + random() * 0.9, 0.42);
        return pick(["#f0cd8e", "#dba75c", "#f9e6b8", "#c18a45", "#e8bf7c"], i);
      },
    );
    kit.many(
      shell(),
      kit.matte({ color: "#fffae3", roughness: 0.5 }),
      30,
      (i, at) => {
        kit.set(at, kit.round(i, 30), 1.34, top - 0.02);
        at.scale.set(1.05, 1.25, 1.2);
      },
    );
    // Caramel trailed round the border by a hand that never quite repeats.
    const ring = Array.from({ length: 401 }, (_, i) => {
      const angle = (i / 400) * Math.PI * 2;
      const x = Math.sin(angle),
        z = Math.cos(angle);
      const r = 1.33 + 0.09 * uneven(x * 6, z * 6) + 0.035 * uneven(x * 15, z * 15);
      const over = 1 - Math.min(1, Math.abs(r - 1.34) / 0.16) ** 2;
      return new Vector3(x * r, top + 0.03 + 0.1 * over, z * r);
    });
    bead(kit, ring, 0.017, kit.glossy({ color: "#9c5a20", roughness: 0.25 }));
    // Each carrot is as long as the candles allow.
    const lay = (i: number) => {
      const angle = kit.round(i, 10);
      const tip = [0.66, 0.8, 0.96].find((r) =>
        kit.free(Math.sin(angle) * r, Math.cos(angle) * r, 0.04),
      );
      return { angle, tip: tip ?? 0.96 };
    };
    kit.many(
      pipedCarrot(),
      kit.matte({ color: "#f6a52a", roughness: 0.5 }),
      10,
      (i, at) => {
        const { angle, tip } = lay(i);
        const long = 1.18 - tip;
        kit.set(at, angle, tip + long / 2, top - 0.01);
        at.rotation.y += 0.12 * Math.sin(i * 4);
        at.scale.set(1.35, 1.3, long / 0.36);
      },
    );
    kit.many(
      pipedLeaf(),
      kit.matte({ color: "#8fbf86", roughness: 0.5 }),
      20,
      (i, at) => {
        const side = i % 2 ? 1 : -1;
        kit.set(at, kit.round(Math.floor(i / 2), 10) + side * 0.03, 1.17, top + 0.03);
        at.rotation.y += side * 0.9;
        at.scale.setScalar(1.25);
      },
    );
    return dark;
  },
};

const nuttyChocolate: Recipe = {
  height: 1.08,
  bake(kit) {
    const top = this.height,
      { random } = kit;
    const ganache = "#25130b";
    const wall = along(drum(1.47, 0, top, 0.05));
    const coat: Skin = (angle, v) => {
      const [r, y] = wall(v);
      return [r + (y < top - 0.06 ? 0.016 * uneven(angle * 30, y * 20) : 0), y];
    };
    const sand = kit.texture(crumbs("#a9884f", "#4a2e17", "#d6bd82"));
    const bare = new Color("#3a2214"),
      plain = new Color("#ffffff");
    kit.skin(
      (angle, v) => coat(angle, v * 0.44),
      kit.matte({
        map: sand,
        bumpMap: sand,
        bumpScale: 3,
        vertexColors: true,
        roughness: 0.95,
      }),
      {
        columns: 200,
        rows: 26,
        paint: (color, { angle, y }) =>
          color.lerpColors(
            plain,
            bare,
            Math.min(
              1,
              Math.max(
                0,
                (y - top + 0.12) * 9 +
                  1.1 * uneven(angle * 16, y * 14) +
                  0.5 * uneven(angle * 40, y * 40),
              ),
            ),
          ),
      },
    );
    kit.skin(
      (angle, v) => coat(angle, 0.4 + v * 0.6),
      kit.matte({ color: ganache, roughness: 0.4, envMapIntensity: 0.5 }),
      { rows: 20 },
    );
    kit.inside(coat, (knife) => {
      const mousse = "#5f3a22",
        fudge = "#1d0f09";
      knife.layer(0, top, "cream", ganache);
      knife.layer(0.68, 0.99, "cream", mousse, 0.014);
      crumb(knife, 0.68, 0.99, ["#3f2413", "#7d5233", "#3f2413"], 520);
      knife.layer(0.57, 0.7, "sponge", fudge, 0.018);
      crumb(knife, 0.57, 0.7, ["#080302", "#3d271a"], 260);
      ragged(knife, 0.7, fudge);
      knife.layer(0.4, 0.59, "cream", mousse, 0.014);
      crumb(knife, 0.4, 0.59, ["#3f2413", "#7d5233", "#3f2413"], 320);
      knife.layer(0.012, 0.42, "sponge", "#a4835a", 0.012);
      crumb(knife, 0.012, 0.42, ["#6d4b2b", "#d3b78a", "#4e331a"], 1000);
      ragged(knife, 0.42, "#a4835a");
      knife.wall(0.04, 0, top, "cream", ganache);
    });
    kit.many(
      cube(0.026),
      kit.matte({ roughness: 1 }),
      1500,
      (i, at) => {
        kit.set(
          at,
          random() * Math.PI * 2,
          1.475,
          0.01 + random() ** 1.25 * (top - 0.07),
        );
        at.rotation.set(random() * 3, random() * 3, 0);
        at.scale.setScalar(0.4 + random());
        return pick(["#cdb072", "#a98a4e", "#e0cb92", "#6f5029"], i);
      },
      false,
    );
    kit.many(
      dollop({ wide: 0.56, tall: 0.31, ridges: 9, twist: 0.8, full: 1 }),
      kit.matte({ color: "#40251a", roughness: 0.4 }),
      20,
      (i, at) => {
        kit.set(at, kit.round(i + 0.5, 20), 1.25, top - 0.02);
        at.rotation.y += Math.sin(i * 4) * 0.4;
        at.rotation.z = Math.sin(i * 5) * 0.1;
        at.scale.y = 0.92 + 0.12 * Math.sin(i * 7);
      },
    );
    // Mixed nuts, heaped in the middle.
    const heap = (at: Parameters<Kit["set"]>[0], size: number) => {
      const r = Math.sqrt(random()) * 1.02;
      kit.set(
        at,
        random() * Math.PI * 2,
        r,
        top + 0.025 + random() * 0.09 * (1 - r * 0.7),
      );
      at.scale.setScalar(0.75 + random() * 0.5);
      return (
        kit.free(at.position.x, at.position.z, size * 0.6) &&
        !overhangs(kit, at.position, size * 0.4)
      );
    };
    kit.many(
      new IcosahedronGeometry(0.062, 0),
      kit.matte({ roughness: 0.6 }),
      330,
      (i, at) => {
        if (!heap(at, 0.05)) return false;
        at.rotation.set(random() * 3, random() * 3, 0);
        at.scale.multiply(new Vector3(1, 0.65, 0.8 + random() * 0.5));
        return pick(["#99622f", "#d9b26c", "#6d411f", "#cba05a", "#b07c42"], i);
      },
    );
    kit.many(sliver(), kit.matte({ roughness: 0.5 }), 330, (i, at) => {
      if (!heap(at, 0.09)) return false;
      at.rotation.set(Math.PI / 2 + (random() - 0.5) * 0.9, random() * 6, 0);
      at.scale.multiply(new Vector3(1.15, 1.15, 0.7));
      return pick(["#fbeec2", "#f2dca2", "#fff6d8"], i);
    });
    kit.many(
      new TorusGeometry(0.05, 0.024, 7, 9, Math.PI * 1.1),
      kit.matte({ color: "#e6c37c", roughness: 0.45 }),
      50,
      (_, at) => {
        if (!heap(at, 0.075)) return false;
        at.rotation.set(Math.PI / 2 + (random() - 0.5), random() * 6, random() * 6);
      },
    );
    return ivory;
  },
};

export const layerCakes = {
  shortcake,
  truffle,
  "caramel-crunch": caramelCrunch,
  carrot,
  "nutty-chocolate": nuttyChocolate,
} satisfies Record<string, Recipe>;
