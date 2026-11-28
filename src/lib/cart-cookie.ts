import { cookies } from "next/headers";
import { CART_COOKIE, parseCart, serializeCart, type CartItem } from "./cart";

// Reading and writing the basket cookie on the server. Kept for 30 days; not readable by scripts.
export async function readCart(): Promise<CartItem[]> {
  return parseCart((await cookies()).get(CART_COOKIE)?.value);
}

export async function writeCart(items: CartItem[]): Promise<void> {
  const jar = await cookies();
  if (items.length === 0) {
    jar.delete(CART_COOKIE);
    return;
  }
  jar.set(CART_COOKIE, serializeCart(items), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
