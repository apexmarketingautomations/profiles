import React, { useState } from "react";
import { treatmentFor } from "./treatments";
import { railwayOrigin } from "./host";
import { money } from "./ledger";
import { priceMenu as menu } from "./schedule";
import { discountTotals, redemptionReport, redemptionCSV } from "./discounts";

const listed = (prices, service) => prices.find((p) => p.service === service);
const amount = (record) => (record ? (record.cents / 100).toFixed(2) : "");
const parseUSD = (value) =>
  /^\d+(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : 0;
const time = (date) =>
  new Date(date).toLocaleString("en-US", {
    timeZone: "America/New_York",
    dateStyle: "medium",
    timeStyle: "short",
  });

function Service({ service, change, any = false }) {
  return (
    <label>
      Service
      <select required value={service} onChange={(e) => change(e.target.value)}>
        {any && <option value="">Choose a service</option>}
        {menu.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </label>
  );
}

function PriceInput({ value, change, label }) {
  return (
    <label>
      {label} (USD)
      <input
        type="number"
        inputMode="decimal"
        min="0.01"
        step="0.01"
        max="10000"
        required
        placeholder="0.00"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}

export function Receipt({ amounts }) {
  if (!amounts) return null;
  return (
    <div className="qr-receipt" aria-live="polite">
      <div>
        Subtotal <span>{money(amounts.subtotal)}</span>
      </div>
      <div>
        Discount <span>−{money(amounts.saved)}</span>
      </div>
      <div>
        After discount <strong>{money(amounts.net)}</strong>
      </div>
    </div>
  );
}

export function Redeem({ pass, prices, busy, sync, cancel, client }) {
  const any = pass.service === "All services";
  const [service, choose] = useState(any ? "" : pass.service);
  const [value, edit] = useState(amount(listed(prices, service)));
  const totals = discountTotals(pass, parseUSD(value));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (totals && service)
          sync({
            action: "redeem",
            code: pass.code,
            version: pass.version,
            service,
            subtotal: totals.subtotal,
          });
      }}
    >
      {any && (
        <Service
          any
          service={service}
          change={(s) => {
            choose(s);
            edit(amount(listed(prices, s)));
          }}
        />
      )}
      <PriceInput label="Eligible subtotal" value={value} change={edit} />
      <Receipt amounts={totals} />
      <p>
        Confirm the subtotal for {client.name}. This closes the code
        permanently. Apply the savings at the register.
      </p>
      <div className="office-actions">
        <button className="pink" disabled={busy || !totals || !service}>
          Confirm redemption
        </button>
        <button type="button" disabled={busy} onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function PriceEditor({ service, record, sync, busy }) {
  const [value, edit] = useState(amount(record));
  const [published, publish] = useState(!!record?.published);
  const cents = parseUSD(value);
  return (
    <form
      className="office-actions"
      onSubmit={(e) => {
        e.preventDefault();
        if (cents > 0)
          sync({
            action: "savePrice",
            service,
            cents,
            published,
            version: record?.version ?? 0,
          });
      }}
    >
      <PriceInput label="Service price" value={value} change={edit} />
      <label>
        Price visibility
        <select
          value={published ? "public" : "private"}
          onChange={(e) => publish(e.target.value === "public")}
        >
          <option value="private">Staff only</option>
          <option value="public">Show as starting price</option>
        </select>
      </label>
      <button
        className="pink"
        disabled={
          busy ||
          cents <= 0 ||
          (cents === record?.cents && published === !!record?.published)
        }
      >
        Save price
      </button>
    </form>
  );
}

function download(rows, today) {
  const url = URL.createObjectURL(
    new Blob([redemptionCSV(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.download = "Profiles-redemptions-" + today + ".csv";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function Pricing({ data, busy, sync }) {
  const [service, choose] = useState(menu[0]);
  const record = listed(data.prices, service);
  const option = treatmentFor(service);
  const { rows, totals } = redemptionReport(data.passes, data.today);
  return (
    <section className="price-book">
      <div className="eyebrow">Single-use offers</div>
      <h2>
        Pricing &amp; <em>tracking.</em>
      </h2>
      <div className="qr-figures">
        <div>
          <small>Before discounts</small>
          <strong>{money(totals.subtotal)}</strong>
        </div>
        <div>
          <small>Client savings</small>
          <strong>{money(totals.saved)}</strong>
        </div>
        <div>
          <small>After discounts</small>
          <strong>{money(totals.net)}</strong>
        </div>
      </div>
      <p>
        {totals.checks} staff checks · {totals.active} active ·{" "}
        {totals.redeemed} redeemed · {totals.expired} expired · {totals.void}{" "}
        void
      </p>
      <small>
        All-time totals cover {totals.priced} redemptions with a recorded
        subtotal. Payments are tracked separately.
      </small>
      <div className="book-grid">
        <div>
          <h3>Service prices</h3>
          <p>
            Set a starting price for QR discounts. Published amounts also appear
            on service pages, Randi-Jo’s menu, booking and Zaya. Staff can
            adjust the subtotal per visit. Pilot prices stay separate.
          </p>
          <Service service={service} change={choose} />
          {record ? (
            <small>
              {money(record.cents)} ·{" "}
              {record.published ? "Shown on menu and booking" : "Staff only"} ·
              Updated {time(record.updated)} ET
            </small>
          ) : (
            <small>No price saved yet</small>
          )}
          {data.canPrice && (
            <PriceEditor
              key={service + ":" + record?.version}
              {...{ service, record, busy, sync }}
            />
          )}
          <p>
            <a
              href={
                railwayOrigin + "/prices/" + (option ? "#" + option.id : "")
              }
            >
              View public menu
            </a>
            {" · "}
            <a
              href={
                railwayOrigin +
                "/checkout/" +
                (option && !option.call && record?.published
                  ? "?service=" + option.id
                  : "")
              }
            >
              {option && !option.call && record?.published
                ? "Test this price with Stripe"
                : "Open Stripe sandbox checkout"}
            </a>
          </p>
          <details>
            <summary>
              View price list ({data.prices.length} of {menu.length})
            </summary>
            {menu.map((name) => (
              <button
                type="button"
                className="record"
                key={name}
                onClick={() => choose(name)}
              >
                <span>{name}</span>
                <b>
                  {listed(data.prices, name)
                    ? money(listed(data.prices, name).cents)
                    : "—"}
                </b>
              </button>
            ))}
          </details>
        </div>
        <div>
          <h3>Latest redemptions</h3>
          {!rows.length ? (
            <p>Redeem a code to see its savings here.</p>
          ) : (
            <>
              <button
                disabled={busy}
                onClick={() => download(rows, data.today)}
              >
                Download all as CSV ↓
              </button>
              {rows.slice(0, 8).map((r, i) => (
                <div className="redemption" key={i}>
                  <strong>{r.service}</strong>
                  <small>{time(r.closed)} ET</small>
                  <small>
                    {r.amounts
                      ? money(r.amounts.saved) +
                        " saved · " +
                        money(r.amounts.net) +
                        " after discount"
                      : "Subtotal unavailable"}
                  </small>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
