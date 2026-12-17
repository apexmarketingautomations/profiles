CREATE TABLE salon_appointments (
 id TEXT PRIMARY KEY NOT NULL,
 secret TEXT UNIQUE,
 name TEXT NOT NULL,
 phone TEXT NOT NULL,
 service TEXT NOT NULL,
 estimate INTEGER,
 artist TEXT NOT NULL,
 date TEXT NOT NULL,
 start TEXT NOT NULL,
 finish TEXT NOT NULL,
 notes TEXT NOT NULL,
 design TEXT NOT NULL,
 photo TEXT,
 status TEXT NOT NULL CHECK(status IN ('Pending','Confirmed','Declined','Cancelled','Completed','Blocked')),
 created TEXT NOT NULL,
 updated TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 bucket TEXT NOT NULL,
 actor TEXT
);
--> statement-breakpoint
CREATE INDEX salon_chair ON salon_appointments(date,artist,status,start,finish);
--> statement-breakpoint
CREATE INDEX salon_guest ON salon_appointments(phone,date,status);
--> statement-breakpoint
CREATE INDEX salon_requests ON salon_appointments(bucket,created);
--> statement-breakpoint
ALTER TABLE salon_prices ADD COLUMN published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1));
