import {
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  RepeatWrapping,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import type { Style } from "../lib/cake-encoding";
import type { Candle } from "../lib/wind";
import { around, dice, drawing, fit, lathe, painted } from "./shapes";

export const cakeHeight = 1.2,
  cakeRadius = 1.5,
  candleHeight = 0.66;

interface Recipe {
  frosting: string[];
  drip: string;
  cream: string;
  fruit: "cherry" | "strawberry" | "gumball";
  writing: string;
  edge: string;
  sprinkles: string[];
}
const recipes: Record<Style, Recipe> = {
  chocolate: {
    frosting: ["#7d3f26"],
    drip: "#2b0f0b",
    cream: "#ffe6c9",
    fruit: "cherry",
    writing: "#fff0da",
    edge: "#4a1c10",
    sprinkles: ["#fff0da", "#ff7f94", "#ffc94d"],
  },
  vanilla: {
    frosting: ["#ffe9bd"],
    drip: "#b9570f",
    cream: "#fffaf0",
    fruit: "strawberry",
    writing: "#c2183f",
    edge: "#fff8e8",
    sprinkles: ["#ff6d84", "#ffb52e", "#43b7a8"],
  },
  strawberry: {
    frosting: ["#ff93ab"],
    drip: "#fff1e6",
    cream: "#ffd9df",
    fruit: "strawberry",
    writing: "#fffaf4",
    edge: "#c21f51",
    sprinkles: ["#fffaf4", "#e3264f", "#ffc94d"],
  },
  rainbow: {
    frosting: [
      "#a98bf0",
      "#6fc6f2",
      "#7fe0b0",
      "#ffe07a",
      "#ffab7a",
      "#ff8fb0",
    ],
    drip: "#fffaf6",
    cream: "#fffaf6",
    fruit: "gumball",
    writing: "#ffffff",
    edge: "#5a1f7d",
    sprinkles: ["#ff5f7f", "#ffb52e", "#43c7a8", "#5aa7f0", "#9a6bea"],
  },
};
export const candleColours = ["#ff5673", "#37b6ac", "#ff9f2e"];

function frosting(colours: string[]) {
  const geometry = around(72, 32, (u, v) => {
    // Bottom edge, side, rounded shoulder, then across the top.
    const angle = u * Math.PI * 2;
    let r: number, y: number;
    if (v < 0.75) {
      y = (v / 0.75) * (cakeHeight - 0.12);
      r = cakeRadius + 0.011 * Math.sin(y * 47) + 0.006 * Math.sin(angle * 9);
    } else if (v < 0.9) {
      const turn = ((v - 0.75) / 0.15) * (Math.PI / 2);
      r = cakeRadius - 0.12 + 0.12 * Math.cos(turn);
      y = cakeHeight - 0.12 + 0.12 * Math.sin(turn);
    } else {
      r = (cakeRadius - 0.12) * (1 - (v - 0.9) / 0.1);
      y = cakeHeight;
    }
    return [Math.sin(angle) * r, y, Math.cos(angle) * r];
  });
  const spot = geometry.getAttribute("position");
  const paint = new Float32Array(spot.count * 3);
  const from = new Color(),
    to = new Color();
  for (let i = 0; i < spot.count; i++) {
    const level = Math.min(0.999, spot.getY(i) / cakeHeight) * colours.length;
    const band = Math.floor(level);
    from.set(colours[band]);
    to.set(colours[Math.min(colours.length - 1, band + 1)]);
    const blend = Math.max(0, (level - band - 0.72) / 0.28);
    from.lerp(to, blend).toArray(paint, i * 3);
  }
  geometry.setAttribute("color", spot.clone().copyArray(paint));
  return geometry;
}
function drip() {
  const random = dice(41);
  const runs = Array.from({ length: 21 }, (_, i) => {
    const at = (i + random() * 0.5) / 21;
    // Short runs at the front leave room for the writing.
    const front = Math.min(at, 1 - at) < 0.15;
    return {
      at,
      wide: 0.016 + random() * 0.009,
      long: front ? 0.04 + random() * 0.12 : 0.16 + random() * 0.42,
    };
  });
  const length = (u: number) => {
    let long = 0;
    for (const run of runs) {
      const off = Math.abs(((u - run.at + 1.5) % 1) - 0.5) / run.wide;
      const body = off < 1 ? Math.pow(1 - off * off, 0.62) * run.long : 0;
      long = Math.max(long, body + 0.05 * Math.exp(-(off * off) / 2.2));
    }
    return long;
  };
  return around(264, 18, (u, v) => {
    // Rows run downwards, so the columns run backwards to face outwards.
    const angle = -u * Math.PI * 2,
      long = length(u) + 0.05;
    let r: number, y: number;
    if (v < 0.2) {
      r = 1.02 + (v / 0.2) * 0.34;
      y = cakeHeight + 0.035;
    } else if (v < 0.45) {
      const turn = ((v - 0.2) / 0.25) * (Math.PI / 2);
      r = cakeRadius - 0.14 + 0.19 * Math.sin(turn);
      y = cakeHeight - 0.155 + 0.19 * Math.cos(turn);
    } else {
      const down = (v - 0.45) / 0.55;
      const bead = Math.min(0.045, long * 0.09);
      const round =
        down > 0.78 ? Math.sqrt(1 - ((down - 0.78) / 0.22) ** 2) : 1;
      r = cakeRadius - 0.02 + (0.07 + bead * Math.max(0, down - 0.35)) * round;
      y = cakeHeight - 0.155 - down * long;
    }
    return [Math.sin(angle) * r, y, Math.cos(angle) * r];
  });
}
/** A star-nozzle swirl, about 0.2 wide. */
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
function strawberrySkin() {
  const texture = drawing(256, 256, (pen) => {
    pen.fillStyle = "#e01f38";
    pen.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 9; row++)
      for (let i = 0; i < 10; i++) {
        const x = (i + (row % 2) / 2) * 25.6 + 8,
          y = row * 28 + 16;
        pen.fillStyle = "#a90d28";
        pen.beginPath();
        pen.ellipse(x, y, 5.5, 8.5, 0, 0, 7);
        pen.fill();
        pen.fillStyle = "#ffd873";
        pen.beginPath();
        pen.ellipse(x, y + 1, 2.6, 5, 0, 0, 7);
        pen.fill();
      }
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}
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
function digit(value: string) {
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

export interface CakeLook {
  flavour: Style;
  candles: Candle[];
  digits?: string;
}
export interface CakeModel {
  group: Group;
  /** Where each flame sits, in the cake's own space. */
  wicks: Vector3[];
  /** Pipes a name onto the front. */
  write(text: string, family: string): void;
  dispose(): void;
}
export function bakeCake(look: CakeLook): CakeModel {
  const recipe = recipes[look.flavour];
  const group = new Group();
  const trash: (BufferGeometry | Material | Texture)[] = [];
  const random = dice(17);
  const keep = <T extends BufferGeometry | Material | Texture>(thing: T) => {
    trash.push(thing);
    return thing;
  };
  function add(geometry: BufferGeometry, material: Material, cast = true) {
    const mesh = new Mesh(keep(geometry), keep(material));
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const poser = new Object3D();
  function many(
    geometry: BufferGeometry,
    material: Material,
    count: number,
    pose: (i: number, poser: Object3D) => string | void,
    cast = true,
  ) {
    const mesh = new InstancedMesh(keep(geometry), keep(material), count);
    const tint = new Color();
    for (let i = 0; i < count; i++) {
      poser.position.set(0, 0, 0);
      poser.rotation.set(0, 0, 0);
      poser.scale.setScalar(1);
      const paint = pose(i, poser);
      poser.updateMatrix();
      mesh.setMatrixAt(i, poser.matrix);
      if (paint) mesh.setColorAt(i, tint.set(paint));
    }
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    trash.push({ dispose: () => mesh.dispose() } as Material);
    group.add(mesh);
  }

  add(
    frosting(recipe.frosting),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }),
  );
  add(
    drip(),
    new MeshStandardMaterial({ color: recipe.drip, roughness: 0.16 }),
  );
  add(
    lathe([
      [1.12, cakeHeight + 0.036],
      [0.001, cakeHeight + 0.036],
    ]),
    new MeshStandardMaterial({
      color: recipe.drip,
      roughness: 0.6,
      envMapIntensity: 0.25,
    }),
    false,
  );
  const cream = new MeshStandardMaterial({
    color: recipe.cream,
    roughness: 0.48,
  });
  const piped = swirl();
  const posts = 14;
  many(piped, cream, posts, (i, at) => {
    const angle = (i / posts) * Math.PI * 2;
    at.position.set(
      Math.sin(angle) * 1.24,
      cakeHeight + 0.03,
      Math.cos(angle) * 1.24,
    );
    at.rotation.y = angle * 3;
    at.scale.setScalar(1.12);
  });
  const shells = 40;
  many(swirl(21, 8), cream, shells, (i, at) => {
    const angle = (i / shells) * Math.PI * 2;
    at.position.set(Math.sin(angle) * 1.5, 0.07, Math.cos(angle) * 1.5);
    at.rotation.set(0.95, angle, 0, "YXZ");
    at.scale.set(0.72, 0.6, 0.72);
  });

  const onSwirl = (i: number, at: Object3D, lift: number) => {
    const angle = (((i * 2) % posts) / posts) * Math.PI * 2;
    at.position.set(
      Math.sin(angle) * 1.24,
      cakeHeight + lift,
      Math.cos(angle) * 1.24,
    );
    at.rotation.set(random() * 0.5 - 0.25, random() * 6, random() * 0.5 - 0.25);
  };
  const half = posts / 2;
  if (recipe.fruit === "strawberry") {
    const poses: Quaternion[] = [];
    const body = lathe(
      [
        [0.001, -0.17],
        [0.05, -0.16],
        [0.11, -0.08],
        [0.15, 0.02],
        [0.148, 0.09],
        [0.1, 0.14],
        [0.001, 0.15],
      ],
      20,
    );
    many(
      body,
      new MeshStandardMaterial({ map: keep(strawberrySkin()), roughness: 0.3 }),
      half,
      (i, at) => {
        onSwirl(i, at, 0.4);
        at.rotation.x += Math.PI * 0.9;
        poses.push(at.quaternion.clone());
      },
    );
    const leaves = around(30, 3, (u, v) => {
      const angle = u * Math.PI * 2;
      const r = v * (0.07 + 0.075 * Math.abs(Math.cos(angle * 3)));
      return [Math.sin(angle) * r, 0.16 - v * v * 0.05, Math.cos(angle) * r];
    });
    leaves.scale(-1, 1, 1);
    const leaf = new MeshStandardMaterial({
      color: "#4c9a3c",
      roughness: 0.6,
      side: 2,
    });
    many(leaves, leaf, half, (i, at) => {
      onSwirl(i, at, 0.4);
      at.quaternion.copy(poses[i]);
    });
  } else {
    const cherry = recipe.fruit === "cherry";
    const ball = new SphereGeometry(0.145, 24, 18);
    many(
      ball,
      new MeshStandardMaterial({
        color: cherry ? "#c30d2c" : "#ffffff",
        roughness: 0.08,
      }),
      half,
      (i, at) => {
        onSwirl(i, at, 0.36);
        return cherry
          ? undefined
          : recipe.sprinkles[i % recipe.sprinkles.length];
      },
    );
    if (cherry) {
      const stem = new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(0, 0.12, 0),
          new Vector3(0.02, 0.26, 0),
          new Vector3(0.1, 0.4, 0.02),
        ]),
        10,
        0.011,
        6,
      );
      many(
        stem,
        new MeshStandardMaterial({ color: "#6d7a2c", roughness: 0.6 }),
        half,
        (i, at) => onSwirl(i, at, 0.36),
      );
    }
  }

  const pressed = 190,
    scattered = 90;
  many(
    new CapsuleGeometry(0.017, 0.062, 2, 5),
    new MeshStandardMaterial({ roughness: 0.35 }),
    pressed + scattered,
    (i, at) => {
      const angle = random() * Math.PI * 2;
      if (i < pressed) {
        const up = 0.16 + random() ** 2.2 * 0.34;
        const front = Math.abs(((angle + Math.PI) % (Math.PI * 2)) - Math.PI);
        // Keep the writing clear.
        const y = front < 0.95 ? 0.14 + (up - 0.16) * 0.25 : up;
        at.position.set(Math.sin(angle) * 1.515, y, Math.cos(angle) * 1.515);
        at.rotation.set(0, angle, random() * Math.PI, "YXZ");
      } else {
        const r = Math.sqrt(random()) * 1.02;
        at.position.set(
          Math.sin(angle) * r,
          cakeHeight + 0.05,
          Math.cos(angle) * r,
        );
        at.rotation.set(Math.PI / 2, 0, random() * Math.PI);
      }
      return recipe.sprinkles[i % recipe.sprinkles.length];
    },
    false,
  );

  const wide = 1.72;
  const label = new MeshStandardMaterial({
    transparent: true,
    // Pale icing stays readable by candlelight.
    emissive: "#ffffff",
    emissiveIntensity: 0.42,
    roughness: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const icing = add(
    new CylinderGeometry(1.527, 1.527, 0.66, 40, 1, true, -wide / 2, wide),
    label,
    false,
  );
  icing.position.y = 0.52;

  const plate = add(
    painted([
      [
        lathe(
          [
            [0.001, -0.62],
            [0.95, -0.62],
            [0.98, -0.56],
            [0.55, -0.48],
            [0.26, -0.36],
            [0.24, -0.2],
            [0.5, -0.1],
            [1.75, -0.07],
            [1.94, 0.02],
            [1.98, 0.06],
            [1.94, 0.07],
            [1.8, 0],
            [0.001, 0],
          ],
          72,
        ),
        "#bfeadd",
      ],
      [
        lathe(
          [
            [1.955, 0.045],
            [1.995, 0.06],
            [1.99, 0.085],
            [1.95, 0.085],
            [1.94, 0.06],
          ],
          72,
        ),
        "#f5b93f",
      ],
    ]),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.22 }),
  );
  plate.name = "plate";

  const wicks: Vector3[] = [];
  const wick = new MeshStandardMaterial({ color: "#3a1a1f", roughness: 1 });
  const wickShape = new CylinderGeometry(0.011, 0.011, 0.1, 6);
  const top = cakeHeight + 0.03;
  if (look.digits) {
    [...look.digits].forEach((value, i) => {
      const { x, z } = look.candles[i];
      const wax = add(
        digit(value),
        new MeshStandardMaterial({
          color: candleColours[i % 3],
          roughness: 0.32,
        }),
      );
      wax.position.set(x, top, z);
      const peak =
        value === "4" ? 0.09 : value === "1" ? 0.05 : value === "6" ? 0.12 : 0;
      wicks.push(new Vector3(x + peak, top + 0.86, z));
    });
  } else {
    const wax = new CylinderGeometry(0.052, 0.056, candleHeight, 18);
    const striped = [...candleColours, "#f0a818"].map(
      (colour) =>
        new MeshStandardMaterial({
          map: keep(stripes(colour)),
          roughness: 0.42,
        }),
    );
    look.candles.forEach(({ x, z, centre }, i) => {
      const candle = add(wax, striped[centre ? 3 : i % 3]);
      candle.position.set(x, top + candleHeight / 2, z);
      wicks.push(new Vector3(x, top + candleHeight + 0.07, z));
    });
  }
  many(wickShape, wick, wicks.length, (i, at) => {
    at.position.copy(wicks[i]);
    at.position.y -= 0.03;
  });
  return {
    group,
    wicks,
    write(text, family) {
      label.map?.dispose();
      label.map = drawing(1024, 260, (pen) => {
        const { size, lines } = fit(pen, text, family, 940, 205);
        const type = Math.min(size, 190);
        pen.font = `${type}px ${family}`;
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.lineJoin = "round";
        lines.forEach((line, i) => {
          const y = 134 + (i - (lines.length - 1) / 2) * type * 1.08;
          pen.strokeStyle = recipe.edge;
          pen.lineWidth = 16;
          pen.strokeText(line, 512, y + 5);
          pen.strokeStyle = pen.fillStyle = recipe.writing;
          pen.lineWidth = 5;
          pen.strokeText(line, 512, y);
          pen.fillText(line, 512, y);
        });
      });
      label.emissiveMap = label.map;
      label.needsUpdate = true;
    },
    dispose() {
      label.map?.dispose();
      trash.forEach((thing) => thing.dispose());
      group.removeFromParent();
    },
  };
}
