import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../worker/index.js";
import { fixture } from "./office-fixture.mjs";
import { sitesOrigin, railwayOrigin } from "../src/salon/host.js";
import { galleryItems } from "../src/salon/collection.js";
import { contact } from "../src/salon/data.js";
import { planQuestion } from "../src/salon/zaya.js";

const signed = {
  "oai-authenticated-user-id": "reviewer",
  "oai-authenticated-user-email": "staff@example.test",
};
const photo = readFileSync("public/salon/hair-sm.webp");
const video = readFileSync("public/salon/fuchsia-wave.mp4");
const staffPath = "/api/office/gallery";
const feedPath = "/api/gallery";
function scenario() {
  const env = fixture();
  env.sql.exec(readFileSync("drizzle/0011_gallery.sql", "utf8"));
  const files = new Map();
  env.BUCKET = {
    async put(key, blob) {
      files.set(key, new Uint8Array(await blob.arrayBuffer()));
    },
    async head(key) {
      return { size: files.get(key)?.length };
    },
    async get(key, { range }) {
      const bytes = files.get(key);
      if (!bytes) return null;
      const body = range
        ? bytes.slice(range.offset, range.offset + range.length)
        : bytes;
      return { body, size: bytes.length };
    },
    async delete(keys) {
      keys.forEach((key) => files.delete(key));
    },
  };
  const get = (path, headers = {}, method = "GET") =>
    worker.fetch(
      new Request(sitesOrigin + path, {
        method,
        headers: { origin: railwayOrigin, ...headers },
      }),
      env,
    );
  const read = async () => (await (await get(feedPath)).json()).items;
  const send = async (data, headers = signed, origin = sitesOrigin) => {
    const form = data instanceof FormData;
    let req = new Request(sitesOrigin + staffPath, {
      method: "POST",
      headers: {
        origin,
        ...headers,
        ...(!form ? { "content-type": "application/json" } : {}),
      },
      body: form ? data : JSON.stringify(data),
    });
    req.headers.set(
      "content-length",
      String((await req.clone().arrayBuffer()).byteLength),
    );
    return worker.fetch(req, env);
  };
  const form = (content = photo, type = "image/webp") => {
    const form = new FormData();
    form.set("media", new Blob([content], { type }), "private-original-name");
    form.set(
      "cover",
      new Blob([Uint8Array.from([255, 216, 255, 224, ...Array(20).fill(0)])], {
        type: "image/jpeg",
      }),
      "cover.jpg",
    );
    form.set("title", "Fuchsia");
    form.set("category", "Nails");
    form.set("permission", "yes");
    return form;
  };
  return { form, files, env, send, get, read };
}

test("Only authorized staff can upload, with permission and a matching file signature", async () => {
  const { form, get, send, files } = scenario();
  assert.equal((await get(staffPath)).status, 401);
  assert.equal((await send(form(), {})).status, 401);
  assert.equal(
    (
      await send(form(), {
        ...signed,
        "oai-authenticated-user-email": "outsider@example.test",
      })
    ).status,
    403,
  );
  assert.equal((await send(form(), signed, railwayOrigin)).status, 403);
  assert.equal((await get(feedPath, {}, "POST")).status, 405);
  const noConsent = form();
  noConsent.delete("permission");
  assert.equal((await send(noConsent)).status, 400);
  assert.equal(
    (await send(form("<svg>wrong type</svg>", "image/jpeg"))).status,
    400,
  );
  assert.equal((await send(form(photo, "video/mp4"))).status, 400);
  assert.equal(files.size, 0);
});
test("Photos can be published, edited, hidden and restored without exposing hidden files", async () => {
  const { form, send, get, read, files } = scenario();
  const result = await send(form());
  assert.equal(result.status, 201);
  const { id } = await result.json();
  assert.equal(files.size, 2);
  assert.deepEqual(await read(), [
    { id, category: "Nails", title: "Fuchsia", mime: "image/webp" },
  ]);
  const path = feedPath + "/" + id;
  const served = await get(path);
  assert.equal(
    served.headers.get("access-control-allow-origin"),
    railwayOrigin,
  );
  assert.equal(served.headers.get("content-type"), "image/webp");
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), photo);
  assert.equal(
    (await get(path + "/cover")).headers.get("content-type"),
    "image/jpeg",
  );
  const changes = {
    id,
    title: "Blush",
    category: "Skin",
    version: 1,
    published: false,
  };
  assert.equal((await send(changes)).status, 200);
  assert.equal((await send(changes)).status, 409);
  assert.equal((await get(path)).status, 404);
  assert.equal((await get(path + "/cover")).status, 404);
  assert.deepEqual(await read(), []);
  const preview = await get(staffPath + "?preview=" + id, signed);
  assert.equal(preview.status, 200);
  assert.match(preview.headers.get("cache-control"), /no-store/);
  assert.equal(
    (await send({ ...changes, version: 2, published: true })).status,
    200,
  );
  assert.equal((await read())[0].title, "Blush");
});
test("Video previews and byte ranges support seeking and enforce visibility", async () => {
  const { form, send, get } = scenario();
  const response = await send(form(video, "video/mp4"));
  assert.equal(response.status, 201);
  const { id } = await response.json();
  const path = feedPath + "/" + id;
  const head = await get(path, {}, "HEAD");
  assert.equal(Number(head.headers.get("content-length")), video.length);
  assert.equal(head.headers.get("content-type"), "video/mp4");
  for (const [range, start, end] of [
    ["bytes=31-89", 31, 89],
    ["bytes=-2", video.length - 2, video.length - 1],
    ["bytes=" + (video.length - 1) + "-", video.length - 1, video.length - 1],
  ]) {
    const response = await get(path, { range });
    assert.equal(response.status, 206);
    assert.equal(
      response.headers.get("content-range"),
      "bytes " + start + "-" + end + "/" + video.length,
    );
    assert.deepEqual(
      Buffer.from(await response.arrayBuffer()),
      video.subarray(start, end + 1),
    );
  }
  assert.equal((await get(path, { range: "bytes=7-2" })).status, 416);
  assert.deepEqual(
    galleryItems(
      [
        ["photo", "Nails"],
        [id, "Nails", "Fuchsia", null, "video/mp4"],
      ],
      "gallery",
      "Videos",
      [],
    ).map((i) => i[0]),
    [id],
  );
});
test("Failed uploads leave no gallery listing or media files", async () => {
  const { env, form, send, read, files } = scenario();
  const put = env.BUCKET.put;
  env.BUCKET.put = async (k, v) => {
    if (k.endsWith("/cover")) throw Error("upload interrupted");
    return put(k, v);
  };
  assert.equal((await send(form())).status, 503);
  assert.equal(files.size, 0);
  assert.deepEqual(await read(), []);
});
test("Zaya, the gallery and contact page share both supplied social destinations", () => {
  const page = readFileSync("dist/client/gallery/index.html", "utf8");
  const visit = readFileSync("dist/client/contact/index.html", "utf8");
  assert.ok(page.includes('href="/back-office/?gallery=1"'));
  for (const channel of ["facebook", "instagram"]) {
    const url = contact[channel];
    assert.ok(planQuestion(channel).links.some((link) => link[1] === url));
    for (const doc of [page, visit])
      assert.ok(doc.split('href="' + url + '"').length >= 3);
  }
});
