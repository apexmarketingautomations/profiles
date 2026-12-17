ALTER TABLE salon_appointments ADD COLUMN review_consent TEXT;
--> statement-breakpoint
ALTER TABLE salon_appointments ADD COLUMN offer_consent TEXT;
--> statement-breakpoint
ALTER TABLE salon_appointments ADD COLUMN sms_form TEXT;
--> statement-breakpoint
ALTER TABLE salon_text_settings ADD COLUMN reviews INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE salon_text_settings ADD COLUMN offers INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE salon_text_preferences (
 recipient_hash TEXT PRIMARY KEY,
 stopped INTEGER NOT NULL,
 occurred INTEGER NOT NULL,
 last_stop INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX salon_text_handles ON salon_text_log(handle);
