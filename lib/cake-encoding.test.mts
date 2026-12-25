import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cakeFromPath,
  clean,
  generateCakeUrl,
  isNewerLink,
} from "./cake-encoding.ts";
import { flavours, menu, type Style } from "./flavours.ts";

test("A cake keeps its name and note in any language", () => {
  const cake = { name: "花🌷", message: "जन्मदिन مبارक 🎂 مرحبا", age: 6 };
  const url = generateCakeUrl(cake);
  assert.match(url, /^\/#v2\.[0-9A-Za-z]+$/);
  assert.deepEqual(cakeFromPath(url), {
    ...cake,
    style: "chocolate",
  });
});

test("Old Latin-1 links still open with their original candle count", () => {
  assert.deepEqual(
    cakeFromPath(
      "/cake/" + btoa('{"m":"Café","a":100,"s":"vanilla"}').replace(/=+$/, ""),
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
    for (const start of ["/cake/", "/#v1.", "/#v2."])
      assert.equal(cakeFromPath(start + value), null);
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

const digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** Slow and plain on purpose: long division, digit by digit. */
function v2(json: string | Uint8Array) {
  let bytes = [...Buffer.from(json)];
  let text = "";
  while (bytes.length) {
    let rest = 0;
    bytes = bytes.map((byte) => {
      const all = rest * 256 + byte;
      rest = all % 62;
      return Math.floor(all / 62);
    });
    while (bytes[0] === 0) bytes.shift();
    text = digits[rest] + text;
  }
  return "/#v2." + text;
}
const v1 = (json: string | Uint8Array) =>
  "/#v1." + Buffer.from(json).toString("base64url");
test("Names and notes may stand alone up to their UTF-16 limits", () => {
  const name = "🎂".repeat(25),
    message = "福".repeat(200);
  assert.equal(
    generateCakeUrl({ name, message: " ", age: 1 }),
    v2(JSON.stringify({ n: name, a: 1 })),
  );
  for (const write of [v1, v2])
    assert.equal(
      cakeFromPath(write(JSON.stringify({ m: message, a: 12 })))?.message,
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
    { m: "x", s: null },
    { m: "x", s: 1 },
  ]) {
    for (const write of [v1, v2])
      assert.equal(
        cakeFromPath(write(JSON.stringify({ a: 1, ...item }))),
        null,
      );
  }
  for (const age of [0, 13, 2.5, "1", null, undefined])
    for (const write of [v1, v2])
      assert.equal(
        cakeFromPath(write(JSON.stringify({ m: "hi", a: age }))),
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
    const written = { m: "祝你\t快乐\r\n🎉", a: 12 };
    assert.equal(
      url,
      v2(
        JSON.stringify(
          style === "chocolate" ? written : { ...written, s: style },
        ),
      ),
    );
  }
});
test("The menu offers every flavour once, with its own name", () => {
  const offered = menu.flatMap(({ cakes }) => cakes);
  assert.deepEqual(offered.toSorted(), Object.keys(flavours).toSorted());
  const names = offered.map((style) => flavours[style].name);
  assert.equal(new Set(names).size, names.length);
});
test("A payload is at most 1400 UTF-8 bytes", () => {
  const json = '{"m":"x","a":1}'.padEnd(1400);
  const broken = Buffer.from('{"n":"ÿ","m":"hi","a":1}', "latin1");
  assert.equal(v2(json).length, "/#v2.".length + 1881);
  for (const write of [v1, v2]) {
    assert.equal(cakeFromPath(write(json))?.message, "x");
    for (const value of [json + " ", broken, "{}", "[]", "null", "{", '"x"'])
      assert.equal(cakeFromPath(write(value)), null);
  }
  assert.equal(cakeFromPath(v1(json).slice(0, -1) + "B"), null);
  // The same number with a digit in front would be a second spelling.
  const short = v2('{"m":"x","a":1}');
  assert.equal(cakeFromPath(short)?.message, "x");
  assert.equal(cakeFromPath(short.replace("v2.", "v2.0")), null);
  // Somebody's huge link is refused before any slow work.
  const started = performance.now();
  for (const version of ["v1", "v2"])
    assert.equal(cakeFromPath(`/#${version}.` + "z".repeat(300_000)), null);
  assert.ok(performance.now() - started < 500);
  for (const payload of ["", "0", ".", "z".repeat(1881), "1".repeat(1882)])
    assert.equal(cakeFromPath("/#v2." + payload), null);
});
test("Whatever a chat app sticks to the end of a link is ignored", () => {
  const json = '{"n":"Ana","a":5}';
  for (const write of [v1, v2])
    for (const tail of [
      ".",
      ")",
      "%20",
      "%20hello",
      "…",
      "?x=1",
      "*",
      ">",
      "&a",
    ])
      assert.equal(cakeFromPath(write(json) + tail)?.name, "Ana", tail);
  // A v2 link never holds these, so they end it too.
  for (const tail of ["_", "-", "~", "_abc"])
    assert.equal(cakeFromPath(v2(json) + tail)?.name, "Ana", tail);
});
test("A cake from a newer maker still opens as well as it can", () => {
  for (const write of [v1, v2]) {
    const open = (more: object) =>
      cakeFromPath(write(JSON.stringify({ n: "Ana", a: 5, ...more })));
    for (const s of ["mint", "constructor", "toString", "Vanilla", ""])
      assert.equal(open({ s })?.style, "chocolate", s);
    assert.deepEqual(open({ s: "vanilla", glitter: { much: true } }), {
      name: "Ana",
      message: "",
      age: 5,
      style: "vanilla",
    });
    assert.equal(
      cakeFromPath(write('{"n":"Ana","a":5,"__proto__":{"s":"vanilla"}}'))
        ?.style,
      "chocolate",
    );
  }
});
test("Only a version this page does not know asks for a reload", () => {
  for (const path of ["/#v3.abc", "/#v10.", "/#v0.abc"]) {
    assert.ok(isNewerLink(path));
    assert.equal(cakeFromPath(path), null);
  }
  for (const path of ["/#v1.abc", "/#v2.abc", "/#v3", "/#hello", "/cake/v3.a"])
    assert.ok(!isNewerLink(path));
});
test("The maker leaves out blanks, and never offers another cake", () => {
  assert.equal(
    generateCakeUrl({ name: " \t", message: "hi", age: 1 }),
    v2('{"m":"hi","a":1}'),
  );
  assert.throws(() =>
    generateCakeUrl({
      name: "Ana",
      message: "",
      age: 1,
      style: "mint" as "vanilla",
    }),
  );
});
test("Every character is either kept whole or dropped whole", () => {
  for (let code = 0; code <= 0x10ffff; code += code < 0x3000 ? 1 : 97) {
    const letter = String.fromCodePoint(code);
    const control = code < 0x20 || (code >= 0x7f && code <= 0x9f);
    const half = code >= 0xd800 && code <= 0xdfff;
    const bad = half || (control && !"\t\r\n".includes(letter));
    assert.equal(clean(`a${letter}b`), bad ? "ab" : `a${letter}b`);
  }
});
test("The maker drops only what the reader would refuse", () => {
  assert.equal(
    clean("a\u0000b\u0085c\ud83cd\udffde\u007f 👋🏿\t\r\n👩🏿‍🦱 نور\u200f"),
    "abcde 👋🏿\t\r\n👩🏿‍🦱 نور\u200f",
  );
  const message = clean("\udc00hi\u0007");
  assert.equal(
    cakeFromPath(generateCakeUrl({ name: "", message, age: 1 }))?.message,
    "hi",
  );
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
