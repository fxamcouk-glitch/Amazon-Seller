import type { Product } from "./catalogue";
import { formatPounds } from "./stats";
import { colourLabel, familyOf } from "./variants";
import { DESCRIPTION_MAX, TITLE_MAX, TITLE_SUFFIX, truncate } from "./seo-text";
import { productJsonLd, productPath, absoluteUrl } from "./seo-meta";
import { SITE_URL } from "./site";

// Titles, descriptions and variant markup for product pages. Every length of a cable has its own
// page, so the length must appear in the title and description, or the pages look like copies.

const cableParts = (p: Product) => {
  const f = familyOf(p);
  return f.key.startsWith("cable-") ? { colour: colourLabel(p.name), metres: f.order } : null;
};

// "Ceramic E27 Lamp Holder, Angled, White Wall/Ceiling Light" -> "Ceramic E27 Lamp Holder, Angled"
function shortName(p: Product): string {
  const parts = p.name.split(",").map((s) => s.trim());
  return parts.slice(0, p.name.includes("Lamp Holder") ? 2 : 1).join(", ");
}

// The first of these that fits in TITLE_MAX characters; failing that, the shortest without the shop
// name. Cable titles always keep the colour and the length.
export function productTitle(p: Product): string {
  const cable = cableParts(p);
  const candidates = cable
    ? [
        `${cable.colour} Fabric Lighting Flex ${cable.metres}m${TITLE_SUFFIX}`,
        `${cable.colour} Fabric Flex ${cable.metres}m${TITLE_SUFFIX}`,
        `${cable.colour} Fabric Lighting Flex ${cable.metres}m`,
      ]
    : [`${p.name}${TITLE_SUFFIX}`, `${shortName(p)}${TITLE_SUFFIX}`, p.name];
  return candidates.find((t) => t.length <= TITLE_MAX) ?? truncate(candidates[candidates.length - 1], TITLE_MAX);
}

// Cables: length, price and price per metre, which differ for every page. Others: the summary.
export function productDescription(p: Product): string {
  const cable = cableParts(p);
  if (cable) {
    const perMetre = formatPounds(Math.round(p.pricePence / cable.metres));
    return truncate(
      `${cable.colour} braided fabric lighting flex, ${cable.metres} m in one continuous length for ${formatPounds(p.pricePence)} ` +
        `(${perMetre} per metre). 3 core 0.75mm² H03VV-F, free UK delivery.`,
      DESCRIPTION_MAX,
    );
  }
  const base = p.summary.trim().replace(/[.\s]*$/, ".");
  return truncate(`${base} Free UK delivery from The Cable Store.`, DESCRIPTION_MAX);
}

// Google's markup for products sold in several sizes: one ProductGroup listing every length of this
// colour, each with its own page, price and stock. Returns null for products without lengths.
export function productGroupJsonLd(p: Product, all: Product[]) {
  const me = familyOf(p);
  if (!me.key.startsWith("cable-")) return null;
  const family = all.filter((x) => familyOf(x).key === me.key).sort((a, b) => familyOf(a).order - familyOf(b).order);
  if (family.length < 2) return null;
  const colour = colourLabel(p.name);
  return {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    "@id": `${SITE_URL}/#group-${me.key.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: `${colour} Fabric Lighting Flex`,
    productGroupID: me.key,
    description: p.summary,
    brand: { "@type": "Brand", name: "The Cable Store" },
    variesBy: ["https://schema.org/size"],
    hasVariant: family.map((v) => {
      const { "@context": _context, ...product } = productJsonLd(v);
      void _context;
      return { ...product, url: absoluteUrl(productPath(v)), size: `${familyOf(v).order} m`, color: colour };
    }),
  };
}
