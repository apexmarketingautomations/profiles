// The texture follows the hand's existing perspective, from cuticle to tip.
function gradient(ctx, colors) {
  const value = ctx.createLinearGradient(0, 0, 185, 56);
  colors.forEach((color, i) =>
    value.addColorStop(i / (colors.length - 1), color),
  );
  return value;
}
function gem(c, x, y, r) {
  const g = c.createRadialGradient(x - r * 0.36, y - r * 0.35, 0.1, x, y, r);
  ["white", "#fcf6ec", "#aea5a6", "#534249", "#ffe8d5"].forEach((v, i) =>
    g.addColorStop(i / 4, v),
  );
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function motif(id, name, paint) {
  return {
    id,
    name,
    draw(c, { accent, index }) {
      const mirror = index % 2 === 1;
      if (mirror) {
        c.translate(200, 0);
        c.scale(-1, 1);
      }
      const chrome = gradient(c, [
        "#817481",
        "#fff",
        "#e3e5ef",
        "#827484",
        "#fff",
        "#b6a8ac",
        "#fff",
      ]);
      function line(d, w, stroke = chrome, fill = false) {
        const p = new Path2D(d);
        if (fill) {
          c.fillStyle = fill;
          c.fill(p);
        }
        if (w) {
          c.lineWidth = w;
          c.strokeStyle = stroke;
          c.stroke(p);
        }
      }
      paint(c, accent || "#d60060", line, chrome, index);
    },
  };
}
export const studio = [
  motif("silk", "Fuchsia wave", (c, p, line, s, i) => {
    const rise = (i % 3) * 17;
    const edge =
      "M-10 " + (357 - rise) + " C20 " + (199 - rise) + " 184 267 210 35";
    line(edge + " L235 430 H-20 Z", 0, null, p);
    line(edge, 13, "#41203988");
    line(edge, 10);
    line(edge, 1.7, "#fff");
    line("M-8 280 Q6 230 86 196 T203 42", 2.6, s);
  }),
  motif("corsage", "Corset", (c, p, line) => {
    line("M-1 45 Q146 225 -1 388 M201 45 Q54 225 201 388", 6, p);
    for (let i = 0; i < 4; i++) {
      const y = 139 + i * 38,
        x = 58 + 12 * Math.sin(i);
      line(
        "M" +
          x +
          " " +
          y +
          " l" +
          (200 - 2 * x) +
          " 38 M" +
          (200 - x) +
          " " +
          y +
          " l-" +
          (200 - 2 * x) +
          " 38",
        4,
        "#fff3eb",
      );
      gem(c, x, y, 6);
      gem(c, 200 - x, y, 6);
    }
  }),
  motif("tide", "Double dip", (c, p, line) => {
    line("M-12 135 Q88 293 214 236 V440 H-12Z", 0, null, p);
    line("M-8 132 Q90 334 214 172", 10);
    line("M-10 143 Q90 366 218 180", 3, "white");
    line("M-10 185 Q96 378 216 225", 15, undefined, "#fff5e9");
  }),
  motif("solstice", "Sunburst", (c, p, line, s) => {
    c.translate(100, 200);
    for (let i = 0; i < 24; i++) {
      c.rotate(Math.PI / 12);
      line("M-3 38 L0 " + (i % 2 ? 65 : 94) + " L3 38Z", 1, s, i % 2 ? p : s);
    }
    c.beginPath();
    c.arc(0, 0, 33, 0, 2 * Math.PI);
    c.fillStyle = p;
    c.fill();
    c.strokeStyle = s;
    c.lineWidth = 4;
    c.stroke();
    gem(c, 0, 0, 16);
  }),
  motif("rosette", "Rosette", (c, p, line, s) => {
    c.translate(100, 180);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      line("M0 0 Q-28 -47 -18 -63 Q0 -93 18 -63 Q28 -47 0 0Z", 3, s, p);
    }
    gem(c, 0, 0, 16);
    gem(c, 0, 105, 7);
    gem(c, 0, 130, 4);
  }),
  motif("laceveil", "Veil", (c, p, line, s) => {
    for (let y = -50; y <= 495; y += 60) {
      line("M0 " + y + " l200 200 M200 " + y + " l-200 200", 2.5, p);
      if (y > 50 && y < 320) {
        gem(c, 100, y - 20, 8);
        gem(c, 40, y + 40, 5);
        gem(c, 160, y + 40, 5);
      }
    }
  }),
  motif("rush", "Ribbons", (c, p, line) => {
    line("M144 -14 C-95 212 280 183 0 408", 32, p);
    line("M172 -14 C-65 185 303 183 35 425", 6);
    line("M-12 72 C298 181 -70 256 130 377", 14, "#fff1e8");
    line("M-12 48 C316 181 -36 246 146 354", 6);
  }),
  motif("northstar", "Polaris", (c, p, line, s) => {
    c.translate(98, 190);
    line("M0 -113 Q7 -4 73 0 Q8 6 0 113 Q-9 6 -73 0 Q-8 -6 0 -113Z", 5, s, p);
    gem(c, 0, 0, 10);
    gem(c, -42, -77, 8);
    gem(c, 34, -52, 5);
    gem(c, 42, 60, 9);
    gem(c, -28, 83, 5);
  }),
];
