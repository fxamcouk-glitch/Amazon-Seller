import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";

// Each order has a private, unguessable link to its tracking page, sent in the order emails.
export const newTrackToken = (): string => randomBytes(18).toString("base64url");
export const TRACK_TOKEN = /^[A-Za-z0-9_-]{20,40}$/;
export const trackPath = (token: string): string => `/order/track/${token}`;

// The order's token, creating one for orders made before tracking links existed.
export async function ensureTrackToken(db: PrismaClient, orderId: string): Promise<string> {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, select: { trackToken: true } });
  if (order.trackToken) return order.trackToken;
  const token = newTrackToken();
  await db.order.update({ where: { id: orderId }, data: { trackToken: token } });
  return token;
}

// Carriers Amazon and the owner use in the UK, by the names or codes they report.
const CARRIERS: { match: RegExp; name: string; url: (n: string) => string }[] = [
  { match: /royal\s*mail|^rm$|^royalmail/i, name: "Royal Mail", url: (n) => `https://www.royalmail.com/track-your-item#/tracking-results/${n}` },
  { match: /parcel\s*force/i, name: "Parcelforce", url: (n) => `https://www.parcelforce.com/track-trace?trackNumber=${n}` },
  { match: /dpd/i, name: "DPD", url: (n) => `https://track.dpd.co.uk/parcels/${n}` },
  { match: /evri|hermes/i, name: "Evri", url: (n) => `https://www.evri.com/track/parcel/${n}` },
  { match: /amzn|amazon/i, name: "Amazon Logistics", url: (n) => `https://track.amazon.co.uk/tracking/${n}` },
  { match: /dhl/i, name: "DHL", url: (n) => `https://www.dhl.com/gb-en/home/tracking/tracking-parcel.html?submit=1&tracking-id=${n}` },
  { match: /ups/i, name: "UPS", url: (n) => `https://www.ups.com/track?tracknum=${n}` },
  { match: /yodel/i, name: "Yodel", url: (n) => `https://www.yodel.co.uk/tracking/${n}` },
];

// The carrier's display name and, when known, a link to its tracking page for this parcel.
export function carrierTracking(carrier: string | null, number: string | null): { name: string; number: string | null; url: string | null } {
  const found = carrier ? CARRIERS.find((c) => c.match.test(carrier)) : undefined;
  const clean = number?.replace(/\s+/g, "") || null;
  const safe = clean && /^[A-Za-z0-9-]{4,40}$/.test(clean) ? clean : null;
  return { name: found?.name ?? (carrier?.trim() || "the courier"), number: clean, url: found && safe ? found.url(encodeURIComponent(safe)) : null };
}

export const CARRIER_CHOICES = ["Royal Mail", "Parcelforce", "DPD", "Evri", "Amazon Logistics", "DHL", "UPS", "Yodel"];

type TrackableOrder = { shippedAt: Date | null; carrier: string | null; trackingNumber: string | null };
export type Step = { title: string; note: string; done: boolean; link?: { href: string; label: string } };

const day = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });

// Where the order has got to, as the steps shown on the thank-you and tracking pages.
export function orderSteps(order: TrackableOrder): Step[] {
  const tracking = carrierTracking(order.carrier, order.trackingNumber);
  const shipped = Boolean(order.shippedAt);
  return [
    { title: "Order received", note: "Paid and confirmed", done: true },
    {
      title: "Packed and posted",
      note: shipped ? `Posted on ${day(order.shippedAt!)}` : "Usually within 1–2 working days",
      done: shipped,
    },
    shipped && tracking.number
      ? {
          title: "Tracking",
          note: `${tracking.name}: ${tracking.number}`,
          done: true,
          ...(tracking.url ? { link: { href: tracking.url, label: `Track with ${tracking.name}` } } : {}),
        }
      : {
          title: "Tracking",
          note: shipped ? `Sent with ${tracking.name}` : "We'll email your tracking link as soon as it's on its way",
          done: shipped,
        },
    { title: "Delivered", note: "Free UK delivery", done: false },
  ];
}
