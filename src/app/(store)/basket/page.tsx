import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Minus, Plus, Trash2 } from "lucide-react";
import { productStore } from "@/lib/catalogue";
import { MAX_QUANTITY, resolveCart } from "@/lib/cart";
import { readCart } from "@/lib/cart-cookie";
import { thumbUrl } from "@/lib/images/store";
import { formatPounds } from "@/lib/stats";
import { TrustList, display, focusRing } from "@/components/store";
import { removeBasketLine, updateBasketLine } from "./actions";

export const metadata: Metadata = { title: "Your basket", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ available?: string; sku?: string }> };

export default async function BasketPage({ searchParams }: Props) {
  const { available, sku } = await searchParams;
  const items = await readCart();
  const all = await productStore.listPublished();
  const cart = resolveCart(items, (slug) => all.find((p) => p.slug === slug));
  const short = sku ? all.find((p) => p.sku === sku) : undefined;
  const step = `inline-flex size-11 items-center justify-center rounded-[10px] disabled:opacity-40 ${focusRing}`;

  return (
    <section aria-labelledby="basket-h" className="mx-auto max-w-3xl">
      <h1 id="basket-h" className={`${display} text-[28px] font-extrabold sm:text-[34px]`}>Your basket</h1>

      {short && available !== undefined && (
        <p role="alert" className="mt-4 rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn">
          {available === "0"
            ? `Sorry, ${short.name} has just sold out. Please remove it to continue.`
            : `Sorry, we only have ${available} of ${short.name} left. Please lower the quantity to continue.`}
        </p>
      )}

      {cart.lines.length === 0 && cart.unavailable.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6">
          <p>Your basket is empty.</p>
          <Link href="/#fabric-lighting-cable" className={`mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-accent px-5 font-semibold text-accent-ink ${focusRing}`}>
            Shop fabric cable
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-6 grid gap-3">
            {[...cart.lines, ...cart.unavailable].map(({ product, quantity, linePence }) => (
              <li key={product.slug} className="flex gap-3 rounded-2xl border border-line bg-surface p-3 sm:gap-4 sm:p-4">
                {product.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumbUrl(product.image)} alt="" width={96} height={96} className="size-20 flex-none rounded-xl bg-white object-contain sm:size-24" />
                )}
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${product.slug}`} className={`font-semibold leading-snug hover:underline ${focusRing}`}>{product.name}</Link>
                  <p className="mt-0.5 text-sm text-muted">{formatPounds(product.pricePence)} each</p>
                  {!product.inStock && <p className="mt-1 text-sm font-semibold text-warn">Sold out · please remove to continue</p>}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div role="group" aria-label={`Quantity of ${product.name}`} className="inline-flex items-center rounded-[10px] border border-line-strong bg-surface">
                      <form action={updateBasketLine}>
                        <input type="hidden" name="slug" value={product.slug} />
                        <input type="hidden" name="quantity" value={quantity - 1} />
                        <button type="submit" className={step} aria-label="One fewer"><Minus className="size-4" aria-hidden /></button>
                      </form>
                      <span className="min-w-7 text-center font-bold tabular-nums">{quantity}</span>
                      <form action={updateBasketLine}>
                        <input type="hidden" name="slug" value={product.slug} />
                        <input type="hidden" name="quantity" value={quantity + 1} />
                        <button type="submit" className={step} aria-label="One more" disabled={quantity >= MAX_QUANTITY || !product.inStock}><Plus className="size-4" aria-hidden /></button>
                      </form>
                    </div>
                    <span className={`${display} text-lg font-extrabold tabular-nums`}>{formatPounds(linePence)}</span>
                  </div>
                </div>
                <form action={removeBasketLine} className="self-start">
                  <input type="hidden" name="slug" value={product.slug} />
                  <button type="submit" className={`${step} text-muted hover:text-bad`} aria-label={`Remove ${product.name}`}>
                    <Trash2 className="size-[18px]" aria-hidden />
                  </button>
                </form>
              </li>
            ))}
          </ul>

          <div className="mt-5 rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <dl className="grid gap-1 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatPounds(cart.subtotalPence)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">UK delivery</dt><dd>Free</dd></div>
              <div className="mt-1 flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPounds(cart.subtotalPence)}</dd></div>
            </dl>
            <form action="/api/checkout" method="post" className="mt-4">
              <button
                type="submit"
                disabled={cart.lines.length === 0 || cart.unavailable.length > 0}
                className={`inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[10px] bg-accent px-5 text-[17px] font-bold text-accent-ink hover:brightness-90 disabled:opacity-50 ${focusRing}`}
              >
                <Lock className="size-[18px]" aria-hidden />
                Checkout securely
              </button>
            </form>
            <p className="mt-2.5 text-[13px] text-muted">You pay securely with Stripe on the next step. Free UK delivery included.</p>
          </div>
          <p className="mt-4">
            <Link href="/" className={`inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-2 ${focusRing}`}>Continue shopping</Link>
          </p>
          <div className="mt-4"><TrustList compact /></div>
        </>
      )}
    </section>
  );
}
