import type { Style } from "../../lib/flavours";
import type { Recipe } from "../kit";
import { cheesecakes } from "./cheesecakes";
import { dripCakes } from "./drip";

export const recipes: Record<Style, Recipe> = { ...cheesecakes, ...dripCakes };
