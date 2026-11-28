import { Check } from "lucide-react";
import { formatPounds } from "@/lib/stats";
import type { Step } from "@/lib/tracking";
import { display, focusRing } from "./store";

// Parts shared by the thank-you page and the order tracking page.

type SummaryOrder = {
  items: { id: string; sku: string; name: string; quantity: number; unitPricePence: number }[];
  subtotalPence: number;
  shippingPence: number;
  totalPence: number;
};

export function OrderSummary({ order, thumbs }: { order: SummaryOrder; thumbs: Map<string, string> }) {
  return (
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
  );
}

export function OrderSteps({ steps, title = "What happens next" }: { steps: Step[]; title?: string }) {
  return (
    <section aria-labelledby="next-h" className="mt-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 id="next-h" className={`${display} text-lg font-extrabold`}>{title}</h2>
      <ol className="mt-4">
        {steps.map((s, n) => (
          <li key={s.title} className="relative flex gap-3.5 pb-5 last:pb-0">
            {/* The line joining this step to the next one. */}
            {n < steps.length - 1 && (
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
                {s.link && (
                  <a
                    href={s.link.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-2 ${focusRing}`}
                  >
                    {s.link.label}
                  </a>
                )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
