import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
export function fixture() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(
    readFileSync(
      new URL("../drizzle/0000_salon_crm.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(
      new URL("../drizzle/0001_reputation.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(
      new URL("../drizzle/0002_operations.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(
      new URL("../drizzle/0003_pricing.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(
      new URL("../drizzle/0004_appointments.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(
      new URL("../drizzle/0005_artist_alerts.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(new URL("../drizzle/0006_texts.sql", import.meta.url), "utf8"),
  );
  sql.exec(
    readFileSync(
      new URL("../drizzle/0007_telnyx.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(
      new URL("../drizzle/0010_zaya_contacts.sql", import.meta.url),
      "utf8",
    ),
  );
  const DB = {
    prepare(query) {
      const stmt = sql.prepare(query);
      return {
        bind: (...args) => ({
          run: () => ({ meta: stmt.run(...args) }),
          first: () => stmt.get(...args),
          all: () => ({ results: stmt.all(...args) }),
        }),
        select: () => ({ results: stmt.all() }),
      };
    },
    batch: (items) => items.map((item) => item.select()),
  };
  return { sql, DB, SALON_STAFF_EMAILS: "staff@example.test" };
}
