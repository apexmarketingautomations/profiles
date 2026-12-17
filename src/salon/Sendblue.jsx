import React, { useState, useEffect } from "react";
import { artists } from "./ledger";
import "./texts.css";
async function settings(body) {
  const r = await fetch("/api/office/texts", {
    cache: "no-store",
    redirect: "error",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data)
    throw Error(data?.error || "Check your staff sign-in and try again.");
  return data;
}

export default function Sendblue() {
  const [state, set] = useState(null),
    [busy, wait] = useState(true),
    [error, warn] = useState(""),
    [message, say] = useState("");
  const [remove, ask] = useState(false);
  async function load(payload) {
    wait(true);
    warn("");
    say("");
    try {
      if (payload) await settings({ ...payload, revision: state.revision });
      const result = await settings();
      set(result);
      ask(false);
      if (payload)
        say(
          {
            connect:
              "Sending line verified. Texts are off until you enable them.",
            pause: "Automatic texts paused.",
            disconnect: "Credentials and artist routing removed.",
            save: "Settings saved for future calendar changes.",
          }[payload.action],
        );
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  function connect(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    e.currentTarget.reset();
    load({
      action: "connect",
      keyId: form.get("keyId").trim(),
      secret: form.get("secret").trim(),
    });
  }
  function save(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    load({
      action: "save",
      from: form.get("from"),
      guests: form.has("guests"),
      staff: form.has("staff"),
      routes: Object.fromEntries(
        artists.map((a) => [
          a,
          form.get("route_" + a).replace(/[\s().-]/g, ""),
        ]),
      ),
      enable: form.has("enable"),
      permission: form.has("permission"),
    });
  }
  const enabled = state?.guests || state?.staff;
  return (
    <section className="salon-texts" aria-busy={busy}>
      <div className="eyebrow">Sendblue · Managers only</div>
      <div className="office-bar">
        <h2>
          Appointment <em>texts.</em>
        </h2>
        <button disabled={busy} onClick={() => load()}>
          Refresh
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {state && (
        <>
          <div className="office-bar">
            <b data-state={enabled ? "active" : "inactive"}>
              {!state.connected
                ? "Disconnected"
                : enabled
                  ? "Texts enabled"
                  : "Connected · Paused"}
            </b>
            {enabled && (
              <button onClick={() => load({ action: "pause" })} disabled={busy}>
                Pause all texts
              </button>
            )}
          </div>
          {!state.connected ? (
            <form onSubmit={connect} autoComplete="off">
              <p>
                Open{" "}
                <a
                  href="https://dashboard.sendblue.com"
                  target="_blank"
                  rel="noreferrer"
                >
                  Sendblue settings ↗
                </a>{" "}
                and find your API keys. This connection checks your available
                phone lines without sending a text. Credentials are encrypted on
                the server.
              </p>
              <div className="office-actions">
                <label>
                  API key ID
                  <input
                    type="password"
                    maxLength={512}
                    required
                    name="keyId"
                    autoComplete="new-password"
                  />
                </label>
                <label>
                  API secret key
                  <input
                    type="password"
                    maxLength={512}
                    required
                    name="secret"
                    autoComplete="new-password"
                  />
                </label>
              </div>
              <button disabled={busy} className="pink">
                {busy ? "Checking…" : "Verify and connect"}
              </button>
            </form>
          ) : (
            <form onSubmit={save} key={state.revision}>
              <label>
                Send from
                <select name="from" defaultValue={state.from}>
                  {state.lines.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <h3>Guest updates</h3>
              <label className="channel">
                <input
                  type="checkbox"
                  name="guests"
                  defaultChecked={state.guests}
                />
                Offer optional texts when guests request a visit
              </label>
              <p>
                Only guests who opt in when booking get texts for confirmations,
                changes, declines and salon cancellations. No promotional
                messages.
              </p>
              <h3>Artist alerts</h3>
              <label className="channel">
                <input
                  type="checkbox"
                  name="staff"
                  defaultChecked={state.staff}
                />
                Text the assigned artist about new requests, moves and
                cancellations
              </label>
              <p>
                Leave unused numbers blank. Use the full country code. Guests’
                names, phone numbers, designs and private links stay in the
                salon calendar.
              </p>
              <div className="artist-lines">
                {artists.map((a) => (
                  <label key={a}>
                    {a}
                    <input
                      type="tel"
                      name={"route_" + a}
                      defaultValue={state.routes[a] || ""}
                      autoComplete="off"
                      placeholder="+1…"
                      maxLength={25}
                    />
                  </label>
                ))}
              </div>
              <label className="channel">
                <input type="checkbox" name="permission" />
                Each listed staff member has agreed to receive these alerts.
              </label>
              <label className="channel">
                <input type="checkbox" name="enable" />
                Activate the selected automations for future events. I
                understand these will send real messages using my Sendblue plan.
              </label>
              <button disabled={busy} className="pink">
                Save text settings
              </button>
            </form>
          )}
          <p>
            On the free plan each recipient must text the shared line first. For
            outbound confirmations, verify your plan supports contacting new
            recipients.{" "}
            <a
              href="https://www.sendblue.com/pricing"
              target="_blank"
              rel="noreferrer"
            >
              Plan details ↗
            </a>
          </p>
          {state.connected &&
            (remove ? (
              <div className="office-actions">
                <button
                  disabled={busy}
                  onClick={() => load({ action: "disconnect" })}
                >
                  Remove credentials and routing
                </button>
                <button disabled={busy} onClick={() => ask(false)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button
                className="link"
                disabled={busy}
                onClick={() => ask(true)}
              >
                Disconnect Sendblue
              </button>
            ))}
          <h3>Recent attempts</h3>
          <p>
            These are initial Sendblue responses. Check the Sendblue dashboard
            for final delivery. Uncertain attempts are never resent
            automatically.
          </p>
          {!state.history.length && <p>No outbound texts attempted.</p>}
          {state.history.map((r, i) => (
            <div className="office-bar text-attempt" key={i}>
              <span>
                #{r.reference} · {r.recipient} · {r.event}
                <small>
                  {new Date(r.attempted).toLocaleString("en-US", {
                    timeZone: "America/New_York",
                  })}{" "}
                  ET
                </small>
              </span>
              <b>{r.state}</b>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
