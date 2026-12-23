export interface Flavour {
  name: string;
  /** Sponge, filling, sponge, edge: the drawn cake on phones without 3D. */
  drawn: [string, string, string, string];
}
const cheesecakes = {
  strawberries: {
    name: "Fresh strawberry",
    drawn: ["#a8703c", "#fff3dc", "#fbe6c4", "#a8703c"],
  },
  confetti: {
    name: "Birthday confetti",
    drawn: ["#ff9db4", "#fff4dd", "#7fd8e6", "#e9c9b4"],
  },
  "red-velvet": {
    name: "Red velvet",
    drawn: ["#8a1420", "#fff6e6", "#a01b28", "#6d0d18"],
  },
  cookies: {
    name: "Cookies & cream",
    drawn: ["#2d1712", "#e7ddd8", "#f7e3b4", "#2d1712"],
  },
  lemon: {
    name: "Lemon meringue",
    drawn: ["#c08a4c", "#fff2b8", "#ffe27a", "#c08a4c"],
  },
  caramel: {
    name: "Salted caramel",
    drawn: ["#a4581c", "#f6ddb2", "#eec68a", "#a4581c"],
  },
  raspberry: {
    name: "White chocolate raspberry",
    drawn: ["#2f1a17", "#fff1df", "#f3a7b4", "#2f1a17"],
  },
  tuxedo: {
    name: "Tuxedo chocolate",
    drawn: ["#2c120c", "#f3dfc6", "#8a5237", "#2c120c"],
  },
  mango: {
    name: "Mango",
    drawn: ["#c99557", "#fff3d6", "#ffc23d", "#c99557"],
  },
  classic: {
    name: "Classic New York",
    drawn: ["#a8703c", "#fbe3ad", "#f6d592", "#a8703c"],
  },
} satisfies Record<string, Flavour>;
const layerCakes = {
  shortcake: {
    name: "Strawberry shortcake",
    drawn: ["#f0d59c", "#ffffff", "#f0d59c", "#fff7dc"],
  },
  truffle: {
    name: "Chocolate truffle",
    drawn: ["#2a130d", "#f6ead6", "#8f5f41", "#2a130d"],
  },
  "caramel-crunch": {
    name: "Caramel crunch",
    drawn: ["#c79a6b", "#fdf3df", "#c79a6b", "#b5662a"],
  },
  carrot: {
    name: "Carrot & walnut",
    drawn: ["#7b4623", "#fff4dc", "#7b4623", "#dba45c"],
  },
  "nutty-chocolate": {
    name: "Nutty chocolate",
    drawn: ["#a9794a", "#6a3218", "#1f0d08", "#c49a5a"],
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
