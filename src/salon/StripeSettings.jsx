import React, { useEffect, useState } from "react";
import { railwayOrigin } from "./host.js";

const checkout = railwayOrigin + "/checkout/";
async function settings(data) {
  const r = await fetch("/api/office/stripe", {
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "same-origin",
    ...(data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {}),
  });
  const result = await r.json().catch(() => null);
  if (!r.ok || !result)
    throw Error(
      result?.error || "Couldn’t check settings. Refresh and try again.",
    );
  return result;
}

export default function StripeSettings() {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState("");
  const [editing, edit] = useState(false);
  const state = status?.state;
  const version = status?.revision;

  useEffect(() => {
    let active = true;
    let timer;
    let tries = 0;
    async function refresh() {
      try {
        const data = await settings();
        if (!active) return;
        setStatus(data);
        if (data.state === "verifying" && ++tries < 12)
          timer = setTimeout(refresh, 5000);
      } catch {
        if (active)
          warn(
            "Couldn’t read the Stripe settings. Check your manager sign-in and refresh.",
          );
      }
    }
    if (!busy && (!state || state === "verifying")) refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [state, version, busy]);

  async function save(action, fields = {}) {
    if (busy) return;
    setBusy(true);
    warn("");
    try {
      const result = await settings({ action, revision: version, ...fields });
      setStatus(result);
      edit(false);
    } catch (e) {
      warn(e.message || "Connection interrupted. Refresh before retrying.");
    } finally {
      setBusy(false);
    }
  }

  function connect(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const key = form.elements.secret.value.trim();
    form.elements.secret.value = "";
    if (!/^rk_test_[a-zA-Z0-9]{16,220}$/.test(key)) {
      warn(
        "Use a restricted test key from the Profiles sandbox. Live, publishable and full secret keys are blocked.",
      );
      return;
    }
    save("connect", { key, account: form.elements.account?.value.trim() });
  }

  const labels = {
    empty: "Connect Profiles",
    ready: "Connection verified",
    verifying: "Waiting for Stripe",
    paused: "New test payments paused",
    managed: "Managed by hosting",
  };
  return (
    <section aria-label="Stripe settings">
      <div className="eyebrow">Managers · Test mode only</div>
      <h2>
        Stripe <em>sandbox.</em>
      </h2>
      <h3 aria-live="polite">
        {busy
          ? "Checking settings…"
          : state
            ? labels[state]
            : "Checking connection…"}
      </h3>
      {status?.accountSuffix && (
        <p>
          Sandbox account ending in <strong>{status.accountSuffix}</strong>
          {status.verified &&
            " · Signed confirmation received " +
              new Date(status.verified).toLocaleString("en-US", {
                timeZone: "America/New_York",
              }) +
              " ET"}
        </p>
      )}
      {state === "managed" && (
        <p>
          {status.available
            ? "Hosting credentials are configured."
            : "The hosting credentials are incomplete."}
        </p>
      )}
      {state === "verifying" && (
        <p>
          New checkout links stay off until Stripe sends a signed expiration
          event. This page checks for one minute. If it’s still pending, check
          delivery in Stripe Workbench and retry.
        </p>
      )}
      {(state === "ready" || (state === "managed" && status.available)) && (
        <div className="office-actions">
          <a className="pink" href={checkout} target="_blank" rel="noreferrer">
            Test a service price ↗
          </a>
          <a href="/back-office/?studio=1">Open deposit pilot</a>
        </div>
      )}
      {status?.accountSuffix && (
        <div className="office-actions">
          <button
            disabled={busy}
            onClick={() => save(state === "paused" ? "resume" : "pause")}
          >
            {state === "paused" ? "Resume testing" : "Pause new checkouts"}
          </button>
          <button disabled={busy} onClick={() => edit(!editing)}>
            {editing ? "Cancel" : "Replace restricted key"}
          </button>
          {state !== "paused" && (
            <button disabled={busy} onClick={() => save("recheck")}>
              Repeat connection test
            </button>
          )}
        </div>
      )}
      {(state === "empty" || editing) && (
        <>
          <p>
            Open <strong>Profiles</strong> in Stripe and check that it says
            sandbox. Under Developers → API keys, create a restricted test key
            for your own website. Grant Checkout Sessions write access and
            current account read access if shown.
            {state === "empty"
              ? " Allow Webhook Endpoints write access during initial setup."
              : ""}
          </p>
          <form
            onSubmit={connect}
            autoComplete="off"
            method="post"
            action="/api/office/stripe"
          >
            {state === "empty" && (
              <label>
                Profiles sandbox account ID
                <input
                  name="account"
                  required
                  maxLength={55}
                  pattern="acct_[a-zA-Z0-9]{8,50}"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="acct_…"
                />
                <small>
                  Copy the part beginning with acct_ from your Profiles
                  dashboard address.
                </small>
              </label>
            )}
            <label>
              Restricted test key
              <input
                name="secret"
                type="password"
                required
                maxLength={230}
                placeholder="rk_test_…"
                autoComplete="new-password"
                spellCheck={false}
              />
              <small>
                Use a fresh key. It’s encrypted on the server and never
                displayed again. Keep it out of chat.
              </small>
            </label>
            <p>
              {state === "empty"
                ? "This registers one Stripe webhook. "
                : "This keeps the existing webhook. "}
              The connection check creates and expires a $1 sandbox session. No
              card is used and no money moves.
            </p>
            <button className="pink" type="submit" disabled={busy}>
              {busy
                ? "Checking with Stripe…"
                : state === "empty"
                  ? "Connect and test Profiles"
                  : "Replace key and test"}
            </button>
          </form>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <small>
        Test payments never confirm real appointments or change a client’s
        balance.
      </small>
      <div className="office-actions">
        <button
          disabled={busy}
          onClick={() => {
            warn("");
            edit(false);
            setStatus(null);
          }}
        >
          Refresh status
        </button>
      </div>
    </section>
  );
}
