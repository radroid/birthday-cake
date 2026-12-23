import { test } from "node:test";
import assert from "node:assert/strict";
import { generateCakeUrl, decodeCakeData } from "./cake-encoding.ts";

test("A cake keeps its name and note in any language", () => {
  const cake = { name: "花🌷", message: "जन्मदिन مبارक 🎂 مرحبا", age: 6 };
  const url = generateCakeUrl(cake);
  assert.ok(url.startsWith("/#"));
  assert.deepEqual(decodeCakeData(url.slice(2)), cake);
});

test("Old Latin-1 links still open with their original candle count", () => {
  assert.deepEqual(
    decodeCakeData(
      btoa('{"m":"Café","a":100,"s":"vanilla"}').replace(/=+$/, ""),
    ),
    { name: "", message: "Café", age: 100 },
  );
});
test("Damaged links and excessive input fail closed", () => {
  for (const value of [
    "!",
    "A".repeat(5000),
    btoa('{"m":"hi","a":1.5,"s":"vanilla"}'),
  ])
    assert.equal(decodeCakeData(value), null);
  for (const name of [" ", "a".repeat(41)])
    assert.throws(() => generateCakeUrl({ name, message: "hi", age: 3 }));
});
