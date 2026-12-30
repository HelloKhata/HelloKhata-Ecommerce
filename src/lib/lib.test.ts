import type { Product } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLines } from "./cart";
import { getCouponState, toCouponDay } from "./coupons";
import { createPreviewToken, decrypt, encrypt, isPreviewToken } from "./crypto";
import { DEFAULT_DESIGN, designSchema, getTextColor } from "./design";
import { isAllowedSlug, isFromErp, parseHost, shopUrl } from "./hosts";
import { detectImage } from "./image";
import { countStatuses, type LiveOrder } from "./orders";
import type { ErpCoupon, ErpOrder } from "./erp";
import { normalizePhone, whatsAppUrl } from "./phone";
import { listPolicies, readPolicies } from "./policies";
import { getRefundable } from "./refunds";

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

describe("countStatuses", () => {
  it("leaves closed orders out of delivery and payment, and counts unreadable ones", () => {
    const order = (status: string, delivery_status: string, payment_status: string) =>
      ({ erp: { status, delivery_status, payment_status } }) as LiveOrder;
    const { stages, payments, unknown } = countStatuses([
      order("confirmed", "pending", "unpaid"),
      order("confirmed", "delivered", "paid"),
      order("cancelled", "pending", "unpaid"),
      order("returned", "delivered", "refunded"),
      { erp: null },
    ]);
    expect(stages).toEqual({
      pending: 1,
      processing: 0,
      shipped: 0,
      delivered: 1,
      cancelled: 1,
      returned: 1,
    });
    expect(payments).toMatchObject({ unpaid: 1, paid: 1, refunded: 0 });
    expect(unknown).toBe(1);
  });
});

describe("coupons", () => {
  it("shows the days the merchant entered", () => {
    // The ERP saves 1 to 31 December in Dhaka like this
    expect(toCouponDay("2026-11-30T18:00:00.000Z")).toBe("2026-12-01");
    expect(toCouponDay("2026-12-31T18:00:00.000Z", true)).toBe("2026-12-31");
    expect(toCouponDay(null, true)).toBe("");
  });

  it("says whether customers can use a coupon now", () => {
    vi.useFakeTimers({ now: new Date("2026-12-15T00:00:00Z") });
    const state = (rules: Partial<ErpCoupon>) =>
      getCouponState({
        is_active: true,
        starts_at: null,
        ends_at: null,
        usage_limit: null,
        times_used: 0,
        ...rules,
      } as ErpCoupon);
    expect(state({})).toBe("active");
    expect(state({ usage_limit: 2, times_used: 1 })).toBe("active");
    expect(state({ usage_limit: 2, times_used: 2 })).toBe("usedUp");
    expect(state({ starts_at: "2026-12-16T00:00:00Z" })).toBe("scheduled");
    expect(state({ ends_at: "2026-12-15T00:00:00Z" })).toBe("expired");
    expect(state({ is_active: false, ends_at: "2026-12-01T00:00:00Z" })).toBe("off");
  });
});

describe("refunds", () => {
  const refundable = (order: object, paid: number, refunded = 0) =>
    getRefundable({
      status: "confirmed",
      delivery_status: "pending",
      items: [
        { sku: "A", name: "Tea", quantity: 3, returned_quantity: 1 },
        { sku: "B", name: "Rice", quantity: 1, returned_quantity: 1 },
        { sku: null, name: "Old", quantity: 1, returned_quantity: 0 },
      ],
      invoice: { paid_amount: paid, refunded_amount: refunded },
      ...order,
    } as unknown as ErpOrder);
  const items = [{ sku: "A", name: "Tea", left: 2 }];

  it("offers what was paid and not yet returned", () => {
    expect(refundable({}, 300.3, 100.1)).toEqual({ money: 200.2, items });
  });

  it("leaves an unpaid order to be cancelled until it is delivered", () => {
    expect(refundable({}, 0)).toBeNull();
    expect(refundable({ delivery_status: "delivered" }, 0)).toEqual({ money: 0, items });
  });

  it("offers only money for an order whose products are back in stock", () => {
    expect(refundable({ status: "cancelled" }, 300)).toEqual({ money: 300, items: [] });
    expect(refundable({ status: "returned", delivery_status: "delivered" }, 300, 300)).toBeNull();
  });
});

describe("contact and policies", () => {
  it("opens a WhatsApp chat only for a valid number", () => {
    expect(whatsAppUrl("+880 1712-345678", "Tea & milk?")).toBe(
      "https://wa.me/8801712345678?text=Tea%20%26%20milk%3F",
    );
    expect(whatsAppUrl("")).toBeNull();
    const check = (whatsapp: string) => designSchema.safeParse({ ...DEFAULT_DESIGN, whatsapp });
    expect(check("").success).toBe(true);
    expect(check("০১৭১২৩৪৫৬৭৮").success).toBe(true);
    expect(check("12345").success).toBe(false);
  });

  it("shows only policies that the merchant saved", () => {
    expect(listPolicies(readPolicies(null))).toEqual([]);
    const saved = { returns: "3 days", delivery: " ", privacy: "", terms: "Terms" };
    expect(listPolicies(readPolicies(saved))).toEqual(["returns", "terms"]);
  });
});
