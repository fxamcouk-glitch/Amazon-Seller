import { NextResponse } from "next/server";
import { redirectTo } from "@/lib/auth/http";
import { getDb, hasDatabase } from "@/lib/db";
import { sendShippedEmail } from "@/lib/order-email";
import { CARRIER_CHOICES } from "@/lib/tracking";

type Context = { params: Promise<{ number: string }> };

// For parcels the owner posts: records the carrier and tracking number, marks the order as posted,
// and emails the customer their tracking. Orders sent through Amazon are updated automatically.
export async function POST(request: Request, { params }: Context) {
  const n = Number((await params).number);
  if (!Number.isInteger(n) || n < 1 || !hasDatabase()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = getDb();
  const order = await db.order.findUnique({ where: { number: n }, select: { id: true, status: true, shippedAt: true } });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const form = await request.formData();
  const carrier = String(form.get("carrier") ?? "").trim();
  const trackingNumber = String(form.get("trackingNumber") ?? "").replace(/\s+/g, "").toUpperCase();
  const back = new URLSearchParams();
  if (!CARRIER_CHOICES.includes(carrier) && carrier !== "Other") back.set("error", "Choose the carrier.");
  else if (trackingNumber && !/^[A-Z0-9-]{4,40}$/.test(trackingNumber)) back.set("error", "That tracking number does not look right (letters and numbers only).");
  else if (order.status !== "PAID" && order.status !== "SHIPPED") back.set("error", `Order ${n} is ${order.status.toLowerCase()}.`);
  if (back.size) return redirectTo(`/admin/orders?${back}`);

  await db.order.update({
    where: { id: order.id },
    data: { status: "SHIPPED", carrier: carrier === "Other" ? null : carrier, trackingNumber: trackingNumber || null, shippedAt: order.shippedAt ?? new Date() },
  });
  const email = await sendShippedEmail(db, order.id, { force: Boolean(form.get("resend")) });
  if (email.status === "sent") back.set("notice", `Order ${n} marked as posted, and the customer has been emailed${trackingNumber ? " their tracking" : ""}.`);
  else if (email.status === "already-sent") back.set("notice", `Order ${n} updated. The customer was already emailed.`);
  else back.set("error", `Order ${n} marked as posted, but the email was not sent: ${email.status === "failed" ? email.error : email.reason}`);
  return redirectTo(`/admin/orders?${back}`);
}
