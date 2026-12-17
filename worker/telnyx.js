import { textWebhook as webhook, helpReply } from "../src/salon/telnyxGuide.js";

const utf = new TextEncoder();
const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const usLine = (n) => typeof n === "string" && /^\+1[2-9]\d{9}$/.test(n);

async function api(config, path, body) {
  const res = await fetch("https://api.telnyx.com/v2/" + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: "Bearer " + config.secret,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    ok: res.ok,
    status: res.status,
    body: await res.json().catch(() => null),
  };
}

const verificationKey = (key) =>
  crypto.subtle.importKey("raw", decode(key), "Ed25519", false, ["verify"]);

// This lookup never purchases a number, modifies a profile or sends an SMS.
export async function inspectTelnyx(config) {
  try {
    await verificationKey(config.publicKey);
  } catch {
    return { error: "Enter the base64 Ed25519 public key from Telnyx." };
  }
  const n = encodeURIComponent(config.from);
  const lookup = await api(
    config,
    "phone_numbers/messaging?filter[phone_number]=" + n,
  );
  if (!lookup.ok)
    return { error: "Check the Telnyx API key and messaging read access." };
  const line = lookup.body?.data?.find((v) => v.phone_number === config.from);
  if (
    !line ||
    !["tollfree", "toll-free"].includes(line.type) ||
    !line.features?.sms?.domestic_two_way ||
    !line.messaging_profile_id ||
    line.test_mode
  )
    return {
      error:
        "Choose a two-way toll-free SMS number assigned to a Telnyx messaging profile.",
    };
  const profileId = line.messaging_profile_id;
  const rulesPath =
    "messaging_profiles/" + encodeURIComponent(profileId) + "/autoresp_configs";
  const [rules, profile, verification] = await Promise.all([
    api(config, rulesPath),
    api(config, "messaging_profiles/" + encodeURIComponent(profileId)),
    api(
      config,
      "messaging_tollfree/verification/requests?page=1&page_size=25&phone_number=" +
        n,
    ),
  ]);
  const p = profile.body?.data;
  if (
    !profile.ok ||
    !verification.ok ||
    p?.id !== profileId ||
    !Array.isArray(verification.body?.records)
  )
    return {
      error:
        "Allow read access to Telnyx messaging profiles and toll-free verification requests.",
    };
  const requests = verification.body.records
    .filter((v) =>
      v.phoneNumbers?.some((item) => item.phoneNumber === config.from),
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const verified = requests[0]?.verificationStatus === "Verified";
  const ready =
    p.enabled === true &&
    String(p.webhook_api_version) === "2" &&
    p.webhook_url === webhook &&
    p.whitelisted_destinations?.length === 1 &&
    p.whitelisted_destinations[0] === "US";
  const helpRules =
    rules.ok && Array.isArray(rules.body?.data)
      ? rules.body.data.filter(
          (r) =>
            r.op === "info" &&
            ["US", "*"].includes(r.country_code) &&
            r.keywords?.some((k) => k.toUpperCase() === "HELP"),
        )
      : null;
  const help =
    helpRules?.find((r) => r.country_code === "US") || helpRules?.[0];
  return {
    profileId,
    verified,
    ready,
    helpConfigured: !!help?.resp_text,
    canAddHelp: helpRules?.length === 0,
  };
}

// Explicit manager action on a dedicated profile. Existing rules stay intact.
export async function addHelp(config) {
  const current = await inspectTelnyx(config);
  if (
    current.profileId !== config.profileId ||
    !current.canAddHelp ||
    !current.ready
  )
    return false;
  const r = await api(
    config,
    "messaging_profiles/" +
      encodeURIComponent(config.profileId) +
      "/autoresp_configs",
    {
      op: "info",
      country_code: "US",
      keywords: ["HELP"],
      resp_text: helpReply,
    },
  );
  return r.ok;
}

const statuses = new Set([
  "queued",
  "sending",
  "sent",
  "expired",
  "sending_failed",
  "delivery_unconfirmed",
  "delivered",
  "delivery_failed",
  "read",
]);
export async function telnyxSend(config, to, text) {
  const response = await api(config, "messages", {
    from: config.from,
    to,
    text,
    type: "SMS",
  });
  const m = response.body?.data;
  if (response.body?.errors?.some((e) => String(e.code) === "40300"))
    return { state: "Opted out", blocked: true };
  if (response.status === 429) return { state: "Rate limited" };
  if (response.status >= 400 && response.status < 500)
    return { state: "Rejected · check Telnyx" };
  if (!response.ok || typeof m?.id !== "string")
    return { state: "Unknown · check Telnyx" };
  const status = m.to?.[0]?.status;
  return {
    handle: m.id.slice(0, 128),
    state: statuses.has(status) ? status : "Accepted",
  };
}

// Persist suppression without copying mobile numbers or message contents.
export async function recipientHash(env, number) {
  const key = await crypto.subtle.importKey(
    "raw",
    decode(env.SALON_TEXT_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign(
    "HMAC",
    key,
    utf.encode("sms-preference:" + number),
  );
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

export async function preference(env, number, stopped, occurred) {
  const hash = await recipientHash(env, number);
  // A delayed STOP still revokes old consent even if a newer START arrived first.
  await env.DB.prepare(
    "INSERT INTO salon_text_preferences(recipient_hash,stopped,occurred,last_stop) VALUES(?,?,?,?) ON CONFLICT(recipient_hash) DO UPDATE SET " +
      "stopped=CASE WHEN excluded.occurred>occurred OR (excluded.occurred=occurred AND excluded.stopped=1) THEN excluded.stopped ELSE stopped END, " +
      "occurred=max(occurred,excluded.occurred),last_stop=max(last_stop,excluded.last_stop)",
  )
    .bind(hash, stopped ? 1 : 0, occurred, stopped ? occurred : 0)
    .run();
}

export async function handleTelnyx(req, env, config) {
  const invalid = () => new Response(null, { status: 401 });
  const ok = () => new Response(null, { status: 204 });
  const stamp = req.headers.get("telnyx-timestamp");
  const signature = req.headers.get("telnyx-signature-ed25519");
  if (
    !/^\d{10}$/.test(stamp) ||
    Math.abs(Date.now() / 1000 - Number(stamp)) > 300 ||
    !signature ||
    signature.length > 100 ||
    Number(req.headers.get("content-length")) > 65536
  )
    return invalid();
  const raw = await req.text();
  if (raw.length > 65536) return invalid();
  let data;
  try {
    if (
      !(await crypto.subtle.verify(
        "Ed25519",
        await verificationKey(config.publicKey),
        decode(signature),
        utf.encode(stamp + "|" + raw),
      ))
    )
      return invalid();
    data = JSON.parse(raw).data;
  } catch {
    return invalid();
  }
  const p = data?.payload;
  if (!p || p.messaging_profile_id !== config.profileId) return ok();
  const from = p.from?.phone_number;
  const to = p.to?.[0];
  if (
    data.event_type === "message.finalized" &&
    from === config.from &&
    typeof p.id === "string" &&
    statuses.has(to?.status)
  ) {
    await env.DB.prepare(
      "UPDATE salon_text_log SET state=? WHERE handle=? AND state NOT IN ('delivered','read')",
    )
      .bind(to.status, p.id)
      .run();
  }
  if (
    data.event_type !== "message.received" ||
    to?.phone_number !== config.from ||
    !usLine(from)
  )
    return ok();
  const word = String(p.autoresponse_type || p.text || "")
    .trim()
    .toUpperCase();
  const stop =
    /^(STOP|STOP ?ALL|END|CANCEL|UNSUBSCRIBE|QUIT|REVOKE|OPT[ -]?OUT)$/.test(
      word,
    );
  const occurred = Date.parse(data.occurred_at || p.received_at);
  if ((stop || ["START", "UNSTOP"].includes(word)) && Number.isFinite(occurred))
    await preference(env, from, stop, occurred);
  // Telnyx/carrier owns STOP, UNSTOP and configured HELP replies. Never double-reply.
  return ok();
}
