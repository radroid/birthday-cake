import { test } from "node:test";
import assert from "node:assert/strict";
import { confetti } from "./confetti.ts";

/** Repeatable numbers in [0, 1). */
function dice(seed = 7) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const still = () => {};
const count = 60;
function dropped(height: number) {
  const paper = confetti(count, dice());
  paper.burst(count, { x: 0, y: height, z: 0 }, { x: 0, y: 0, z: 0 }, 0.5);
  return paper;
}
const mean = (values: Float32Array, axis: number) => {
  let sum = 0;
  for (let i = axis; i < values.length; i += 3) sum += values[i];
  return sum / (values.length / 3);
};

test("Paper drifts down instead of dropping like a stone", () => {
  const paper = dropped(9);
  for (let i = 0; i < 120; i++) paper.step(1 / 60, still);
  const y = mean(paper.position, 1);
  for (let i = 0; i < 60; i++) paper.step(1 / 60, still);
  const fall = y - mean(paper.position, 1);
  assert.ok(fall > 0.8 && fall < 3, `fell ${fall} in a second`);
});
test("Every piece tumbles, then ends up flat on the ground", () => {
  const paper = dropped(4);
  const before = paper.rotation.slice();
  for (let i = 0; i < 40; i++) paper.step(1 / 60, still);
  let turned = 0;
  for (let i = 0; i < count; i++) {
    let dot = 0;
    for (let k = 0; k < 4; k++)
      dot += before[i * 4 + k] * paper.rotation[i * 4 + k];
    if (Math.abs(dot) < 0.97) turned++;
  }
  assert.ok(turned > count * 0.8, `${turned} tumbled`);
  for (let i = 0; i < 900; i++) paper.step(1 / 60, still);
  for (let i = 0; i < count; i++) {
    const [x, y] = paper.rotation.subarray(i * 4, i * 4 + 4);
    assert.ok(Math.abs(paper.position[i * 3 + 1]) < 0.05);
    // The paper's normal is +Z, so its height is 2(yz - xw); flat means ±1.
    const z = paper.rotation[i * 4 + 2],
      w = paper.rotation[i * 4 + 3];
    assert.ok(Math.abs(2 * (y * z - x * w)) > 0.98);
  }
});
test("A gust carries falling paper downwind", () => {
  const paper = dropped(9);
  for (let i = 0; i < 60; i++)
    paper.step(1 / 60, (_x, _y, _z, out) => {
      out.x = 3;
    });
  assert.ok(mean(paper.position, 0) > 1.2);
});
test("A cannon shot stays finite and slows in the air", () => {
  const paper = confetti(count, dice());
  paper.burst(count, { x: 0, y: 0, z: 0 }, { x: 0, y: 16, z: 0 }, 2);
  let top = 0;
  for (let i = 0; i < 240; i++) {
    paper.step(1 / 60, still);
    top = Math.max(top, mean(paper.position, 1));
  }
  assert.ok(paper.position.every(Number.isFinite));
  // Without air, 16 u/s would climb 13 units.
  assert.ok(top > 0.8 && top < 8, `climbed ${top}`);
});
