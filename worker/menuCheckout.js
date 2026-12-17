import { gateway } from "./stripeSandbox.js";
import { treatments } from "../src/salon/treatments.js";

const testSession = (id) =>
  typeof id === "string" && /^cs_test_[a-zA-Z0-9]{1,180}$/.test(id);
const purpose = "profiles_menu_test";

// The public demo receives no appointment token, design, staff or client data.
// This route can neither confirm a booking nor post to the payment ledger.
export async function menuCheckout({
  b,
  db,
  env,
  origin,
  reply,
  fail,
  digest,
}) {
  const item = treatments.find((t) => t.id === b.id && !t.call);
  if (!item) return fail("Choose an online treatment.");
  const sessions = gateway(env).checkout.sessions;
  try {
    if (b.action === "testReceipt") {
      if (!testSession(b.session)) return fail("Invalid test checkout.");
      const s = await sessions.retrieve(b.session);
      if (
        s.id !== b.session ||
        s.livemode !== false ||
        s.mode !== "payment" ||
        s.metadata?.purpose !== purpose ||
        s.metadata.service !== item.id ||
        s.currency !== "usd" ||
        !Number.isSafeInteger(s.amount_total) ||
        s.amount_total < 50 ||
        String(s.amount_total) !== s.metadata.cents
      )
        return fail("Couldn’t verify this test checkout.", 400);
      return reply({
        paid: s.status === "complete" && s.payment_status === "paid",
        cents: s.amount_total,
      });
    }
    const price = await db
      .prepare("SELECT cents FROM salon_prices WHERE service=? AND published=1")
      .bind(item.name)
      .first();
    if (!price || price.cents < 50 || b.estimate !== price.cents)
      return fail(
        "This price changed or is unavailable. Refresh the menu and try again.",
        409,
      );
    const cents = price.cents;
    const url = origin + "/checkout/?service=" + item.id;
    // Stable across network retries for one randomly generated checkout attempt.
    const hash = await digest([b.attempt, url, cents].join("|"));
    const suffix = hash
      .slice(0, 8)
      .split("")
      .map((c) => String.fromCharCode(97 + parseInt(c, 16)))
      .join("");
    const session = await sessions.create(
      {
        mode: "payment",
        integration_identifier: "profiles_menu_" + suffix,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: cents,
              product_data: {
                name: "Profiles Downtown · " + item.name + " (test)",
              },
            },
          },
        ],
        metadata: { purpose, service: item.id, cents: String(cents) },
        success_url: url + "#session={CHECKOUT_SESSION_ID}",
        cancel_url: url + "&cancelled=1",
      },
      { idempotencyKey: "menu-" + hash },
    );
    if (
      session.livemode !== false ||
      !testSession(session.id) ||
      !session.url?.startsWith("https://checkout.stripe.com/")
    )
      return fail("Stripe didn’t return a valid test checkout.", 502);
    return reply({ url: session.url });
  } catch {
    return fail("Stripe couldn’t verify this test. Please try again.", 502);
  }
}
