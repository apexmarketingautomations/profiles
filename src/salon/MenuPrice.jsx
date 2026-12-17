import React, { useEffect, useState } from "react";
import { appointment } from "./appointments.js";

// Show only published guest prices. The calendar rechecks the price on submission.
export function useMenuPrices(enabled = true) {
  const [prices, setPrices] = useState({});
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    appointment({ action: "prices" })
      .then(({ prices }) => {
        if (active) setPrices(prices || {});
      })
      .catch(() => {}); // Keep the menu and its booking links usable offline.
    return () => {
      active = false;
    };
  }, [enabled]);
  return prices;
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export const formatPrice = (cents) => usd.format(cents / 100);

export function MenuPrice({ cents }) {
  if (!Number.isSafeInteger(cents) || cents <= 0) return null;
  return <span className="menu-price">From {formatPrice(cents)}</span>;
}
