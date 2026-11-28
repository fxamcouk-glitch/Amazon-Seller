import type { Product } from "./catalogue";

// The basket lives in a cookie as "slug*quantity" pairs, so it works without JavaScript and the
// server can show and check it. Prices and stock always come from the catalogue, never the cookie.

export const CART_COOKIE = "cart";
export const MAX_LINES = 12; // Stripe metadata holds one key per line; 12 keeps the basket sensible
export const MAX_QUANTITY = 20; // per line; the checkout accepts 1 to 20

export type CartItem = { slug: string; quantity: number };

const SLUG = /^[a-z0-9-]{1,120}$/;

export function parseCart(raw: string | undefined): CartItem[] {
  if (!raw) return [];
  const items: CartItem[] = [];
  let text: string;
  try {
    text = decodeURIComponent(raw);
  } catch {
    return [];
  }
  for (const part of text.split(",")) {
    const [slug, q] = part.split("*");
    const quantity = Number(q);
    if (!slug || !SLUG.test(slug) || !Number.isInteger(quantity) || quantity < 1) continue;
    if (items.some((i) => i.slug === slug)) continue;
    items.push({ slug, quantity: Math.min(quantity, MAX_QUANTITY) });
    if (items.length === MAX_LINES) break;
  }
  return items;
}

export const serializeCart = (items: CartItem[]): string => items.map((i) => `${i.slug}*${i.quantity}`).join(",");

// Adds to a line (or creates it), capped at MAX_QUANTITY. A new line beyond MAX_LINES is refused.
export function addToCart(items: CartItem[], slug: string, quantity: number): { items: CartItem[]; added: boolean } {
  const q = Math.max(1, Math.min(MAX_QUANTITY, Math.floor(quantity) || 1));
  const existing = items.find((i) => i.slug === slug);
  if (existing) {
    return { items: items.map((i) => (i.slug === slug ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + q) } : i)), added: true };
  }
  if (items.length >= MAX_LINES) return { items, added: false };
  return { items: [...items, { slug, quantity: q }], added: true };
}

// Sets a line's quantity; 0 removes it.
export function setQuantity(items: CartItem[], slug: string, quantity: number): CartItem[] {
  const q = Math.min(MAX_QUANTITY, Math.floor(quantity));
  return q < 1 ? items.filter((i) => i.slug !== slug) : items.map((i) => (i.slug === slug ? { ...i, quantity: q } : i));
}

export const cartCount = (items: CartItem[]): number => items.reduce((n, i) => n + i.quantity, 0);

export type CartLine = { product: Product; quantity: number; linePence: number };
export type ResolvedCart = { lines: CartLine[]; unavailable: CartLine[]; missing: string[]; subtotalPence: number };

// Matches the basket to the catalogue. Lines whose product is gone are listed in `missing`; lines
// out of stock go to `unavailable` and are not counted in the subtotal.
export function resolveCart(items: CartItem[], findBySlug: (slug: string) => Product | undefined): ResolvedCart {
  const lines: CartLine[] = [];
  const unavailable: CartLine[] = [];
  const missing: string[] = [];
  for (const item of items) {
    const product = findBySlug(item.slug);
    if (!product) {
      missing.push(item.slug);
      continue;
    }
    const line = { product, quantity: item.quantity, linePence: product.pricePence * item.quantity };
    (product.inStock ? lines : unavailable).push(line);
  }
  return { lines, unavailable, missing, subtotalPence: lines.reduce((s, l) => s + l.linePence, 0) };
}

// What was bought, kept in the Stripe session's metadata ("item_1": "SKU|quantity|unit price in pence").
// The webhook rebuilds the order from this, never from the browser.
export type PaidItem = { sku: string; quantity: number; unitPricePence: number };

export function itemsToMetadata(items: PaidItem[]): Record<string, string> {
  return Object.fromEntries(items.map((it, i) => [`item_${i + 1}`, `${it.sku}|${it.quantity}|${it.unitPricePence}`]));
}

export function itemsFromMetadata(metadata: Record<string, string> | null | undefined): PaidItem[] {
  if (!metadata) return [];
  const lines = Object.keys(metadata)
    .filter((k) => /^item_\d+$/.test(k))
    .sort((a, b) => Number(a.slice(5)) - Number(b.slice(5)))
    .map((k) => metadata[k].split("|"))
    .map(([sku, q, p]) => ({ sku, quantity: Number(q), unitPricePence: Number(p) }))
    .filter((i) => i.sku && Number.isInteger(i.quantity) && i.quantity >= 1 && Number.isInteger(i.unitPricePence) && i.unitPricePence >= 0);
  if (lines.length > 0) return lines;
  // Orders started before the basket existed: one product per session.
  const quantity = Number(metadata.quantity);
  const unitPricePence = Number(metadata.unitPricePence);
  return metadata.sku && Number.isInteger(quantity) && quantity >= 1
    ? [{ sku: metadata.sku, quantity, unitPricePence: Number.isInteger(unitPricePence) ? unitPricePence : -1 }]
    : [];
}
