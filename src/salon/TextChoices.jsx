import React from "react";
import { contact } from "./data.js";
import "./text-choices.css";

export function PolicyLinks() {
  return (
    <span className="policy-links">
      <a href="/privacy/" target="_blank" rel="noreferrer">
        Privacy policy
      </a>
      <a href="/sms-terms/" target="_blank" rel="noreferrer">
        SMS terms
      </a>
    </span>
  );
}

const choices = [
  [
    "textUpdates",
    "textConsent",
    "Appointment updates",
    "I agree to automated texts from Profiles Downtown about this request, including confirmation, changes, declines and cancellation.",
  ],
  [
    "reviewTexts",
    "reviewConsent",
    "One review invitation",
    "I agree to one automated text from Profiles Downtown asking for honest feedback after this visit.",
  ],
  [
    "offerTexts",
    "offerConsent",
    "Salon offers",
    "I agree to recurring automated marketing texts from Profiles Downtown about salon specials and discounts.",
  ],
];

export function TextChoices({ programs }) {
  const available = choices.filter(([key]) => programs?.[key]);
  if (!available.length) return null;
  return (
    <fieldset className="text-choices">
      <legend>Optional text messages</legend>
      <p id="sms-disclosure">
        Choose any or none. Consent is optional for booking and purchase.
        Message frequency varies. Message and data rates may apply. Reply STOP
        to opt out or HELP for help.
      </p>
      {available.map(([, name, label, description]) => (
        <label key={name}>
          <input
            name={name}
            type="checkbox"
            aria-describedby="sms-disclosure"
          />
          <span>
            <strong>{label}</strong>
            {description}
          </span>
        </label>
      ))}
      <PolicyLinks />
    </fieldset>
  );
}

export function SalonPolicy({ path }) {
  const privacy = path === "/privacy",
    example = path === "/text-options";
  return (
    <article className="wrap salon-policy">
      <div className="overline">Profiles Downtown · Fort Myers</div>
      <h1 className="display">
        {privacy ? "Privacy policy" : example ? "Text options" : "SMS terms"}
      </h1>
      {privacy ? (
        <>
          <h2>What the salon collects</h2>
          <p>
            When you request a visit, we collect your name, phone number,
            service, preferred artist and time, plus any notes or design preview
            you choose to attach. Staff use those details to manage
            appointments, contact you about requests and keep a client history.
            Keep your private appointment link safe.
          </p>
          <p>
            We also process discount redemptions, voluntary feedback, contact
            details you leave for a reply and limited technical records to
            prevent abuse and troubleshoot delivery. Please leave sensitive
            information out of messages and design notes.
          </p>
          <p>
            Zaya’s optional contact form sends your name and US phone number
            to salon staff for help planning a visit. Staff can save your details
            to a client record. The form stays separate from AI chat and does
            not subscribe you to texts. This tab can prefill booking for 30
            minutes. Start over in chat to clear the saved copy on this device.
          </p>
          <h2>Your mobile number and consent</h2>
          <p>
            SMS choices are optional. We record the permissions you select and
            when you give them. We use your number for the text programs you
            choose. We do not sell or share mobile information or text messaging
            opt-in data and consent with third parties or affiliates for their
            marketing or promotional purposes.
          </p>
          <p>
            Only providers needed to operate the service, such as our hosting
            and messaging providers and wireless carriers, process the data
            necessary for delivery, opt-outs and security. SMS consent is never
            transferred to another business. Reply STOP to stop texts or call us
            to opt out.
          </p>
          <h2>Other services</h2>
          <p>
            When AI style tips are enabled, typed style questions and selected
            look details may be sent to OpenAI. Leave personal details out of
            your questions. The site uses browser storage for features like
            saved looks and visit links. External services such as Google Maps
            and Google Reviews have their own privacy practices.
          </p>
          <h2>Records and choices</h2>
          <p>
            We retain records for salon operations, legal obligations and
            honoring opt-outs. Contact us to request access, correction or
            deletion of your details. Some records may need to remain to meet
            legal obligations or prevent unwanted messages.
          </p>
        </>
      ) : example ? (
        <>
          <p>
            When a text program is available, you can choose it on the final
            step of <a href="/book/">requesting a visit</a>. Enter your US
            mobile number, select any programs you want and choose Request
            appointment.
          </p>
          <p>
            This example shows all available choices. It does not save your
            information or subscribe you.
          </p>
          <div className="sms-example">
            <label>
              US phone number
              <input type="tel" disabled placeholder="(239) 555-0100" />
            </label>
            <label>
              <input type="checkbox" disabled /> I agree to share my details and
              any design notes with Profiles Downtown so the salon can contact
              me about this request.
            </label>
            <TextChoices
              programs={{
                textUpdates: true,
                reviewTexts: true,
                offerTexts: true,
              }}
            />
            <button type="button" disabled>
              Request appointment
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>Choosing your messages</h2>
          <p>
            Profiles Downtown offers optional automated SMS to US mobile
            numbers. To join, check the boxes for the programs you want when
            requesting a visit. Each starts unchecked. You can book and buy
            services without agreeing to texts.
          </p>
          <p>
            Appointment texts cover confirmation, changes, declines and
            cancellations for the requested visit. A separate choice allows one
            feedback invitation after a completed visit. Offers and discounts
            are a separate recurring marketing program. Staff who agree to
            alerts may receive updates for their assigned appointments.
          </p>
          <h2>Frequency and cost</h2>
          <p>
            Message frequency varies with your selections and appointment
            activity. Message and data rates may apply. Wireless carriers are
            not liable for delayed or undelivered messages. Check your private
            appointment link or call the salon if you are unsure of your booking
            status.
          </p>
          <h2>Stopping texts and getting help</h2>
          <p>
            Reply STOP to opt out of texts from the sending number. You may
            receive a final confirmation. This keeps your appointment in place.
            Reply HELP for assistance or call us. To receive texts again, reply
            UNSTOP and select your choices on a new request.
          </p>
          <p>
            To change or cancel a visit, use your private link or call the
            salon. Other incoming text replies are not monitored for booking
            changes.
          </p>
        </>
      )}
      <h2>Contact Profiles Downtown</h2>
      <p>
        <a href={contact.tel}>{contact.phone}</a>
        <br />
        {contact.address}
      </p>
      <nav aria-label="Salon policies">
        <a href="/privacy/">Privacy policy</a>
        <a href="/sms-terms/">SMS terms</a>
        <a href="/text-options/">Text options</a>
        <a href="/book/">Book a visit</a>
      </nav>
    </article>
  );
}
