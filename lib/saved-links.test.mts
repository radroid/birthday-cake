import { test } from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { cakeFromPath, generateCakeUrl } from "./cake-encoding.ts";
import { flavours } from "./flavours.ts";

/**
 * Real links stay in chats for years. Every one of these has to open the same
 * cake forever, so add lines here but never change or remove one. They were
 * written by a separate encoder, not by the code under test.
 */
const saved: [string, string, string, number, string][] = [
  [
    "/#v2.ALkvMxoepdvEpheCHY3yA7tKxxA7ROOC43EnPVZityciHwO4rP4FIL",
    "Ana",
    "Save me a slice!",
    5,
    "chocolate",
  ],
  [
    "/#v2.4jHaYnPMboImrqwykYJLFhPFkUVkr1Ht8N2Cj1znIKptaoX43GcGB4T5zqufQnej9PEyPxvkz",
    "Ana",
    "Save me a slice!",
    6,
    "vanilla",
  ],
  [
    "/#v2.5MzqgCf9pHe2AOhUeBKpCn2u0p5iwGM9WMJxGqp4EC0qLFOExMeMWwOCaCUD5IKmulUQLHf4XqiTN",
    "Ana",
    "Save me a slice!",
    7,
    "strawberry",
  ],
  [
    "/#v2.4jHaYnPMboImrqwykYJLFhPFkUVkr1Ht8N2Cj1znIKptaoX43GcGEqS90SrntgJWxTA2KMuHl",
    "Ana",
    "Save me a slice!",
    8,
    "rainbow",
  ],
  ["/#v2.FTNy0LC7fHBkJivcc33WSiL", "", "寿", 5, "chocolate"],
  [
    "/#v2.2A1vGljktJmrxsXbXaqAnOTDfZHeMqyg9CMjWieadKRlqBP0EfcRgQC1ztyFFJY4fFdNQeg25jzPli0gP2Ik4HF0sqzt",
    "👩🏿‍🦱 Adé",
    "👋🏿🎂",
    12,
    "rainbow",
  ],
  [
    "/#v2.GqHi44aKZlXN46oPmKoVfTr6taketAntsMj8iOOv8Kk5lvkpoa00XyTzTWxu0zuOcIjDnF9BIoGWGpwKJCkvhjmMYlhVZPK483PNjEbNpbdfH6TKn",
    "עידו",
    "يوم ميلاد سعيد يا نور",
    1,
    "strawberry",
  ],
  [
    "/#v2.3ABRKzdgpYdG5NNSKeUA6gfhbe2RA09vmTakzQ5CDASGpkryGBFKiJHRhg5zdQ3gbz5iP5gmCZk2s508dDX7uF40divlVzJGpGeJrbK9",
    "Line\tup",
    'One\r\nTwo\n"Three" \\ </script>',
    7,
    "vanilla",
  ],
  [
    "/#v1.eyJuIjoiQW5hIiwibSI6IlNhdmUgbWUgYSBzbGljZSEiLCJhIjo1fQ",
    "Ana",
    "Save me a slice!",
    5,
    "chocolate",
  ],
  [
    "/#v1.eyJuIjoiQW5hIiwibSI6IlNhdmUgbWUgYSBzbGljZSEiLCJhIjo2LCJzIjoidmFuaWxsYSJ9",
    "Ana",
    "Save me a slice!",
    6,
    "vanilla",
  ],
  [
    "/#v1.eyJuIjoiQW5hIiwibSI6IlNhdmUgbWUgYSBzbGljZSEiLCJhIjo3LCJzIjoic3RyYXdiZXJyeSJ9",
    "Ana",
    "Save me a slice!",
    7,
    "strawberry",
  ],
  [
    "/#v1.eyJuIjoiQW5hIiwibSI6IlNhdmUgbWUgYSBzbGljZSEiLCJhIjo4LCJzIjoicmFpbmJvdyJ9",
    "Ana",
    "Save me a slice!",
    8,
    "rainbow",
  ],
  [
    "/#v1.eyJuIjoi8J-RqfCfj7_igI3wn6axIEFkw6kiLCJtIjoi5a-_INmK2YjZhSDZhdmK2YTYp9ivINiz2LnZitivIiwiYSI6MTIsInMiOiJyYWluYm93In0",
    "👩🏿‍🦱 Adé",
    "寿 يوم ميلاد سعيد",
    12,
    "rainbow",
  ],
  [
    "/cake/eyJtIjoiRup0ZSDgIG1pbnVpdCEiLCJhIjoxLCJzIjoiY2hvY29sYXRlIn0/",
    "",
    "Fête à minuit!",
    1,
    "chocolate",
  ],
  [
    "/cake/eyJtIjoiRup0ZSDgIG1pbnVpdCEiLCJhIjo0MCwicyI6InZhbmlsbGEifQ/",
    "",
    "Fête à minuit!",
    40,
    "vanilla",
  ],
  [
    "/cake/eyJtIjoiRup0ZSDgIG1pbnVpdCEiLCJhIjoxMDAsInMiOiJzdHJhd2JlcnJ5In0/",
    "",
    "Fête à minuit!",
    100,
    "strawberry",
  ],
  [
    "/cake/eyJtIjoiRup0ZSDgIG1pbnVpdCEiLCJhIjoxNTAsInMiOiJyYWluYm93In0/",
    "",
    "Fête à minuit!",
    150,
    "rainbow",
  ],
  [
    "/cake/eyJuIjoiWm_rIiwibSI6IkJvbiBhbm5pdmVyc2FpcmUiLCJjIjoxLCJzIjoiY2hvY29sYXRlIn0/",
    "Zoë",
    "Bon anniversaire",
    1,
    "chocolate",
  ],
  [
    "/cake/eyJuIjoiWm_rIiwibSI6IkJvbiBhbm5pdmVyc2FpcmUiLCJjIjo0LCJzIjoidmFuaWxsYSJ9/",
    "Zoë",
    "Bon anniversaire",
    4,
    "vanilla",
  ],
  [
    "/cake/eyJuIjoiWm_rIiwibSI6IkJvbiBhbm5pdmVyc2FpcmUiLCJjIjo3LCJzIjoic3RyYXdiZXJyeSJ9/",
    "Zoë",
    "Bon anniversaire",
    7,
    "strawberry",
  ],
  [
    "/cake/eyJuIjoiWm_rIiwibSI6IkJvbiBhbm5pdmVyc2FpcmUiLCJjIjoxMCwicyI6InJhaW5ib3cifQ/",
    "Zoë",
    "Bon anniversaire",
    10,
    "rainbow",
  ],
  [
    "/#v2.1TZFB7DG5rdU6FLSIu2YPeia51r4FKkkD2zaw8D6Kk7GmNw4lmZ4ntAR6qhVGezpMY4rIbIM80MtTFYz",
    "Ana",
    "Save me a slice!",
    1,
    "strawberries",
  ],
  [
    "/#v2.JWycxg0jM7hZmMdWqDfrkpEH1xz7SvJreZ76XwF9Xi2HY0eWjUbyIYBzuL3d9WDstwTCRV0p6j",
    "Ana",
    "Save me a slice!",
    2,
    "confetti",
  ],
  [
    "/#v2.5MzqgCf9pHe2AOhUeBKpCn2u0p5iwGM9WMJxGqp4EC0qLFOExMeMON3H2hh6gpe5SlzuAOTJcIRgr",
    "Ana",
    "Save me a slice!",
    3,
    "red-velvet",
  ],
  [
    "/#v2.4jHaYnPMboImrqwykYJLFhPFkUVkr1Ht8N2Cj1znIKptaoX43GcG7IU2zExWxmrc62iqQlujF",
    "Ana",
    "Save me a slice!",
    4,
    "cookies",
  ],
  [
    "/#v2.HCYNg5rh7GdCWlGuBzhefIaYDL17jzJpmEhXLvq6xVqeBZIB4B9Qju8f4fWbUjA1FNlCzl",
    "Ana",
    "Save me a slice!",
    5,
    "lemon",
  ],
  [
    "/#v2.4jHaYnPMboImrqwykYJLFhPFkUVkr1Ht8N2Cj1znIKptaoX43GcGB4T5zqufQgv8H8PwuepA5",
    "Ana",
    "Save me a slice!",
    6,
    "caramel",
  ],
  [
    "/#v2.1IeAKsPT1HLnvjhTDbcSrxLWwK7gMpQg1XUzL28UZPBpQSQhL9qOpZS8rKSd0nNjGUSdbsiCxetZ",
    "Ana",
    "Save me a slice!",
    7,
    "raspberry",
  ],
  [
    "/#v2.191pxloDi20frjHBo1WmFuWkvH4mdxtBtnAhliYpAjjVNvlj3hG2xmXwMsSWub4AR53MsyQn",
    "Ana",
    "Save me a slice!",
    8,
    "tuxedo",
  ],
  [
    "/#v2.HCYNg5rh7GdCWlGuBzhefIaYDL17jzJpmEhXLvq6xVqeBZIB4B9RBLxEMUFG6go0clOyjt",
    "Ana",
    "Save me a slice!",
    9,
    "mango",
  ],
  [
    "/#v2.JWycxg0jM7hZmMdWqDfrkpEH1xz7SvJreZ76XwF9Xi2HY0eWjUbyAskMCYclfLzVUsujWJ43TR",
    "Ana",
    "Save me a slice!",
    10,
    "classic",
  ],
  [
    "/#v2.1IeAKsPT1HLnvjhTDbcSrxLWwK7gMpQg1XUzL28UZPBpQSQhL9qOmSQasTrPn4L7N2qhkPEyAUP7",
    "Ana",
    "Save me a slice!",
    1,
    "shortcake",
  ],
  [
    "/#v2.4jHaYnPMboImrqwykYJLFhPFkUVkr1Ht8N2Cj1znIKptaoX43GcG3WUzyd0OUyon91pbzeqZ3",
    "Ana",
    "Save me a slice!",
    2,
    "truffle",
  ],
  [
    "/#v2.PB8ov0LHoVbtRTpIFC1MmW1MYunn7ZJbJwSCiFrdPqtRJRdtCmVaMmdOckPgzNLPehGyjhvNr0SbRHdP1Z",
    "Ana",
    "Save me a slice!",
    3,
    "caramel-crunch",
  ],
  [
    "/#v2.191pxloDi20frjHBo1WmFuWkvH4mdxtBtnAhliYpAjjVNvlj3hG2vxD5ZAt6WswDxTsqPFW9",
    "Ana",
    "Save me a slice!",
    4,
    "carrot",
  ],
  [
    "/#v2.1fy0QFNPtYYWSvT9nKjde4KDdAAXapFow6LMSUjVSkkOumI8hwmIRV1VLV9F469zoePzVm4425lwDmH49zoL",
    "Ana",
    "Save me a slice!",
    5,
    "nutty-chocolate",
  ],
];
test("Every saved link still opens the same cake", () => {
  for (const [link, name, message, age, style] of saved)
    assert.deepEqual(cakeFromPath(link), { name, message, age, style }, link);
});
test("Every flavour on the menu has a saved link", () => {
  const kept = new Set(saved.map(([, , , , style]) => style));
  for (const style of Object.keys(flavours)) assert.ok(kept.has(style), style);
});
test("The maker writes exactly the saved v2 links", () => {
  for (const [link, name, message, age, style] of saved)
    if (link.startsWith("/#v2."))
      assert.equal(
        generateCakeUrl({ name, message, age, style: style as "chocolate" }),
        link,
      );
});
test("The longest cake the maker allows survives the trip", () => {
  const cake = {
    name: "福".repeat(50),
    message: "寿".repeat(200),
    age: 12,
    style: "strawberry",
  } as const;
  const link = generateCakeUrl(cake);
  assert.equal(link.length, 1065);
  assert.equal(
    createHash("sha256").update(link).digest("hex"),
    "840ff7e8f54053ccda9378c5e79fddb8d50986ce9f3810ffede4134ead740b1d",
  );
  assert.deepEqual(cakeFromPath(link), cake);
});
