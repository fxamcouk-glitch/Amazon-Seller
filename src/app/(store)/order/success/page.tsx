import type { Metadata } from "next";
import Link from "next/link";
import { Check, Mail } from "lucide-react";
import { getDb, hasDatabase } from "@/lib/db";
import { thumbUrl } from "@/lib/images/store";
import { getOrderBySession } from "@/lib/orders";
import { formatPounds } from "@/lib/stats";
import { ClearBasket } from "@/components/clear-basket";
import { ArrowIcon, Eyebrow, TrustList, display, focusRing } from "@/components/store";

export const metadata: Metadata = { title: "Thank you for your order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CONTACT_EMAIL = "hello@thecable.store";

// What the customer can expect after paying. Static for now: only the first step is ever marked done.
const STEPS = [
  { title: "Order received", note: "Paid and confirmed", done: true },
  { title: "Packed and posted", note: "Usually within 1–2 working days", done: false },
  { title: "Tracking", note: "We'll email your tracking link as soon as it's on its way", done: false },
  { title: "Delivered", note: "Free UK delivery", done: false },
];

// The product photo for each item, by SKU. A photo is decoration here, so a failed lookup just means no photo.
async function thumbnails(skus: string[]): Promise<Map<string, string>> {
  try {
    const rows = await getDb().product.findMany({ where: { sku: { in: [...new Set(skus)] } }, select: { sku: true, image: true } });
    return new Map(rows.filter((r) => r.image).map((r) => [r.sku, thumbUrl(r.image!)] as const));
  } catch {
    return new Map();
  }
}

// Shows the order number and items only. Names, addresses and emails are never put on this page.
export default async function OrderSuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const order =
    session_id && hasDatabase() && /^cs_[A-Za-z0-9_]+$/.test(session_id) ? await getOrderBySession(getDb(), session_id) : null;
  const thumbs = order ? await thumbnails(order.items.map((i) => i.sku)) : new Map<string, string>();

  return (
    <section aria-labelledby="order-h" className="mx-auto max-w-2xl">
      {session_id && <ClearBasket />}

      <header>
        <span aria-hidden className="inline-flex size-12 items-center justify-center rounded-full bg-good-bg text-good sm:size-14">
          <Check className="size-6 sm:size-7" strokeWidth={2.4} />
        </span>
        <div className="mt-4">
          <Eyebrow>{order ? "Order confirmed" : "Payment received"}</Eyebrow>
        </div>
        <h1 id="order-h" className={`${display} mt-1.5 text-[28px] font-extrabold leading-[1.12] sm:text-[34px]`}>
          Thank you for your order
        </h1>
        {order ? (
          <>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className={`${display} text-xl font-extrabold tabular-nums sm:text-2xl`}>Order #{order.number}</span>
              {order.isTest && (
                <span className="inline-flex items-center rounded-full bg-warn-bg px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.08em] text-warn">
                  Test order
                </span>
              )}
            </p>
            <p className="mt-1.5 text-muted">
              {order.isTest ? "We've emailed your confirmation." : "We've emailed your confirmation and invoice."}
            </p>
          </>
        ) : (
          <p className="mt-3 text-muted">
            We have received your payment and are confirming your order. You will get an email shortly.
          </p>
        )}
      </header>

      {order && (
        <>
          <section aria-labelledby="summary-h" className="mt-7 rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <h2 id="summary-h" className={`${display} text-lg font-extrabold`}>Order summary</h2>
            <ul className="mt-1">
              {order.items.map((i) => {
                const thumb = thumbs.get(i.sku);
                return (
                  <li key={i.id} className="flex gap-3 border-b border-line py-3 sm:gap-4">
                    {thumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb}
                        alt=""
                        width={64}
                        height={64}
                        loading="lazy"
                        className="size-14 flex-none rounded-xl border border-line bg-white object-contain sm:size-16"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-[15px] font-semibold leading-snug">{i.name}</p>
                      <p className="mt-0.5 text-sm text-muted">
                        Qty {i.quantity}
                        {i.quantity > 1 && <> · {formatPounds(i.unitPricePence)} each</>}
                      </p>
                    </div>
                    <p className="flex-none font-semibold tabular-nums">{formatPounds(i.unitPricePence * i.quantity)}</p>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-3 grid gap-1 text-[15px]">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatPounds(order.subtotalPence)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">UK delivery</dt>
                <dd className="tabular-nums">{order.shippingPence > 0 ? formatPounds(order.shippingPence) : "Free"}</dd>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-line pt-2 text-lg font-bold">
                <dt>Total paid</dt>
                <dd className={`${display} text-xl font-extrabold tabular-nums`}>{formatPounds(order.totalPence)}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="next-h" className="mt-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <h2 id="next-h" className={`${display} text-lg font-extrabold`}>What happens next</h2>
            <ol className="mt-4">
              {STEPS.map((s, n) => (
                <li key={s.title} className="relative flex gap-3.5 pb-5 last:pb-0">
                  {/* The line joining this step to the next one. */}
                  {n < STEPS.length - 1 && (
                    <span aria-hidden className={`absolute bottom-0 left-[15px] top-8 w-0.5 ${s.done ? "bg-accent" : "bg-line"}`} />
                  )}
                  <span
                    aria-hidden
                    className={`relative inline-flex size-8 flex-none items-center justify-center rounded-full text-sm font-bold tabular-nums ${
                      s.done ? "bg-accent text-accent-ink" : "border border-line-strong bg-surface text-muted"
                    }`}
                  >
                    {s.done ? <Check className="size-4" strokeWidth={3} /> : n + 1}
                  </span>
                  <div className="min-w-0 pt-1 leading-snug">
                    <p className="font-semibold">
                      {s.title}
                      {s.done && <span className="sr-only"> (done)</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">{s.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      <div className="mt-6 flex flex-col gap-x-5 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Link
          href="/"
          className={`inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-[10px] bg-accent px-6 font-bold text-accent-ink hover:brightness-90 ${focusRing}`}
        >
          Continue shopping
          <ArrowIcon />
        </Link>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className={`inline-flex min-h-11 items-center justify-center gap-2 text-[15px] font-semibold text-accent underline underline-offset-2 sm:justify-start ${focusRing}`}
        >
          <Mail className="size-[18px] flex-none" strokeWidth={1.8} aria-hidden />
          <span>Questions? Email {CONTACT_EMAIL}</span>
        </a>
      </div>

      <div className="mt-6 border-t border-line pt-4">
        <TrustList compact />
      </div>
    </section>
  );
}
