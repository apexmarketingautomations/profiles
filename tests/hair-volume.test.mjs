import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cuts, motionWeight } from "../src/salon/hair.js";

test("Face remains fixed even when blurred hair coverage is maximal", () => {
  assert.equal(motionWeight(255, 0), 0);
  assert.equal(motionWeight(0, 42), 0);
  assert.equal(motionWeight(255, 42), 255);
  for (let distance = 1; distance <= 42; distance++) {
    const weight = motionWeight(255, distance);
    assert.ok(weight > motionWeight(255, distance - 1));
    // Even with volume, curl and part at their limits, never sample skin.
    assert.ok((weight / 255) * (13.5 + 8 + 16) < distance);
  }
});

test("Every hairstyle ships a full-size face protection map", async () => {
  for (let model = 0; model < 3; model++) {
    for (const cut of cuts.keys()) {
      const png = await readFile(
        `dist/client/studio/editorial/${model}-${cut}-clearance.png`,
      );
      assert.equal(png.readUInt32BE(16), 412);
      assert.equal(png.readUInt32BE(20), 412);
    }
  }
});
