import { z } from "zod";
import { normalizePhone } from "./phone";

export const THEME_IDS = ["classic", "fashion"] as const;
export const FONT_IDS = ["anek", "hind", "serif"] as const;
export const SECTION_IDS = ["banner", "categories", "products", "about"] as const;

export type ThemeId = (typeof THEME_IDS)[number];
export type FontId = (typeof FONT_IDS)[number];
export type SectionId = (typeof SECTION_IDS)[number];

const text = (max: number) => z.string().trim().max(max);

/** Only https links, so a link cannot run a script. Scripts have their own place: `customCode`. */
const link = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(300)]);

/** Everything a merchant can change about the look of a shop, whichever theme it uses. */
export const designSchema = z.object({
  theme: z.enum(THEME_IDS),
  primaryColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  font: z.enum(FONT_IDS),
  logoId: z.uuid().nullable(),
  tagline: text(120),
  announcement: text(160),
  banner: z.object({ title: text(80), text: text(200), imageId: z.uuid().nullable() }),
  about: text(1500),
  sections: z
    .array(z.object({ id: z.enum(SECTION_IDS), visible: z.boolean() }))
    .length(SECTION_IDS.length)
    .refine((list) => new Set(list.map(({ id }) => id)).size === list.length),
  contact: z.object({ phone: text(30), email: text(120), address: text(200) }),
  facebook: link,
  instagram: link,
  /** Number for the chat button. Empty means no button */
  whatsapp: text(30).refine((phone) => !phone || normalizePhone(phone) !== null),
});

export type Design = z.infer<typeof designSchema>;

export const DEFAULT_DESIGN: Design = {
  theme: "classic",
  primaryColor: "#0f766e",
  font: "anek",
  logoId: null,
  tagline: "",
  announcement: "",
  banner: { title: "", text: "", imageId: null },
  about: "",
  sections: SECTION_IDS.map((id) => ({ id, visible: true })),
  contact: { phone: "", email: "", address: "" },
  facebook: "",
  instagram: "",
  whatsapp: "",
};

/** Black or white, whichever is easier to read on a colour. */
export function getTextColor(background: string): "#ffffff" | "#111111" {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(background.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  // Contrast with white against contrast with #111111 (luminance 0.0056)
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.0556 ? "#ffffff" : "#111111";
}

export const deliveryZonesSchema = z
  .array(
    z.object({
      id: z.string().regex(/^[a-z0-9-]{1,36}$/),
      name: text(60).min(1),
      fee: z.number().min(0).max(100_000).multipleOf(0.01),
    }),
  )
  .min(1)
  .max(6);

export type DeliveryZone = z.infer<typeof deliveryZonesSchema>[number];
