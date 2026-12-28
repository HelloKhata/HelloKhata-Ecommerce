import type { ThemeId } from "@/lib/design";
import { classic } from "./classic";
import { fashion } from "./fashion";
import type { Theme } from "./types";

export const THEMES: Record<ThemeId, Theme> = { classic, fashion };
