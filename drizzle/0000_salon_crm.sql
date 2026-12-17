CREATE TABLE salon_clients (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 contact TEXT NOT NULL,
 notes TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 updated TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE salon_passes (
 code TEXT PRIMARY KEY NOT NULL,
 client TEXT NOT NULL REFERENCES salon_clients(id),
 title TEXT NOT NULL,
 service TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('percent','dollars')),
 amount INTEGER NOT NULL CHECK(amount > 0 AND (kind != 'percent' OR amount <= 100)),
 expires TEXT NOT NULL,
 created TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 state TEXT NOT NULL DEFAULT 'active' CHECK(state IN ('active','redeemed','void')),
 closed TEXT,
 actor TEXT
);
--> statement-breakpoint
CREATE INDEX passes_client ON salon_passes(client);
