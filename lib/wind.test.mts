import { test } from "node:test";
import assert from "node:assert/strict";
import { arrange, blow, light, turn, type Gust } from "./wind.ts";

const front = (speed: number): Gust => ({
  x: 0,
  z: 2.4,
  dx: 0,
  dz: -1,
  speed,
  age: 0,
});
/** Runs one gust from the viewer's side and lets the flames settle. */
function swipe(
  flames: ReturnType<typeof light>,
  candles: ReturnType<typeof arrange>,
  speed: number,
  swipes = 1,
) {
  const gust = front(speed);
  for (let i = 0; i < 90; i++) {
    blow(flames, candles, [gust], 1 / 60, swipes);
    gust.age! += 1 / 60;
  }
}
const lit = (flames: ReturnType<typeof light>) =>
  flames.flatMap((flame, i) => (flame.lit ? [i] : []));

test("Three or more candles put one in the centre, digits stand in a row", () => {
  assert.deepEqual(
    [1, 2, 3, 12].map((n) => arrange(n).filter((c) => c.centre).length),
    [1, 0, 1, 1],
  );
  assert.equal(arrange(12).length, 12);
  const row = arrange(3, true);
  assert.ok(row.every((c) => !c.centre && c.z === 0));
  assert.ok(row[0].x < row[1].x && row[1].x < row[2].x);
});
test("A strong swipe takes the near candles and leaves the back and the centre", () => {
  for (const count of [5, 8, 12]) {
    const candles = arrange(count),
      flames = light(count);
    swipe(flames, candles, 1);
    const left = lit(flames);
    assert.ok(left.length < count, `${count}: something went out`);
    assert.ok(
      left.some((i) => candles[i].centre),
      `${count}: the centre is still lit`,
    );
    const nearest = candles.reduce(
      (a, b, i) => (b.z > candles[a].z ? i : a),
      0,
    );
    const farthest = candles.reduce(
      (a, b, i) => (b.z < candles[a].z ? i : a),
      0,
    );
    assert.ok(!flames[nearest].lit, `${count}: the nearest went out`);
    assert.ok(flames[farthest].lit, `${count}: the farthest is still lit`);
  }
});
test("Turning the cake brings the back candles within reach", () => {
  const candles = arrange(5),
    flames = light(5);
  swipe(flames, candles, 1);
  swipe(flames, turn(candles, Math.PI), 1);
  assert.deepEqual(
    lit(flames).map((i) => candles[i].centre),
    [true],
  );
  swipe(flames, candles, 1);
  assert.deepEqual(lit(flames), []);
});
test("A weak puff bends a flame and lets it recover", () => {
  const candles = arrange(1),
    flames = light(1),
    gust = front(0.35);
  let lean = 0;
  for (let i = 0; i < 90; i++) {
    blow(flames, candles, [gust], 1 / 60, 1);
    gust.age! += 1 / 60;
    lean = Math.min(lean, flames[0].leanZ);
  }
  assert.ok(lean < -0.15);
  assert.ok(flames[0].lit && flames[0].heat > 0.95);
});
test("Six decent swipes finish any cake without turning it", () => {
  for (let count = 1; count <= 12; count++) {
    const flames = light(count);
    for (let n = 1; n <= 6; n++) swipe(flames, arrange(count), 0.8, n);
    assert.deepEqual(lit(flames), [], `${count} candles`);
  }
});
test("Number candles go out in two swipes without turning the cake", () => {
  const flames = light(3);
  swipe(flames, arrange(3, true), 1, 1);
  swipe(flames, arrange(3, true), 1, 2);
  assert.deepEqual(lit(flames), []);
});
test("blow reports each candle once, when it goes out", () => {
  const candles = arrange(5),
    flames = light(5),
    out: number[] = [];
  const steady = { x: 0, z: 2.4, dx: 0, dz: -1, speed: 1.3 };
  for (let i = 0; i < 600; i++)
    out.push(...blow(flames, turn(candles, i / 60), [steady], 1 / 60, 1));
  assert.deepEqual(out.toSorted(), [0, 1, 2, 3, 4]);
  assert.ok(candles[out[4]].centre, "the centre goes last");
});
