# Profiles Downtown salon pilot

The staff entry point is [/back-office/?studio=1](/back-office/?studio=1). Use **Salon pilot** from the CRM or **Plan pilot visit** on a client. Allowed staff sign in through the existing Sites flow. For testing without a customer record, select **Sample guest**.

## Test a complete visit

1. Open **Pricing**. Enter a target full-cash amount and choose one payment or deposit plus balance. The preview recalculates automatically. Save the service and any changes to the processing rates separately. A custom posted price overrides automatic pricing. It must be at least the cash price.
2. Open **New visit** or **Invitations**. An invitation allows one pilot reservation within 24 hours. Treat it as a private bearer link. The guest sees service estimates and availability, with no client details. Staff can revoke it. The standalone [/pilot/](/pilot/) demo uses its own sample menu and tab storage. Links from the design dialog carry text preferences locally.
3. Choose up to five consecutive services. The calendar uses Fort Myers time, published salon hours, sample durations, qualified artists and time blocks. The unnamed hair artist represents one shared chair. All artists are assumed available during business hours unless blocked. Choose a slot or use the staff waitlist. Refresh when the calendar changes.
4. Open the visit in **Checkout**. Simulate an online deposit or pay in full. Full cash payment qualifies for the advertised savings. Deposit and stored-value transactions use regular prices. The same posted price applies to debit and credit. A CRM discount is previewed once in the pilot without consuming a live pass. Tips split proportionally. Download the simulated receipt. Try a full simulated refund.
5. Compare **Sales** and **Team & pay**. Rates are illustrative. Commissions default to 40% of service sales after discounts. Closed shifts belong to their start date. Payroll CSV files contain inputs only. Estimates exclude tax, actual payouts, processor adjustments and card-specific rates. Simulated reversals retain the original fee estimate.
6. Try **Stock**, **Credits** and **Briefing**. Inventory changes are manual. Gift and member balances have no real value. The briefing derives follow-up and reminder drafts from the pilot. It never sends a message.

## Runtime connections

Use the Sites secret store. Never put keys into the browser, repository, or chat.

- SALON_STAFF_EMAILS remains the server-side allowlist. Optional SALON_DESK_EMAILS restricts a subset of those accounts to front-desk pilot operations. This does not change their existing CRM permissions.
- For Stripe sandbox deposits use a dedicated test project with a restricted test key in STRIPE_TEST_KEY permitting Checkout session creation and expiration. Register the public HTTPS endpoint /api/pilot/stripe in that sandbox. Set STRIPE_TEST_WEBHOOK_SECRET to that endpoint's signing secret. Subscribe to checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired and charge.refunded. Verify signed delivery before testing. Only a verified paid sandbox event can post a Stripe deposit. Return URLs never post funds. An expired or failed session releases the hold. Refund the entire test deposit before cancelling an open Stripe-linked visit. Partial and post-settlement Stripe refunds are outside this pilot.
- OPENAI_API_KEY enables a staff-initiated briefing draft using aggregate counts only. OPENAI_MODEL optionally selects the Responses API model. The default is gpt-4.1-mini. This request has no write tools and uses store=false. External generations incur usage fees. Local summaries require no key.

## Boundaries

The authoritative appointment book remains STX. The pilot has no access to STX availability, real charges, terminals, payroll, renewal billing, automatic SMS or email, or live price changes. A desk checkout simulates the remaining balance, including after a Stripe sandbox deposit. Do not use it to collect real customer funds.

The sandbox stores one versioned D1 snapshot under a single salon key with a 1.4 MB guard. Writes use compare-and-swap so two sessions cannot overwrite the same calendar revision. Only the most recent 150 pilot activity entries are retained. This architecture is for a bounded evaluation. Before production, migrate to a transactional normalized ledger and durable audit trail, verify restore procedures, confirm staff schedules, prices and policies, reconcile payment events and refunds, and agree a cutover with the salon. Avoid customer contact details in pilot notes.

Run npm run build and npm test before publishing. The production Worker is bundled with esbuild. Include drizzle migrations alongside dist/client and dist/server in Sites builds.
