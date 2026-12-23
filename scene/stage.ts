import {
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Style } from "../lib/flavours";
import { confetti, type Vector } from "../lib/confetti";
import { gestureFor, gustFrom, type Grab } from "../lib/gesture";
import { revealTiming } from "../lib/reveal";
import { sharpnessFor } from "../lib/sharpness";
import {
  arrange,
  blow,
  light,
  speedAt,
  turn,
  type Candle,
  type Flame,
  type Gust,
} from "../lib/wind";
import { flameSprites, smokeSprites, windRibbons } from "./air";
import { bakeCake, type CakeModel } from "./cake";
import { buildParty, partyColours, partyEnd } from "./party";
import { reflections } from "./reflections";
import { drawing, lathe, painted } from "./shapes";
import { cakeHeight } from "./size";

export interface Look {
  flavour: Style;
  count: number;
  digits?: string;
  name: string;
}
export interface StageOptions {
  /** Whether a slice is out from the start, to show what is inside. */
  open?: boolean;
  look: Look;
  /** The maker can turn the cake but not blow it out. */
  playable: boolean;
  still: boolean;
  onLeft?(left: number, centreOnly: boolean): void;
  onOut?(): void;
  onParty?(): void;
  /** The phone took the graphics away and did not give them back. */
  onLost?(): void;
}
export interface Stage {
  dress(look: Look): void;
  /** Space the page covers above and below the cake, in CSS pixels. */
  frame(top: number, bottom: number): void;
  breathe(strength: number): void;
  putOut(): void;
  dispose(): void;
}

const tableTop = 1.55,
  plateTop = 2.17,
  cakeTop = plateTop + cakeHeight,
  flight = 2.9,
  scraps = 420;
const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));
const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Where a served slice stands, and which way its tip points. */
const dish = { x: 1.62, z: 1.26, tip: -Math.PI * 0.5 },
  serving = 1.9;

/** The short way round to an angle. */
const turnTo = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Lets the page answer taps and typing between two pieces of work. */
const breather = () => new Promise((resolve) => setTimeout(resolve));

function table() {
  const map = drawing(256, 32, (pen) => {
    pen.fillStyle = "#fff3e2";
    pen.fillRect(0, 0, 256, 32);
    pen.fillStyle = "#d81f4d";
    pen.fillRect(0, 0, 128, 32);
  });
  map.wrapS = RepeatWrapping;
  map.repeat.set(15, 1);
  const edge: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const y = 0.06 + (i / 14) * 1.35;
    edge.push([2.63 + 0.3 * (1 - i / 14) ** 1.4, y]);
  }
  for (let i = 1; i <= 6; i++) {
    const bend = (i / 6) * (Math.PI / 2);
    edge.push([2.49 + 0.14 * Math.cos(bend), 1.41 + 0.14 * Math.sin(bend)]);
  }
  edge.push([0.001, 1.55]);
  const geometry = lathe(edge, 180);
  const spot = geometry.getAttribute("position");
  for (let i = 0; i < spot.count; i++) {
    const drop = smooth((1.5 - spot.getY(i)) / 1.6);
    const angle = Math.atan2(spot.getX(i), spot.getZ(i));
    const fold = 1 + Math.sin(angle * 15) * 0.075 * drop;
    spot.setX(i, spot.getX(i) * fold);
    spot.setZ(i, spot.getZ(i) * fold);
  }
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({
    map,
    roughness: 0.85,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return {
    mesh,
    dispose() {
      map.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

export async function createStage(
  host: HTMLElement,
  options: StageOptions,
): Promise<Stage> {
  const { playable, still } = options;
  const family =
    getComputedStyle(host).getPropertyValue("--display") || "serif";
  await document.fonts.load(`40px ${family}`).catch(() => {});

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  const sharpest = Math.min(window.devicePixelRatio || 1, 2);
  const tune = sharpnessFor(sharpest);
  let sharpness = sharpest;
  renderer.setPixelRatio(sharpness);
  host.append(canvas);

  let gone = false,
    lost = 0;
  let outAt: number | undefined,
    announced = false;
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (gone) return;
    lost = window.setTimeout(() => {
      // The candles are already out, so the note must still come.
      if (outAt !== undefined && !announced) {
        announced = true;
        options.onParty?.();
      }
      options.onLost?.();
    }, 1500);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    clearTimeout(lost);
    mirror.dispose();
    mirror = reflections(renderer);
    scene.environment = mirror.texture;
  });

  const scene = new Scene();
  const fog = new Fog("#2a0a22", 16, 60);
  scene.fog = fog;
  await breather();
  let mirror = reflections(renderer);
  scene.environment = mirror.texture;
  const camera = new PerspectiveCamera(38, 1, 0.1, 260);

  // The number of lights never changes, so nothing recompiles at the reveal.
  const candleGlow = new PointLight("#ff9a45", 0, 0, 1.7);
  const key = new PointLight("#ffb592", 0, 0, 1.6);
  const sun = new DirectionalLight("#ffffff", 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -6.5,
    right: 6.5,
    top: 7,
    bottom: -6,
    near: 1,
    far: 34,
  });
  const fill = new HemisphereLight("#ffffff", "#ffffff", 1);
  scene.add(candleGlow, key, sun, sun.target, fill);

  await breather();
  const party = buildParty(still);
  await breather();
  scene.add(party.group);
  const trolley = new Group();
  const cloth = table();
  trolley.add(cloth.mesh);
  const china = new Mesh(
    painted([
      [
        lathe(
          [
            [0.001, 0.02],
            [0.42, 0.02],
            [0.46, 0.0],
            [0.74, 0.07],
            [0.75, 0.085],
            [0.72, 0.085],
            [0.5, 0.035],
            [0.001, 0.035],
          ],
          56,
        ),
        "#fffaf2",
      ],
      [
        lathe(
          [
            [0.735, 0.07],
            [0.765, 0.08],
            [0.755, 0.098],
            [0.725, 0.092],
          ],
          56,
        ),
        "#f5b93f",
      ],
    ]),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }),
  );
  china.position.set(dish.x, tableTop, dish.z);
  china.castShadow = china.receiveShadow = true;
  trolley.add(china);
  scene.add(trolley);
  const spinner = new Group();
  spinner.position.y = plateTop;
  trolley.add(spinner);
  const flames = flameSprites(12);
  const smoke = smokeSprites();
  const ribbons = windRibbons();
  scene.add(flames.mesh, smoke.mesh, ribbons.mesh);
  const grip = new Mesh(new CylinderGeometry(1.9, 1.9, 1.75, 32, 1, true));
  grip.position.y = plateTop + 0.18;

  const paper = confetti(scraps, Math.random);
  const paperMesh = new InstancedMesh(
    new PlaneGeometry(0.15, 0.24),
    new MeshStandardMaterial({
      side: DoubleSide,
      roughness: 0.35,
      metalness: 0.1,
    }),
    scraps,
  );
  paperMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  paperMesh.frustumCulled = false;
  const tint = new Color();
  for (let i = 0; i < scraps; i++)
    paperMesh.setColorAt(i, tint.set(partyColours[i % 6]));
  scene.add(paperMesh);

  let look = options.look,
    cake: CakeModel | undefined,
    candles: Candle[] = [],
    fires: Flame[] = [];
  let angle = 0,
    spinSpeed = 0,
    clock = 0,
    faceUntil = 0;
  let gusts: (Gust & { age: number })[] = [];
  let swipes = 0,
    breath = 0,
    breathTime = 0,
    idle = 0;
  /** How far the slice is on its way: 0 in the cake, 1 on the little plate. */
  let served = options.open ? 1 : 0;
  let sweep: { started: number; delays: number[] } | undefined;
  let fired = 0;
  const smoking: { from: number; index: number }[] = [];

  function dress(next: Look) {
    const name = next.name.trim();
    const rebuilt =
      !cake ||
      next.flavour !== look.flavour ||
      next.count !== look.count ||
      next.digits !== look.digits;
    if (!rebuilt && name === look.name.trim()) return;
    if (cake && name !== look.name.trim()) faceUntil = clock + 4;
    look = next;
    if (rebuilt) {
      const old = cake;
      candles = arrange(next.count, Boolean(next.digits));
      fires = light(candles.length);
      const { flavour, digits } = next;
      cake = bakeCake({ flavour, candles, digits });
      spinner.add(cake.group);
      trolley.add(cake.slice);
      cake.part(served > 0);
      // Last, so both cakes can share what the phone already prepared.
      old?.dispose();
    }
    cake?.write(name || "Happy birthday", family);
    party.write(name, family);
  }
  dress(look);

  let width = 1,
    height = 1,
    top = 0,
    bottom = 0,
    shift = 0,
    resized = false;
  function resize() {
    resized = false;
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
  }
  const watcher = new ResizeObserver(() => (resized = true));
  watcher.observe(host);
  resize();

  const eye = new Vector3(),
    target = new Vector3(),
    point = new Vector3(),
    size = new Vector3(1, 1, 1),
    quaternion = new Quaternion(),
    matrix = new Matrix4();
  const nightFog = new Color("#330b26"),
    dayFog = new Color("#ffd9b8"),
    nightSun = new Color("#b9a4ff"),
    daySun = new Color("#fff5e6"),
    nightFill = new Color("#6d3a78"),
    dayFill = new Color("#f2f6ff"),
    nightGround = new Color("#3a0f2a"),
    dayGround = new Color("#ffe6cf");

  function pose(journey: number, day: number) {
    const gap = Math.max(140, height - top - bottom);
    const lens = 34 + 24 * journey;
    // Fit the cake into the part of the screen the page leaves free.
    const slope = Math.tan((lens * Math.PI) / 360);
    const seenWide = 4.7 + 3.5 * journey + (options.open ? 1 : 0),
      seenTall = 4.3 + 3.6 * journey;
    const far = Math.max(
      seenWide / (2 * slope * (width / height)),
      seenTall / (2 * slope * (gap / height)),
    );
    const pitch = 0.42 - 0.24 * journey;
    const middle = plateTop + 0.72 + 0.95 * journey;
    const z = trolley.position.z;
    target.set(0, middle, z);
    const drift = still ? 0 : Math.sin(clock * 0.35) * 0.12;
    const swoop = Math.sin(journey * Math.PI);
    eye.set(
      drift + swoop * 1.1,
      middle + Math.sin(pitch) * far - swoop * 0.5,
      z + Math.cos(pitch) * far,
    );
    camera.position.copy(eye);
    camera.up.set(swoop * 0.05, 1, 0).normalize();
    camera.lookAt(target);
    camera.fov = lens;
    camera.aspect = width / height;
    const wanted = (bottom - top) / 2;
    shift += (wanted - shift) * (still || clock < 0.5 ? 1 : 0.09);
    camera.setViewOffset(width, height, 0, shift, width, height);
    party.sky.position.copy(eye);

    party.sky.material.uniforms.day.value = day;
    fog.color.lerpColors(nightFog, dayFog, day);
    // At night the garden starts right behind the cake, unseen.
    fog.near = far + 0.5 + 12 * day;
    fog.far = far + 7 + 80 * day;
    sun.color.lerpColors(nightSun, daySun, day);
    sun.intensity = 0.4 + 2.9 * day;
    key.intensity = (options.open ? 34 : 17) * (1 - day);
    key.position.set(-2.2, cakeTop + 1, z + 5);
    sun.position.set(-5, 12, z + 6 - 11 * (1 - day));
    sun.target.position.set(0, 1.5, z - 1);
    fill.color.lerpColors(nightFill, dayFill, day);
    fill.groundColor.lerpColors(nightGround, dayGround, day);
    fill.intensity = 0.3 + 1.15 * day;
    scene.environmentIntensity = 0.2 + 0.4 * day;
    // Lights on: a short bright blink, like a room waking up.
    const blink = day > 0 && day < 1 ? Math.sin(day * Math.PI) * 0.35 : 0;
    renderer.toneMappingExposure = 1 + 0.14 * day + blink;
  }

  /** The slice slides out, swings round the cake and lands on its plate. */
  function placeSlice() {
    const { slice, middle, lift } = cake!;
    const out = smooth(served / 0.35),
      over = smooth((served - 0.22) / 0.78);
    const way = angle + middle;
    // Measured at the middle of the slice's base.
    const reach = 0.86;
    const nearX = Math.sin(way) * (reach + out * 1.15),
      nearZ = Math.cos(way) * (reach + out * 1.15);
    const homeY = plateTop + lift,
      dishY = tableTop + 0.036;
    const facing = angle + turnTo(dish.tip + Math.PI - way) * over;
    const x = nearX + (dish.x - nearX) * over + Math.sin(over * Math.PI) * 1.1,
      z = nearZ + (dish.z - nearZ) * over;
    const y =
      homeY +
      (dishY - homeY) * over +
      out * 0.12 * (1 - over) +
      Math.sin(over * Math.PI) * 0.7;
    slice.rotation.y = facing;
    slice.position.set(
      x - Math.sin(facing + middle) * reach,
      y - lift,
      z - Math.cos(facing + middle) * reach,
    );
  }
  /** Where a flame is now, whether or not its candle left with the slice. */
  function wickAt(index: number) {
    point.copy(cake!.wicks[index]);
    return (cake!.leaves[index] ? cake!.slice : spinner).localToWorld(point);
  }

  const felt = { x: 0, z: 0 };
  /** Every gust as it blows at one spot around the cake. */
  function windNear(x: number, z: number) {
    felt.x = felt.z = 0;
    const dz = z - trolley.position.z;
    for (const gust of winds) {
      const speed = speedAt(gust, x, dz);
      felt.x += speed * gust.dx;
      felt.z += speed * gust.dz;
    }
    return felt;
  }
  let winds: Gust[] = [];
  const blowPaper = (x: number, y: number, z: number, out: Vector) => {
    // After the party starts a swipe reaches the air above the cake as well.
    const near = windNear(
      x * 0.45,
      trolley.position.z + (z - trolley.position.z) * 0.45,
    );
    out.x = near.x * 9 + (still ? 0 : Math.sin(clock * 0.7 + y) * 0.25);
    out.y = Math.hypot(near.x, near.z) * 2.6;
    out.z = near.z * 9;
  };

  function send(gust: Gust) {
    gusts.push({ ...gust, age: gust.age ?? 0 });
    point.set(gust.x, cakeTop + 0.75, trolley.position.z + gust.z);
    ribbons.gust(point, gust.dx, gust.dz, clock, gust.speed, still ? 3 : 9);
  }
  function wentOut(indexes: number[]) {
    if (!indexes.length) return;
    indexes.forEach((index) => smoking.push({ from: clock, index }));
    const left = fires.flatMap((flame, i) => (flame.lit ? [i] : []));
    if (left.length) {
      options.onLeft?.(
        left.length,
        left.length === 1 && candles[left[0]].centre,
      );
      return;
    }
    outAt = clock;
    breath = 0;
    options.onOut?.();
  }
  function fireworks(since: number) {
    if (still) return;
    const z = trolley.position.z;
    if (fired === 0 && since > 0.12) {
      fired = 1;
      for (const side of [-1, 1])
        paper.burst(
          70,
          { x: side * 2.4, y: 1.6, z: z + 2.6 },
          { x: side * -3, y: 13, z: -5 },
          0.3,
        );
    }
    if (fired === 1 && since > flight - 0.55) {
      fired = 2;
      for (const side of [-1, 1]) {
        paper.burst(
          90,
          { x: side * 4, y: 1.2, z: partyEnd + 2.4 },
          { x: side * -6, y: 17, z: 2.5 },
          0.35,
        );
        // Close to the viewer, so some pieces tumble right past.
        paper.burst(
          50,
          {
            x: side * 1.7,
            y: camera.position.y - 2.4,
            z: camera.position.z - 6,
          },
          { x: side * -1.6, y: 10, z: -1 },
          0.4,
        );
      }
    }
  }

  function step(dt: number) {
    clock += dt;
    idle += dt;
    const since = outAt === undefined ? -1 : clock - outAt;
    const burning = outAt === undefined;

    if (breath > 0) {
      const before = Math.floor(breathTime / 0.13);
      breathTime += dt;
      idle = 0;
      // A long breath turns the cake, so nobody has to blow and drag at once.
      spinSpeed += (1.5 * breath - spinSpeed) * Math.min(1, dt * 3);
      if (Math.floor(breathTime / 0.13) > before) {
        point.set(0, cakeTop + 0.75, trolley.position.z + 2.4);
        ribbons.gust(point, 0, -1, clock, breath, 3);
      }
    }
    if (sweep) {
      const t = clock - sweep.started;
      if (!still) spinSpeed = 5.2 * (1 - smooth(t / 1.4));
      const done: number[] = [];
      sweep.delays.forEach((delay, i) => {
        if (!fires[i].lit || t * 1000 < delay) return;
        fires[i].lit = false;
        fires[i].heat = 0;
        done.push(i);
      });
      wentOut(done);
    } else if (burning && playable && !still && idle > 5.5) {
      // A light breeze shows what a swipe would do.
      idle = 0;
      send({ x: -2.3, z: 0.9, dx: 0.94, dz: -0.34, speed: 0.22 });
    }
    if (dragging !== "turn") {
      spinSpeed *= Math.exp(-(breath > 0 || sweep ? 0 : 1.7) * dt);
      if (
        !playable &&
        !still &&
        clock >= faceUntil &&
        Math.abs(spinSpeed) < 0.16
      )
        spinSpeed = 0.16 * (spinSpeed < 0 ? -1 : 1);
    }
    const arriving = since > 0.3 && since < flight;
    if ((arriving || clock < faceUntil) && !dragging) {
      // Show the name on the way in, and to someone typing it.
      const front = Math.round(angle / (Math.PI * 2)) * Math.PI * 2;
      angle += (front - angle) * Math.min(1, dt * 2.6);
      spinSpeed *= 1 - Math.min(1, dt * 4);
    }
    // While a finger holds the cake, only the finger turns it.
    if (dragging !== "turn") angle += spinSpeed * dt;
    spinner.rotation.y = angle;
    if (since > flight + 0.5 && served < 1) {
      if (!served) cake!.part(true);
      served = still ? 1 : Math.min(1, served + dt / serving);
    }
    placeSlice();
    trolley.updateMatrixWorld();

    gusts.forEach((gust) => (gust.age += dt));
    gusts = gusts.filter((gust) => gust.age < 1);
    winds = gusts.slice();
    if (breath > 0)
      winds.push({ x: 0, z: 2.4, dx: 0, dz: -1, speed: 0.55 + breath * 0.55 });
    if (burning && !sweep)
      wentOut(
        blow(
          fires,
          turn(candles, angle),
          winds,
          dt,
          Math.max(1, swipes) + breathTime / 1.2,
        ),
      );

    let glow = 0,
      glowX = 0,
      glowZ = 0;
    cake!.wicks.forEach((_, i) => {
      wickAt(i);
      const flame = fires[i];
      flames.set(
        i,
        point,
        flame.lit ? flame.heat : 0,
        flame.leanX,
        flame.leanZ,
      );
      glow += flame.heat;
      glowX += point.x * flame.heat;
      glowZ += point.z * flame.heat;
    });
    for (let i = fires.length; i < 12; i++) flames.set(i, point, 0, 0, 0);
    flames.show(still ? 0 : clock);
    ribbons.show(clock);
    const flicker = still
      ? 1
      : 1 + 0.05 * Math.sin(clock * 11) + 0.04 * Math.sin(clock * 17.3);
    candleGlow.intensity = glow ? 7.5 * Math.pow(glow, 0.45) * flicker : 0;
    if (glow)
      candleGlow.position.set(
        glowX / glow,
        cakeTop + 1.25,
        glowZ / glow + 0.35,
      );

    for (let i = smoking.length - 1; i >= 0; i--) {
      const { from, index } = smoking[i];
      const age = clock - from;
      if (age > 1.1) {
        smoking.splice(i, 1);
        continue;
      }
      if (Math.floor(age / 0.1) === Math.floor((age - dt) / 0.1) && age > dt)
        continue;
      wickAt(index);
      smoke.puff(point, fires[index].leanX * 0.8, fires[index].leanZ * 0.8);
    }
    smoke.step(dt, windNear);

    let journey = 0,
      day = 0;
    if (since >= 0) {
      day = still ? 1 : smooth((since - 0.06) / 0.5);
      journey = still ? 1 : smooth((since - 0.3) / (flight - 0.3));
      fireworks(since);
      trolley.position.z = partyEnd * journey;
      if (journey === 1 && !announced) {
        announced = true;
        options.onParty?.();
      }
      if (!still) {
        paper.step(dt, blowPaper);
        for (let i = 0; i < scraps; i++) {
          point.fromArray(paper.position, i * 3);
          quaternion.fromArray(paper.rotation, i * 4);
          matrix.compose(point, quaternion, size);
          paperMesh.setMatrixAt(i, matrix);
        }
        paperMesh.instanceMatrix.needsUpdate = true;
      }
    }
    paperMesh.visible = since >= 0 && !still;
    party.step(clock, dt, since, blowPaper);
    pose(journey, day);
  }

  // Shaders compile in the background, then one full-daylight frame with
  // nothing culled uploads the rest, so the reveal has nothing left to load.
  for (let i = 0; i < scraps; i++) paperMesh.setMatrixAt(i, matrix);
  party.step(0, 0, 9, blowPaper);
  pose(1, 1);
  const culled: Object3D[] = [];
  scene.traverse((thing) => {
    if (!thing.frustumCulled) return;
    thing.frustumCulled = false;
    culled.push(thing);
  });
  await breather();
  await renderer.compileAsync(scene, camera);
  renderer.setSize(8, 8, false);
  renderer.render(scene, camera);
  culled.forEach((thing) => (thing.frustumCulled = true));
  resize();
  clock = 0;
  shift = 0;

  let frame = 0,
    last = 0,
    slow = 0,
    frames = 0;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const gap = Math.min(0.1, (now - last) / 1000);
    last = now;
    let left = gap;
    while (left > 0) {
      const dt = Math.min(left, 1 / 50);
      step(dt);
      left -= dt;
    }
    slow += gap;
    if (++frames >= 45) {
      const next = tune((slow / frames) * 1000);
      if (next !== sharpness) renderer.setPixelRatio((sharpness = next));
      slow = frames = 0;
    }
    // Resizing clears the canvas, so it has to come right before drawing.
    if (resized) resize();
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function run() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    last = performance.now();
    slow = frames = 0;
    frame = requestAnimationFrame(tick);
  }

  let dragging: "turn" | "wind" | null = null;
  let finger: number | undefined;
  let grab: Grab = "air";
  let startX = 0,
    startY = 0,
    startTime = 0,
    lastX = 0,
    lastTime = 0,
    blew: Gust | null = null;
  const caster = new Raycaster(),
    spot = new Vector2();
  const perUnit = () => {
    // CSS pixels one cake unit covers, at the cake.
    const far = camera.position.distanceTo(target);
    return height / (2 * far * Math.tan((camera.fov * Math.PI) / 360));
  };
  function down(event: PointerEvent) {
    if (finger !== undefined && !event.isPrimary) return;
    if (event.button && event.pointerType === "mouse") return;
    finger = event.pointerId;
    canvas.setPointerCapture(finger);
    const box = canvas.getBoundingClientRect();
    startX = lastX = event.clientX;
    startY = event.clientY;
    startTime = lastTime = event.timeStamp;
    blew = null;
    dragging = null;
    spot.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    caster.setFromCamera(spot, camera);
    grip.position.z = trolley.position.z;
    grip.updateMatrixWorld();
    grab = !playable || caster.intersectObject(grip).length ? "cake" : "air";
    if (grab === "cake") spinSpeed = 0;
    idle = 0;
  }
  function move(event: PointerEvent) {
    if (event.pointerId !== finger) return;
    idle = 0;
    const dx = event.clientX - startX,
      dy = event.clientY - startY;
    dragging ??= playable
      ? gestureFor(grab, dx, dy)
      : Math.abs(dx) > 4
        ? "turn"
        : null;
    if (dragging === "turn") {
      const by = (event.clientX - lastX) / (perUnit() * 1.7);
      const dt = Math.max(1, event.timeStamp - lastTime) / 1000;
      angle += by;
      spinSpeed = spinSpeed * 0.6 + clamp(by / dt, -14, 14) * 0.4;
      lastX = event.clientX;
      lastTime = event.timeStamp;
      return;
    }
    if (dragging !== "wind") return;
    if (blew) {
      // Fanning back the other way is a new swipe.
      if (dx * blew.dx + dy * blew.dz < 0) blew = null;
      startX = event.clientX;
      startY = event.clientY;
      startTime = event.timeStamp;
      return;
    }
    if (Math.hypot(dx, dy) > 55) puff(event, dx, dy);
  }
  function puff(event: PointerEvent, dx: number, dy: number) {
    const box = canvas.getBoundingClientRect();
    const middle = startX + dx / 2 - box.left - width / 2;
    blew = gustFrom(dx, dy, event.timeStamp - startTime, middle / perUnit());
    startX = event.clientX;
    startY = event.clientY;
    startTime = event.timeStamp;
    if (!blew) return;
    swipes++;
    send(blew);
  }
  function up(event: PointerEvent) {
    if (event.pointerId !== finger) return;
    if (dragging === "wind" && !blew && event.type === "pointerup")
      puff(event, event.clientX - startX, event.clientY - startY);
    if (event.timeStamp - lastTime > 90) spinSpeed = 0;
    finger = undefined;
    dragging = null;
  }
  canvas.style.touchAction = playable ? "none" : "pan-y";
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  document.addEventListener("visibilitychange", run);

  run();

  return {
    dress,
    frame(above, below) {
      top = above;
      bottom = below;
    },
    breathe(strength) {
      breath = outAt === undefined && !sweep ? clamp(strength, 0, 1) : 0;
    },
    putOut() {
      if (sweep || outAt !== undefined) return;
      sweep = {
        started: clock,
        delays: revealTiming(fires.length, still).delays,
      };
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      clearTimeout(lost);
      document.removeEventListener("visibilitychange", run);
      watcher.disconnect();
      cake?.dispose();
      party.dispose();
      cloth.dispose();
      china.geometry.dispose();
      china.material.dispose();
      mirror.dispose();
      for (const mesh of [flames.mesh, smoke.mesh, ribbons.mesh, paperMesh]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
