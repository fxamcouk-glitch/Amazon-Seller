import type { Metadata } from "next";
import Link from "next/link";
import { Check, Mail } from "lucide-react";
import { getDb, hasDatabase } from "@/lib/db";
import { orderThumbnails } from "@/lib/order-thumbs";
import { getOrderBySession } from "@/lib/orders";
import { ClearBasket } from "@/components/clear-basket";
import { OrderSteps, OrderSummary } from "@/components/order-parts";
import { orderSteps, trackPath } from "@/lib/tracking";
import { ArrowIcon, Eyebrow, TrustList, display, focusRing } from "@/components/store";

export const metadata: Metadata = { title: "Thank you for your order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CONTACT_EMAIL = "hello@thecable.store";

// Shows the order number and items only. Names, addresses and emails are never put on this page.
export default async function OrderSuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const order =
    session_id && hasDatabase() && /^cs_[A-Za-z0-9_]+$/.test(session_id) ? await getOrderBySession(getDb(), session_id) : null;
  const thumbs = order ? await orderThumbnails(order.items.map((i) => i.sku)) : new Map<string, string>();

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
          <OrderSummary order={order} thumbs={thumbs} />
          <OrderSteps steps={orderSteps(order)} />
        </>
      )}

      <div className="mt-6 flex flex-col gap-x-5 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center">
        {order?.trackToken && (
          <Link
            href={trackPath(order.trackToken)}
            className={`inline-flex min-h-[50px] items-center justify-center rounded-[10px] border border-line-strong bg-surface px-6 font-bold hover:border-ink ${focusRing}`}
          >
            Track your order
          </Link>
        )}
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
