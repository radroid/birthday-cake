/** These travel in links people keep: never rename, remove or reuse one. */
export const styles = [
  "chocolate",
  "vanilla",
  "strawberry",
  "rainbow",
] as const;
export type Style = (typeof styles)[number];
export interface CakeData {
  name: string;
  message: string;
  age: number;
  style: Style;
}
export const nameLimit = 50,
  noteLimit = 200,
  candleLimit = 12;
const maxBytes = 1400;
/** The most characters 1400 bytes can take. A cake starts with a `{`. */
const longest = { base64: Math.ceil((maxBytes * 4) / 3), base62: 1881 };

/**
 * Drops what no link may hold: control characters, except tabs and new lines,
 * and halves of emoji. It goes letter by letter because `\p{Cs}` in Safari 16
 * and 17 also matches half of every whole emoji.
 */
export function clean(text: string) {
  return Array.from(text)
    .filter((letter) => {
      const code = letter.codePointAt(0)!;
      if (code < 0x20) return "\t\r\n".includes(letter);
      return (code < 0x7f || code > 0x9f) && (code < 0xd800 || code > 0xdfff);
    })
    .join("");
}
function safeText(value: unknown, limit: number): value is string {
  return (
    typeof value === "string" && value.length <= limit && clean(value) === value
  );
}
export function isStyle(value: unknown): value is Style {
  return styles.some((style) => style === value);
}
/**
 * `modern` cakes come from `/#v1.` and `/#v2.` links, which later makers may
 * add to. What this page does not know is left out, and the cake still opens.
 */
function parse(data: unknown, modern: boolean): CakeData | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const fields = data as Record<string, unknown>;
  const first = !modern && "c" in fields;
  const keys = first ? ["n", "m", "c", "s"] : ["m", "a", "s"];
  if (!modern && Object.keys(fields).some((key) => !keys.includes(key)))
    return null;
  const {
    n: name = first ? undefined : "",
    m: message = modern ? "" : undefined,
    s: asked = modern ? "chocolate" : undefined,
  } = fields;
  const style =
    modern && typeof asked === "string" && !isStyle(asked)
      ? "chocolate"
      : asked;
  const age = first ? fields.c : fields.a;
  if (
    !safeText(name, nameLimit) ||
    !safeText(message, noteLimit) ||
    !isStyle(style) ||
    typeof age !== "number" ||
    !Number.isInteger(age) ||
    age < 1 ||
    age > (modern ? candleLimit : first ? 10 : 150) ||
    (modern && !name.trim() && !message.trim())
  )
    return null;
  return { name, message, age, style };
}

function fromBase64(text: string) {
  if (text.length > longest.base64) return null;
  const raw = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  const again = btoa(raw)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return again === text ? Uint8Array.from(raw, (c) => c.charCodeAt(0)) : null;
}

/**
 * New links hold letters and digits only, because chat apps can end a link at
 * a `_` or `-`. The bytes are one big number, written in base 62.
 */
const digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const base = BigInt(62);
function toBase62(bytes: Uint8Array) {
  let number = BigInt(
    "0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""),
  );
  let text = "";
  while (number) {
    text = digits[Number(number % base)] + text;
    number /= base;
  }
  return text;
}
function fromBase62(text: string) {
  if (!text || text.length > longest.base62 || text[0] === "0") return null;
  let number = BigInt(0);
  for (const digit of text)
    number = number * base + BigInt(digits.indexOf(digit));
  const hex = number.toString(16);
  const pairs = hex.padStart(hex.length + (hex.length % 2), "0").match(/../g);
  return Uint8Array.from(pairs!, (pair) => parseInt(pair, 16));
}

export function generateCakeUrl({
  name,
  message,
  age,
  style = "chocolate",
}: Omit<CakeData, "style"> & { style?: Style }) {
  // The order matters: the same cake always makes the same link.
  const payload = {
    n: name.trim() ? name : undefined,
    m: message.trim() ? message : undefined,
    a: age,
    s: style === "chocolate" ? undefined : style,
  };
  if (!parse(payload, true))
    throw Error("Add a name or note and remove any unsupported characters.");
  const link =
    "/#v2." + toBase62(new TextEncoder().encode(JSON.stringify(payload)));
  // Never hand out a link that would not open this very cake.
  const made = cakeFromPath(link);
  if (
    made?.name !== (payload.n ?? "") ||
    made.message !== (payload.m ?? "") ||
    made.age !== age ||
    made.style !== style
  )
    throw Error("That link would not open. Change your note and try again.");
  return link;
}

/** Whether a link needs a newer version of this page than the one open. */
export function isNewerLink(path: string) {
  return /^\/#v\d+\./.test(path) && !/^\/#v[12]\./.test(path);
}
export function cakeFromPath(path: string): CakeData | null {
  // Chat apps can stick a full stop, a bracket or a space to the end.
  const [, second] = path.match(/^\/#v2\.([0-9A-Za-z]*)/) ?? [],
    [, first] = path.match(/^\/#v1\.([-_0-9A-Za-z]*)/) ?? [],
    [, old] = path.match(/^\/cake\/([-_0-9A-Za-z]+)\/?$/) ?? [];
  try {
    const bytes =
      second !== undefined
        ? fromBase62(second)
        : fromBase64(first ?? old ?? "");
    if (!bytes || bytes.length > maxBytes) return null;
    const json =
      old === undefined
        ? new TextDecoder("utf-8", { fatal: true }).decode(bytes)
        : String.fromCharCode(...bytes);
    return parse(JSON.parse(json), old === undefined);
  } catch {
    return null;
  }
}
