-- This bounded pilot ledger is separate from live CRM records. One revision
-- check commits the calendar, tender, voucher and commission changes together.
CREATE TABLE pilot_ledger (
 salon TEXT PRIMARY KEY NOT NULL,
 revision INTEGER NOT NULL,
 snapshot TEXT NOT NULL,
 updated TEXT NOT NULL
);
