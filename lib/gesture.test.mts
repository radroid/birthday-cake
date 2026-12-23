import { test } from "node:test";
import assert from "node:assert/strict";
import { gestureFor, gustFrom } from "./gesture.ts";

test("Sideways on the cake turns it, every other swipe is wind", () => {
  assert.equal(gestureFor("cake", 30, 8), "turn");
  assert.equal(gestureFor("cake", 6, -30), "wind");
  assert.equal(gestureFor("air", 30, 2), "wind");
  assert.equal(gestureFor("air", -2, -30), "wind");
  assert.equal(gestureFor("cake", 4, 3), null);
});
test("Wind blows the way the finger moved", () => {
  const away = gustFrom(0, -160, 120, 0)!;
  assert.ok(away.dz < -0.99 && Math.abs(away.dx) < 0.01 && away.z > 0);
  const right = gustFrom(160, 0, 120, 0)!;
  assert.ok(right.dx > 0.99 && right.x < 0);
});
test("A flick is stronger than a push, and a slow drag is no wind", () => {
  const flick = gustFrom(0, -200, 90, 0)!,
    push = gustFrom(0, -200, 260, 0)!;
  assert.ok(flick.speed > push.speed);
  assert.equal(gustFrom(0, -200, 2000, 0), null);
  assert.equal(gustFrom(0, 0, 0, 0), null);
});
