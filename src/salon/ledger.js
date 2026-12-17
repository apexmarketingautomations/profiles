import { services, team, contact } from "./data.js";
import {
  artistsFor,
  durationFor,
  floridaToday,
  asMinutes,
  prettyTime,
} from "./schedule.js";

export const tester = { id: "pilot-guest", name: "Sample guest", contact: "" };
export const menu = services.flatMap((s) => s.items.map((i) => i.name));
export const artists = [...team.map((p) => p.name), "Hair stylist"];
export const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
export const time = (m) =>
  String(Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
export const clock = (m) => prettyTime(time(m));
export const addDays = (day, n) =>
  new Date(Date.parse(day + "T12:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
export const sum = (a, key) => a.reduce((s, i) => s + i[key], 0);
export const dayOf = (stamp) => floridaToday(new Date(stamp));
export function business(date) {
  const d = new Date(date + "T12:00Z");
  if (!Number.isFinite(d.valueOf()) || d.toISOString().slice(0, 10) !== date)
    return null;
  const h = contact.hours[(d.getUTCDay() + 6) % 7];
  return h.opens
    ? { start: asMinutes(h.opens), end: asMinutes(h.closes) }
    : null;
}
export function firstOpen(date) {
  while (!business(date)) date = addDays(date, 1);
  return date;
}
export function suggestedDate(db, date, items, except, now = new Date()) {
  const today = floridaToday(now),
    last = addDays(today, 90);
  for (
    let day = date && date >= today && date <= last ? date : today;
    day <= last;
    day = addDays(day, 1)
  ) {
    if (slots(db, day, items, except, now).length) return day;
  }
  return firstOpen(today);
}
export function localMinute(now) {
  return asMinutes(
    now.toLocaleTimeString("en-GB", {
      timeZone: contact.timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }),
  );
}
export function initial() {
  const sample = {
    Manicures: 40,
    Pedicures: 60,
    "Acrylic & Gel Extensions": 80,
    "Custom Nail Art": 45,
    "Fills & Repairs": 50,
    "Color & Highlights": 150,
    "Gray Coverage": 95,
    "Cuts & Styling": 70,
    Blowouts: 45,
    "Circadia Signature Facials": 95,
    Dermaplaning: 75,
    "Body Treatments": 130,
    "Lash Extensions & Fills": 110,
    "Brow Shaping": 30,
    "Facial Waxing": 25,
    "Body Waxing": 65,
  };
  return {
    posted: {},
    split: {},
    visits: [],
    stock: [],
    shifts: [],
    blocks: [],
    links: [],
    credits: [],
    audit: [],
    rates: { online: 290, onlineFixed: 30, card: 270, cardFixed: 5 },
    prices: Object.fromEntries(menu.map((name) => [name, sample[name] * 100])),
    commissions: Object.fromEntries(artists.map((a) => [a, 40])),
  };
}
export class Rule extends Error {}
export function check(value, message = "Check the details and try again.") {
  if (!value) throw new Rule(message);
}
export function int(n, max = 1000000, min = 0) {
  check(
    Number.isSafeInteger(n) && n >= min && n <= max,
    "Value outside the allowed range.",
  );
  return n;
}
function string(s, len = 140) {
  check(typeof s === "string" && s.length <= len);
  return s.trim();
}
const uuid = () => crypto.randomUUID();
export function fee(rates, method, amount) {
  if (method === "cash" || amount === 0) return 0;
  return Math.round((amount * rates[method]) / 10000) + rates[method + "Fixed"];
}
export function regular(rates, cash, split = false) {
  // For two charges, allow for rounding to cents on each transaction.
  if (split) {
    const fixed =
      rates.onlineFixed + Math.max(rates.onlineFixed, rates.cardFixed);
    return Math.ceil(
      ((cash + fixed + 1) * 10000) /
        (10000 - Math.max(rates.online, rates.card)),
    );
  }

  return Math.max(
    ...["online", "card"].map((m) =>
      Math.ceil(((cash + rates[m + "Fixed"]) * 10000) / (10000 - rates[m])),
    ),
  );
}
export function itinerary(db, items, start) {
  check(
    Array.isArray(items) && items.length > 0 && items.length <= 5,
    "Choose one to five services.",
  );
  let cursor = start;
  return items.map((item) => {
    const service = item?.service,
      artist = item?.artist;
    check(
      menu.includes(service) &&
        artistsFor(service).some((p) => p.name === artist),
      "Choose a qualified artist for each service.",
    );
    const begin = cursor;
    cursor += durationFor(service);
    const cash = db.prices[service];
    return {
      service,
      artist,
      begin,
      end: cursor,
      cash,
      price: db.posted[service] ?? regular(db.rates, cash, db.split[service]),
    };
  });
}
const collision = (a, b) =>
  a.artist === b.artist && a.begin < b.end && a.end > b.begin;
export function slots(db, date, items, except = "", now = new Date()) {
  const hours = business(date),
    today = floridaToday(now);
  if (!hours || date < today || date > addDays(today, 90)) return [];
  const taken = db.visits
    .filter(
      (v) =>
        v.date === date &&
        v.id !== except &&
        !["Cancelled", "Waiting", "No-show"].includes(v.status),
    )
    .flatMap((v) => v.items)
    .concat(db.blocks.filter((b) => b.date === date));
  const starts = [];
  for (let m = hours.start; m < hours.end; m += 15) {
    if (date === today && m <= localMinute(now)) continue;
    const plan = itinerary(db, items, m);
    if (plan.at(-1).end > hours.end) break;
    if (!plan.some((a) => taken.some((b) => collision(a, b)))) starts.push(m);
  }
  return starts;
}
export function quote(db, v, { method, tip = 0, credit = "", pass = null }) {
  check(
    ["online", "card", "cash"].includes(method),
    "Choose a payment method.",
  );
  int(tip, 100000);
  const price = sum(v.items, "price"),
    cash = sum(v.items, "cash");
  const discount =
    method === "cash" && !v.deposit && !credit ? price - cash : 0;
  const subtotal = price - discount;
  let promo = 0;
  if (pass) {
    check(
      pass.client === v.client &&
        pass.state === "active" &&
        !db.visits.some(
          (x) => x.receipt?.code === pass.code && x.status !== "Refunded",
        ),
      "That offer is unavailable in this pilot.",
    );
    const eligible = v.items.filter(
      (i) => pass.service === "All services" || i.service === pass.service,
    );
    check(eligible.length, "The offer does not cover this visit.");
    const total = sum(eligible, discount ? "cash" : "price");
    promo = Math.min(
      total,
      pass.kind === "percent"
        ? Math.round((total * pass.amount) / 100)
        : pass.amount * 100,
    );
  }
  const sales = subtotal - promo;
  check(sales >= v.deposit, "Discount exceeds the balance after deposit.");
  const gift = db.credits.find((c) => c.code === credit);
  if (credit)
    check(
      gift?.balance > 0 && (!gift.client || gift.client === v.client),
      "Credit is unavailable for this client.",
    );
  const used = Math.min(gift?.balance || 0, sales - v.deposit);
  const due = sales - v.deposit - used + tip;
  const processing = fee(db.rates, method, due) + v.depositFee;
  const base = discount ? "cash" : "price";
  const eligible = sum(
    v.items.filter(
      (i) => pass?.service === "All services" || i.service === pass?.service,
    ),
    base,
  );
  let total = 0,
    paid = 0,
    allocated = 0;
  const splits = v.items.map((item, index) => {
    const covered =
      pass &&
      (pass.service === "All services" || item.service === pass.service);
    const cut = covered
      ? Math.round((promo * (total + item[base])) / eligible) -
        Math.round((promo * total) / eligible)
      : 0;
    if (covered) total += item[base];
    const amount = item[base] - cut;
    allocated += item[base];
    const tips = Math.round((tip * allocated) / subtotal) - paid;
    paid += tips;
    return {
      artist: item.artist,
      amount,
      commission: Math.round((amount * db.commissions[item.artist]) / 100),
      tip: tips,
    };
  });
  return {
    method,
    price,
    discount,
    promo,
    code: pass?.code || "",
    sales,
    deposit: v.deposit,
    tip,
    credit,
    used,
    due,
    processing,
    net: sales - processing,
    splits,
  };
}
export function transition(db, a, ctx = {}) {
  const now = ctx.now || new Date(),
    stamp = now.toISOString(),
    today = floridaToday(now);
  const action = a.action;
  let v = db.visits.find((i) => i.id === a.id),
    target = a.id || "";
  const client = (id) => {
    check(
      ctx.clients?.some((c) => c.id === id),
      "Select an existing client.",
    );
    return id;
  };
  const artist = (name) => {
    check(artists.includes(name));
    return name;
  };
  const date = (d) => {
    check(
      typeof d === "string" &&
        business(d) &&
        d >= today &&
        d <= addDays(today, 90),
      "Use an open date in the next 90 days.",
    );
    return d;
  };
  const open = () =>
    check(
      v && v.status === "Booked" && !v.pending,
      "This visit is closed or awaiting Stripe.",
    );
  switch (action) {
    case "invite": {
      const token = uuid();
      db.links = db.links.filter((l) => l.expires > stamp);
      check(db.links.length < 100, "Revoke an unused link first.");
      db.links.unshift({
        token,
        client: client(a.client),
        expires: new Date(+now + 86400000).toISOString(),
      });
      break;
    }
    case "revoke":
      db.links = db.links.filter((l) => l.token !== a.token);
      break;
    case "wait":
    case "book":
    case "move": {
      const move = action === "move",
        wait = action === "wait";
      if (move)
        check(
          v && ["Waiting", "Booked"].includes(v.status) && !v.pending,
          "Cannot move this visit.",
        );
      const visitDate = date(a.date),
        start = wait ? 600 : int(a.start, 1440);
      if (wait)
        check(
          visitDate > today || business(visitDate).end > localMinute(now),
          "Choose a future day for the waitlist.",
        );
      const items = move ? v.items : a.items;
      if (!wait)
        check(
          slots(db, visitDate, items, move ? v.id : "", now).includes(start),
          "That time is unavailable. Choose another opening.",
        );
      const plan = itinerary(db, items, start);
      if (move)
        plan.forEach((i, n) => {
          i.cash = v.items[n].cash;
          i.price = v.items[n].price;
        });
      else {
        v = {
          id: uuid(),
          client: client(a.client),
          notes: string(a.notes || "", 500),
          created: stamp,
          deposit: 0,
          depositFee: 0,
        };
        db.visits.unshift(v);
      }
      Object.assign(v, {
        date: visitDate,
        start: wait ? null : start,
        items: plan,
        status: wait ? "Waiting" : "Booked",
      });
      target = v.id;
      break;
    }
    case "cancel":
    case "noShow": {
      if (action !== "cancel" || v?.status !== "Waiting") open();
      check(
        !v.stripe,
        "Refund the sandbox payment before changing this visit.",
      );
      check(
        action !== "noShow" ||
          v.date < today ||
          (v.date === today && v.start <= localMinute(now)),
        "The appointment has not started.",
      );
      v.status = action === "cancel" ? "Cancelled" : "No-show";
      v.closed = stamp;
      v.returned = action === "cancel" ? v.deposit : 0;
      break;
    }
    case "deposit": {
      open();
      check(!v.deposit, "A deposit has already been recorded.");
      v.deposit = int(a.amount, sum(v.items, "price") - 1, 1);
      v.depositFee = fee(db.rates, "online", v.deposit);
      v.depositAt = stamp;
      if (ctx.stripe) v.stripe = ctx.stripe;
      break;
    }
    case "checkout": {
      open();
      const pass = a.code ? ctx.passes?.find((p) => p.code === a.code) : null;
      if (a.code)
        check(
          pass && pass.expires >= today,
          "The discount is missing or expired.",
        );
      v.receipt = quote(db, v, {
        method: a.method,
        tip: a.tip,
        credit: a.credit,
        pass,
      });
      if (v.receipt.used)
        db.credits.find((c) => c.code === a.credit).balance -= v.receipt.used;
      v.status = "Paid";
      v.closed = stamp;
      break;
    }
    case "refund": {
      check(
        v?.status === "Paid" && !v.stripe,
        "Only simulated settled visits can be refunded here.",
      );
      if (v.receipt.used)
        db.credits.find((c) => c.code === v.receipt.credit).balance +=
          v.receipt.used;
      v.status = "Refunded";
      v.refunded = stamp;
      break;
    }
    case "credit": {
      const amount = int(a.amount, 100000, 1);
      db.credits.unshift({
        code: uuid().replaceAll("-", "").slice(0, 12).toUpperCase(),
        client: a.client ? client(a.client) : "",
        kind: a.client ? "Member credit" : "Gift card",
        amount,
        balance: amount,
        stamp,
      });
      break;
    }
    case "block": {
      const hours = business(date(a.date));
      const block = {
        id: uuid(),
        date: a.date,
        artist: artist(a.artist),
        begin: int(a.begin, hours.end - 1, hours.start),
        end: int(a.end, hours.end, a.begin + 1),
      };
      check(
        !db.visits.some(
          (x) =>
            x.date === block.date &&
            ["Booked", "Paid"].includes(x.status) &&
            x.items.some((i) => collision(i, block)),
        ),
        "Move the conflicting visit first.",
      );
      db.blocks.push(block);
      break;
    }
    case "unblock":
      db.blocks = db.blocks.filter((b) => b.id !== a.id);
      break;
    case "shift": {
      const current = db.shifts.find(
        (s) => s.artist === artist(a.artist) && !s.end,
      );
      if (current) current.end = stamp;
      else db.shifts.unshift({ artist: artist(a.artist), start: stamp });
      break;
    }
    case "product": {
      const name = string(a.name, 80);
      check(name, "Name the product.");
      db.stock.unshift({
        id: uuid(),
        name,
        vendor: string(a.vendor, 80),
        count: int(a.count),
        low: int(a.low),
        cost: int(a.cost),
      });
      break;
    }
    case "stock": {
      const row = db.stock.find((i) => i.id === a.id);
      check(row);
      row.count = int(row.count + int(a.change, 100000, -100000));
      break;
    }
    case "rates": {
      for (const key of Object.keys(db.rates))
        db.rates[key] = int(a.rates?.[key], key.endsWith("Fixed") ? 500 : 1000);
      break;
    }
    case "price": {
      check(menu.includes(a.service));
      const price = int(a.cash, 100000, 100);
      if (a.posted != null) db.posted[a.service] = int(a.posted, 120000, price);
      else delete db.posted[a.service];
      db.prices[a.service] = price;
      db.split[a.service] = a.split === true;
      break;
    }
    case "commission":
      db.commissions[artist(a.artist)] = int(a.percent, 100);
      break;
    default:
      throw new Rule("Unknown operation.");
  }
  db.audit.unshift({
    stamp,
    action,
    target: typeof target === "string" ? target.slice(0, 36) : "",
    by: ctx.by || "Preview",
  });
  db.audit.length = Math.min(db.audit.length, 150);
  return target;
}

// Record payments and reversals on the day of the event, in salon time.
// Deposits become sales on completion, never counted twice as income.
export function report(db, from, to) {
  const includes = (t) => t && from <= dayOf(t) && dayOf(t) <= to;
  const totals = {
    services: 0,
    retained: 0,
    refunds: 0,
    tips: 0,
    fees: 0,
    cash: 0,
    uplift: 0,
    deposits: 0,
    credit: 0,
    received: 0,
  };
  const payroll = artists.map((artist) => ({
    artist,
    minutes: 0,
    sales: 0,
    commission: 0,
    tip: 0,
  }));
  for (const s of db.shifts)
    if (s.end && includes(s.start))
      payroll.find((p) => p.artist === s.artist).minutes += Math.round(
        (Date.parse(s.end) - Date.parse(s.start)) / 60000,
      );
  for (const v of db.visits) {
    if (includes(v.depositAt)) {
      totals.deposits += v.deposit;
      totals.received += v.deposit;
      totals.fees += v.depositFee;
    }
    if (includes(v.closed)) {
      if (v.status === "No-show") totals.retained += v.deposit;
      if (v.returned) {
        totals.refunds += v.returned;
        totals.received -= v.returned;
      }
    }
    const r = v.receipt;
    if (!r) continue;
    const paid = includes(v.closed) ? 1 : 0,
      reverse = includes(v.refunded) ? 1 : 0;
    const sign = paid - reverse;
    totals.services += sign * r.sales;
    totals.tips += sign * r.tip;
    totals.cash += sign * r.discount;
    totals.credit += sign * r.used;
    totals.received += paid * r.due - reverse * (r.due + r.deposit);
    totals.refunds += reverse * (r.due + r.deposit);
    totals.fees += paid * (r.processing - v.depositFee);
    totals.uplift += sign * (r.price - sum(v.items, "cash") - r.discount);
    for (const split of r.splits) {
      const p = payroll.find((i) => i.artist === split.artist);
      p.sales += sign * split.amount;
      p.commission += sign * split.commission;
      p.tip += sign * split.tip;
    }
  }
  totals.net = totals.services + totals.retained - totals.fees;
  return { totals, payroll };
}
