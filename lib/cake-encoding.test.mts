import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cakeFromPath,
  generateCakeUrl,
  decodeCakeData,
} from "./cake-encoding.ts";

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

test("Only the matching link generation opens in each location", () => {
  const current =
    "/#v1.eyJuIjoiTHVtaSDwn4y8IiwibSI6IkhlcmXigJlzIHRvIG1vcmUgbWlkbmlnaHQgcGFuY2FrZXMgdG9nZXRoZXIhIPCfpZ7wn5KbIiwiYSI6NX0";
  const legacy = "eyJtIjoiQ2Fm6SIsImEiOjEwMCwicyI6InZhbmlsbGEifQ";
  assert.deepEqual(cakeFromPath(current), {
    name: "Lumi 🌼",
    message: "Here’s to more midnight pancakes together! 🥞💛",
    age: 5,
  });
  assert.equal(cakeFromPath("/cake/" + legacy + "/")?.message, "Café");
  for (const path of [
    "/#" + legacy,
    "/cake/" + current.slice(2),
    current.replace("v1", "v2"),
    current.slice(0, -1),
  ])
    assert.equal(cakeFromPath(path), null);
});
