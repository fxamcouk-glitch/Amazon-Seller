import { describe, expect, it } from "vitest";
import type { Product } from "./catalogue";
import {
  MAX_LINES, MAX_QUANTITY, addToCart, cartCount, itemsFromMetadata, itemsToMetadata, parseCart, resolveCart, serializeCart, setQuantity,
} from "./cart";

const product = (slug: string, pricePence: number, inStock = true): Product => ({
  sku: slug.toUpperCase(), slug, name: slug, pricePence, inStock, summary: "", description: [], specs: [],
});

describe("basket", () => {
  it("reads and writes the cookie, ignoring anything malformed", () => {
    expect(parseCart("red-3m*2,holder*1")).toEqual([{ slug: "red-3m", quantity: 2 }, { slug: "holder", quantity: 1 }]);
    expect(parseCart("bad slug*1,ok*0,ok*x,ok*99,ok*1,<script>*1")).toEqual([{ slug: "ok", quantity: MAX_QUANTITY }]);
    expect(parseCart(undefined)).toEqual([]);
    expect(serializeCart([{ slug: "a", quantity: 2 }, { slug: "b", quantity: 1 }])).toBe("a*2,b*1");
  });

  it("adds to an existing line, caps quantities and the number of lines", () => {
    let items = addToCart([], "a", 2).items;
    items = addToCart(items, "a", 1).items;
    expect(items).toEqual([{ slug: "a", quantity: 3 }]);
    expect(addToCart(items, "a", 50).items).toEqual([{ slug: "a", quantity: MAX_QUANTITY }]);
    const full = Array.from({ length: MAX_LINES }, (_, i) => ({ slug: `p${i}`, quantity: 1 }));
    expect(addToCart(full, "extra", 1)).toEqual({ items: full, added: false });
    expect(cartCount([{ slug: "a", quantity: 3 }, { slug: "b", quantity: 2 }])).toBe(5);
  });

  it("changes and removes lines", () => {
    const items = [{ slug: "a", quantity: 2 }, { slug: "b", quantity: 1 }];
    expect(setQuantity(items, "a", 5)).toEqual([{ slug: "a", quantity: 5 }, { slug: "b", quantity: 1 }]);
    expect(setQuantity(items, "a", 0)).toEqual([{ slug: "b", quantity: 1 }]);
  });

  it("prices the basket from the catalogue, setting aside sold-out and missing products", () => {
    const catalogue = [product("a", 1199), product("b", 2599, false)];
    const r = resolveCart(
      [{ slug: "a", quantity: 2 }, { slug: "b", quantity: 1 }, { slug: "gone", quantity: 1 }],
      (s) => catalogue.find((p) => p.slug === s),
    );
    expect([r.lines.map((l) => l.linePence), r.unavailable.map((l) => l.product.slug), r.missing, r.subtotalPence]).toEqual([
      [2398], ["b"], ["gone"], 2398,
    ]);
  });

  it("keeps what was bought in Stripe metadata and reads it back, including older one-item orders", () => {
    const items = [{ sku: "TCS-RD-3CORE-RED-3M", quantity: 2, unitPricePence: 1199 }, { sku: "CERAMIC-WALL-LIGHT-IP54", quantity: 1, unitPricePence: 2500 }];
    const meta = itemsToMetadata(items);
    expect(meta).toEqual({ item_1: "TCS-RD-3CORE-RED-3M|2|1199", item_2: "CERAMIC-WALL-LIGHT-IP54|1|2500" });
    expect(itemsFromMetadata(meta)).toEqual(items);
    expect(itemsFromMetadata({ sku: "X", quantity: "3", unitPricePence: "999" })).toEqual([{ sku: "X", quantity: 3, unitPricePence: 999 }]);
    expect(itemsFromMetadata({ item_1: "X|0|100" })).toEqual([]);
  });
});
