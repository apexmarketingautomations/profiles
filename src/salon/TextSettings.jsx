import React, { useState, useEffect } from "react";
import { deskArtists as artists } from "./ledger";
import "./texts.css";
import { guide, textWebhook, helpReply } from "./telnyxGuide.js";
import { railwayOrigin } from "./host.js";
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

function TelnyxGuide() {
  return (
    <details className="text-guide">
      <summary>Toll-free setup and carrier application</summary>
      <ol>
        <li>
          Sign in to{" "}
          <a href="https://portal.telnyx.com/" target="_blank" rel="noreferrer">
            Telnyx Mission Control
          </a>{" "}
          as the authorized business. Assign a two-way SMS toll-free number to a
          dedicated messaging profile.
        </li>
        <li>
          Use the salon’s registered details to request verification. Include
          each program you plan to use. Review the{" "}
          <a
            href={railwayOrigin + "/text-options/"}
            target="_blank"
            rel="noreferrer"
          >
            consent example
          </a>
          ,{" "}
          <a
            href={railwayOrigin + "/privacy/"}
            target="_blank"
            rel="noreferrer"
          >
            privacy policy
          </a>{" "}
          and{" "}
          <a
            href={railwayOrigin + "/sms-terms/"}
            target="_blank"
            rel="noreferrer"
          >
            SMS terms
          </a>
          .
        </li>
        <li>
          Enable only US destinations. Set the v2 messaging webhook to{" "}
          <code>{textWebhook}</code>
        </li>
        <li>
          Keep carrier STOP and UNSTOP handling. Set the HELP response to{" "}
          <code>{helpReply}</code>
        </li>
        <li>
          Connect below. Check keyword handling with an authorized phone and
          save with the switches off to recheck verification. Enable only
          approved programs.
        </li>
      </ol>
      <p>
        Consent images ·{" "}
        <a
          href={railwayOrigin + "/sms-appointments-mockup.png"}
          target="_blank"
          rel="noreferrer"
        >
          Appointment only
        </a>{" "}
        or{" "}
        <a
          href={railwayOrigin + "/sms-options-mockup.png"}
          target="_blank"
          rel="noreferrer"
        >
          All guest options
        </a>
        . Use the example that matches your application.
      </p>
      <a
        className="pink"
        href={"data:text/plain;charset=utf-8," + encodeURIComponent(guide)}
        download="Profiles-Telnyx-worksheet.txt"
      >
        Download application draft
      </a>
    </details>
  );
}

export default function TextSettings() {
  const [choice, choose] = useState("telnyx");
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
            connect: "Connected. Automatic texts are off.",
            help: "US HELP reply verified in Telnyx. Text programs remain paused.",
            stop: "Number blocked for automatic texts.",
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
      provider: choice,
      keyId: form.get("keyId")?.trim(),
      publicKey: form.get("publicKey")?.trim(),
      from: form.get("from")?.replace(/[\s().-]/g, ""),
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
      reviews: form.has("reviews"),
      offers: form.has("offers"),
      approved: form.has("approved"),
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
  const enabled =
    state?.guests || state?.staff || state?.reviews || state?.offers;
  const telnyx = (state?.provider || choice) === "telnyx";
  const provider = telnyx ? "Telnyx" : "Sendblue";
  return (
    <section className="salon-texts" aria-busy={busy}>
      <div className="eyebrow">{provider} · Managers only</div>
      <div className="office-bar">
        <h2>Salon texts</h2>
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
          {!state.connected && (
            <div className="office-actions">
              {["telnyx", "sendblue"].map((v) => (
                <button
                  key={v}
                  disabled={busy}
                  aria-pressed={choice === v}
                  className={choice === v ? "pink" : ""}
                  onClick={() => {
                    choose(v);
                    warn("");
                    say("");
                  }}
                >
                  {v === "telnyx" ? "Telnyx" : "Sendblue"}
                </button>
              ))}
            </div>
          )}
          {telnyx && <TelnyxGuide />}
          {telnyx && state.connected && (
            <>
              <p>
                {state.helpConfigured
                  ? "HELP reply detected. Check the wording in Telnyx."
                  : "No HELP reply verified. Check the auto-response settings in Telnyx."}
              </p>
              {state.ready && state.canAddHelp && !enabled && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    load({ action: "help", dedicated: true });
                  }}
                >
                  <p>{helpReply}</p>
                  <label className="channel">
                    <input type="checkbox" required />
                    This messaging profile is exclusively for Profiles Downtown.
                  </label>
                  <button disabled={busy}>
                    Add this US HELP reply in Telnyx
                  </button>
                </form>
              )}
            </>
          )}
          {!state.connected ? (
            <form key={choice} onSubmit={connect} autoComplete="off">
              {telnyx ? (
                <>
                  <p>
                    Use your{" "}
                    <a
                      href="https://portal.telnyx.com/#/app/api-keys"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Telnyx keys
                    </a>
                    . The salon checks your line, messaging profile and
                    verification status without sending texts. Keys are
                    encrypted on the server.
                  </p>
                  <label>
                    Toll-free sending number
                    <input
                      type="tel"
                      name="from"
                      placeholder="+1 800 555 0100"
                      required
                      maxLength={25}
                      autoComplete="off"
                    />
                  </label>
                  <div className="office-actions">
                    <label>
                      Telnyx v2 API key
                      <input
                        name="secret"
                        type="password"
                        required
                        maxLength={512}
                        autoComplete="new-password"
                      />
                    </label>
                    <label>
                      Public key for webhook verification
                      <input
                        name="publicKey"
                        type="password"
                        required
                        maxLength={512}
                        autoComplete="new-password"
                      />
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    Open{" "}
                    <a
                      href="https://dashboard.sendblue.com"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Sendblue settings ↗
                    </a>{" "}
                    and find your API keys. This connection checks your
                    available phone lines without sending a text. Credentials
                    are encrypted on the server.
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
                </>
              )}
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
              {telnyx && (
                <p role="status">
                  Last check ·{" "}
                  {state.verified
                    ? "Toll-free number verified"
                    : "Carrier verification pending or missing"}{" "}
                  ·{" "}
                  {state.ready
                    ? "US profile and webhook configured"
                    : "Check the US-only profile and v2 webhook"}
                </p>
              )}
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
              {telnyx && (
                <>
                  <label className="channel">
                    <input
                      type="checkbox"
                      name="reviews"
                      defaultChecked={state.reviews}
                    />
                    Invite guests who opt in to review their visit once you mark
                    it complete
                  </label>
                  <label className="channel">
                    <input
                      type="checkbox"
                      name="offers"
                      defaultChecked={state.offers}
                    />
                    Collect separate permission for future discount texts
                  </label>
                  <p>
                    Each choice starts unchecked at booking. This saves offer
                    consent only. No campaigns are sent.
                  </p>
                </>
              )}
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
              {telnyx && (
                <label className="channel">
                  <input type="checkbox" name="approved" />I confirmed each
                  selected use case is approved for this number and checked
                  STOP, UNSTOP and HELP.
                </label>
              )}
              <label className="channel">
                <input type="checkbox" name="enable" />
                Activate the selected automations for future events. I
                understand these will send real messages using my {
                  provider
                }{" "}
                plan.
              </label>
              <button disabled={busy} className="pink">
                Save text settings
              </button>
            </form>
          )}
          {!telnyx && (
            <p>
              On the free plan each recipient must text the shared line first.
              For outbound confirmations, verify your plan supports contacting
              new recipients.{" "}
              <a
                href="https://www.sendblue.com/pricing"
                target="_blank"
                rel="noreferrer"
              >
                Plan details ↗
              </a>
            </p>
          )}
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
                Disconnect {provider}
              </button>
            ))}
          {state.connected && (
            <details className="text-guide">
              <summary>Record a phone opt-out</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const number = new FormData(e.currentTarget)
                    .get("number")
                    .replace(/[\s().-]/g, "");
                  e.currentTarget.reset();
                  load({ action: "stop", number });
                }}
              >
                <label>
                  US mobile number
                  <input
                    type="tel"
                    autoComplete="off"
                    required
                    name="number"
                    placeholder="+1 239 555 0100"
                  />
                </label>
                <button disabled={busy}>Stop texts to this number</button>
              </form>
            </details>
          )}
          <h3>Recent attempts</h3>
          <p>
            Telnyx updates delivery status by signed webhook. Check the provider
            dashboard for unresolved attempts. Uncertain attempts are never
            resent automatically.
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
