import { sitesOrigin, railwayOrigin } from "./host.js";
import { contact } from "./data.js";

export const textWebhook = sitesOrigin + "/api/telnyx";
export const helpReply =
  "Profiles Downtown: For help with salon texts, call " +
  contact.phone +
  ". Message frequency varies. Msg & data rates may apply. Reply STOP to opt out.";
export const guide = `Profiles Downtown | Telnyx toll-free verification worksheet
Draft for an authorized salon representative. Check each field before submission.

Business details
Public salon name: ${contact.name}
Public location: ${contact.address}
Salon phone for assistance: ${contact.phone}
Website for this booking flow: ${railwayOrigin}/
Enter the registered business name, address, entity type, registration number, country and authorized contact directly in Telnyx. Check that this website and location correspond to the registered business. Use the salon's actual monthly SMS volume and assigned toll-free line. Do not use the salon phone above as a sender without verification.

Start with appointment notifications
Profiles Downtown sends automated SMS to guests who request an appointment and separately opt in. Messages confirm a requested visit, advise of a change or explain a decline or cancellation. Frequency depends on appointment activity. No purchased lists or third-party marketing.

Digital opt-in
Guests go to ${railwayOrigin}/book/, choose a service, artist and time, then review their request. They enter a US phone number and voluntarily select the unchecked Appointment updates box before submitting. Contact permission alone never enrolls anyone. They can book without SMS. We store the consent timestamp, form version and booking reference. STOP opts out. HELP provides salon support.
Preview: ${railwayOrigin}/text-options/
Privacy policy: ${railwayOrigin}/privacy/
SMS terms: ${railwayOrigin}/sms-terms/
Appointment-only mockup: ${railwayOrigin}/sms-appointments-mockup.png
All three guest choices: ${railwayOrigin}/sms-options-mockup.png
Use only the mockup matching the programs requested. If Telnyx asks for a live screenshot, capture the real consent step without customer details. These mockups show proposed screens and do not establish approval.

Examples
Profiles Downtown: Your appointment is confirmed for Tue, Jan 12, 2027 at 10:00 AM ET. Questions? ${contact.phone}. Reply STOP to opt out.
Profiles Downtown: Your appointment for Tue, Jan 12, 2027 at 10:00 AM ET was cancelled. Questions? ${contact.phone}. Reply STOP to opt out.
HELP response: ${helpReply}

Optional programs to disclose if used
Artist alerts require recorded staff permission. Staff agree to receive automated Profiles Downtown alerts about their assigned requests, moves and cancellations. Frequency varies. Message and data rates may apply. Reply HELP for help or STOP to opt out. Keep the staff consent record.
Profiles Downtown: Requested - Tue, Jan 12, 2027 at 10:00 AM ET. Check the salon calendar. Reply STOP to opt out.
Feedback invitations require their own unchecked box. One invitation per completed visit, independent of rating.
Profiles Downtown: Share an honest review or private feedback at ${railwayOrigin}/feedback/ Reply STOP to opt out.
Promotional offers require a separate, optional recurring marketing checkbox. This build collects permission only. Do not send offers under an appointment-only verification.

Use a dedicated enabled US-only messaging profile with the v2 webhook ${textWebhook}. Check the carrier's toll-free STOP and UNSTOP behavior and configure the HELP response. Confirm every enabled use case with Telnyx before activation.`;
