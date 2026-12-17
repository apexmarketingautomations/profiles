CREATE TABLE salon_alert_devices (
  endpoint TEXT PRIMARY KEY NOT NULL,
  owner TEXT NOT NULL,
  artist TEXT NOT NULL,
  updated TEXT NOT NULL,
  last_attempt TEXT,
  result TEXT
);
--> statement-breakpoint
CREATE INDEX alert_subscriptions ON salon_alert_devices(artist,updated);
