import {
  BackSide,
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import type { Vector } from "../lib/confetti";
import { candleColours, stripes } from "./candles";
import { swirl } from "./pantry";
import { around, dice, drawing, fit, lathe, painted } from "./shapes";

/** Where the cake stops, in front of everyone. */
export const partyEnd = -31;
export const partyColours = [
  "#ff4d6d",
  "#ffc23d",
  "#2fb9ae",
  "#fff3e2",
  "#ff8fb1",
  "#7b5be0",
];

function skyDome() {
  return new Mesh(
    new SphereGeometry(120, 32, 20),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { day: { value: 0 }, time: { value: 0 } },
      vertexShader: `
        varying vec3 way;
        void main() {
          way = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float day;
        uniform float time;
        varying vec3 way;
        float speck(vec2 p) {
          return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5);
        }
        void main() {
          float up = way.y;
          vec3 night = mix(vec3(0.2, 0.045, 0.15), vec3(0.07, 0.02, 0.12),
            smoothstep(-0.05, 0.5, up));
          vec2 field = vec2(atan(way.x, -way.z) * 26.0, up * 30.0);
          vec2 cell = floor(field);
          float star = speck(cell);
          vec2 offset = fract(field) - 0.5 - (vec2(speck(cell + 3.1), speck(cell + 7.7)) - 0.5) * 0.6;
          night += vec3(1.0, 0.86, 0.7) * step(0.86, star) * step(0.05, up)
            * smoothstep(0.11, 0.0, length(offset))
            * (0.45 + 0.35 * sin(time * 1.6 + star * 80.0));
          vec3 sun = mix(vec3(1.0, 0.84, 0.66), vec3(0.55, 0.85, 0.9),
            smoothstep(0.0, 0.34, up));
          sun = mix(sun, vec3(0.2, 0.63, 0.78), smoothstep(0.3, 0.95, up));
          // Morning climbs from the horizon.
          float dawn = smoothstep(0.0, 1.0, day * 2.2 - max(up, 0.0) * 1.2);
          gl_FragColor = vec4(mix(night, sun, dawn), 1.0);
        }`,
    }),
  );
}

function balloon() {
  const skin: [number, number][] = [
    [0.001, -0.62],
    [0.075, -0.62],
    [0.03, -0.55],
  ];
  for (let i = 1; i <= 12; i++) {
    const t = (i / 12) * Math.PI;
    // Narrow at the knot, round at the top.
    const r = 0.44 * Math.sin(t) * (0.82 + 0.18 * (i / 12));
    skin.push([Math.max(0.001, r), 0.02 - 0.55 * Math.cos(t)]);
  }
  return lathe(skin, 20);
}

type Kind = "bear" | "bunny" | "cat" | "chick" | "frog";
const coats: Record<Kind, [string, string, string]> = {
  bear: ["#e58b3c", "#ffd9a3", "#ff4d6d"],
  bunny: ["#fff1ea", "#ffc4d0", "#2fb9ae"],
  cat: ["#7b5be0", "#d9ccff", "#ffc23d"],
  chick: ["#ffce3f", "#fff0b0", "#ff4d6d"],
  frog: ["#46bd86", "#cdf3d3", "#ff8fb1"],
};
function guest(kind: Kind) {
  const [coat, light, hat] = coats[kind];
  const parts: Parameters<typeof painted>[0] = [];
  const ball = (
    paint: string,
    at: [number, number, number],
    size: [number, number, number],
  ) =>
    parts.push([
      new SphereGeometry(1, 14, 9).scale(...size).translate(...at),
      paint,
    ]);
  const figure = new CatmullRomCurve3(
    [
      [0.001, 0.02],
      [0.5, 0.05],
      [0.74, 0.3],
      [0.8, 0.7],
      [0.74, 1.15],
      [0.6, 1.55],
      [0.34, 1.84],
      [0.001, 1.95],
    ].map(([r, y]) => new Vector3(r, y, 0)),
  );
  const outline = figure
    .getPoints(20)
    .map(({ x, y }) => [Math.max(0.001, x), y] as [number, number]);
  parts.push([lathe(outline, 36), coat]);
  /** How wide the body is at a height. */
  const girth = (y: number) => {
    const i = Math.max(
      1,
      outline.findIndex(([, high]) => high >= y),
    );
    const [r0, y0] = outline[i - 1],
      [r1, y1] = outline[i];
    return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  };
  // A patch of its own, so its edge is as smooth as its outline.
  parts.push([
    around(40, 6, (u, v) => {
      const angle = u * Math.PI * 2,
        out = 1 - v;
      const x = Math.cos(angle) * out * 0.5,
        y = 0.74 + Math.sin(angle) * out * 0.54;
      const puff = 0.012 + 0.02 * (1 - out * out);
      return [x, y, Math.sqrt(Math.max(0, girth(y) ** 2 - x * x)) + puff];
    }),
    light,
  ]);
  for (const side of [-1, 1]) {
    ball(coat, [side * 0.34, 0.1, 0.36], [0.24, 0.13, 0.32]);
    parts.push([
      new CapsuleGeometry(0.13, 0.52, 4, 10)
        .rotateZ(side * -0.75)
        .translate(side * 0.95, 1.38, 0.12),
      coat,
    ]);
    const eyes = kind === "frog" ? 1.82 : 1.42,
      out = kind === "frog" ? 0.34 : 0.26,
      depth = kind === "frog" ? 0.46 : 0.58;
    if (kind === "frog")
      ball(coat, [side * 0.34, 1.8, 0.24], [0.24, 0.24, 0.24]);
    ball("#2b0f22", [side * out, eyes, depth], [0.085, 0.105, 0.06]);
    ball(
      "#ffffff",
      [side * out + 0.03, eyes + 0.04, depth + 0.05],
      [0.03, 0.03, 0.02],
    );
    ball("#ff8f9f", [side * 0.45, 1.2, 0.52], [0.12, 0.07, 0.06]);
    if (kind === "bear") {
      ball(coat, [side * 0.47, 1.8, 0], [0.22, 0.22, 0.13]);
      ball(light, [side * 0.47, 1.8, 0.08], [0.13, 0.13, 0.08]);
    }
    if (kind === "bunny") {
      ball(coat, [side * 0.42, 2.2, -0.05], [0.15, 0.56, 0.1]);
      ball(light, [side * 0.42, 2.18, 0.02], [0.08, 0.42, 0.06]);
    }
    if (kind === "cat")
      parts.push([
        new ConeGeometry(0.23, 0.44, 12)
          .rotateZ(side * -0.3)
          .translate(side * 0.42, 1.88, 0),
        coat,
      ]);
  }
  if (kind === "chick")
    parts.push([
      new ConeGeometry(0.13, 0.26, 12)
        .rotateX(Math.PI / 2)
        .translate(0, 1.24, 0.78),
      "#ff8a2a",
    ]);
  else {
    ball("#7a1434", [0, 1.17, 0.66], [0.17, 0.11, 0.05]);
    ball("#ff7f8f", [0, 1.12, 0.69], [0.09, 0.05, 0.035]);
  }
  parts.push([
    new ConeGeometry(0.27, 0.62, 20).rotateZ(0.12).translate(-0.02, 2.2, 0.02),
    hat,
  ]);
  parts.push([
    new TorusGeometry(0.255, 0.05, 8, 20)
      .rotateX(Math.PI / 2)
      .rotateZ(0.12)
      .translate(0.02, 1.92, 0.02),
    "#fff3e2",
  ]);
  ball("#fff3e2", [-0.06, 2.53, 0.02], [0.1, 0.1, 0.1]);
  return painted(parts);
}

function gifts() {
  const parts: [BufferGeometry, string][] = [];
  const stack: [number, number, number, number, number, string, string][] = [
    [-4.1, 0, -2.6, 1.5, 1.1, "#7b5be0", "#ffc23d"],
    [-4, 1.1, -2.7, 1, 0.8, "#ff4d6d", "#fff3e2"],
    [-2.9, 0, -1.5, 0.9, 0.8, "#2fb9ae", "#fff3e2"],
    [4.2, 0, -2.4, 1.3, 1.4, "#ffc23d", "#ff4d6d"],
    [3.1, 0, -1.4, 1, 0.7, "#ff8fb1", "#7b5be0"],
    [-4.6, 0, 9, 1.3, 1, "#ffc23d", "#7b5be0"],
    [4.8, 0, 5, 1.2, 1.2, "#2fb9ae", "#ff4d6d"],
  ];
  for (const [x, y, z, wide, tall, paper, ribbon] of stack) {
    const put = (part: BufferGeometry, paint: string) =>
      parts.push([part.rotateY(x).translate(x, y, z), paint]);
    put(new BoxGeometry(wide, tall, wide).translate(0, tall / 2, 0), paper);
    const wrap = wide + 0.03;
    put(
      new BoxGeometry(wrap, tall + 0.03, 0.2).translate(0, tall / 2, 0),
      ribbon,
    );
    put(
      new BoxGeometry(0.2, tall + 0.03, wrap).translate(0, tall / 2, 0),
      ribbon,
    );
    for (const side of [-1, 1])
      put(
        new TorusGeometry(0.17, 0.06, 8, 16)
          .scale(1.3, 0.8, 1)
          .rotateZ(side * 0.5)
          .translate(side * 0.2, tall + 0.15, 0),
        ribbon,
      );
  }
  return painted(parts);
}

export interface Party {
  group: Group;
  sky: Mesh<SphereGeometry, ShaderMaterial>;
  write(text: string, family: string): void;
  step(
    time: number,
    dt: number,
    since: number,
    air: (x: number, y: number, z: number, out: Vector) => void,
  ): void;
  dispose(): void;
}
/** A garden made of cake: icing hills, piped-cream trees, candle posts. */
export function buildParty(still: boolean): Party {
  const group = new Group();
  const random = dice(99);
  const poser = new Object3D();
  const tint = new Color();
  const trash: { dispose(): void }[] = [];
  function add(
    geometry: BufferGeometry,
    material: Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    trash.push(geometry, material);
    group.add(mesh);
    return mesh;
  }
  function many(
    geometry: BufferGeometry,
    material: Material,
    count: number,
    pose: (i: number, poser: Object3D) => string | void,
  ) {
    const mesh = new InstancedMesh(geometry, material, count);
    for (let i = 0; i < count; i++) {
      poser.position.set(0, 0, 0);
      poser.rotation.set(0, 0, 0);
      poser.scale.setScalar(1);
      const paint = pose(i, poser);
      poser.updateMatrix();
      mesh.setMatrixAt(i, poser.matrix);
      if (paint) mesh.setColorAt(i, tint.set(paint));
    }
    mesh.frustumCulled = false;
    trash.push(geometry, material, mesh);
    group.add(mesh);
    return mesh;
  }
  const matte = (color: string, roughness = 0.75) =>
    new MeshStandardMaterial({ color, roughness });

  const sky = skyDome();
  trash.push(sky.geometry, sky.material);
  group.add(sky);

  const ground = add(new CircleGeometry(95, 48), matte("#ffb3c4", 0.85));
  ground.rotation.x = -Math.PI / 2;
  const checks = drawing(256, 256, (pen) => {
    pen.fillStyle = "#fff6e6";
    pen.fillRect(0, 0, 256, 256);
    pen.fillStyle = "#ff9db0";
    for (const [x, y] of [
      [0, 0],
      [128, 128],
    ])
      pen.fillRect(x, y, 128, 128);
  });
  checks.wrapS = checks.wrapT = RepeatWrapping;
  checks.repeat.set(2, 21);
  const path = add(
    new PlaneGeometry(5.4, 57),
    new MeshStandardMaterial({ map: checks, roughness: 0.6 }),
    0,
    0.012,
    -21,
  );
  path.rotation.x = -Math.PI / 2;
  const court = add(
    new CircleGeometry(6.6, 48),
    matte("#fff6e6", 0.6),
    0,
    0.02,
    partyEnd - 0.5,
  );
  court.rotation.x = -Math.PI / 2;
  trash.push(checks);

  const hills: [number, number, number, number, string][] = [
    [-20, -54, 14, 8, "#ffd98f"],
    [3, -68, 20, 8, "#8fdccb"],
    [23, -55, 14, 9, "#ff9db3"],
    [-36, -42, 13, 8, "#8fdccb"],
    [38, -40, 14, 8, "#ffd98f"],
    [-15, 24, 9, 5, "#ff9db3"],
  ];
  many(
    new SphereGeometry(1, 32, 16),
    matte("#ffffff", 0.8),
    hills.length,
    (i, at) => {
      const [x, z, wide, tall, paint] = hills[i];
      at.position.set(x, -0.5, z);
      at.scale.set(wide, tall, wide);
      return paint;
    },
  );

  const trees = 22;
  const spots = Array.from({ length: trees }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      x: side * (7.4 + random() * 7),
      z: 1 - Math.floor(i / 2) * 4.3 - random() * 1.5,
      size: 0.8 + random() * 0.7,
    };
  });
  many(
    new CylinderGeometry(0.2, 0.26, 1.4, 10),
    matte("#a4552f"),
    trees,
    (i, at) => {
      at.position.set(spots[i].x, 0.6, spots[i].z);
      at.scale.setScalar(spots[i].size);
    },
  );
  const crowns = ["#8fdccb", "#fff3e2", "#ff9db3", "#ffd98f"];
  many(swirl(28, 10), matte("#ffffff", 0.55), trees, (i, at) => {
    at.position.set(spots[i].x, spots[i].size * 1.1, spots[i].z);
    at.rotation.y = i;
    at.scale.set(8, 13, 8).multiplyScalar(spots[i].size);
    return crowns[i % 4];
  });
  many(
    new CapsuleGeometry(0.07, 0.3, 2, 6),
    matte("#ffffff", 0.4),
    150,
    (i, at) => {
      const side = i % 2 ? 1 : -1;
      at.position.set(
        side * (3.2 + random() ** 1.5 * 12),
        0.07,
        4 - random() * 40,
      );
      at.rotation.set(Math.PI / 2, 0, random() * 6);
      return partyColours[i % 6];
    },
  );

  // Giant candles hold up the flags.
  const posts = [-9.5, -15.5, partyEnd - 5.2];
  const wax = new CylinderGeometry(0.2, 0.22, 1, 16);
  const post = candleColours.map((colour) => {
    const map = stripes(colour);
    map.wrapT = RepeatWrapping;
    map.repeat.set(1, 4);
    trash.push(map);
    return new MeshStandardMaterial({ map, roughness: 0.45 });
  });
  posts.forEach((z, i) => {
    const tall = i === 2 ? 8.2 : 9;
    for (const side of [-1, 1]) {
      const mesh = add(wax, post[i % 3], side * 4.4, tall / 2, z);
      mesh.scale.y = tall;
    }
  });
  const flag = new Shape([
    new Vector2(-0.24, 0),
    new Vector2(0.24, 0),
    new Vector2(0, -0.52),
  ]);
  const flags = 14,
    lines = 2;
  many(
    new ShapeGeometry(flag),
    new MeshStandardMaterial({ side: DoubleSide, roughness: 0.7 }),
    flags * lines,
    (i, at) => {
      const t = ((i % flags) + 0.5) / flags;
      const sag = 4 * t * (1 - t);
      at.position.set(
        (t - 0.5) * 8.8,
        8.8 - sag * 0.9,
        posts[Math.floor(i / flags)],
      );
      at.rotation.z = (t - 0.5) * 0.95;
      at.scale.setScalar(1.1);
      return partyColours[i % 6];
    },
  );

  const arch = 84;
  many(
    balloon(),
    new MeshStandardMaterial({ color: "#ffffff", roughness: 0.18 }),
    arch,
    (i, at) => {
      const t = Math.floor(i / 3) / (arch / 3 - 1);
      const angle = Math.PI * (t * 1.16 - 0.08);
      const spin = (i % 3) * 2.09 + t * 9;
      const r = 4.7 + Math.cos(spin) * 0.42;
      at.position.set(
        Math.cos(angle) * r,
        Math.max(0.3, 1.3 + Math.sin(angle) * r),
        -7.5 + Math.sin(spin) * 0.42,
      );
      at.rotation.set(random() * 6, random() * 6, random() * 6);
      at.scale.setScalar(0.82 + random() * 0.4);
      return partyColours[(i + Math.floor(i / 3)) % 5];
    },
  );

  const loose = 18;
  const homes = Array.from({ length: loose }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (4.1 + random() * 2.2),
    y: 4.2 + random() * 4.4,
    z: i < 7 ? -11 - random() * 14 : partyEnd - 2.5 - random() * 5,
    driftX: 0,
    driftZ: 0,
  }));
  const floating = many(
    balloon(),
    new MeshStandardMaterial({ color: "#ffffff", roughness: 0.18 }),
    loose,
    (i) => partyColours[(i * 5) % 6],
  );
  const strings = many(
    new CylinderGeometry(0.012, 0.012, 2.2, 4).translate(0, -1.7, 0),
    matte("#fff3e2"),
    loose,
    () => {},
  );

  const presents = add(
    gifts(),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
    0,
    0,
    partyEnd - 1,
  );
  presents.castShadow = true;

  const cloth = new PlaneGeometry(7.6, 2.7, 30, 6);
  const drape = cloth.getAttribute("position");
  for (let i = 0; i < drape.count; i++) {
    const x = drape.getX(i) / 3.8;
    drape.setY(i, drape.getY(i) - (1 - x * x) * 0.5);
    drape.setZ(i, Math.sin(x * 7) * 0.12);
  }
  cloth.computeVertexNormals();
  const banner = add(
    cloth,
    new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8 }),
    0,
    6.7,
    partyEnd - 5.1,
  );
  const bannerCloth = banner.material as MeshStandardMaterial;

  const coat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
  });
  trash.push(coat);
  const kinds: Kind[] = ["bear", "bunny", "cat", "chick", "frog"];
  const bodies = kinds.map(guest);
  trash.push(...bodies);
  const places: [number, number][] = [
    [-2.25, partyEnd - 2.6],
    [2.25, partyEnd - 2.6],
    [-3.9, partyEnd - 3.9],
    [3.9, partyEnd - 3.9],
    [-3.9, partyEnd - 0.4],
    [3.9, partyEnd - 0.4],
    [-3.6, -12.4],
    [3.7, -14],
    [-3.7, -17.4],
    [3.6, -19.4],
    [-3.8, -22.6],
    [3.9, -24.6],
  ];
  const guests = places.map(([x, z], i) => {
    const mesh = new Mesh(bodies[i % 5], coat);
    mesh.position.set(x, 0, z);
    mesh.castShadow = mesh.receiveShadow = true;
    // Everyone looks at the cake, or at the person walking in with it.
    mesh.rotation.y =
      i < 6 ? Math.atan2(-x, partyEnd + 7 - z) : Math.atan2(-x, 3.5);
    group.add(mesh);
    return mesh;
  });

  const push: Vector = { x: 0, y: 0, z: 0 };
  return {
    group,
    sky,
    write(text, family) {
      bannerCloth.map?.dispose();
      bannerCloth.map = drawing(1024, 364, (pen) => {
        pen.fillStyle = "#fff6e6";
        pen.fillRect(0, 0, 1024, 364);
        pen.fillStyle = "#e0214f";
        for (let x = 0; x < 1024; x += 64) {
          for (const y of [0, 364]) {
            pen.beginPath();
            pen.arc(x + 32, y, 30, 0, Math.PI * 2);
            pen.fill();
          }
        }
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        const small = text ? 82 : 150;
        pen.font = `${small}px ${family}`;
        pen.fillText("Happy birthday", 512, text ? 96 : 188);
        if (!text) return;
        const { size, lines } = fit(pen, text, family, 900, 168);
        const type = Math.min(size, 150);
        pen.fillStyle = "#4a1030";
        pen.font = `${type}px ${family}`;
        lines.forEach((line, i) =>
          pen.fillText(
            line,
            512,
            232 + (i - (lines.length - 1) / 2) * type * 1.1,
          ),
        );
      });
      bannerCloth.needsUpdate = true;
    },
    step(time, dt, since, air) {
      sky.material.uniforms.time.value = time;
      guests.forEach((mesh, i) => {
        const t = Math.max(0, since - 0.18 - (i % 6) * 0.07);
        const pop = Math.min(1, t / 0.42);
        // Jump up past full size, then settle.
        const size =
          pop === 1 ? 1 : 1 + 2.7 * (pop - 1) ** 3 + 1.7 * (pop - 1) ** 2;
        const beat = still ? 0 : time * (5.2 + (i % 3) * 0.6) + i * 1.3;
        const hop = still ? 0 : Math.max(0, Math.sin(beat));
        const squash = still ? 1 : 1 - 0.09 * Math.max(0, -Math.sin(beat));
        mesh.visible = size > 0.01;
        mesh.scale.set(size * (2 - squash), size * squash, size * (2 - squash));
        mesh.position.y = hop * 0.42 * pop;
        mesh.rotation.z = Math.sin(beat * 0.5) * 0.06;
      });
      homes.forEach((home, i) => {
        push.x = push.z = 0;
        air(home.x + home.driftX, home.y, home.z + home.driftZ, push);
        home.driftX += (push.x * 0.9 - home.driftX * 0.7) * dt;
        home.driftZ += (push.z * 0.9 - home.driftZ * 0.7) * dt;
        const bob = still ? 0 : Math.sin(time * 0.9 + i * 2) * 0.2;
        poser.position.set(
          home.x + home.driftX,
          home.y + bob,
          home.z + home.driftZ,
        );
        poser.rotation.set(home.driftZ * -0.16, i, home.driftX * 0.16);
        poser.scale.setScalar(1.15);
        poser.updateMatrix();
        floating.setMatrixAt(i, poser.matrix);
        strings.setMatrixAt(i, poser.matrix);
      });
      floating.instanceMatrix.needsUpdate =
        strings.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      bannerCloth.map?.dispose();
      trash.forEach((thing) => thing.dispose());
    },
  };
}
