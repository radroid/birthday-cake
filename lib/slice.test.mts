import { test } from "node:test";
import assert from "node:assert/strict";
import { sliceHalf, sliceMiddle } from "./slice.ts";
import { arrange } from "./wind.ts";

const apart = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const wax = 0.056;

test("The knife never goes through a candle", () => {
  for (let count = 1; count <= 12; count++) {
    const candles = arrange(count);
    const middle = sliceMiddle(candles);
    for (const { x, z, centre } of candles) {
      if (centre) continue;
      const off = apart(Math.atan2(x, z), middle);
      const half = Math.asin(wax / Math.hypot(x, z));
      assert.ok(
        off + half < sliceHalf || off - half > sliceHalf,
        `${count} candles`,
      );
    }
  }
});
test("The slice comes from behind the name on the front", () => {
  for (let count = 1; count <= 12; count++)
    assert.ok(apart(sliceMiddle(arrange(count)), 0) - sliceHalf > 0.95);
  for (let count = 1; count <= 3; count++)
    assert.ok(apart(sliceMiddle(arrange(count, true)), 0) - sliceHalf > 0.95);
});
test("Number candles stay on the cake", () => {
  for (const count of [2, 3])
    for (const { x, z } of arrange(count, true))
      if (x)
        assert.ok(
          apart(Math.atan2(x, z), sliceMiddle(arrange(count, true))) >
            sliceHalf + 0.2,
        );
});
