/**
 * Bakes cakes side by side, to compare them with photos of real ones.
 *
 *   ?cakes=lemon,mango   which ones, all by default
 *   &view=whole|slice|top|pair
 *   &light=day|night  &candles=5  &turn=0.4  &size=420
 */
import {
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
  Color,
} from "three";
import { flavours, isStyle, type Style } from "../lib/flavours";
import { arrange } from "../lib/wind";
import { bakeCake } from "../scene/cake";
import { reflections } from "../scene/reflections";

const asked = new URLSearchParams(location.search);
const number = (name: string, usual: number) =>
  Number(asked.get(name) ?? usual);
const list = asked.get("cakes")?.split(",").filter(isStyle);
const cakes = list?.length ? list : (Object.keys(flavours) as Style[]);
const view = asked.get("view") ?? "whole",
  night = asked.get("light") === "night",
  size = number("size", 420);

const renderer = new WebGLRenderer({
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
renderer.toneMapping = NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(2);

function shoot(flavour: Style, look: string, edge: number, clear = false) {
  const scene = new Scene();
  if (!clear) scene.background = new Color(night ? "#2a0a22" : "#cfe6e2");
  const room = reflections(renderer);
  scene.environment = room.texture;
  scene.environmentIntensity = night ? 0.2 : 0.7;
  const sun = new DirectionalLight(
    night ? "#b9a4ff" : "#fff5e6",
    night ? 0.4 : 3.1,
  );
  sun.position.set(-5, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
  scene.add(sun, new HemisphereLight("#f2f6ff", "#ffe6cf", night ? 0.3 : 1.9));
  if (night) {
    const glow = new PointLight("#ff9a45", 15, 0, 1.7);
    glow.position.set(0, 2.4, 0.35);
    const key = new PointLight("#ffb592", 17, 0, 1.6);
    key.position.set(-2.2, 2.2, 5);
    scene.add(glow, key);
  }
  renderer.toneMappingExposure = night ? 1 : 1.14;

  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const candles = arrange(number("candles", 5));
  const cake = bakeCake({ flavour, candles });
  cake.write(asked.get("name") ?? "Amara", asked.get("font") ?? "Georgia");
  const { group, slice, middle, lift } = cake;
  const turn = number("turn", 0);
  if (look === "slice") {
    cake.part(true);
    scene.add(slice);
    // Its cut face to the camera, its crust to the right.
    slice.rotation.y = Math.PI / 2 - middle + 0.62;
    const out = new Vector3(0.8, 0, 0).applyAxisAngle(
      new Vector3(0, 1, 0),
      0.62,
    );
    slice.position.set(-out.x, -lift, -out.z);
    if (clear)
      slice.traverse((thing) => (thing.visible &&= thing.name !== "candle"));
    camera.position.set(0, 1.9, 5.4);
    camera.lookAt(0, 0.62, 0);
    if (clear) {
      camera.lookAt(0, 0.84, 0);
      camera.fov = 22.5;
      camera.updateProjectionMatrix();
    }
  } else {
    scene.add(group);
    group.rotation.y = turn;
    if (look === "pair") {
      cake.part(true);
      group.rotation.y = -middle + 0.5;
    } else {
      scene.add(slice);
      slice.rotation.y = turn;
    }
    if (look === "top") camera.position.set(0, 9, 3);
    else camera.position.set(0, 4.6, 8.2);
    camera.lookAt(0, look === "top" ? 1 : 1.05, 0);
  }
  renderer.setSize(edge, edge);
  renderer.render(scene, camera);
  const picture = document.createElement("canvas");
  picture.width = picture.height = edge * 2;
  picture.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
  picture.style.width = `${edge}px`;
  const triangles = renderer.info.render.triangles;
  cake.dispose();
  room.dispose();
  sun.dispose();
  return { picture, triangles };
}

/** Pictures for the menu, sent to serve.mjs to save. */
async function savePictures() {
  for (const flavour of cakes) {
    const { picture } = shoot(flavour, "slice", 120, true);
    const blob = await new Promise<Blob | null>((done) =>
      picture.toBlob(done, "image/webp", 0.82),
    );
    await fetch(`/save/${flavour}`, { method: "POST", body: blob });
  }
  return `Saved ${cakes.length} pictures`;
}
Object.assign(window, { savePictures });

for (const flavour of cakes) {
  const started = performance.now();
  const { picture, triangles } = shoot(flavour, view, size);
  const figure = document.createElement("figure");
  figure.append(
    picture,
    `${flavour} · ${Math.round(performance.now() - started)} ms · ${Math.round(triangles / 1000)}k`,
  );
  document.querySelector("main")!.append(figure);
}
document.title = "Baked";
