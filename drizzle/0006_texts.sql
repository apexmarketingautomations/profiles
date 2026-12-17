ALTER TABLE salon_appointments ADD COLUMN text_consent TEXT;
--> statement-breakpoint
CREATE TABLE salon_text_settings (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL,
 vault TEXT NOT NULL,
 guests INTEGER NOT NULL DEFAULT 0,
 staff INTEGER NOT NULL DEFAULT 0,
 changed TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE salon_text_log (
 appointment TEXT NOT NULL,
 version INTEGER NOT NULL,
 recipient TEXT NOT NULL,
 event TEXT NOT NULL,
 attempted TEXT NOT NULL,
 state TEXT NOT NULL,
 handle TEXT,
 PRIMARY KEY(appointment,version,recipient)
);
