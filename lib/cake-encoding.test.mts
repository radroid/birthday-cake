import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cakeFromPath,
  generateCakeUrl,
  decodeCakeData,
} from "./cake-encoding.ts";
import { flavours, menu, type Style } from "./flavours.ts";

test("A cake keeps its name and note in any language", () => {
  const cake = { name: "花🌷", message: "जन्मदिन مبارक 🎂 مرحبا", age: 6 };
  const url = generateCakeUrl(cake);
  assert.ok(url.startsWith("/#"));
  assert.deepEqual(decodeCakeData(url.slice(2)), {
    ...cake,
    style: "chocolate",
  });
});

test("Old Latin-1 links still open with their original candle count", () => {
  assert.deepEqual(
    decodeCakeData(
      btoa('{"m":"Café","a":100,"s":"vanilla"}').replace(/=+$/, ""),
    ),
    { name: "", message: "Café", age: 100, style: "vanilla" },
  );
});
test("Damaged links and excessive input fail closed", () => {
  for (const value of [
    "!",
    "A".repeat(5000),
    btoa('{"m":"hi","a":1.5,"s":"vanilla"}'),
  ])
    assert.equal(decodeCakeData(value), null);
  for (const name of ["a".repeat(51)])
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
    style: "chocolate",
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

const fragment = (json: string) =>
  "/#v1." + Buffer.from(json).toString("base64url");
test("Names and notes may stand alone up to their UTF-16 limits", () => {
  const name = "🎂".repeat(25),
    message = "福".repeat(200);
  assert.equal(
    generateCakeUrl({ name, message: "", age: 1 }),
    fragment(JSON.stringify({ n: name, a: 1 })),
  );
  assert.equal(
    cakeFromPath(fragment(JSON.stringify({ m: message, a: 12 })))?.message,
    message,
  );
  for (const item of [
    { n: name + "x" },
    { m: message + "x" },
    { n: " ", m: "\n" },
    { n: null },
    { m: 1 },
    { n: "\ud800" },
    { m: "\udc00" },
    { m: "\u0000" },
    { m: "\u0085" },
    { m: "x", s: "mint" },
    { m: "x", extra: true },
    { m: "x", s: null },
  ]) {
    assert.equal(
      cakeFromPath(fragment(JSON.stringify({ a: 1, ...item }))),
      null,
    );
  }
  for (const age of [0, 13, 2.5, "1", null])
    assert.equal(
      cakeFromPath(fragment(JSON.stringify({ m: "hi", a: age }))),
      null,
    );
  assert.throws(() => generateCakeUrl({ name: "", message: " ", age: 1 }));
  assert.throws(() =>
    generateCakeUrl({ name: "", message: message + "x", age: 1 }),
  );
});
test("Only permitted styles are written and chocolate is implicit", () => {
  for (const style of Object.keys(flavours) as Style[]) {
    const url = generateCakeUrl({
      name: "",
      message: "祝你\t快乐\r\n🎉",
      age: 12,
      style,
    });
    assert.equal(cakeFromPath(url)?.style, style);
    assert.equal(
      Buffer.from(url.slice(5), "base64url").toString().includes('"s"'),
      style !== "chocolate",
    );
  }
});
test("Flavours once sent in a link stay on the menu", () => {
  // Links live in chats for years, so these names can never change or go.
  for (const style of [
    "chocolate",
    "vanilla",
    "strawberry",
    "rainbow",
    "classic",
    "strawberries",
    "red-velvet",
    "cookies",
    "confetti",
    "lemon",
    "caramel",
    "raspberry",
    "tuxedo",
    "mango",
    "shortcake",
    "truffle",
    "caramel-crunch",
    "carrot",
    "nutty-chocolate",
  ])
    assert.equal(
      cakeFromPath(fragment(JSON.stringify({ n: "Ana", a: 5, s: style })))
        ?.style,
      style,
    );
  for (const style of ["constructor", "__proto__", "toString", "Classic", ""])
    assert.equal(
      cakeFromPath(fragment(JSON.stringify({ n: "Ana", a: 5, s: style }))),
      null,
    );
});
test("The menu offers every flavour once, with its own name", () => {
  const offered = menu.flatMap(({ cakes }) => cakes);
  assert.deepEqual(offered.toSorted(), Object.keys(flavours).toSorted());
  const names = offered.map((style) => flavours[style].name);
  assert.equal(new Set(names).size, names.length);
});
test("A payload is at most 1400 UTF-8 bytes and must be canonical", () => {
  const json = '{"m":"x","a":1}'.padEnd(1400);
  assert.equal(cakeFromPath(fragment(json))?.message, "x");
  for (const value of [
    fragment(json + " "),
    fragment(json) + "=",
    fragment(json).slice(0, -1) + "B",
    "/#v1." +
      Buffer.from('{"n":"ÿ","m":"hi","a":1}', "latin1").toString("base64url"),
  ])
    assert.equal(cakeFromPath(value), null);
});
test("The first cake schema retains its name, flavour and candle count", () => {
  const old = (c: number) =>
    "/cake/" +
    Buffer.from(
      JSON.stringify({ n: "Zoë", m: "Fête", c, s: "rainbow" }),
      "latin1",
    ).toString("base64url");
  assert.deepEqual(cakeFromPath(old(10)), {
    name: "Zoë",
    message: "Fête",
    age: 10,
    style: "rainbow",
  });
  for (const c of [0, 11, 1.5]) assert.equal(cakeFromPath(old(c)), null);
  for (const a of [0, 1, 150, 151])
    assert.equal(
      cakeFromPath(
        "/cake/" +
          Buffer.from(JSON.stringify({ a, m: "Hi", s: "vanilla" })).toString(
            "base64url",
          ),
      )?.age,
      [1, 150].includes(a) ? a : undefined,
    );
});
