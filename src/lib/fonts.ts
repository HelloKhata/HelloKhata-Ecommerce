import { Anek_Bangla, Hind_Siliguri, Noto_Serif_Bengali } from "next/font/google";
import type { FontId } from "./design";

// All three contain Bangla and Latin letters, so mixed text looks even. Only the font a page
// uses is downloaded.
const anek = Anek_Bangla({ subsets: ["bengali", "latin"], preload: false });
const hind = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  preload: false,
});
const serif = Noto_Serif_Bengali({ subsets: ["bengali", "latin"], preload: false });

export const FONT_CLASS: Record<FontId, string> = {
  anek: anek.className,
  hind: hind.className,
  serif: serif.className,
};
