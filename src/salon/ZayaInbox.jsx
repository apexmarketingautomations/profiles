import React from "react";
import { usPhone } from "./chatContact.js";

export default function ZayaInbox({ data, busy, sync, go, matches }) {
  const contacts = (data.introductions || []).filter((row) =>
    matches(row.name, row.phone),
  );
  if (!contacts.length) return null;
  return (
    <section aria-label="Zaya contacts">
      <h3>New from Zaya · {contacts.length}</h3>
      <p>
        Guests shared their details for help planning a visit. Confirm their
        identity before discussing a record. Marketing and SMS permissions are
        separate.
      </p>
      {contacts.map((row) => {
        const existing = data.clients.filter(
          (c) => usPhone(c.contact) === row.phone,
        );
        return (
          <article key={row.id} className="case-row">
            <strong>{row.name}</strong> ·{" "}
            <a href={"tel:+1" + row.phone}>{row.phone}</a>
            <small>
              {new Date(row.created).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "America/New_York",
              })}{" "}
              ET · Unverified
            </small>
            <div className="office-actions">
              {existing.length ? (
                existing.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => go("Client", c.id)}
                  >
                    Same phone · {c.name}
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  className="pink"
                  onClick={() =>
                    sync({ action: "saveIntroduction", id: row.id })
                  }
                >
                  Save as client
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  sync({ action: "closeIntroduction", id: row.id })
                }
              >
                Mark handled
              </button>
            </div>
          </article>
        );
      })}
      <h3>Client records</h3>
    </section>
  );
}
