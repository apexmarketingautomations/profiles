import { artwork, inlay } from "./surfaceArt";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { paint, pigments, paletteFor, designFor } from "./looks";
import { asset } from "./assets";
import { lengthOf, shapeOf, styleAt, normalizeLook } from "./manicure";

import { beds, crops, clamp, sq, skinPhoto, surface } from "./geometry.js";
let imageReady;
function loadMacro() {
  if (!imageReady)
    imageReady = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const buffer = document.createElement("canvas");
        buffer.width = img.naturalWidth;
        buffer.height = img.naturalHeight;
        const context = buffer.getContext("2d", { willReadFrequently: true });
        context.drawImage(img, 0, 0);
        resolve(context.getImageData(0, 0, buffer.width, buffer.height));
      };
      img.onerror = () => {
        imageReady = null;
        reject(new Error("Manicure image unavailable"));
      };
      img.src = asset("natural.webp");
    });
  return imageReady;
}

function render(
  canvas,
  photo,
  skin,
  model,
  finish,
  look,
  cropLength = look.length,
) {
  const ctx = canvas.getContext("2d");
  const pixels = new Uint8ClampedArray(skin);
  for (let i = 0; i < model.shadow.length; i++) {
    if (!model.shadow[i]) continue;
    const amount = 1 - model.shadow[i] / 255;
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] *= amount;
  }
  model.nails.forEach((points, i) => {
    const style = styleAt(look, i);
    const { color, design, accent } = style;
    const overlay = artwork(
      style,
      paletteFor(color).tones[1],
      i,
      lengthOf(look).ratio,
      look.shape,
    );
    const palette = pigments(paletteFor(color), 1, accent);
    for (let k = 0; k < points.length; k += 9) {
      const offset = points[k],
        u = points[k + 1],
        v = points[k + 2],
        coverage = points[k + 3];
      let diffuse = points[k + 4],
        light = points[k + 5];
      const noise = points[k + 6],
        sparkle = points[k + 7],
        roll = points[k + 8];
      const paintColor = inlay(overlay, paint(design, palette, u, v, i), u, v);
      const ink = paintColor[3] || 0;
      light *= 1 - ink * 0.72;
      const plain = design === "french" && v < 0.81 - 0.26 * u * u;
      if (finish === "glitter" && !plain && ink < 0.35) {
        diffuse *= 0.61 + 0.53 * noise;
        light += sparkle * diffuse * 1.28;
      } else if (finish === "chrome" && !plain && ink < 0.35) {
        const arc = roll * 0.82 + 0.17 * u + 0.06 * Math.sin(v * 5 + 0.55 * i);
        const band = Math.exp(-sq(arc + 0.49) / 0.013),
          bounce = Math.exp(-sq(arc - 0.37) / 0.046);
        diffuse *=
          0.65 + 0.19 * Math.cos(arc * 6 - 0.15) + 0.82 * band + 0.56 * bounce;
        light +=
          diffuse *
          (0.27 * band +
            0.09 * bounce +
            0.1 * Math.exp(-sq(arc - 0.73) / 0.004));
      } else if (finish === "matte") {
        light =
          0.025 + 0.075 * Math.exp(-sq((roll - 0.32) / 0.48)) + 0.032 * noise;
        diffuse *= 0.97 + 0.053 * noise;
      }
      for (let c = 0; c < 3; c++) {
        const shaded = paintColor[c] * diffuse;
        const channel = shaded + (255 - shaded) * clamp(light);
        pixels[offset + c] += coverage * (channel - pixels[offset + c]);
      }
    }
  });
  const [left, top, w, h] = crops[cropLength];
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.putImageData(
    new ImageData(pixels, photo.width, photo.height),
    -left,
    -top,
  );
}

// Keep first-load geometry off the input thread. If the worker is unavailable,
// the same deterministic engine runs locally. Never commit a stale selection.
function prepare(photo, look, tone, done) {
  if (window.profilesFinishImages || typeof Worker === "undefined") {
    done();
    return;
  }
  let worker, timer;
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
  }
  function finish(result) {
    stop();
    done(result);
  }
  try {
    worker = new Worker(new URL("./prepare.worker.js", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (e) => finish(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      finish();
    };
    timer = setTimeout(() => finish(), 5500);
    worker.postMessage({ photo, look, tone });
  } catch {
    finish();
  }
  return stop;
}

// Render a preset without changing the designer or copying its current canvas.
export async function renderManicure(preset, tone) {
  const look = normalizeLook(preset);
  const photo = await loadMacro();
  const prepared = await new Promise((resolve) =>
    prepare(photo, look, tone, resolve),
  );
  const canvas = document.createElement("canvas");
  render(
    canvas,
    photo,
    prepared?.skin ?? skinPhoto(photo, tone),
    prepared?.model ?? surface(photo, look),
    preset.finish,
    look,
  );
  return canvas;
}

export default function Photo({
  look,
  finish,
  tone,
  onFinger,
  compare,
  comparisonLook,
}) {
  const shine = useRef(null);
  const before = useRef(null),
    previous = useRef(null);
  const canvas = useRef(null),
    skin = useRef(null),
    model = useRef(null);
  const [photo, setPhoto] = useState(null);
  useEffect(() => {
    let active = true,
      cancel;
    loadMacro()
      .then((result) => {
        if (!active) return;
        cancel = prepare(result, look, tone, (prepared) => {
          if (!active) return;
          if (prepared) {
            model.current = { id: look.shape + look.length, ...prepared.model };
            skin.current = { tone, pixels: prepared.skin };
          }
          setPhoto(result);
        });
      })
      .catch(() => {
        if (active) setPhoto(false);
      });
    return () => {
      active = false;
      cancel?.();
    };
  }, []);
  useLayoutEffect(() => {
    if (!photo) return;
    if (!skin.current || skin.current.tone !== tone)
      skin.current = { tone, pixels: skinPhoto(photo, tone) };
    const id = look.shape + look.length;
    if (!model.current || model.current.id !== id)
      model.current = { id, ...surface(photo, look) };
    // Fade the old coat independently so exports always use the finished pixels.
    const layer = previous.current,
      target = canvas.current;
    layer.getAnimations?.().forEach((a) => a.cancel());
    const fade =
      target.dataset.ready &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (fade) {
      layer.width = target.width;
      layer.height = target.height;
      layer.getContext("2d").drawImage(target, 0, 0);
    }
    render(
      canvas.current,
      photo,
      skin.current.pixels,
      model.current,
      finish,
      look,
    );
    // Use the renderer's exact coverage to keep highlights off the skin.
    const glint = shine.current;
    glint.getAnimations?.().forEach((animation) => animation.cancel());
    if (fade && finish !== "matte") {
      const [left, top, w, h] = crops[look.length];
      if (glint.width !== w || glint.height !== h) {
        glint.width = w;
        glint.height = h;
      }
      const context = glint.getContext("2d");
      const mask = context.createImageData(w, h);
      for (const nail of model.current.nails) {
        for (let k = 0; k < nail.length; k += 9) {
          const pixel = nail[k] / 4;
          const x = (pixel % photo.width) - left,
            y = Math.floor(pixel / photo.width) - top;
          if (x < 0 || x >= w || y < 0 || y >= h) continue;
          const offset = (x + y * w) * 4;
          const strength =
            finish === "chrome"
              ? 94
              : finish === "glitter"
                ? 36 + 165 * nail[k + 7]
                : 45;
          mask.data[offset] =
            mask.data[offset + 1] =
            mask.data[offset + 2] =
              255;
          mask.data[offset + 3] = strength * nail[k + 3];
        }
      }
      context.putImageData(mask, 0, 0);
      glint.animate?.(
        [
          { maskPosition: "100% 0", opacity: 0 },
          { opacity: 1, offset: 0.22 },
          { opacity: 1, offset: 0.78 },
          { maskPosition: "0% 0", opacity: 0 },
        ],
        { duration: 432, easing: "ease-out" },
      );
    }
    target.dataset.ready = "true";
    if (fade)
      layer.animate?.([{ opacity: 1 }, { opacity: 0 }], {
        duration: 168,
        easing: "ease-out",
      });
  }, [photo, tone, finish, look]);
  useLayoutEffect(() => {
    if (!photo || !compare) return;
    const surfaceCanvas = before.current;
    if (comparisonLook) {
      render(
        surfaceCanvas,
        photo,
        skin.current.pixels,
        surface(photo, comparisonLook),
        compare,
        comparisonLook,
        look.length,
      );
    } else {
      const [left, top, w, h] = crops[look.length];
      surfaceCanvas.width = w;
      surfaceCanvas.height = h;
      surfaceCanvas
        .getContext("2d")
        .putImageData(
          new ImageData(
            new Uint8ClampedArray(skin.current.pixels),
            photo.width,
            photo.height,
          ),
          -left,
          -top,
        );
    }
  }, [photo, compare, comparisonLook, tone, look.length]);
  function pick(e) {
    const rect = canvas.current.getBoundingClientRect();
    const [left, top, w, h] = crops[look.length];
    const scale = Math.max(rect.width / w, rect.height / h);
    const x =
      left + (e.clientX - rect.left + (w * scale - rect.width) * 0.53) / scale;
    const y =
      top + (e.clientY - rect.top + (h * scale - rect.height) * 0.66) / scale;
    const index = beds.findIndex(([cx, cy, dx, bed, radius]) => {
      const dy = Math.sqrt(1 - dx * dx),
        s = (x - cx) * dx + (y - cy) * dy;
      return (
        Math.abs((x - cx) * dy - (y - cy) * dx) < radius + 8 &&
        s >= -bed &&
        s < radius * 2 * lengthOf(look).ratio - bed
      );
    });
    if (index >= 0) onFinger(index);
  }
  return (
    <div className="close-up" data-failed={photo === false || undefined}>
      {photo === null && (
        <span role="status" className="view-status">
          Loading manicure…
        </span>
      )}
      {photo === false && (
        <span role="status" className="view-status">
          The preview could not load. Refresh to try again.
        </span>
      )}
      <canvas
        ref={canvas}
        onClick={pick}
        aria-hidden={!photo}
        aria-label={
          lengthOf(look).name +
          " " +
          shapeOf(look).name +
          " · " +
          beds
            .map((_, i) => {
              const s = styleAt(look, i);
              return [
                paletteFor(s.color).name,
                designFor(s.design).name,
                s.letter?.text,
              ]
                .filter(Boolean)
                .join(" ");
            })
            .join(", ")
        }
        role="img"
      />
      <canvas aria-hidden="true" className="old-coat" ref={previous} />
      <canvas aria-hidden="true" className="coat-shine" ref={shine} />
      {compare && (
        <canvas aria-hidden="true" className="before-coat" ref={before} />
      )}
    </div>
  );
}
