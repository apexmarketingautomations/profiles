CREATE TABLE salon_prices (
 service TEXT PRIMARY KEY NOT NULL,
 cents INTEGER NOT NULL CHECK(cents BETWEEN 1 AND 1000000),
 updated TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
ALTER TABLE salon_passes ADD COLUMN subtotal INTEGER CHECK(subtotal BETWEEN 1 AND 1000000);
--> statement-breakpoint
ALTER TABLE salon_passes ADD COLUMN redeemed_service TEXT;
--> statement-breakpoint
ALTER TABLE salon_passes ADD COLUMN checks INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE salon_passes ADD COLUMN checked TEXT;
