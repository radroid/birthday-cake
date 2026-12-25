import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Shape,
  ShapeGeometry,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { sliceHalf } from "../lib/slice";
import type { Candle } from "../lib/wind";
import { cutFace, type Knife } from "./knife";
import { closed, dice, sheet, type Skin, type Spot } from "./shapes";
import { cakeRadius } from "./size";

/** How the birthday name is written on this cake. */
export type Writing =
  | { on: "side"; colour: string; edge: string; at: number }
  | { on: "plaque"; chocolate: string; colour: string };
export interface Recipe {
  /** From the plate to the top, at most `cakeHeight`. */
  height: number;
  bake(kit: Kit): Writing;
}
type Disposable = { dispose(): void };

/**
 * What a recipe builds with. Everything it adds is split between the cake and
 * the slice, so a recipe never has to think about the knife.
 */
export class Kit {
  readonly body = new Group();
  readonly slice = new Group();
  /** Repeatable, so every phone bakes the same cake. */
  readonly random = dice(17);
  private readonly faces: Mesh[] = [];
  private readonly trash = new Set<Disposable>();
  private readonly poser = new Object3D();
  constructor(
    readonly height: number,
    private readonly candles: Candle[],
    /** The direction the slice points in. */
    readonly middle: number,
  ) {}

  keep<T extends Disposable>(thing: T) {
    this.trash.add(thing);
    return thing;
  }
  dispose() {
    this.trash.forEach((thing) => thing.dispose());
  }
  matte(
    look: ConstructorParameters<typeof MeshStandardMaterial>[0] & object,
  ): MeshStandardMaterial {
    return this.keep(new MeshStandardMaterial({ roughness: 0.6, ...look }));
  }
  /** Glaze, syrup and tempered chocolate. */
  glossy(
    look: ConstructorParameters<typeof MeshPhysicalMaterial>[0] & object,
  ): MeshPhysicalMaterial {
    return this.keep(
      new MeshPhysicalMaterial({
        roughness: 0.35,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        ...look,
      }),
    );
  }
  add(
    geometry: BufferGeometry,
    material: Material,
    cast = true,
    group = this.body,
  ) {
    const mesh = new Mesh(this.keep(geometry), this.keep(material));
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  /** A surface all the way around the cake. */
  skin(
    skin: Skin,
    material: Material,
    look: {
      columns?: number;
      rows?: number;
      paint?: (color: Color, spot: Spot) => void;
      flat?: boolean;
      cast?: boolean;
    } = {},
  ) {
    const { columns = 120, rows = 20, cast = true } = look;
    const from = this.middle - sliceHalf,
      to = this.middle + sliceHalf;
    const few = Math.ceil(columns / 10);
    const whole = closed(skin, from);
    const body = sheet(
        whole,
        to,
        from + Math.PI * 2,
        columns - few,
        rows,
        look,
      ),
      slice = sheet(whole, from, to, few, rows, look);
    this.add(body, material, cast).name = "skin";
    this.add(slice, material, cast, this.slice).name = "skin";
  }
  /** What the knife shows inside `outline`. */
  inside(outline: Skin, draw: (knife: Knife) => void) {
    const map = this.keep(cutFace(this.height, draw));
    const material = this.matte({
      map,
      bumpMap: map,
      bumpScale: 1.4,
      roughness: 0.75,
      side: DoubleSide,
    });
    for (const side of [-1, 1]) {
      const angle = this.middle + side * sliceHalf;
      const shape = new Shape();
      shape.moveTo(0, 0);
      const edge = 48;
      for (let i = 0; i <= edge; i++) shape.lineTo(...outline(angle, i / edge));
      shape.lineTo(0, outline(angle, 1)[1]);
      const face = new ShapeGeometry(shape);
      const spot = face.getAttribute("position"),
        uv = face.getAttribute("uv");
      for (let i = 0; i < spot.count; i++)
        uv.setXY(i, spot.getX(i) / cakeRadius, spot.getY(i) / this.height);
      for (const group of [this.body, this.slice]) {
        const mesh = this.add(face, material, true, group);
        mesh.rotation.y = angle - Math.PI / 2;
        this.faces.push(mesh);
      }
    }
  }
  /** Nobody can see between the slice and the cake until they part. */
  part(apart: boolean) {
    this.faces.forEach((face) => (face.visible = apart));
  }
  /** Where piece `i` of a ring of `count` goes, lined up with the slice. */
  round(i: number, count: number) {
    return this.middle + (i / count) * Math.PI * 2;
  }
  /** Whether something this wide would stand clear of every candle. */
  free(x: number, z: number, radius: number) {
    return this.candles.every(
      (candle) => Math.hypot(candle.x - x, candle.z - z) > radius + 0.07,
    );
  }
  /**
   * Many small pieces. `pose` places one, and returns its tint or `false` to
   * leave it out.
   */
  many(
    geometry: BufferGeometry,
    material: Material,
    count: number,
    pose: (i: number, at: Object3D) => string | false | void,
    cast = true,
  ) {
    this.keep(geometry);
    this.keep(material);
    const { poser } = this;
    const heaps: { matrix: Matrix4; tint?: string }[][] = [[], []];
    for (let i = 0; i < count; i++) {
      poser.position.set(0, 0, 0);
      poser.rotation.set(0, 0, 0);
      poser.scale.setScalar(1);
      const tint = pose(i, poser);
      if (tint === false) continue;
      poser.updateMatrix();
      const { x, z } = poser.position;
      const off = Math.atan2(x, z) - this.middle;
      const cut =
        Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < sliceHalf;
      heaps[cut ? 1 : 0].push({
        matrix: poser.matrix.clone(),
        tint: tint || undefined,
      });
    }
    const color = new Color();
    heaps.forEach((heap, which) => {
      if (!heap.length) return;
      const mesh = new InstancedMesh(geometry, material, heap.length);
      heap.forEach(({ matrix, tint }, i) => {
        mesh.setMatrixAt(i, matrix);
        if (tint) mesh.setColorAt(i, color.set(tint));
      });
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      this.keep(mesh);
      (which ? this.slice : this.body).add(mesh);
    });
  }
  /** Moves `at` to a spot on the cake, and turns it to face outwards. */
  set(at: Object3D, angle: number, r: number, y: number) {
    at.position.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
    at.rotation.set(0, angle, 0, "YXZ");
  }
  texture(texture: Texture) {
    return this.keep(texture);
  }
}
