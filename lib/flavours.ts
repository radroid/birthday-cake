export interface Flavour {
  name: string;
  /** Left edge, light, middle and right edge of the drawn, flat cake. */
  drawn: [string, string, string, string];
}
const cheesecakes = {
  strawberries: {
    name: "Fresh strawberry",
    drawn: ["#a8703c", "#e8bd86", "#cf9559", "#8f5a2c"],
  },
  confetti: {
    name: "Birthday confetti",
    drawn: ["#e9c9a8", "#fffaf0", "#ffe6d0", "#dba98c"],
  },
  "red-velvet": {
    name: "Red velvet",
    drawn: ["#8a1420", "#d0404b", "#a01b28", "#6d0d18"],
  },
  cookies: {
    name: "Cookies & cream",
    drawn: ["#2d1712", "#74493a", "#4a281d", "#21100c"],
  },
  lemon: {
    name: "Lemon meringue",
    drawn: ["#d9a03c", "#fff2a8", "#ffdf6a", "#c98a2c"],
  },
  caramel: {
    name: "Salted caramel",
    drawn: ["#a4581c", "#eec07c", "#c97a2e", "#8a4512"],
  },
  raspberry: {
    name: "Raspberry swirl",
    drawn: ["#a3224a", "#ffd9e0", "#ee8ba4", "#8d1a3e"],
  },
  tuxedo: {
    name: "Tuxedo chocolate",
    drawn: ["#2c120c", "#7a4a38", "#4b2519", "#1f0b07"],
  },
  mango: {
    name: "Mango",
    drawn: ["#e08a12", "#ffe08a", "#ffbf3f", "#cf7408"],
  },
  classic: {
    name: "Classic New York",
    drawn: ["#b87f3c", "#ffe9b4", "#f0c777", "#a5692f"],
  },
} satisfies Record<string, Flavour>;
const layerCakes = {
  shortcake: {
    name: "Strawberry shortcake",
    drawn: ["#eadbb8", "#fffdf6", "#fff4dc", "#d9c49a"],
  },
  truffle: {
    name: "Chocolate truffle",
    drawn: ["#2a130d", "#f7ebd2", "#6b4a38", "#1f0b07"],
  },
  "caramel-crunch": {
    name: "Caramel crunch",
    drawn: ["#b98a5c", "#fff6e2", "#dcb88c", "#94541c"],
  },
  carrot: {
    name: "Carrot & walnut",
    drawn: ["#b9783a", "#f7dcaa", "#dba45c", "#9c5f2a"],
  },
  "nutty-chocolate": {
    name: "Nutty chocolate",
    drawn: ["#7d5a30", "#d9bd85", "#ab8649", "#4a2a18"],
  },
} satisfies Record<string, Flavour>;
const partyCakes = {
  chocolate: {
    name: "Chocolate drip",
    drawn: ["#51202a", "#a75b40", "#863523", "#4b1421"],
  },
  vanilla: {
    name: "Vanilla drip",
    drawn: ["#d98b40", "#ffe8a3", "#ffc860", "#d98b40"],
  },
  strawberry: {
    name: "Strawberry drip",
    drawn: ["#b53659", "#ffb9b6", "#ff7186", "#c13654"],
  },
  rainbow: {
    name: "Rainbow drip",
    drawn: ["#ec4360", "#ffcc53", "#47c8ac", "#8b63de"],
  },
} satisfies Record<string, Flavour>;

/** The keys travel inside links people keep, so never rename or remove one. */
export const flavours = { ...cheesecakes, ...layerCakes, ...partyCakes };
export type Style = keyof typeof flavours;

const names = <T extends object>(shelf: T) => Object.keys(shelf) as (keyof T)[];
export const menu: { title: string; cakes: Style[] }[] = [
  { title: "Cheesecakes", cakes: names(cheesecakes) },
  { title: "Layer cakes", cakes: names(layerCakes) },
  { title: "Party cakes", cakes: names(partyCakes) },
];
export function isStyle(value: unknown): value is Style {
  return typeof value === "string" && Object.hasOwn(flavours, value);
}
