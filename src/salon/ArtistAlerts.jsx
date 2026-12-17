import React, { useState, useEffect } from "react";
import { deskArtists as artists } from "./ledger";
const scope = "/back-office/";
const script = scope + "artist-push.js";
const supported = () =>
  window.isSecureContext &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
const bytes = (key) =>
  Uint8Array.from(
    atob(
      key.replaceAll("-", "+").replaceAll("_", "/") +
        "=".repeat((4 - (key.length % 4)) % 4),
    ),
    (c) => c.charCodeAt(0),
  );

async function ownRegistration() {
  const registration = await navigator.serviceWorker.getRegistration(scope);
  if (registration?.active?.scriptURL === location.origin + script)
    return registration;
  return null;
}
async function settings(data) {
  const res = await fetch("/api/appointments/alerts", {
    cache: "no-store",
    ...(data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {}),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body)
    throw Error(
      body?.error ||
        "Unable to load the alert settings. Sign in and try again.",
    );
  return body;
}

export default function ArtistAlerts() {
  const [artist, pick] = useState(""),
    [link, setLink] = useState(null),
    [publicKey, key] = useState(""),
    [busy, wait] = useState(true);
  const [error, warn] = useState(""),
    [message, say] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      if (!supported())
        throw Error(
          "This browser doesn’t support push notifications. On iPhone, add the back office to your Home Screen and open it there.",
        );
      const { publicKey } = await settings();
      const registration = await ownRegistration();
      const device = await registration?.pushManager.getSubscription();
      const { subscription } = device
        ? await settings({ action: "status", endpoint: device.endpoint })
        : { subscription: null };
      if (!active) return;
      key(publicKey || "");
      setLink(subscription);
      pick(subscription?.artist || "");
      if (!publicKey)
        warn(
          "Browser alerts are unavailable. Pending requests still appear in the calendar.",
        );
    }
    load()
      .catch((e) => {
        if (active) warn(e.message);
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function enable() {
    if (busy || !artist || !publicKey) return;
    wait(true);
    warn("");
    say("");
    let created;
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted")
        throw Error(
          "Allow notifications for this site in your browser to enable alerts.",
        );
      let registration = await ownRegistration();
      if (!registration) {
        await navigator.serviceWorker.register(script, { scope });
        registration = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) =>
            setTimeout(
              () => reject(Error("Reload the calendar and try again.")),
              10000,
            ),
          ),
        ]);
        if (registration.active?.scriptURL !== location.origin + script)
          throw Error("Unable to register this calendar.");
      }
      let device = await registration.pushManager.getSubscription();
      if (!device) {
        device = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: bytes(publicKey),
        });
        created = device;
      }
      const { subscription } = await settings({
        action: "enable",
        endpoint: device.endpoint,
        artist,
        consent: true,
      });
      setLink(subscription);
      say("Notifications enabled on this device for " + artist + ".");
    } catch (e) {
      if (created) await created.unsubscribe().catch(() => {});
      warn(e.message || "Could not enable notifications on this device.");
    } finally {
      wait(false);
    }
  }
  async function disable() {
    wait(true);
    warn("");
    say("");
    try {
      const registration = await ownRegistration();
      const device = await registration?.pushManager.getSubscription();
      if (device) {
        await settings({ action: "remove", endpoint: device.endpoint });
        await device.unsubscribe().catch(() => {});
      }
      setLink(null);
      pick("");
      say("Browser alerts are off for this device.");
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>Device alerts{link ? " · " + link.artist : ""}</summary>
      <p>
        Use a private device. Choose one artist to receive a browser
        notification when their appointments change. Alerts continue after
        sign-out until disabled. Guest information stays in the back office.
      </p>
      {publicKey && (
        <div className="office-actions">
          <label>
            Artist for this device
            <select
              disabled={busy}
              value={artist}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">Select an artist</option>
              {artists.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <button
            className="pink"
            type="button"
            disabled={busy || !artist || artist === link?.artist}
            onClick={enable}
          >
            {link ? "Switch artist" : "Enable alerts"}
          </button>
        </div>
      )}
      {link && (
        <button type="button" disabled={busy} onClick={disable}>
          Turn off alerts
        </button>
      )}
      {link?.result && (
        <small>
          Last attempt · {link.result} ·{" "}
          {new Date(link.last_attempt).toLocaleString("en-US", {
            timeZone: "America/New_York",
          })}{" "}
          ET
        </small>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </details>
  );
}
