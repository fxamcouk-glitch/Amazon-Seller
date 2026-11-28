import { describe, expect, it } from "vitest";
import type { Product } from "./catalogue";
import { productDescription, productGroupJsonLd, productTitle } from "./seo-product";

const item = (sku: string, name: string, pricePence: number, inStock = true): Product => ({
  sku, name, slug: sku.toLowerCase().replace(/[^a-z0-9]+/g, "-"), pricePence, inStock,
  summary: "Braided 3 core flex.", description: [], specs: [],
});
const zz5 = item("TCS-RD-3CORE-BLACK/WHITE/ZZ-5M", "Black & White Zig Zag Round Fabric Lighting Flex, 3 Core 0.75mm², 5m", 1599);
const zz50 = item("TCS-RD-3CORE-BLACK/WHITE/ZZ-50M", "Black & White Zig Zag Round Fabric Lighting Flex, 3 Core 0.75mm², 50m", 9999, false);
const red3 = item("TCS-RD-3CORE-RED-3M", "Red Round Fabric Lighting Flex, 3 Core 0.75mm², 3m", 1199);
const holder = item("CERAMIC-E27-LAMPHOLDER-ANGLED", "Ceramic E27 Lamp Holder, Angled, White Wall/Ceiling Light", 2599);

describe("product SEO", () => {
  it("keeps colour and length in every cable title, within 60 characters", () => {
    expect(productTitle(red3)).toBe("Red Round Fabric Lighting Flex 3m | The Cable Store");
    expect(productTitle(zz5)).toBe("Black & White Zig Zag Round Fabric Flex 5m | The Cable Store");
    expect(productTitle(zz50)).toBe("Black & White Zig Zag Round Fabric Lighting Flex 50m");
    expect(productTitle(zz50)).not.toBe(productTitle(zz5));
    for (const p of [zz5, zz50, red3, holder]) expect(productTitle(p).length).toBeLessThanOrEqual(60);
  });

  it("shortens other product names to fit the shop name", () => {
    expect(productTitle(holder)).toBe("Ceramic E27 Lamp Holder, Angled | The Cable Store");
  });

  it("gives each length its own description with price per metre", () => {
    expect(productDescription(zz5)).toBe(
      "Black & White Zig Zag Round braided fabric lighting flex, 5 m in one continuous length for £15.99 (£3.20 per metre). 3 core 0.75mm² H03VV-F, free UK delivery.",
    );
    expect(productDescription(zz5)).not.toBe(productDescription(zz50));
    expect(productDescription(holder)).toBe("Braided 3 core flex. Free UK delivery from The Cable Store.");
  });

  it("groups the lengths of a colour as variants, and leaves single products alone", () => {
    const g = productGroupJsonLd(zz5, [zz50, red3, zz5, holder])!;
    expect(g["@type"]).toBe("ProductGroup");
    expect(g.variesBy).toEqual(["https://schema.org/size"]);
    expect(g.hasVariant.map((v) => [v.size, v.offers.availability])).toEqual([
      ["5 m", "https://schema.org/InStock"],
      ["50 m", "https://schema.org/OutOfStock"],
    ]);
    expect(productGroupJsonLd(holder, [holder])).toBeNull();
    expect(productGroupJsonLd(red3, [red3, holder])).toBeNull(); // only one length
  });
});
