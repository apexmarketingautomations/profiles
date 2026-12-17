import test from "node:test";
import assert from "node:assert/strict";
import { savedIds, galleryItems } from "../src/salon/collection.js";
const photos = [
  ["A", "Hair"],
  ["B", "Nails"],
  ["C", "Salon"],
  ["D", "Nails"],
  ["E", "Lashes"],
];
test("favorites ignore deleted photos, duplicate ids and damaged storage", () => {
  assert.deepEqual(savedIds('["B","X","B","A"]', photos), ["A", "B"]);
  for (const raw of ["", null, "{}", "[1]"])
    assert.deepEqual(savedIds(raw, photos), []);
});
test("gallery filters keep the photo order and respect the current collection", () => {
  const items = (mode, filter) =>
    galleryItems(photos, mode, filter, ["D", "A"]).map(([id]) => id);
  assert.deepEqual(items("gallery", "Saved"), ["A", "D"]);
  assert.deepEqual(items("gallery", "Hair"), ["A"]);
  assert.deepEqual(items("gallery", "All"), ["A", "B", "C", "D", "E"]);
  assert.deepEqual(items("home", "All"), ["A", "B", "C", "D"]);
  assert.deepEqual(items("nails", "All"), ["B", "D"]);
});
