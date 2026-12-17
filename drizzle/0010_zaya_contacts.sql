-- Unverified introductions stay separate from staff-maintained client records.
CREATE TABLE salon_chat_contacts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  consent_form TEXT NOT NULL,
  created TEXT NOT NULL,
  bucket TEXT NOT NULL,
  handled TEXT
);
--> statement-breakpoint
CREATE INDEX chat_contacts_queue ON salon_chat_contacts(handled,created);
--> statement-breakpoint
CREATE INDEX chat_contacts_rate ON salon_chat_contacts(bucket);
--> statement-breakpoint
CREATE INDEX chat_contacts_phone ON salon_chat_contacts(phone,created);
