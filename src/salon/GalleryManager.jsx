import React, { useState, useEffect, useRef } from "react";
import { UploadSimple, ArrowUpRight, Play } from "@phosphor-icons/react";
import {
  categories,
  imageTypes,
  videoTypes,
  mediaKind,
  photoLimit,
  videoLimit,
} from "./galleryMedia";
import { railwayOrigin } from "./host";
import "./galleryManager.css";

const endpoint = "/api/office/gallery";
async function api(body) {
  const form = body instanceof FormData;
  const response = await fetch(endpoint, {
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    ...(body
      ? {
          method: "POST",
          headers: form ? {} : { "Content-Type": "application/json" },
          body: form ? body : JSON.stringify(body),
        }
      : {}),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw Error(
      result?.error ||
        "Couldn’t reach the gallery. Check your sign-in and try again.",
    );
  return result;
}

function scaledFrame(element, edge, type = "image/jpeg") {
  const w = element.videoWidth || element.naturalWidth;
  const h = element.videoHeight || element.naturalHeight;
  if (!w || !h) throw Error("Wait for the preview to load.");
  const scale = Math.min(1, edge / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#100d10";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(element, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(Error("Couldn’t prepare the preview.")),
      type,
      edge > 640 ? 0.91 : 0.82,
    ),
  );
}

function Caption({ item, disabled }) {
  return (
    <div className="gallery-caption">
      <label>
        Caption
        <input
          name="title"
          disabled={disabled}
          required
          maxLength={100}
          placeholder="Describe the look"
          defaultValue={item?.title || ""}
        />
      </label>
      <label>
        Category
        <select
          disabled={disabled}
          name="category"
          defaultValue={item?.category || "Nails"}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

export default function GalleryManager() {
  const [items, setItems] = useState(null);
  const [file, select] = useState(null);
  const [url, setUrl] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, say] = useState("");
  const [error, warn] = useState("");
  const [editing, edit] = useState("");
  const preview = useRef(null);
  const picker = useRef(null);
  const isVideo = mediaKind(file?.type) === "video";
  async function refresh() {
    try {
      setItems((await api()).items);
    } catch {
      warn("Couldn’t load uploads. Check your sign-in and refresh.");
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  function choose(next) {
    if (busy || !next) return;
    warn("");
    say("");
    setReady(false);
    select(null);
    setUrl("");
    if (!mediaKind(next.type))
      return warn("Choose a JPG, PNG, WebP, MP4, WebM or MOV file.");
    if (
      !next.size ||
      next.size > (mediaKind(next.type) === "photo" ? photoLimit : videoLimit)
    )
      return warn("Use a photo up to 12 MB or a video up to 32 MB.");
    select(next);
  }
  async function publish(e) {
    e.preventDefault();
    if (!file || !ready || busy) return;
    const form = e.currentTarget;
    const payload = new FormData(form);
    setBusy(true);
    say("");
    warn("");
    try {
      if (isVideo) preview.current.pause();
      const cover = await scaledFrame(preview.current, 640);
      payload.set("cover", cover, "cover.jpg");
      const source = isVideo
        ? file
        : await scaledFrame(preview.current, 2200, "image/webp");
      payload.set("media", source, isVideo ? "video" : "photo.webp");
      await api(payload);
      form.reset();
      select(null);
      setReady(false);
      say("Published to the salon gallery.");
      await refresh();
    } catch (e) {
      warn(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function save(item, changes) {
    if (busy) return;
    setBusy(true);
    say("");
    warn("");
    try {
      await api({
        id: item.id,
        version: item.version,
        category: item.category,
        title: item.title,
        published: !!item.published,
        ...changes,
      });
      edit("");
      say("Gallery updated.");
      await refresh();
    } catch (e) {
      warn(e.message);
    } finally {
      setBusy(false);
    }
  }
  const badPreview = () => {
    setReady(false);
    warn(
      "This browser can’t preview that file. Try a JPG or an MP4 with H.264 video.",
    );
  };
  return (
    <section className="media-manager">
      <div className="office-bar">
        <h2>
          Salon <em>gallery.</em>
        </h2>
        <a href={railwayOrigin + "/gallery/"} target="_blank" rel="noreferrer">
          View public gallery <ArrowUpRight />
        </a>
      </div>
      <form onSubmit={publish}>
        <div className="media-compose">
          <div
            className="media-select"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              choose(e.dataTransfer.files?.[0]);
            }}
          >
            <input
              type="file"
              hidden
              ref={picker}
              aria-label="Choose a photo or video"
              accept={[...imageTypes, ...videoTypes].join(",")}
              onChange={(e) => {
                choose(e.target.files[0]);
                e.target.value = "";
              }}
            />
            {url && file ? (
              isVideo ? (
                <video
                  key={url}
                  ref={preview}
                  src={url}
                  controls
                  playsInline
                  muted
                  preload="auto"
                  onLoadedData={() => setReady(true)}
                  onError={badPreview}
                />
              ) : (
                <img
                  key={url}
                  ref={preview}
                  src={url}
                  alt="Selected photo preview"
                  onLoad={() => setReady(true)}
                  onError={badPreview}
                />
              )
            ) : (
              <UploadSimple size={38} aria-hidden="true" />
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => picker.current.click()}
            >
              {file ? "Choose another file" : "Choose photo or video"}
            </button>
            <small>
              {file
                ? isVideo
                  ? "Pause on the frame you want as the video cover."
                  : "Photo preview"
                : "Drop one file here or choose from your device"}
            </small>
          </div>
          <div>
            <h3>Upload a photo or video</h3>
            <small>
              JPG, PNG or WebP up to 12 MB. MP4, WebM or MOV up to 32 MB. MP4
              works on most phones.
            </small>
            <Caption disabled={busy} />
            <label className="media-consent">
              <input
                key={url}
                name="permission"
                value="yes"
                type="checkbox"
                required
                disabled={busy}
              />
              I have permission to publish this photo or video on the salon
              website.
            </label>
            <button className="pink" disabled={!ready || busy || !file}>
              {busy ? "Saving…" : "Publish to gallery"}
            </button>
          </div>
        </div>
      </form>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="office-bar">
        <h3>Uploaded media {items && "· " + items.length}</h3>
        <button
          type="button"
          onClick={() => {
            warn("");
            refresh();
          }}
          disabled={busy}
        >
          Refresh
        </button>
      </div>
      {items?.length === 0 && (
        <p>
          New posts will appear here. The original salon collection stays in the
          public gallery.
        </p>
      )}
      {items?.map((item) => (
        <article key={item.id} className="media-post">
          <img
            src={endpoint + "?preview=" + item.id}
            alt={item.title}
            loading="lazy"
          />
          <div>
            <small>
              {mediaKind(item.mime) === "video" && <Play weight="fill" />}{" "}
              {item.published ? "Published" : "Hidden"} · {item.category}
            </small>
            {editing === item.id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save(item, Object.fromEntries(new FormData(e.currentTarget)));
                }}
              >
                <Caption item={item} disabled={busy} />
                <div className="office-actions">
                  <button disabled={busy} className="pink">
                    Save changes
                  </button>
                  <button type="button" onClick={() => edit("")}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <strong>{item.title}</strong>
                <div className="office-actions">
                  <button
                    disabled={busy}
                    type="button"
                    onClick={() => edit(item.id)}
                  >
                    Edit
                  </button>
                  <button
                    disabled={busy}
                    type="button"
                    onClick={() => save(item, { published: !item.published })}
                  >
                    {item.published ? "Hide from gallery" : "Publish again"}
                  </button>
                </div>
              </>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
