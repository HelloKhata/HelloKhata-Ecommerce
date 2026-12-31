import { beforeEach, describe, expect, it, vi } from "vitest";
import { readWishlist, writeWishlist } from "./wishlist";

const jar = vi.hoisted(() => new Map<string, string>());
const shown = vi.hoisted(() => new Set<string>());

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

vi.mock("./db", () => ({
  db: () => ({
    product: {
      findMany: async ({ where }: { where: { sku: { in: string[] } } }) =>
        where.sku.in.filter((sku) => shown.has(sku)).map((sku) => ({ sku })),
    },
  }),
}));

beforeEach(() => {
  jar.clear();
  shown.clear();
});

describe("wishlist", () => {
  it("keeps the order and leaves out products that are no longer shown", async () => {
    shown.add("a").add("c");
    expect(await writeWishlist(["c", "b", "a"])).toBe(true);
    expect(await readWishlist("site")).toEqual(["c", "a"]);
  });

  it("ignores a cookie that was tampered with", async () => {
    for (const value of ["not json", '{"a":1}', "[1]"]) {
      jar.set("wishlist", value);
      expect(await readWishlist("site")).toEqual([]);
    }
  });

  it("refuses more than fits and keeps what was saved", async () => {
    shown.add("a");
    await writeWishlist(["a"]);
    expect(await writeWishlist(Array.from({ length: 51 }, (_, i) => `${i}`))).toBe(false);
    expect(await writeWishlist(Array.from({ length: 10 }, () => "x".repeat(200)))).toBe(false);
    expect(await readWishlist("site")).toEqual(["a"]);
  });

  it("removes the cookie when the list is empty", async () => {
    await writeWishlist(["a"]);
    await writeWishlist([]);
    expect(jar.size).toBe(0);
  });
});
