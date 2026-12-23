import { test } from "node:test";
import assert from "node:assert/strict";
import { breath } from "./breath.ts";

function room(noise: number) {
  const listen = breath();
  for (let ms = 0; ms < 800; ms += 50)
    assert.equal(listen(ms, noise).strength, 0);
  return listen;
}
test("A sustained rise above room noise counts, a click does not", () => {
  const listen = room(0.04);
  assert.equal(listen(800, 0.3).sustained, false);
  assert.equal(listen(850, 0.04).sustained, false);
  for (let ms = 900; ms < 1200; ms += 50) listen(ms, 0.16);
  assert.equal(listen(1200, 0.16).sustained, true);
});
test("Blowing harder makes stronger wind, up to a limit", () => {
  const listen = room(0.02);
  const soft = listen(900, 0.06).strength,
    hard = listen(950, 0.2).strength,
    gale = listen(1000, 0.9).strength;
  assert.ok(soft > 0 && soft < hard && hard <= gale);
  assert.equal(gale, 1);
});
test("Loud music raises the bar instead of blowing the candles out", () => {
  const listen = room(0.12);
  assert.equal(listen(900, 0.2).strength, 0);
  assert.ok(listen(950, 0.4).strength > 0);
});
