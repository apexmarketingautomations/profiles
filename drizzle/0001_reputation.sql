CREATE TABLE feedback (
 id TEXT PRIMARY KEY NOT NULL, source TEXT NOT NULL, tech TEXT NOT NULL,
 topic TEXT NOT NULL, rating INTEGER NOT NULL, message TEXT NOT NULL,
 contact TEXT NOT NULL, created TEXT NOT NULL, bucket TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'New', notes TEXT NOT NULL DEFAULT '',
 draft TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE INDEX feedback_bucket ON feedback(bucket);
--> statement-breakpoint
ALTER TABLE salon_passes ADD COLUMN feedback_id TEXT REFERENCES feedback(id);
--> statement-breakpoint
CREATE TABLE invitations (
 token TEXT PRIMARY KEY NOT NULL, client TEXT NOT NULL REFERENCES salon_clients(id),
 tech TEXT NOT NULL, created TEXT NOT NULL, sent TEXT, reminded TEXT, stopped TEXT,
 clicked TEXT, responded TEXT
);
--> statement-breakpoint
CREATE TABLE review_settings (id INTEGER PRIMARY KEY, link TEXT NOT NULL);
