CREATE TABLE salon_gallery (
 id TEXT PRIMARY KEY NOT NULL,
 title TEXT NOT NULL,
 category TEXT NOT NULL,
 mime TEXT NOT NULL,
 bytes INTEGER NOT NULL,
 published INTEGER NOT NULL CHECK(published IN (0,1)),
 created TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE INDEX salon_gallery_feed ON salon_gallery(published,created);
