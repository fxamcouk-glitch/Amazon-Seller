import Stripe from "stripe";
import { NextResponse } from "next/server";
import { productStore } from "@/lib/catalogue";
import { SITE_URL } from "@/lib/site";
import { liveAmazonClient } from "@/lib/amazon/live";
import { fetchStock } from "@/lib/amazon/stock";
import { getDb, hasDatabase } from "@/lib/db";
import { itemsToMetadata, resolveCart } from "@/lib/cart";
import { readCart } from "@/lib/cart-cookie";

const back = (query = "") => NextResponse.redirect(`${SITE_URL}/basket${query}`, 303);

// Creates a Stripe Checkout session for the basket. Prices and stock always come from our catalogue
// (and Amazon), never from the browser, and Stripe hosts the payment page.
export async function POST() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return new NextResponse("Checkout is not configured yet.", { status: 503 });

  const all = await productStore.listPublished();
  const cart = resolveCart(await readCart(), (slug) => all.find((p) => p.slug === slug));
  if (cart.lines.length === 0 || cart.unavailable.length > 0) return back();

  // Check Amazon still has enough to post each line. Products the owner posts are not stored at
  // Amazon; their stock comes from the 15-minute check. If Amazon cannot be reached, the shop's own
  // stock flags (already checked above) are trusted.
  const amazon = liveAmazonClient();
  if (amazon) {
    const own = hasDatabase()
      ? new Set(
          (
            await getDb().product.findMany({
              where: { sku: { in: cart.lines.map((l) => l.product.sku) }, selfDispatch: true },
              select: { sku: true },
            })
          ).map((p) => p.sku),
        )
      : new Set<string>();
    const checkSkus = cart.lines.map((l) => l.product.sku).filter((s) => !own.has(s));
    if (checkSkus.length > 0) {
      let stock: Map<string, number> | undefined;
      try {
        stock = await fetchStock(amazon, checkSkus);
      } catch (error) {
        console.error("Stock check failed; continuing:", error instanceof Error ? error.message : error);
      }
      for (const line of stock ? cart.lines : []) {
        if (own.has(line.product.sku)) continue;
        const available = stock!.get(line.product.sku) ?? 0;
        if (available < line.quantity) return back(`?sku=${encodeURIComponent(line.product.sku)}&available=${available}`);
      }
    }
  }

  const stripe = new Stripe(key);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: cart.lines.map((l) => ({
      quantity: l.quantity,
      price_data: {
        currency: "gbp",
        unit_amount: l.product.pricePence,
        product_data: { name: l.product.name, metadata: { sku: l.product.sku } },
      },
    })),
    shipping_address_collection: { allowed_countries: ["GB"] },
    phone_number_collection: { enabled: true },
    // Our own record of what was bought: the webhook rebuilds the order from this, never from the browser.
    metadata: itemsToMetadata(cart.lines.map((l) => ({ sku: l.product.sku, quantity: l.quantity, unitPricePence: l.product.pricePence }))),
    success_url: `${SITE_URL}/order/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/basket`,
  });

  if (!session.url) return new NextResponse("Could not start checkout.", { status: 502 });
  return NextResponse.redirect(session.url, 303);
}
