import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Fields, fields, Technician, techName, maps } from "./Feedback";
const url = (tech, token) =>
  location.origin +
  "/feedback/?tech=" +
  encodeURIComponent(tech) +
  (token ? "&r=" + token : "");
const when = (s) =>
  new Date(s).toLocaleDateString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function Copy({ text }) {
  const [label, set] = useState("Copy");
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Copied");
        } catch {
          set("Select text to copy");
        }
        setTimeout(() => set("Copy"), 2000);
      }}
    >
      {label}
    </button>
  );
}
function Links({ data, sync, busy }) {
  const [tech, pick] = useState(""),
    [qr, set] = useState("");
  const link = url(tech);
  useEffect(() => {
    let live = true;
    set("");
    QRCode.toDataURL(link, { width: 700, margin: 4 }).then(
      (src) => live && set(src),
    );
    return () => {
      live = false;
    };
  }, [link]);
  return (
    <div className="review">
      <div>
        <h3>Review QR</h3>
        <Technician change={pick} />
        <p>
          <a href={link} target="_blank" rel="noreferrer">
            {link}
          </a>
        </p>
        <Copy text={link} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sync({
              action: "settings",
              link: e.target.elements.link.value.trim(),
            });
          }}
        >
          <label>
            Google Business Profile review link
            <input
              type="url"
              name="link"
              defaultValue={data.link}
              maxLength={500}
              placeholder="https://g.page/r/…/review"
            />
          </label>
          <p>
            {data.link
              ? "All printed codes use this destination."
              : "Using a Google Maps search until you save the salon’s direct review link."}{" "}
            <a href={data.link || maps} target="_blank" rel="noreferrer">
              Check destination
            </a>
          </p>
          <button disabled={busy} className="pink">
            Save destination
          </button>
        </form>
      </div>
      {qr && (
        <div className="ticket">
          <img width="200" src={qr} alt="Feedback QR" />
          <strong>{techName(tech)}</strong>
          <a download={"Reviews-" + techName(tech) + ".png"} href={qr}>
            Download QR
          </a>
        </div>
      )}
    </div>
  );
}
const status = (r) =>
  r.stopped
    ? "Closed"
    : r.responded
      ? "Feedback received"
      : r.clicked
        ? "Google clicked"
        : r.reminded
          ? "Reminder sent"
          : !r.sent
            ? "Ready"
            : Date.now() - Date.parse(r.sent) >= 259200000
              ? "Reminder due"
              : "Waiting";
function Requests({ data, sync, busy }) {
  return (
    <>
      <h3>After a completed visit</h3>
      <p>
        Prepare a request for any consenting client. Send it yourself, then mark
        it sent. One reminder is due after 72 hours unless the guest clicks
        Google, replies privately or you close the request.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          sync({
            action: "invite",
            ...Object.fromEntries(new FormData(form)),
            consent: form.elements.consent.checked,
          });
          form.reset();
        }}
      >
        <div className="office-actions">
          <label>
            Client
            <select name="client" required defaultValue="">
              <option value="">Choose a client</option>
              {data.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.contact}
                </option>
              ))}
            </select>
          </label>
          <Technician />
        </div>
        <label>
          <input
            style={{
              display: "inline",
              width: 18,
              verticalAlign: "middle",
              margin: 0,
            }}
            type="checkbox"
            required
            name="consent"
          />{" "}
          The visit is complete and the client agreed to a request and one
          reminder.
        </label>
        <button className="pink" disabled={busy}>
          Prepare request
        </button>
      </form>
      {data.invitations.map((r) => {
        const client = data.clients.find((c) => c.id === r.client);
        const state = status(r);
        const message =
          "Hi " +
          client.name.split(" ")[0] +
          ", " +
          (r.sent
            ? "a quick reminder from Profiles Downtown."
            : "thanks for visiting Profiles Downtown!") +
          " We welcome your honest Google review or a private message. " +
          url(r.tech, r.token) +
          " Reply STOP to opt out.";
        const dest = client.contact.trim();
        const href = /^[^\s@?&#]+@[^\s@?&#]+\.[a-z]+$/i.test(dest)
          ? "mailto:" + encodeURIComponent(dest) + "?subject=Your%20visit&body="
          : /^\+?[\d ()-]{7,25}$/.test(dest)
            ? "sms:" + dest.replace(/[^+0-9]/g, "") + "?body="
            : "";
        const mark = (action) => sync({ action, token: r.token });
        return (
          <div className="case-row" key={r.token}>
            <b data-state="active">{state}</b>
            <h3>
              {client.name} · {techName(r.tech)}
            </h3>
            <small>
              {dest} · Prepared {when(r.created)}{" "}
              {r.sent && " · Sent " + when(r.sent)}
            </small>
            {["Ready", "Reminder due"].includes(state) && (
              <>
                <p>{message}</p>
                <div className="office-actions">
                  <Copy text={message} />
                  {href && (
                    <a href={href + encodeURIComponent(message)}>Open draft</a>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => mark(r.sent ? "reminded" : "sent")}
                  >
                    Mark {r.sent ? "reminder " : ""}sent
                  </button>
                </div>
              </>
            )}
            {!r.stopped && (
              <button disabled={busy} onClick={() => mark("stopped")}>
                Close request
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
function Case({ item: f, sync, busy, recover, data, lookup }) {
  const [draft, set] = useState(f.draft);
  const [generating, wait] = useState(false),
    [problem, warn] = useState("");
  async function generate() {
    wait(true);
    warn("");
    try {
      const res = await fetch("/api/pilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reviewDraft", id: f.id }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Draft unavailable.");
      set(result.text);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const response =
    "Thanks for sharing your experience" +
    (f.tech ? " with " + techName(f.tech) : "") +
    " at Profiles Downtown. " +
    (f.rating <= 3
      ? "We’re sorry we fell short. We’d like to understand what happened and discuss how we can help. Please call us at (239) 466-6245."
      : "We appreciate your feedback and hope to see you again soon!");
  return (
    <details className="case-row">
      <summary>
        <b data-state={f.state === "New" ? "active" : ""}>{f.state}</b>{" "}
        {f.rating}/5 · {f.topic} · {techName(f.tech)}
        <small>
          {f.source} · {when(f.created)} · {f.message.slice(0, 85)}
        </small>
      </summary>
      <p>{f.message}</p>
      <strong>{f.contact || "No contact supplied"}</strong>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sync({
            action: "case",
            id: f.id,
            version: f.version,
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
        }}
      >
        <label>
          Status
          <select name="state" defaultValue={f.state}>
            {["New", "Following up", "Flagged", "Resolved"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Staff notes
          <textarea name="notes" maxLength={1200} defaultValue={f.notes} />
        </label>
        <label>
          Reply draft
          <textarea
            rows="4"
            name="draft"
            maxLength={1500}
            value={draft}
            disabled={generating}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <div className="office-actions">
          <button
            type="button"
            disabled={!!draft || generating}
            onClick={() => set(response)}
          >
            Use template
          </button>
          {data.aiDrafts && (
            <button
              type="button"
              disabled={!!draft || generating || busy}
              onClick={generate}
            >
              {generating ? "Writing…" : "Draft with OpenAI"}
            </button>
          )}
          <Copy text={draft} />
          <button className="pink" disabled={busy || generating}>
            Save case
          </button>
        </div>
      </form>
      {problem && <p role="alert">{problem}</p>}
      {data.aiDrafts && (
        <small>
          AI uses only the rating and topic. Clear the draft before generating a
          new one.
        </small>
      )}
      <p>
        Review and send replies manually. Flags are internal. Keep contact
        details private.
      </p>
      {data.passes
        .filter((p) => p.feedback_id === f.id)
        .map((p) => (
          <button key={p.code} onClick={() => lookup(p.code)}>
            {p.title} · {p.state}
          </button>
        ))}
      <p>
        Offer service recovery independently of posting, changing or removing a
        review. Verify the client first.
      </p>
      <button disabled={busy} onClick={() => recover(f.id)}>
        Issue recovery discount
      </button>
    </details>
  );
}
export default function Reputation(props) {
  const { data, busy, sync } = props;
  const [tab, show] = useState("Inbox"),
    [filter, choose] = useState("All");
  const all = data.feedback,
    week = all.filter((f) => Date.now() - Date.parse(f.created) < 604800000);
  const resolved = all.filter((f) => f.state === "Resolved").length;
  const counts = (list) =>
    Object.entries(
      list.reduce((a, t) => {
        a[t] = (a[t] || 0) + 1;
        return a;
      }, Object.create(null)),
    )
      .sort((a, b) => b[1] - a[1])
      .map(([t, n]) => t + " (" + n + ")")
      .join(", ") || "None";
  const report = [
    "Profiles Downtown · Last 7 days",
    "New entries — " + week.length,
    "Concerns rated 1–3 by topic — " +
      counts(week.filter((f) => f.rating <= 3).map((f) => f.topic)),
    "Technicians on 4–5 ratings — " +
      counts(
        week
          .filter((f) => f.rating >= 4 && f.tech)
          .map((f) => techName(f.tech)),
      ),
    "Requests marked sent — " +
      data.invitations.filter(
        (r) => r.sent && Date.now() - Date.parse(r.sent) < 604800000,
      ).length,
    "Google clicks from requests — " +
      data.invitations.filter(
        (r) => r.clicked && Date.now() - Date.parse(r.clicked) < 604800000,
      ).length,
  ].join("\n");
  return (
    <>
      <h2>
        Reviews &amp; <em>Reputation</em>
      </h2>
      <div className="office-actions">
        {[
          [all.length - resolved, "Open cases"],
          [resolved, "Resolved"],
          [
            data.invitations.filter((r) => status(r) === "Reminder due").length,
            "Reminders due",
          ],
        ].map(([n, t]) => (
          <div className="metric" key={t}>
            <strong>{n}</strong>
            {t}
          </div>
        ))}
      </div>
      <div className="office-actions">
        {[
          "Inbox",
          "Requests",
          "QR & link",
          "Weekly report",
          "Log Google review",
        ].map((t) => (
          <button
            key={t}
            className={tab === t ? "pink" : ""}
            onClick={() => show(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Inbox" && (
        <>
          <label>
            Show
            <select value={filter} onChange={(e) => choose(e.target.value)}>
              {[
                "All",
                "New",
                "Following up",
                "Flagged",
                "Resolved",
                "Private",
                "Google",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {!all.length && (
            <p>
              Private feedback will appear here. Share the guest page from QR
              &amp; link.
            </p>
          )}
          {all
            .filter(
              (f) => filter === "All" || [f.state, f.source].includes(filter),
            )
            .map((f) => (
              <Case key={f.id + f.version} item={f} {...props} />
            ))}
        </>
      )}
      {tab === "QR & link" && <Links {...props} />}
      {tab === "Requests" && <Requests {...props} />}
      {tab === "Weekly report" && (
        <>
          <p>{report}</p>
          <Copy text={report} />
          <p>
            Based on private feedback and manually logged reviews. A click does
            not confirm a published review.
          </p>
        </>
      )}
      {tab === "Log Google review" && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await sync({ action: "google", ...fields(e) })) show("Inbox");
          }}
        >
          <Fields manual />
          <button className="pink" disabled={busy}>
            Add to inbox
          </button>
        </form>
      )}
      <p>
        Google and STX sync, automatic messaging and AI replies are offline. Use
        Refresh to check for new feedback.
      </p>
    </>
  );
}
