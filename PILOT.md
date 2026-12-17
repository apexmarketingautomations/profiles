# Profiles Downtown salon operations

## Direct appointment calendar

Guests can request appointments from [/book/](/book/), the designers, team pages and Zaya. The server checks salon hours, artist eligibility, existing reservations and overlapping visits for the same phone. New requests reserve the requested time as pending. The guest can use a private receipt link to view the current status or cancel a future visit. The link is a bearer credential and should stay private.

Approved staff use [/back-office/?calendar=1](/back-office/?calendar=1). Add existing appointments and days off with **Reserve time**. The calendar starts without imported records. Review pending visits, confirm availability with the artist, and confirm, move or decline each request. Approved visits can be saved as client records. Staff can mark started visits complete. The inbox groups pending alerts by artist and refreshes while open. Staff should call guests about changes. Automatic guest texts are off by default. Service durations are planning estimates. Check them before confirming.

### Telnyx toll-free appointment texts

Managers open [/back-office/?texts=1](/back-office/?texts=1). Keep the existing Sites secret `SALON_TEXT_KEY` stable. It is a random base64-encoded 32-byte value used for encrypted settings and keyed phone fingerprints. Changing it loses access to credentials and opt-out matching. Do not put provider keys on Railway or in any public variable. Legacy Sendblue accounts stay connected until explicitly disconnected.

1. Review the public privacy and SMS terms with the salon. The downloadable worksheet in **Toll-free setup and carrier application** contains sample messages, disclosure links and the opt-in flow. The public [/text-options/](/text-options/) example uses the same optional fields as booking and collects nothing. Use the current business identity and accurate traffic estimates in Telnyx. Include evidence of consent for every enabled program. Get approval before sending.
2. Assign the toll-free SMS number to a dedicated, enabled Telnyx profile with only US destinations. Use the v2 webhook at `https://profiles-downtown-design-preview.tinklingbarracuda8.chatgpt.site/api/telnyx`. Set the Telnyx Ed25519 public key and v2 API key in the manager form. Use permissions for reading messaging settings, profiles, auto-response rules and verification requests, plus sending SMS. No number purchasing or campaign submission occurs. Connection is read-only.
3. Configure HELP in Telnyx or use **Add this US HELP reply in Telnyx** after connecting while paused. That action needs permission to create an auto-response. It never replaces existing rules. Leave toll-free STOP and UNSTOP handling to the network. Verify a support reply, opt-out and opt-in from a consenting test handset. Check webhook delivery in Telnyx. Confirm that the salon's public key matches the account. Signed v2 events update delivery status and supplement carrier suppression. Raw replies are discarded. An inbound UNSTOP does not reauthorize older booking permissions after a recorded STOP. Staff can also record an opt-out by phone.
4. Save with programs off to refresh checks. Enabling verifies the assigned line, toll-free status, destination, webhook and HELP configuration again. Verify the wording of the HELP rule and each intended use case yourself. Select only permitted programs. Booking shows only active guest choices and stores separate consent timestamps and form version. The chosen artist must agree to staff texts. Keep records of that permission. A separately authorized feedback request goes out only when staff mark a visit complete. Marketing permission is stored only. There is no promotional sender.
5. Before relying on delivery, test one approved visit and one without SMS permission, delivery, STOP, UNSTOP and a fresh opt-in. Confirm in the provider dashboard. Pause all programs if delivery or keyword handling fails. This does not retract texts already in transit or disable network keyword responses. Never retry an uncertain send without reconciling it.

### Sendblue appointment texts

Managers can open [/back-office/?texts=1](/back-office/?texts=1) and connect an existing Sendblue account. The server verifies the account with a read-only line lookup. API credentials and artist phone routing are encrypted using AES-GCM. The server-only Sites secret `SALON_TEXT_KEY` must contain a random base64-encoded 32-byte key. Keep the key stable across deployments and never commit it. Disconnect before changing accounts.

After verification, choose the sender. Both switches start off. The staff switch requires permission from the listed artists. It routes new requests, moves and cancellations to the assigned artist only. The guest switch offers a separate optional consent checkbox on new appointment requests. A guest who checked the box can receive staff confirmations, reschedules, declines and salon cancellations. There is no automatic welcome message, marketing or bulk backfill. Each text includes opt-out instructions. Sendblue enforces recipient eligibility and STOP handling.

Before enabling, confirm the sending plan supports the intended recipients. The free sandbox requires verified contacts. For testing, use only consenting testers. The activity list shows initial provider responses. Check uncertain results in Sendblue before taking further action. Repeated or stale appointment changes cannot trigger another automatic attempt for the same recipient and version. Pausing prevents new attempts. Delivery issues do not change the booking.

### Artist notifications

On a private device, open **Appointments** and expand **Device alerts**. Pick one artist, select **Enable alerts** and grant browser permission. For iPhone, add the back office to the Home Screen and launch it from there. Each authorized device can follow one artist at a time. Select **Turn off alerts** before handing off a shared device. Sign-out alone keeps an opted-in device subscribed.

The browser receives a generic calendar notification for a new request, a cancellation, confirmation, decline or a schedule change. Reassignment alerts the former and new artist. Each click opens the protected calendar. Push uses a server-only P-256 private JWK in the Sites secret `SALON_WEB_PUSH_KEY`. Push services receive no appointment payload. The stored browser subscription is a private delivery address. Authorized staff can see the last delivery attempt on their own device. Acceptance by a push service does not confirm that a person saw the notification. The calendar works if the push service is unavailable.

The calendar and guest links use the shared salon database. The financial test workspace below uses separate records.

The staff entry point is [/back-office/?studio=1](/back-office/?studio=1). Use **Salon pilot** from the CRM or **Plan pilot visit** on a client. Allowed staff sign in through the existing Sites flow. For testing without a customer record, select **Sample guest**.

## Staff price list and one-time QR discounts

Sign in at [/back-office/?pricing=1](/back-office/?pricing=1). The price list starts blank. Managers enter the salon's approved amounts here. The sample prices below stay in the isolated pilot.

1. Prices are staff only by default. Select **Show as starting price** and save an approved amount to display it on service pages, Randi-Jo’s menu, in Zaya’s quotes and during booking. The receipt keeps the amount shown at the time of the request.
2. Under **Clients**, create or select a client. Issue a percentage or whole-dollar discount, select the eligible service and set the expiration date. Download the QR. Edits keep the same code.
3. Open the QR with the phone camera or use **Verify** to read a photo or enter the code. Each successful lookup through these paths increments the check count. A check alone never spends an offer.
4. Choose **Redeem** and confirm the service subtotal. Staff can use the saved price or enter the eligible amount for this visit. Review the savings, confirm once and apply the amount at the register. A second simultaneous attempt is rejected. The CRM never debits a card.
5. **Pricing & tracking** shows the totals and exports a CSV without client details or QR codes. Historical discounts keep their original amounts. Older redemptions without subtotals are counted separately from the dollar totals.

## Test a complete visit

1. Open **Pricing**. Enter a target full-cash amount and choose one payment or deposit plus balance. The preview recalculates automatically. Save the service and any changes to the processing rates separately. A custom posted price overrides automatic pricing. It must be at least the cash price.
2. Open **New visit** or **Invitations**. An invitation allows one pilot reservation within 24 hours. Treat it as a private bearer link. The guest sees service estimates and availability, with no client details. Staff can revoke it. The standalone [/pilot/](/pilot/) demo uses its own sample menu and tab storage. Links from the design dialog carry text preferences locally.
3. As a manager, use **Weekly hours** to set each technician’s recurring schedule in 15-minute steps. Use **Day book** for one-time blocks. Existing calendars default to salon hours. The shared hair chair handles first-available hair visits. Randi-Jo’s named requests use the public booking desk. Choose up to five consecutive services in Fort Myers time. Every service must fit the selected artist’s shift. Named clients cannot be double-booked. Sample guest can represent different people. Choose a slot or use the staff waitlist. Open invitations and the day book check for changes every 20 seconds while visible. A changed record must pass a new availability check before saving.
4. Open the visit in **Checkout**. Simulate an online deposit or pay in full. Full cash payment qualifies for the advertised savings. Deposit and stored-value transactions use regular prices. The same posted price applies to debit and credit. A CRM discount is previewed once in the pilot without consuming a live pass. Tips split proportionally. Download the simulated receipt. Try a full simulated refund.
5. Compare **Sales** and **Team & pay**. Rates are illustrative. Commissions default to 40% of service sales after discounts. Closed shifts belong to their start date. Payroll CSV files contain inputs only. Estimates exclude tax, actual payouts, processor adjustments and card-specific rates. Simulated reversals retain the original fee estimate.
6. Try **Stock**, **Credits** and **Briefing**. Inventory changes are manual. Gift and member balances have no real value. The briefing derives follow-up and reminder drafts from the pilot. It never sends a message.

## Runtime connections

Use the Sites secret store. Never put keys into the browser, repository, or chat.

- SALON_STAFF_EMAILS remains the server-side allowlist. Optional SALON_DESK_EMAILS restricts a subset of those accounts to front-desk pilot operations. This does not change their existing CRM permissions.
- For Stripe sandbox deposits use a dedicated test project with a restricted test key in STRIPE_TEST_KEY permitting Checkout session creation and expiration. Register the public HTTPS endpoint /api/pilot/stripe in that sandbox. Set STRIPE_TEST_WEBHOOK_SECRET to that endpoint's signing secret. Subscribe to checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired and charge.refunded. Verify signed delivery before testing. Only a verified paid sandbox event can post a Stripe deposit. Return URLs never post funds. An expired or failed session releases the hold. Refund the entire test deposit before cancelling an open Stripe-linked visit. Partial and post-settlement Stripe refunds are outside this pilot.
- The private staff service uses matching SALON_DRAFT_TOKEN secrets in Sites and Railway. The manager briefing sends counts, reply drafts use the review category and rating, and rebooking prompts use a menu item. The OpenAI credential stays on Railway. OPENAI_MODEL optionally selects the model, defaulting to gpt-4.1-mini. Drafts have no write tools and use store=false. External generations incur usage fees.

### Connect Profiles from the back office

On Sites, open `/back-office/?stripe=1` with an approved manager account. Use the Profiles sandbox ID and a fresh restricted test key. Enable Checkout Sessions write access and current account read access if listed. Webhook Endpoints write access is required on the initial connection. Rotate any key shared outside the secure form. A publishable key is unnecessary for hosted Checkout.

**Connect and test Profiles** verifies the account and creates a $1 test session without collecting a payment. The server registers a webhook, encrypts the credentials, expires the session, and waits for the matching signed expiration event. If delivery fails, review the event in Stripe Workbench, then resend it or repeat the connection test. After setup, remove Webhook Endpoints write permission. Use **Replace restricted key** to verify a new key on the same account. Pausing stops new sessions while allowing signed events on existing sessions.

Keep a unique base64-encoded 32-byte `SALON_STRIPE_VAULT_KEY` in the Sites secrets vault. It protects the encrypted database record. Do not replace this key without migrating the record. Existing `STRIPE_TEST_KEY` or `STRIPE_TEST_WEBHOOK_SECRET` environment settings take precedence and disable editing through the form. Run `node --test tests/stripe-setup.test.mjs` for simulated setup checks.

### Verify the Stripe sandbox

Use a dedicated Profiles sandbox and Sample guest. Register the webhook on the Sites origin that owns the pilot ledger. The Railway public host does not accept payment events.

1. Create a future pilot visit and choose **Create Stripe test link** for a $25.00 deposit. Verify the Stripe checkout is in test mode. Never use a real card or customer.
2. Complete a sandbox payment. The verified event should record $25.00 once. Resend the same event from Stripe and check that the deposit stays at $25.00. Opening the browser return URL by itself must leave the balance unchanged.
3. Refund the entire sandbox deposit in Stripe before checking out the visit. Verify that the webhook clears the deposit and restores cancellation. A partial refund requires manual reconciliation.
4. In a separate visit let a session expire. Verify the pending state releases and the deposit stays at zero. Test declines and delayed failures separately. A card decline alone can leave a Checkout session open for another attempt.

Run `node --test tests/stripe-pilot.test.mjs tests/pilot.test.mjs` for isolated synthetic events. These tests use a stubbed Checkout endpoint, a temporary SQLite database and generated signing secrets. They cannot verify Stripe account credentials, deployed webhook delivery or Dashboard configuration.

## Zaya and manager drafts

Both salon addresses use the Railway style service. Only the published Sites origin is allowed to make cross-origin style requests. Staff drafts use a separate server connection. Set the same secret `SALON_DRAFT_TOKEN` on Sites and Railway. Managers can request a briefing from counts, a reply draft from a rating and topic, and a rebooking draft from a service name. Staff review and send messages themselves.

Zaya is the AI beauty concierge. Open /?chat=zaya or add &lang=es, &lang=pt or &lang=fr. Guests can change languages during a chat. The browser provides optional dictation and read-aloud when supported. Dictation starts on a tap, may use a device provider’s speech service, and puts editable text in the composer. No audio goes to the salon API.

Salon facts use the public menu and team profiles. Calendar checks only read availability and published estimates. A suggested design needs a guest tap to try it. A selected time opens the regular English request form, which rechecks availability. The guest must submit it and the salon must confirm.

The public chat has optional AI style tips. It uses Railway's server-only `OPEN_AI_API` or `OPENAI_API_KEY`, with `gpt-4.1-mini` as the default model. Keep these secrets out of all `VITE_` variables.

Guests can turn off style suggestions before sending a typed question. Only the current style question, language, recognized studio or service page and menu and look selections go to OpenAI with `store: false`. Guests should omit personal details. Menu buttons work locally. The model has no booking, messaging, payment or CRM tools. The salon guide handles requests when AI is unavailable.

The server allows six requests per IP per minute, three in flight and 200 attempts per UTC day per process. Set `ASK_PROFILES_DAILY_LIMIT` to change the daily allowance or set it to zero to disable calls. These counters reset on restart and are separate per replica. They cannot guarantee a billing cap.

## Boundaries

The test workspace has no access to real bookings, live charges, terminals, payroll, renewal billing, automatic SMS or email, or live price changes. A pilot checkout simulates the remaining balance, including after a Stripe sandbox deposit. Do not use it to collect real customer funds.

The sandbox stores one versioned D1 snapshot under a single salon key with a 1.4 MB guard. Writes use compare-and-swap so two sessions cannot overwrite the same calendar revision. Only the most recent 150 pilot activity entries are retained. This architecture is for a bounded evaluation. Before production, migrate to a transactional normalized ledger and durable audit trail, verify restore procedures, confirm staff schedules, prices and policies, reconcile payment events and refunds, and agree a cutover with the salon. Avoid customer contact details in pilot notes.

Run npm run build and npm test before publishing. The production Worker is bundled with esbuild. Include drizzle migrations alongside dist/client and dist/server in Sites builds.

### Zaya booking checks

The chat keeps the selected service, artist and design together. An exact match can use the guest’s live canvas. Otherwise review uses the selected nail reference or renders the requested hair look, leaving the canvas intact. A typed time or ordinal can select one of the visible openings. The calendar rechecks it before showing review. A changed or unavailable time keeps the picker open. Only the guest’s final request submits an appointment.

Zaya offers one optional suggestion at a time. Switching services replaces the original selection and checks availability for the new duration. A complementary service uses a separate booking link after the first request. It does not reserve another slot or add a charge. The guest can skip, remove or decline. Offers use published calendar estimates where available. Zaya uses decorative emoji for styling advice and greetings, outside spoken text and appointment data.

### Owner requests and the original salon directory

The original public directory on www.profilesdowntown.com/team has eight professionals and a separate owner section for Randi-Jo. The owner is a licensed cosmetologist. The salon confirmed she offers all 16 services in the four current categories. Her individual working hours are unpublished. Confirm the requested time with Randi-Jo before accepting. Use Reserve time for unavailable periods. First available uses only the listed service teams. The separate payment pilot excludes request-only providers until their shifts and commissions are configured.

The booking desk, alert selector and text settings use the same assigned name, Randi-Jo. To receive an alert a staff device or permitted recipient must first be configured. The gallery contains the original 20 images, including the nine profile portraits. The Circadia guide is available on the skin service page. Its pictured variations share the original signature facial menu item.

### Service menu checkout in the dedicated Profiles sandbox

Open **Pricing → Test this price with Stripe** for an eligible published treatment. The independent link is `/checkout/?service=classic-mani`. Use the same encrypted sandbox connection or Sites server secrets as the deposit pilot above, with permission to create and retrieve test Checkout Sessions. Keep those secrets out of client builds, Git and chat. The site shows a price preview when those secrets are missing. The Stripe connector login by itself does not configure the server.

Only requestable treatments with a published price of at least $0.50 are eligible. The server rechecks the amount. It does not add tax or a second fee. Return links go to the originating salon site. A receipt reads the test session directly from Stripe and checks its purpose, service, currency, total and payment status. Test receipts have no effect on appointment status, staff notifications, coupons or the deposit ledger. Use only Stripe test data. Run `node --test tests/guest-menu.test.mjs` to exercise these checks with simulated Stripe responses.
