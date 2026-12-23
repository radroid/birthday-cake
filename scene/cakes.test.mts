import { test } from "node:test";
import assert from "node:assert/strict";
import { InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from "three";
import { flavours, type Style } from "../lib/flavours.ts";
import { sliceHalf } from "../lib/slice.ts";
import { arrange } from "../lib/wind.ts";
import { bakeCake } from "./cake.ts";
import { recipes } from "./cakes/index.ts";
import { cakeHeight, standRadius } from "./size.ts";

// Textures are drawn on a canvas, which tests do not have.
const pen = new Proxy({} as Record<string | symbol, unknown>, {
  get: (own, key) =>
    key in own
      ? own[key]
      : key === "measureText"
        ? () => ({ width: 300 })
        : /^create.*Gradient$/.test(String(key))
          ? () => ({ addColorStop() {} })
          : () => {},
});
Object.assign(globalThis, {
  document: {
    createElement: () => ({ getContext: () => ((pen.canvas = {}), pen) }),
  },
});

function meshes(group: Object3D) {
  const found: Mesh[] = [];
  group.updateMatrixWorld(true);
  group.traverse((thing) => {
    if (thing instanceof Mesh) found.push(thing);
  });
  return found;
}
function triangles(mesh: Mesh) {
  const { index, attributes } = mesh.geometry;
  const each = (index?.count ?? attributes.position.count) / 3;
  return each * (mesh instanceof InstancedMesh ? mesh.count : 1);
}
/** Every corner of a mesh, where it really is on the cake. */
function* corners(mesh: Mesh) {
  const spot = mesh.geometry.getAttribute("position");
  const copies = mesh instanceof InstancedMesh ? mesh.count : 1;
  const matrix = new Matrix4(),
    point = new Vector3();
  for (let copy = 0; copy < copies; copy++) {
    if (mesh instanceof InstancedMesh) mesh.getMatrixAt(copy, matrix);
    for (let i = 0; i < spot.count; i++)
      yield point
        .fromBufferAttribute(spot, i)
        .applyMatrix4(matrix)
        .applyMatrix4(mesh.matrixWorld);
  }
}

for (const flavour of Object.keys(flavours) as Style[]) {
  test(`${flavour}: bakes, stays light enough for a phone and cuts cleanly`, () => {
    assert.ok(recipes[flavour].height <= cakeHeight);
    for (const candles of [arrange(5), arrange(12), arrange(2, true)]) {
      const cake = bakeCake({
        flavour,
        candles,
        digits: candles.length === 2 ? "40" : undefined,
      });
      const all = [...meshes(cake.group), ...meshes(cake.slice)];
      const total = all.reduce((sum, mesh) => sum + triangles(mesh), 0);
      assert.ok(total < 145_000, `${Math.round(total / 1000)}k triangles`);

      // Both sides of the cut meet until the slice leaves.
      const edges = [new Set<string>(), new Set<string>()];
      const near = ({ x, y, z }: Vector3) =>
        [x, y, z].map((n) => Math.round(n * 200)).join();
      [cake.group, cake.slice].forEach((group, which) => {
        for (const mesh of meshes(group)) {
          if (!mesh.name.startsWith("skin")) continue;
          for (const point of corners(mesh)) {
            const off = Math.atan2(point.x, point.z) - cake.middle;
            const past = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
            if (Math.abs(past - sliceHalf) < 1e-4 && point.y > 0.01)
              edges[which].add(near(point));
          }
        }
      });
      const alone = [...edges[1]].filter((point) => !edges[0].has(point));
      assert.ok(
        alone.length < edges[1].size * 0.05,
        `${alone.length} of ${edges[1].size} points on the cut do not meet`,
      );

      let over = 0;
      for (const mesh of meshes(cake.slice))
        for (const { x, y, z } of corners(mesh)) {
          assert.ok(Number.isFinite(x + y + z));
          const off = Math.atan2(x, z) - cake.middle;
          const past =
            Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) - sliceHalf;
          const r = Math.hypot(x, z);
          if (past > 0 && r > 0.2)
            over = Math.max(over, past > Math.PI / 2 ? r : r * Math.sin(past));
        }
      assert.ok(over < 0.075, `sticks out ${over.toFixed(2)}`);

      // The rim stands 0.085 above the stand, just inside its edge.
      let widest = 0;
      for (const mesh of meshes(cake.group))
        if (mesh.name !== "plate")
          for (const { x, y, z } of corners(mesh))
            if (y < cake.lift + 0.085)
              widest = Math.max(widest, Math.hypot(x, z));
      assert.ok(widest < standRadius - 0.04, `${widest.toFixed(2)} wide`);
      cake.dispose();
    }
  });
}
