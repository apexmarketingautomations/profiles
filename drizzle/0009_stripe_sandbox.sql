-- One encrypted configuration for the salon. No client or card information.
CREATE TABLE salon_stripe_sandbox (
  id INTEGER PRIMARY KEY CHECK(id=1),
  vault TEXT NOT NULL,
  probe TEXT NOT NULL,
  verified TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  paused INTEGER NOT NULL DEFAULT 0 CHECK(paused IN (0,1))
);
