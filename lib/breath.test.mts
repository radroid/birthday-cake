import { test } from "node:test";
import assert from "node:assert/strict";
import { breath } from "./breath.ts";
test("A sustained rise above room noise counts, a click does not", () => {
  const listen = breath();
  for (let ms = 0; ms < 800; ms += 50) assert.equal(listen(ms, 0.04), false);
  assert.equal(listen(800, 0.3), false);
  assert.equal(listen(850, 0.04), false);
  for (let ms = 900; ms < 1200; ms += 50) listen(ms, 0.16);
  assert.equal(listen(1200, 0.16), true);
});
