import { test } from "node:test";
import assert from "node:assert/strict";
import { revealTiming } from "./reveal.ts";

test("Even twelve flames go out in sequence within a second before the note", () => {
  for (let count = 1; count <= 12; count++) {
    const { delays, revealAt } = revealTiming(count, false);
    assert.equal(delays.length, count);
    assert.equal(delays[0], 0);
    for (let i = 1; i < count; i++) assert.ok(delays[i] > delays[i - 1]);
    const last = delays[count - 1];
    assert.ok(last < 900);
    assert.ok(revealAt - last >= 300 && revealAt - last <= 600);
  }
});
test("Reduced motion reveals the gift immediately", () => {
  assert.deepEqual(revealTiming(3, true), { delays: [0, 0, 0], revealAt: 0 });
});
