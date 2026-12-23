import {
  BackSide,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type WebGLRenderer,
} from "three";

/** A dim room with three soft lamps, for reflections in icing and china. */
export function reflections(renderer: WebGLRenderer) {
  const room = new Scene();
  const parts: Mesh[] = [];
  const glow = (color: string, power: number) => {
    const material = new MeshBasicMaterial({ side: BackSide });
    material.color.set(color).multiplyScalar(power);
    return material;
  };
  parts.push(new Mesh(new SphereGeometry(10, 24, 16), glow("#c79aa8", 0.55)));
  const lamps: [number, number, number, number, string, number][] = [
    [-5, 6, 3, 2.2, "#fff2dc", 9],
    [6, 4, 4, 1.4, "#ffd2b0", 7],
    [1, 7, -5, 2, "#d6ecff", 6],
  ];
  for (const [x, y, z, size, color, power] of lamps) {
    const lamp = new Mesh(new SphereGeometry(size, 16, 12), glow(color, power));
    (lamp.material as MeshBasicMaterial).side = DoubleSide;
    lamp.position.set(x, y, z);
    parts.push(lamp);
  }
  room.add(...parts);
  const maker = new PMREMGenerator(renderer);
  const target = maker.fromScene(room, 0.03);
  maker.dispose();
  parts.forEach((part) => {
    part.geometry.dispose();
    (part.material as MeshBasicMaterial).dispose();
  });
  return target;
}
