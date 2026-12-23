import { test } from "node:test";
import assert from "node:assert/strict";
import { sharpnessFor } from "./sharpness.ts";

/** Feeds frame times that depend on the sharpness in use. */
function run(start: number, frame: (sharpness: number) => number) {
  const tune = sharpnessFor(start);
  let sharpness = start;
  for (let i = 0; i < 12; i++) sharpness = tune(frame(sharpness));
  return sharpness;
}
test("A smooth phone keeps full sharpness", () => {
  assert.equal(
    run(2, () => 16.7),
    2,
  );
});
test("A phone held at 30 frames a second to save power stays sharp", () => {
  assert.equal(
    run(2, () => 33.3),
    2,
  );
});
test("A phone that struggles gives up only as much sharpness as it needs", () => {
  const speed = (sharpness: number) => Math.max(16.7, sharpness ** 2 * 10);
  assert.equal(run(2, speed), 1.4);
  assert.equal(
    run(2, (sharpness) => sharpness ** 2 * 22),
    1,
  );
});
