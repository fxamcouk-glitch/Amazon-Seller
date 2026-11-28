"use client";

import { useEffect } from "react";
import { emptyBasket } from "@/app/(store)/basket/actions";

// Empties the basket once the customer reaches the thank-you page after paying.
export function ClearBasket() {
  useEffect(() => {
    void emptyBasket();
  }, []);
  return null;
}
