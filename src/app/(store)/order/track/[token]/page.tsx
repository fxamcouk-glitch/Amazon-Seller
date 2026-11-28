import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, Package, Truck } from "lucide-react";
import { getDb, hasDatabase } from "@/lib/db";
import { orderThumbnails } from "@/lib/order-thumbs";
import { TRACK_TOKEN, carrierTracking, orderSteps } from "@/lib/tracking";
import { OrderSteps, OrderSummary } from "@/components/order-parts";
import { ArrowIcon, Eyebrow, display, focusRing } from "@/components/store";

export const metadata: Metadata = { title: "Track your order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const CONTACT_EMAIL = "hello@thecable.store";
const dateText = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

// Reached only through the private link in the order emails. Shows the order number, items and
// progress; never the customer's name, address, email or phone.
export default async function TrackOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TRACK_TOKEN.test(token) || !hasDatabase()) notFound();
  const order = await getDb().order.findUnique({ where: { trackToken: token }, include: { items: true } });
  if (!order) notFound();

  const thumbs = await orderThumbnails(order.items.map((i) => i.sku));
  const shipped = Boolean(order.shippedAt);
  const tracking = carrierTracking(order.carrier, order.trackingNumber);
  const headline = order.status === "CANCELLED" ? "Order cancelled" : order.status === "REFUNDED" ? "Order refunded" : shipped ? "On its way" : "Being prepared";

  return (
    <section aria-labelledby="track-h" className="mx-auto max-w-2xl">
      <header>
        <span aria-hidden className={`inline-flex size-12 items-center justify-center rounded-full sm:size-14 ${shipped ? "bg-good-bg text-good" : "bg-accent-soft text-accent"}`}>
          {shipped ? <Truck className="size-6 sm:size-7" strokeWidth={2} /> : <Package className="size-6 sm:size-7" strokeWidth={2} />}
        </span>
        <div className="mt-4">
          <Eyebrow>Order #{order.number} · {dateText(order.paidAt)}</Eyebrow>
        </div>
        <h1 id="track-h" className={`${display} mt-1.5 text-[28px] font-extrabold leading-[1.12] sm:text-[34px]`}>{headline}</h1>
        <p className="mt-2 text-muted">
          {shipped
            ? tracking.number
              ? `Your parcel was posted with ${tracking.name}.`
              : "Your parcel has been posted."
            : "We're getting your order ready. This page updates as soon as it's posted."}
        </p>
        {tracking.url && (
          <a
            href={tracking.url}
            target="_blank"
            rel="noreferrer"
            className={`mt-4 inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-[10px] bg-accent px-6 font-bold text-accent-ink hover:brightness-90 ${focusRing}`}
          >
            Track with {tracking.name}
            <ArrowIcon />
          </a>
        )}
      </header>

      <div className="mt-7">
        <OrderSteps steps={orderSteps(order)} title="Progress" />
      </div>
      <OrderSummary order={order} thumbs={thumbs} />

      <div className="mt-6 flex flex-col gap-x-5 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center">
        <Link href="/" className={`inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-[10px] border border-line-strong bg-surface px-6 font-bold hover:border-ink ${focusRing}`}>
          Back to the shop
        </Link>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Order #${order.number}`)}`}
          className={`inline-flex min-h-11 items-center justify-center gap-2 text-[15px] font-semibold text-accent underline underline-offset-2 sm:justify-start ${focusRing}`}
        >
          <Mail className="size-[18px] flex-none" strokeWidth={1.8} aria-hidden />
          <span>Questions? Email {CONTACT_EMAIL}</span>
        </a>
      </div>
    </section>
  );
}
