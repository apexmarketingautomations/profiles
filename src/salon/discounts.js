// Prices and totals are integer cents. Fixed-value QR offers are whole dollars.
export function discountTotals(pass, subtotal = pass.subtotal) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 1 || subtotal > 1000000)
    return null;
  const saved = Math.min(
    subtotal,
    pass.kind === "percent"
      ? Math.round((subtotal * pass.amount) / 100)
      : pass.amount * 100,
  );
  return { subtotal, saved, net: subtotal - saved };
}

export function redemptionReport(passes, today) {
  const totals = {
    active: 0,
    expired: 0,
    void: 0,
    redeemed: 0,
    checks: 0,
    priced: 0,
    subtotal: 0,
    saved: 0,
    net: 0,
  };
  const rows = [];
  for (const pass of passes) {
    const state =
      pass.state === "active" && pass.expires < today ? "expired" : pass.state;
    totals[state]++;
    totals.checks += pass.checks || 0;
    if (state !== "redeemed") continue;
    const amounts = discountTotals(pass);
    if (amounts) {
      totals.priced++;
      totals.subtotal += amounts.subtotal;
      totals.saved += amounts.saved;
      totals.net += amounts.net;
    }
    rows.push({
      service: pass.redeemed_service || pass.service,
      closed: pass.closed,
      amounts,
    });
  }
  rows.sort((a, b) => b.closed.localeCompare(a.closed));
  return { totals, rows };
}

export function redemptionCSV(rows) {
  // Only service, closing time and amounts. Never include identifiers or codes.
  const quote = (s) =>
    '"' +
    String(s)
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  return [
    "Redeemed (UTC),Service,Subtotal USD,Discount USD,Net USD",
    ...rows.map(({ closed, service, amounts }) =>
      [
        quote(closed),
        quote(service),
        ...["subtotal", "saved", "net"].map((k) =>
          amounts ? (amounts[k] / 100).toFixed(2) : "",
        ),
      ].join(","),
    ),
  ].join("\r\n");
}
