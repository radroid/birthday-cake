export interface CakeData {
  name: string;
  message: string;
  age: number;
}
const segments =
  typeof Intl.Segmenter === "function" &&
  new Intl.Segmenter(undefined, { granularity: "grapheme" });
export const lengthOf = (text: string) =>
  text.length > 4096
    ? text.length
    : segments
      ? Array.from(segments.segment(text)).length
      : Array.from(text).length;
export const nameLimit = 40,
  noteLimit = 240,
  candleLimit = 12;
const validText = (value: unknown, max: number): value is string =>
  typeof value === "string" &&
  value.length <= 4096 &&
  !!value.trim() &&
  lengthOf(value) <= max;
function valid({ name, message, age }: CakeData) {
  return (
    Number.isInteger(age) &&
    age >= 1 &&
    age <= candleLimit &&
    validText(name, nameLimit) &&
    validText(message, noteLimit)
  );
}
function base64(bytes: string) {
  return btoa(bytes)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
export function generateCakeUrl(data: CakeData) {
  if (!valid(data)) throw Error("Check the name, note and candles.");
  const bytes = new TextEncoder().encode(
    JSON.stringify({ n: data.name, m: data.message, a: data.age }),
  );
  if (bytes.length > 1400)
    throw Error("This link is too long. Try a shorter note or fewer emoji.");
  return "/#v1." + base64(String.fromCharCode(...bytes));
}
export function decodeCakeData(encoded: string): CakeData | null {
  try {
    const modern = encoded.startsWith("v1.");
    const body = modern ? encoded.slice(3) : encoded;
    if (body.length > 2000 || !/^[-_A-Za-z0-9]+$/.test(body)) return null;
    const raw = atob(body.replaceAll("-", "+").replaceAll("_", "/"));
    if (base64(raw) !== body || raw.length > 1400) return null;
    if (modern) {
      const {
        n: name,
        m: message,
        a: age,
      } = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(
          Uint8Array.from(raw, (c) => c.charCodeAt(0)),
        ),
      );
      const cake = { name, message, age };
      return valid(cake) ? cake : null;
    }
    const { m, a, s } = JSON.parse(raw);
    return typeof m === "string" &&
      m.length <= 200 &&
      Number.isInteger(a) &&
      a >= 1 &&
      a <= 150 &&
      ["vanilla", "chocolate", "rainbow", "strawberry"].includes(s)
      ? { name: "", message: m, age: a }
      : null;
  } catch {
    return null;
  }
}

export function cakeFromPath(path: string) {
  if (path.length > 2010) return null;
  if (path.startsWith("/#v1.")) return decodeCakeData(path.slice(2));
  const old = path.match(/^\/cake\/([-_a-zA-Z0-9]+)\/?$/);
  return old ? decodeCakeData(old[1]) : null;
}
