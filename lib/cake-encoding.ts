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
const maxPayload = Math.ceil((maxBytes * 4) / 3);
const forbidden = /[\p{Cc}\p{Cs}]/u;
function safeText(value: unknown, limit: number): value is string {
  return (
    typeof value === "string" &&
    value.length <= limit &&
    !forbidden.test(value.replace(/[\r\n\t]/g, ""))
  );
}
export function isStyle(value: unknown): value is Style {
  return styles.some((style) => style === value);
}
function parse(data: unknown, modern: boolean): CakeData | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const fields = data as Record<string, unknown>;
  const first = !modern && "c" in fields;
  const keys = modern
    ? ["n", "m", "a", "s"]
    : first
      ? ["n", "m", "c", "s"]
      : ["m", "a", "s"];
  if (Object.keys(fields).some((key) => !keys.includes(key))) return null;
  const {
    n: name = first ? undefined : "",
    m: message = modern ? "" : undefined,
    s: style = modern ? "chocolate" : undefined,
  } = fields;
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
function base64(bytes: string) {
  return btoa(bytes)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
export function generateCakeUrl({
  name,
  message,
  age,
  style = "chocolate",
}: Omit<CakeData, "style"> & { style?: Style }) {
  const payload = {
    n: name || undefined,
    m: message || undefined,
    a: age,
    s: style === "chocolate" ? undefined : style,
  };
  if (!parse(payload, true))
    throw Error("Add a name or note and remove any unsupported characters.");
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (bytes.length > maxBytes)
    throw Error("The link is too long. Shorten your note.");
  return "/#v1." + base64(String.fromCharCode(...bytes));
}
export function decodeCakeData(encoded: string): CakeData | null {
  try {
    const modern = encoded.startsWith("v1.");
    const body = modern ? encoded.slice(3) : encoded;
    if (body.length > maxPayload || !/^[-_A-Za-z0-9]+$/.test(body)) return null;
    const raw = atob(body.replaceAll("-", "+").replaceAll("_", "/"));
    if (base64(raw) !== body || raw.length > maxBytes) return null;
    const json = modern
      ? new TextDecoder("utf-8", { fatal: true }).decode(
          Uint8Array.from(raw, (c) => c.charCodeAt(0)),
        )
      : raw;
    return parse(JSON.parse(json), modern);
  } catch {
    return null;
  }
}
export function cakeFromPath(path: string) {
  if (path.length > maxPayload + 7) return null;
  if (path.startsWith("/#v1.")) return decodeCakeData(path.slice(2));
  const old = path.match(/^\/cake\/([-_a-zA-Z0-9]+)\/?$/);
  return old ? decodeCakeData(old[1]) : null;
}
