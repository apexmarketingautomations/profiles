import React, { useEffect, useRef, useState } from "react";
import { appointment } from "./appointments.js";
import { formatPrice } from "./MenuPrice";
import { treatments } from "./treatments";

export default function TestCheckout() {
  const [menu, setMenu] = useState(null);
  const [selected, select] = useState("");
  const [message, say] = useState("");
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const attempt = useRef(null);
  const options = treatments.filter(
    (t) => !t.call && menu?.prices?.[t.name] >= 50,
  );
  const choice = options.find((t) => t.id === selected);
  const cents = choice && menu.prices[choice.name];

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const id = query.get("service") || "";
    const session = new URLSearchParams(location.hash.slice(1)).get("session");
    let active = true;
    select(id);
    if (query.has("cancelled"))
      say("Checkout cancelled. No payment was taken.");
    if (session) say("Verifying with Stripe…");
    const request = session
      ? { action: "testReceipt", id, session }
      : { action: "prices" };
    appointment(request)
      .then((result) => {
        if (!active) return;
        if (session) {
          setReceipt(result);
          say(
            result.paid
              ? "Stripe confirmed the test payment."
              : "Stripe hasn’t confirmed a test payment.",
          );
        } else {
          setMenu(result);
          if (
            id &&
            !treatments.some(
              (t) => t.id === id && !t.call && result.prices[t.name] >= 50,
            )
          ) {
            select("");
            say(
              "That service is unavailable for testing. Choose another treatment.",
            );
          }
        }
      })
      .catch((e) => {
        if (active) {
          say("");
          warn(e.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  async function checkout() {
    if (!choice || !menu?.sandbox || busy) return;
    wait(true);
    warn("");
    say("");
    try {
      attempt.current ??= crypto.randomUUID();
      const { url } = await appointment({
        action: "testCheckout",
        id: choice.id,
        estimate: cents,
        attempt: attempt.current,
      });
      location.assign(url);
    } catch (e) {
      warn(e.message);
      wait(false);
    }
  }
  return (
    <section className="wrap request-list test-checkout">
      <div className="overline">Profiles Downtown · Stripe sandbox</div>
      <h1 className="display">
        Test <em>checkout.</em>
      </h1>
      <p>
        Use Stripe test cards only. No real charges will be made. This test
        won’t book or change a visit.
      </p>
      <div className="request-row">
        {message && <p role="status">{message}</p>}
        {!menu && !receipt && !message && !error && (
          <p role="status">Loading published prices…</p>
        )}
        {receipt && (
          <h2>
            {treatments.find((t) => t.id === selected)?.name} ·{" "}
            {formatPrice(receipt.cents)}
          </h2>
        )}
        {menu && (
          <>
            <label>
              Choose a treatment
              <select
                disabled={busy}
                value={selected}
                onChange={(e) => {
                  const id = e.target.value;
                  select(id);
                  attempt.current = null;
                  say("");
                  warn("");
                  history.replaceState(
                    null,
                    "",
                    "/checkout/" + (id ? "?service=" + id : ""),
                  );
                }}
              >
                <option value="">Select a service</option>
                {options.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {formatPrice(menu.prices[t.name])}
                  </option>
                ))}
              </select>
            </label>
            {choice && <h2>Test total · {formatPrice(cents)} USD</h2>}
            {menu.sandbox ? (
              <button
                className="cta"
                disabled={busy || !choice}
                onClick={checkout}
              >
                {busy
                  ? "Opening Stripe…"
                  : "Continue to Stripe test checkout ↗"}
              </button>
            ) : (
              <p role="status">
                Stripe sandbox isn’t connected yet. You can preview the price
                here.
              </p>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="request-toolbar">
          <a href={"/prices/" + (choice ? "#" + choice.id : "")}>
            Back to service prices
          </a>
          {(receipt || error) && <a href="/checkout/">Start a new test</a>}
        </div>
      </div>
    </section>
  );
}
