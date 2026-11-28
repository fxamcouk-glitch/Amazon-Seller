import type { BusinessDetails } from "../business";
import { formatInvoiceNumber, poundsText } from "../invoice";
import { SITE_NAME } from "../brand";

export type ConfirmationOrder = {
  number: number;
  paidAt: Date;
  customerName: string;
  shipLines: string[];
  items: { name: string; sku: string; quantity: number; unitPricePence: number }[];
  subtotalPence: number;
  shippingPence: number;
  totalPence: number;
};

export const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const dateText = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

// The subject never contains anything a customer typed, only the order number.
export const confirmationSubject = (order: ConfirmationOrder): string => `Your order #${order.number} from ${SITE_NAME}`;

const SHOP_URL = "https://thecable.store";
const LOGO_URL = `${SHOP_URL}/logo.png`;

// Brand colours, the same as the website's light theme (globals.css). Email clients need them inline.
const C = { page: "#f7f5f2", surface: "#ffffff", line: "#e4e0da", ink: "#16181d", muted: "#5a5f6b", accent: "#b4382f", accentSoft: "#fbefed", good: "#1d6b3a", goodBg: "#e8f3ec" };
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// What the customer can expect after paying; the same steps the thank-you page shows.
const NEXT_STEPS = [
  { title: "Packed and posted", note: "Usually within 1–2 working days" },
  { title: "Tracking", note: "We'll email your tracking link as soon as it's on its way" },
  { title: "Delivered", note: "Free UK delivery" },
];

const base = `font-family:${FONT};color:${C.ink};`;
const table = `role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"`;
// A white rounded card. Each one is its own table so every block carries its own background and text colour.
const card = (inner: string) =>
  `<tr><td style="padding:0 0 16px"><table ${table} bgcolor="${C.surface}" style="background-color:${C.surface};border:1px solid ${C.line};border-radius:14px;border-collapse:separate"><tr><td class="pad" bgcolor="${C.surface}" style="padding:24px;border-radius:14px;background-color:${C.surface};${base}">${inner}</td></tr></table></td></tr>`;
const heading = (label: string) => `<h2 style="margin:0 0 8px;font-size:18px;line-height:24px;font-weight:800;${base}">${label}</h2>`;
const button = (href: string, label: string) =>
  `<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto"><tr><td align="center" bgcolor="${C.accent}" style="border-radius:10px;background-color:${C.accent}"><a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 28px;border-radius:10px;font-family:${FONT};font-size:16px;line-height:22px;font-weight:700;color:#ffffff;text-decoration:none">${escapeHtml(label)}</a></td></tr></table>`;

// The page around the cards: logo, cards, a button, the help line and the footer.
function emailPage(args: { title: string; preheader: string; cards: string; buttonHref: string; buttonLabel: string; secondary?: string; footerLines: string[] }): string {
  const e = escapeHtml;
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${e(args.title)}</title>
<style>:root{color-scheme:light only;supported-color-schemes:light only}@media only screen and (max-width:480px){.outer{padding:16px 12px 24px !important}.pad{padding:20px 16px !important}.h1{font-size:24px !important;line-height:30px !important}}</style></head>
<body bgcolor="${C.page}" style="margin:0;padding:0;background-color:${C.page};${base}-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${C.page};mso-hide:all">${e(args.preheader)}</div>
<table ${table} bgcolor="${C.page}" style="background-color:${C.page}"><tr><td class="outer" align="center" bgcolor="${C.page}" style="padding:24px 16px 32px;background-color:${C.page}">
<!--[if mso]><table role="presentation" width="600" align="center" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
<table ${table} style="width:100%;max-width:600px;margin:0 auto">
<tr><td align="center" style="padding:0 0 16px;text-align:center"><a href="${SHOP_URL}" style="text-decoration:none"><img src="${LOGO_URL}" width="96" height="56" alt="The Cable Store" style="display:block;margin:0 auto;border:0;outline:none;width:96px;height:56px;font-family:${FONT};font-size:16px;font-weight:700;color:${C.ink}"></a></td></tr>
${args.cards}
<tr><td align="center" style="padding:8px 0 0;text-align:center">
${button(args.buttonHref, args.buttonLabel)}
${args.secondary ?? ""}
<p style="margin:20px 0 0;font-size:16px;line-height:24px;text-align:center;${base}"><strong style="font-weight:600">Questions?</strong> Just reply to this email.</p>
</td></tr>
<tr><td align="center" style="padding:24px 0 0;text-align:center"><p style="margin:0;padding:16px 0 0;border-top:1px solid ${C.line};font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};text-align:center">${args.footerLines.map(e).join("<br>")}</p></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}

// Builds the confirmation email. Every customer-supplied value (name, address, product names) is
// escaped for HTML, and nothing here promises more than the website does: no delivery date, no
// guarantee, and no VAT wording (the business is not VAT registered).
// The HTML is laid out with tables and inline styles only, because that is what Gmail, Apple Mail
// and Outlook all render; the small <style> block only tightens the padding on phones.
export function buildConfirmationEmail(order: ConfirmationOrder, business: BusinessDetails | null, invoiceNumber: number | null, trackUrl: string | null = null) {
  const shop = business?.name ?? SITE_NAME;
  const first = order.customerName.trim().split(/\s+/)[0] ?? "";
  const greeting = first ? `Hello ${first},` : "Hello,";
  const delivery = order.shippingPence === 0 ? "Free" : poundsText(order.shippingPence);
  const invoiceLine = invoiceNumber !== null ? `Your invoice, ${formatInvoiceNumber(invoiceNumber)}, is attached to this email as a PDF.` : null;
  const footerLines = business ? [business.name, ...business.addressLines] : [shop];
  const date = dateText(order.paidAt);
  const preheader = `Order #${order.number} confirmed — we'll email your tracking link when it's on its way.`;
  const items = order.items.map((i) => ({
    name: i.name,
    quantity: i.quantity,
    sku: i.sku,
    total: poundsText(i.unitPricePence * i.quantity),
  }));

  const text = [
    greeting,
    "",
    "Thank you for your order. We have received your payment and are preparing it for dispatch.",
    "",
    `Order number: ${order.number}`,
    `Order date: ${date}`,
    "",
    "ORDER SUMMARY",
    ...items.map((i) => `${i.quantity} x ${i.name} (${i.sku})  ${i.total}`),
    "",
    `Subtotal: ${poundsText(order.subtotalPence)}`,
    `Delivery: ${delivery}`,
    `Total paid: ${poundsText(order.totalPence)}`,
    "",
    "WHAT HAPPENS NEXT",
    ...NEXT_STEPS.map((s, n) => `${n + 1}. ${s.title}: ${s.note}`),
    "",
    "DELIVERING TO",
    order.customerName,
    ...order.shipLines,
    ...(invoiceLine ? ["", invoiceLine] : []),
    "",
    ...(trackUrl ? [`Track your order: ${trackUrl}`, ""] : []),
    "Questions? Just reply to this email.",
    "",
    `Visit the shop: ${SHOP_URL}`,
    "",
    ...footerLines,
  ].join("\n");

  const e = escapeHtml;

  const itemCell = `padding:12px 0;border-bottom:1px solid ${C.line};vertical-align:top;font-size:16px;line-height:22px;${base}`;
  const rows = items
    .map(
      (i) =>
        `<tr><td style="${itemCell}font-weight:600">${e(i.name)}<br><span style="font-size:13px;line-height:18px;font-weight:400;color:${C.muted}">${e(i.sku)}</span></td>` +
        `<td style="${itemCell}padding-left:12px;white-space:nowrap;color:${C.muted}">Qty ${i.quantity}</td>` +
        `<td align="right" style="${itemCell}padding-left:12px;text-align:right;white-space:nowrap;font-weight:600">${e(i.total)}</td></tr>`,
    )
    .join("");
  const totalRow = (label: string, value: string) =>
    `<tr><td style="padding:4px 0;font-size:16px;line-height:22px;font-family:${FONT};color:${C.muted}">${label}</td><td align="right" style="padding:4px 0;font-size:16px;line-height:22px;text-align:right;white-space:nowrap;${base}">${e(value)}</td></tr>`;

  const steps = NEXT_STEPS.map(
    (s, n) =>
      `<tr><td width="28" valign="top" style="padding:8px 0;vertical-align:top"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td width="28" height="28" align="center" valign="middle" bgcolor="${C.accentSoft}" style="width:28px;height:28px;border-radius:14px;background-color:${C.accentSoft};font-family:${FONT};font-size:14px;line-height:28px;font-weight:700;color:${C.accent};text-align:center">${n + 1}</td></tr></table></td>` +
      `<td valign="top" style="padding:8px 0 8px 12px;vertical-align:top;font-size:16px;line-height:22px;${base}"><strong style="font-weight:600">${e(s.title)}</strong><br><span style="font-size:14px;line-height:20px;color:${C.muted}">${e(s.note)}</span></td></tr>`,
  ).join("");

  const html = emailPage({
    title: confirmationSubject(order),
    preheader,
    cards: `${card(
  `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td width="44" height="44" align="center" valign="middle" bgcolor="${C.goodBg}" style="width:44px;height:44px;border-radius:22px;background-color:${C.goodBg};font-family:${FONT};font-size:22px;line-height:44px;font-weight:700;color:${C.good};text-align:center">&#10003;</td></tr></table>` +
    `<p style="margin:16px 0 0;font-family:${FONT};font-size:13px;line-height:18px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${C.accent}">Order confirmed</p>` +
    `<h1 class="h1" style="margin:6px 0 0;font-size:28px;line-height:34px;font-weight:800;${base}">Thank you for your order</h1>` +
    `<p style="margin:10px 0 0;font-size:16px;line-height:24px;${base}"><strong style="font-weight:700">Order #${order.number}</strong> <span style="color:${C.muted}">&middot; ${e(date)}</span></p>` +
    `<p style="margin:20px 0 0;font-size:16px;line-height:24px;${base}">${e(greeting)}</p>` +
    `<p style="margin:8px 0 0;font-size:16px;line-height:24px;${base}">We have received your payment and are preparing your order for dispatch.</p>`,
)}
${card(
  heading("Order summary") +
    `<table ${table} style="border-collapse:collapse">${rows}</table>` +
    `<table ${table} style="border-collapse:collapse;margin-top:10px">${totalRow("Subtotal", poundsText(order.subtotalPence))}${totalRow("Delivery", delivery)}` +
    `<tr><td style="padding:12px 0 0;border-top:1px solid ${C.line};font-size:18px;line-height:26px;font-weight:700;${base}">Total paid</td><td align="right" style="padding:12px 0 0;border-top:1px solid ${C.line};font-size:22px;line-height:26px;font-weight:800;text-align:right;white-space:nowrap;${base}">${e(poundsText(order.totalPence))}</td></tr></table>`,
)}
${card(heading("What happens next") + `<table ${table} style="border-collapse:collapse">${steps}</table>`)}
${card(
  heading("Delivering to") +
    `<p style="margin:0;font-size:16px;line-height:24px;${base}">${[order.customerName, ...order.shipLines].map(e).join("<br>")}</p>` +
    (invoiceLine ? `<p style="margin:16px 0 0;padding:12px 0 0;border-top:1px solid ${C.line};font-size:15px;line-height:22px;font-family:${FONT};color:${C.muted}">${e(invoiceLine)}</p>` : ""),
)}`,
    buttonHref: trackUrl ?? SHOP_URL,
    buttonLabel: trackUrl ? "Track your order" : "Visit the shop",
    ...(trackUrl
      ? { secondary: `<p style="margin:14px 0 0;font-size:15px;line-height:22px;text-align:center;font-family:${FONT}"><a href="${SHOP_URL}" style="color:${C.accent};font-weight:600;text-decoration:underline">Visit the shop</a></p>` }
      : {}),
    footerLines,
  });

  return { subject: confirmationSubject(order), html, text };
}

export type ShippedOrder = Pick<ConfirmationOrder, "number" | "customerName" | "items">;
export type ShippedTracking = { carrier: string; number: string | null; carrierUrl: string | null };

export const shippedSubject = (order: { number: number }): string => `Your order #${order.number} is on its way`;

// Sent once when the parcel is posted: the carrier, the tracking number with a link, and the items.
export function buildShippedEmail(order: ShippedOrder, tracking: ShippedTracking, trackUrl: string, business: BusinessDetails | null) {
  const e = escapeHtml;
  const first = order.customerName.trim().split(/\s+/)[0] ?? "";
  const greeting = first ? `Hello ${first},` : "Hello,";
  const footerLines = business ? [business.name, ...business.addressLines] : [SITE_NAME];
  const posted = tracking.number
    ? `Your parcel has been posted with ${tracking.carrier}. Your tracking number is ${tracking.number}.`
    : `Your parcel has been posted with ${tracking.carrier}.`;
  const items = order.items.map((i) => `${i.quantity} x ${i.name}`);

  const text = [
    greeting,
    "",
    `Good news: order #${order.number} is on its way.`,
    posted,
    "",
    ...(tracking.carrierUrl ? [`Track it with ${tracking.carrier}: ${tracking.carrierUrl}`] : []),
    `Your order page: ${trackUrl}`,
    "",
    "IN THIS PARCEL",
    ...items,
    "",
    "Questions? Just reply to this email.",
    "",
    ...footerLines,
  ].join("\n");

  const html = emailPage({
    title: shippedSubject(order),
    preheader: tracking.number ? `Posted with ${tracking.carrier}. Tracking: ${tracking.number}` : `Posted with ${tracking.carrier}.`,
    cards:
      card(
        `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td width="44" height="44" align="center" valign="middle" bgcolor="${C.goodBg}" style="width:44px;height:44px;border-radius:22px;background-color:${C.goodBg};font-family:${FONT};font-size:22px;line-height:44px;font-weight:700;color:${C.good};text-align:center">&#10140;</td></tr></table>` +
          `<p style="margin:16px 0 0;font-family:${FONT};font-size:13px;line-height:18px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${C.accent}">Order #${order.number}</p>` +
          `<h1 class="h1" style="margin:6px 0 0;font-size:28px;line-height:34px;font-weight:800;${base}">Your order is on its way</h1>` +
          `<p style="margin:20px 0 0;font-size:16px;line-height:24px;${base}">${e(greeting)}</p>` +
          `<p style="margin:8px 0 0;font-size:16px;line-height:24px;${base}">${e(posted)}</p>`,
      ) +
      (tracking.number
        ? card(
            heading("Tracking") +
              `<p style="margin:0;font-size:16px;line-height:24px;${base}"><span style="color:${C.muted}">${e(tracking.carrier)}</span><br><strong style="font-size:20px;line-height:28px;font-weight:800;letter-spacing:0.5px">${e(tracking.number)}</strong></p>` +
              (tracking.carrierUrl
                ? `<p style="margin:12px 0 0;font-size:16px;line-height:24px;font-family:${FONT}"><a href="${e(tracking.carrierUrl)}" style="color:${C.accent};font-weight:700;text-decoration:underline">Track with ${e(tracking.carrier)}</a></p>`
                : ""),
          )
        : "") +
      card(
        heading("In this parcel") +
          `<p style="margin:0;font-size:16px;line-height:26px;${base}">${items.map(e).join("<br>")}</p>`,
      ),
    buttonHref: tracking.carrierUrl ?? trackUrl,
    buttonLabel: tracking.carrierUrl ? `Track with ${tracking.carrier}` : "View your order",
    secondary: `<p style="margin:14px 0 0;font-size:15px;line-height:22px;text-align:center;font-family:${FONT}"><a href="${e(trackUrl)}" style="color:${C.accent};font-weight:600;text-decoration:underline">View your order</a></p>`,
    footerLines,
  });

  return { subject: shippedSubject(order), html, text };
}
