import { test } from "node:test";
import assert from "node:assert/strict";
import { sliceHalf, sliceMiddle } from "../lib/slice";
import { arrange } from "../lib/wind";
import { dish, reach, serve, turnTo } from "./serving";
import {
  cakeHeight,
  cakeRadius,
  plateTop,
  standRadius,
  tableDeep,
  tableTop,
  tableWide,
} from "./size";

const lifts = [0, 0.2, 0.45];
const cut = sliceMiddle(arrange(12));

/** The outline of a slice's base, tip first. */
function outline({ x, z, crust }: ReturnType<typeof serve>) {
  const spots: { x: number; z: number }[] = [];
  for (const side of [-1, -0.5, 0, 0.5, 1])
    for (let r = 0; r <= 10; r++) {
      const angle = crust + side * sliceHalf,
        far = (r / 10) * cakeRadius;
      spots.push({
        x: x - Math.sin(crust) * reach + Math.sin(angle) * far,
        z: z - Math.cos(crust) * reach + Math.cos(angle) * far,
      });
    }
  return spots;
}

test("A served slice stands on its plate, clear of the cake stand", () => {
  for (const lift of lifts) {
    const end = serve(1, cut, lift);
    assert.ok(end.y > tableTop && end.y < tableTop + 0.1);
    for (const { x, z } of outline(end)) {
      assert.ok(
        Math.hypot(x, z) > standRadius + 0.04,
        `${Math.hypot(x, z).toFixed(2)} from the middle of the stand`,
      );
      assert.ok(
        Math.hypot(x - dish.x, z - dish.z) < dish.flat,
        `${Math.hypot(x - dish.x, z - dish.z).toFixed(2)} from the plate's middle`,
      );
    }
  }
});

test("The little plate's foot is on the table", () => {
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const x = dish.x + Math.sin(angle) * dish.foot,
      z = dish.z + Math.cos(angle) * dish.foot;
    assert.ok(Math.hypot(x / tableWide, z / tableDeep) < 1);
  }
});

test("A slice reaches its plate without going through anything", () => {
  // Somebody may have turned the cake to any side by then.
  for (let turn = 0; turn < 16; turn++)
    for (const lift of lifts)
      for (let t = 0; t <= 60; t++) {
        const way = cut + (turn / 16) * Math.PI * 2;
        const at = serve(t / 60, way, lift);
        const top = plateTop + lift;
        for (const { x, z } of outline(at)) {
          const far = Math.hypot(x, z),
            off = Math.abs(turnTo(Math.atan2(x, z) - way));
          const where = `turn ${turn}, lift ${lift}, step ${t}`;
          if (far > 0.02 && far < cakeRadius - 0.01 && off > sliceHalf + 0.01)
            assert.ok(at.y > top + cakeHeight - lift, `cake: ${where}`);
          if (far < standRadius + 0.02)
            assert.ok(at.y > top - 0.001, `stand: ${where}`);
          if (Math.abs(far - standRadius + 0.03) < 0.05)
            assert.ok(at.y > top + 0.085, `rim: ${where}`);
        }
      }
});

test("Turning the cake while the slice is served never makes it jump", () => {
  for (let turn = 0; turn < 36; turn++)
    for (const spin of [-4, -1.5, 1.5, 4]) {
      const start = cut + (turn / 36) * Math.PI * 2;
      let last = serve(0, start, 0, start);
      for (let t = 1; t <= 114; t++) {
        const next = serve(t / 114, start + (spin * t) / 60, 0, start);
        const jump = Math.hypot(next.x - last.x, next.z - last.z);
        assert.ok(jump < 0.5, `${jump.toFixed(1)} in one frame`);
        assert.ok(Math.abs(turnTo(next.crust - last.crust)) < 0.3);
        last = next;
      }
      assert.ok(Math.hypot(last.x - dish.x, last.z - dish.z) < 0.001);
    }
});
