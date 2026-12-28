import type { Product } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLines } from "./cart";
import { createPreviewToken, decrypt, encrypt, isPreviewToken } from "./crypto";
import { DEFAULT_DESIGN, designSchema, getTextColor } from "./design";
import { isAllowedSlug, isFromErp, parseHost, shopUrl } from "./hosts";
import { detectImage } from "./image";
import { normalizePhone } from "./phone";

afterEach(() => vi.useRealTimers());

describe("hosts", () => {
  it("finds the shop of a domain", () => {
    const root = "example.com";
    expect(parseHost("example.com", root)).toEqual({ kind: "platform" });
    expect(parseHost("Rahim.example.com", root)).toEqual({ kind: "shop", slug: "rahim" });
    for (const host of [null, "evil.com", "notexample.com", "a.b.example.com", "example.com:81"])
      expect(parseHost(host, root)).toEqual({ kind: "unknown" });
  });

  it("refuses reserved and malformed addresses", () => {
    expect(isAllowedSlug("rahim-fashion2")).toBe(true);
    for (const slug of [
      "www",
      "admin",
      "ab",
      "-abc",
      "abc-",
      "Abc",
      "a.b",
      "দোকান",
      "a".repeat(41),
    ])
      expect(isAllowedSlug(slug)).toBe(false);
  });

  it("lets only the ERP's website sign merchants in", () => {
    const erp = "https://app.example.com";
    expect(isFromErp(erp, erp, "shops.com")).toBe(true);
    for (const origin of [null, "null", "https://evil.com", "http://app.example.com"])
      expect(isFromErp(origin, erp, "shops.com")).toBe(false);
    expect(isFromErp("null", erp, "localhost:4000")).toBe(true);
    expect(isFromErp("https://evil.com", erp, "localhost:4000")).toBe(false);
    expect(isFromErp("null", undefined, "localhost:4000")).toBe(false);
  });

  it("uses https except on localhost", () => {
    expect(shopUrl("a1b", "localhost:4000")).toBe("http://a1b.localhost:4000");
    expect(shopUrl("a1b", "example.com")).toBe("https://a1b.example.com");
  });
});

describe("normalizePhone", () => {
  it("brings the usual spellings to one form", () => {
    for (const phone of ["01712345678", "+880 1712-345678", "8801712345678", "০১৭১২৩৪৫৬৭৮"])
      expect(normalizePhone(phone)).toBe("01712345678");
    for (const phone of ["", "0171234567", "01212345678", "abc"])
      expect(normalizePhone(phone)).toBeNull();
  });
});

describe("crypto", () => {
  it("decrypts only what was not changed", () => {
    const secret = encrypt("hk_1");
    expect(secret).not.toBe(encrypt("hk_1"));
    expect(decrypt(secret)).toBe("hk_1");
    const bytes = Buffer.from(secret, "base64");
    bytes[bytes.length - 1] ^= 1;
    expect(() => decrypt(bytes.toString("base64"))).toThrow();
  });

  it("accepts a preview token for its own site and for an hour", () => {
    vi.useFakeTimers();
    const token = createPreviewToken("site-1");
    expect(isPreviewToken("site-1", token)).toBe(true);
    expect(isPreviewToken("site-2", token)).toBe(false);
    const [endsAt, signature] = token.split(".");
    expect(isPreviewToken("site-1", `${Number(endsAt) + 1}.${signature}`)).toBe(false);
    expect(isPreviewToken("site-1", undefined)).toBe(false);
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(isPreviewToken("site-1", token)).toBe(false);
  });
});

describe("design", () => {
  it("accepts the default and refuses unsafe values", () => {
    expect(designSchema.safeParse(DEFAULT_DESIGN).success).toBe(true);
    const unsafe = [
      { facebook: "javascript:alert(1)" },
      { facebook: "http://facebook.com" },
      { primaryColor: "red;background:url(x)" },
      { theme: "unknown" },
      { sections: [...DEFAULT_DESIGN.sections.slice(1), DEFAULT_DESIGN.sections[1]] },
    ];
    for (const part of unsafe)
      expect(designSchema.safeParse({ ...DEFAULT_DESIGN, ...part }).success).toBe(false);
  });

  it("chooses the readable text colour", () => {
    expect(getTextColor("#0f766e")).toBe("#ffffff");
    expect(getTextColor("#000000")).toBe("#ffffff");
    expect(getTextColor("#facc15")).toBe("#111111");
    expect(getTextColor("#ffffff")).toBe("#111111");
  });
});

describe("buildLines", () => {
  it("uses live prices, marks missing stock and drops unknown products", () => {
    const products = [{ sku: "A", price: 1 }, { sku: "B", price: 1 }, { sku: "C" }] as Product[];
    const live = [
      { sku: "A", found: true, stock: 2, price: 5 },
      { sku: "B", found: true, stock: 1, price: 7 },
      { sku: "C", found: false, stock: 0, price: 0 },
    ];
    const entries = ["A", "B", "C", "D"].map((sku) => ({ sku, quantity: 2 }));
    expect(buildLines(entries, products, live)).toMatchObject([
      { product: { sku: "A" }, price: 5, isAvailable: true },
      { product: { sku: "B" }, price: 7, isAvailable: false },
    ]);
  });
});

describe("detectImage", () => {
  it("goes by content and refuses SVG", () => {
    expect(detectImage(Buffer.from("\x89PNG\r\n\x1a\nrest", "latin1"))).toBe("image/png");
    expect(detectImage(Buffer.from("\xff\xd8\xff\xe0", "latin1"))).toBe("image/jpeg");
    expect(detectImage(Buffer.from("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(detectImage(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
  });
});
