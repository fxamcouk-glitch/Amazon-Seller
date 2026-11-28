"use server";

import { redirect } from "next/navigation";
import { productStore } from "@/lib/catalogue";
import { addToCart, setQuantity } from "@/lib/cart";
import { readCart, writeCart } from "@/lib/cart-cookie";

// Adds a product to the basket, then shows the product page again with a confirmation.
export async function addToBasket(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const quantity = Number(formData.get("quantity") ?? 1);
  const product = await productStore.getPublishedBySlug(slug);
  if (!product || !product.inStock) redirect(product ? `/products/${slug}` : "/");
  const { items, added } = addToCart(await readCart(), slug, quantity);
  await writeCart(items);
  redirect(`/products/${slug}?${added ? "added=1" : "full=1"}`);
}

export async function updateBasketLine(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const quantity = Number(formData.get("quantity"));
  if (Number.isFinite(quantity)) await writeCart(setQuantity(await readCart(), slug, quantity));
  redirect("/basket");
}

export async function removeBasketLine(formData: FormData): Promise<void> {
  await writeCart(setQuantity(await readCart(), String(formData.get("slug") ?? ""), 0));
  redirect("/basket");
}

// Called from the thank-you page once payment has gone through.
export async function emptyBasket(): Promise<void> {
  await writeCart([]);
}
