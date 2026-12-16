// Hand-painted decorations share a 200 × 400 nail space. Keep the enamel
// visible through the negative space, including the holes in the goldwork.
const ink = "#48223d";
const cream = "#fff8e6";
const bronze = "#713919";
const metal = [
  "#a95b24",
  "#ffe59c",
  "#fffde4",
  "#d98c39",
  "#9c5023",
  "#ffda70",
  "#fff6bd",
];
const white = "#fff";

function mix(color, target, fraction) {
  const hex = color.length === 4 ? color.replace(/[0-9a-f]/gi, "$&$&") : color;
  return (
    "rgb(" +
    [1, 3, 5]
      .map((i) => {
        const ch = parseInt(hex.slice(i, i + 2), 16);
        return Math.round(ch + (target - ch) * fraction);
      })
      .join(",") +
    ")"
  );
}

function decorate(paint) {
  return (ctx, { base, accent, index = 2 }) => {
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.translate(100, 176 + [6, -5, 0, 3, -4][index]);
    ctx.rotate([-0.096, 0.066, 0, -0.048, 0.105][index]);
    ctx.translate(-100, -176);
    function gradient(g, stops) {
      stops.forEach((color, i) =>
        g.addColorStop(i / (stops.length - 1), color),
      );
      return g;
    }
    function linear(x, y, a, b, colors = metal) {
      return gradient(ctx.createLinearGradient(x, y, a, b), colors);
    }
    function path(d, fill, stroke, width = 2) {
      const p = typeof d === "string" ? new Path2D(d) : d;
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(p);
      }
      return p;
    }
    function dot(x, y, r, fill, stroke, width) {
      const p = new Path2D();
      p.arc(x, y, r, 0, Math.PI * 2);
      return path(p, fill, stroke, width);
    }
    function pearl(x, y, r, color = "#ffecd4") {
      dot(x + 1, y + 1.75, r + 0.8, "#26102e55");
      const lustre = gradient(
        ctx.createRadialGradient(x - 0.31 * r, y - 0.38 * r, 0.04 * r, x, y, r),
        [
          white,
          mix(color, 255, 0.57),
          color,
          mix(color, 25, 0.39),
          mix(color, 255, 0.25),
        ],
      );
      dot(x, y, r, lustre, bronze, 0.8);
      dot(x - 0.28 * r, y - 0.4 * r, 0.17 * r, white);
    }
    function star(x, y, r, color = cream) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r / 10, r / 10);
      path(
        "M0 -14 Q1 -2 10 0 Q1 2 0 14 Q-1 2 -10 0 Q-1 -2 0 -14Z",
        color,
        "#63351988",
        1.2,
      );
      dot(0, 0, 1.9, white);
      ctx.restore();
    }
    const gold = linear(51, 123, 149, 224);
    const hue = (color) => accent || color;
    paint({
      ctx,
      base,
      hue,
      index,
      linear,
      path,
      dot,
      pearl,
      star,
      gold,
      gradient,
    });
    ctx.restore();
  };
}

const bow = decorate(({ ctx, hue, path, linear, pearl, star }) => {
  const silk = hue("#f4538e"),
    hi = mix(silk, 255, 0.64),
    low = mix(silk, 0, 0.44);
  for (const sign of [1, -1]) {
    ctx.save();
    ctx.translate(100, 165);
    ctx.scale(sign, 1);
    if (sign < 0) ctx.rotate(0.065);
    path(
      "M-2 0 C28 8 11 62 47 80 L31 82 L24 99 C-1 75 20 29 -7 13Z",
      linear(5, 27, 37, 15, [low, silk, hi, silk, low]),
      ink,
      2,
    );
    path("M7 25 C18 53 9 67 30 86 Q20 74 19 54Z", "#fff6");
    path(
      "M-3 -6 C30 -43 63 -67 64 -29 C66 -1 64 26 45 23 C22 20 12 4 -3 6Z",
      linear(23, -36, 42, 21, [low, silk, hi, "#ffeef4", silk, low]),
      ink,
      2.5,
    );
    path(
      "M4 0 Q52 -24 60 8 Q51 33 4 0Z",
      linear(47, -10, 45, 24, [ink, low, silk, hi]),
      low,
      1.3,
    );
    path("M10 -5 Q40 -18 52 -7 Q41 -17 10 -10Z", low);
    path("M17 -20 Q51 -54 57 -38 Q47 -48 17 -20Z", white);
    ctx.restore();
  }
  pearl(100, 165, 14);
  star(57, 211, 8);
  star(122, 98, 6);
  star(147, 218, 4);
});

const eclipse = decorate(
  ({ ctx, hue, path, dot, gold, linear, pearl, star }) => {
    const shade = hue("#493193");
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.translate(100, 176);
      ctx.rotate((i * Math.PI) / 8);
      const reach = i % 4 === 0 ? 76 : i % 2 ? 57 : 65;
      path(
        "M-4 -47 L0 -" + reach + " L4 -47Z",
        linear(-4, -55, 4, -55),
        bronze,
        1,
      );
      ctx.restore();
    }
    dot(100, 178, 47, "#17082977");
    dot(
      100,
      176,
      46,
      linear(70, 140, 128, 208, [
        mix(shade, 255, 0.38),
        shade,
        mix(shade, 0, 0.5),
      ]),
      gold,
      4,
    );
    path(
      "M106 132 C61 155 84 218 139 199 C96 258 14 157 106 132Z",
      gold,
      bronze,
      1.6,
    );
    path("M91 142 Q55 163 70 194 Q62 166 91 142Z", white);
    star(113, 167, 17);
    star(130, 187, 5);
    star(99, 190, 4);
    pearl(100, 88, 5.5);
    pearl(100, 264, 5.5);
  },
);

const eye = decorate(({ ctx, hue, path, dot, gold, linear, pearl, star }) => {
  const iris = hue("#03babe");
  for (let i = -3; i <= 3; i++) {
    ctx.save();
    ctx.translate(100, 181);
    ctx.rotate(i * 0.278);
    path("M-3 -35 Q1 -51 0 -63 Q5 -54 3 -35Z", gold, bronze, 1.4);
    pearl(0, -65, i % 2 ? 3 : 4.5);
    ctx.restore();
  }
  const lid = "M31 176 Q100 102 169 176 Q100 251 31 176Z";
  path(lid, cream, bronze, 11);
  path(lid, linear(94, 136, 94, 207, ["#d5b6cc", white, cream]), gold, 8);
  dot(
    100,
    176,
    31,
    linear(80, 148, 120, 202, [mix(iris, 0, 0.6), iris, mix(iris, 255, 0.65)]),
    ink,
    3,
  );
  for (let i = 0; i < 24; i++) {
    ctx.save();
    ctx.translate(100, 176);
    ctx.rotate((i * Math.PI) / 12);
    path("M-1 -27 L1 -17 L2 -26Z", i % 2 ? "#fff7" : "#1511427a");
    ctx.restore();
  }
  dot(100, 176, 16, "#11132e", cream, 1);
  dot(93, 168, 6, white);
  dot(105, 184, 2.5, white);
  path("M100 217L100 232", null, gold, 4);
  star(100, 241, 12);
  pearl(73, 223, 3.5);
  pearl(127, 223, 3.5);
});

const locket = decorate(
  ({ ctx, hue, path, dot, gold, linear, pearl, star }) => {
    const ruby = hue("#cd0b4d");
    const chain = "M38 64 Q69 124 100 136 Q131 124 162 64";
    path(chain, null, bronze, 4);
    path(chain, null, gold, 2.6);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        pearl(100 + sign * 62 * t, 136 - 48 * t * t - 24 * t, 4.1);
      }
    }
    dot(100, 146, 12, null, bronze, 7);
    dot(100, 146, 12, null, gold, 4.6);
    const heart =
      "M100 161 C69 120 6 168 57 215 L100 253 L143 215 C194 168 131 120 100 161Z";
    path(heart, "#501c29", bronze, 7);
    path(heart, gold, gold, 4);
    ctx.save();
    ctx.translate(100, 193);
    ctx.scale(0.81, 0.81);
    ctx.translate(-100, -193);
    path(
      heart,
      linear(69, 142, 129, 243, [
        mix(ruby, 255, 0.6),
        ruby,
        mix(ruby, 0, 0.51),
        ruby,
      ]),
      bronze,
      2.2,
    );
    path("M53 180 C57 149 80 148 91 164 Q71 153 53 180Z", "#fffe");
    path("M108 236 L145 196 Q137 218 108 236Z", "#ffe8b2aa");
    ctx.restore();
    for (const sign of [-1, 1]) {
      for (const [x, y] of [
        [24, 150],
        [43, 157],
        [53, 175],
        [51, 195],
        [38, 213],
        [20, 229],
      ]) {
        pearl(100 + sign * x, y, 3.25);
      }
    }
    dot(100, 190, 13, gold, bronze, 1.5);
    path("M96 192 A6 6 0 1 1 104 192 L108 209 L92 209Z", ink, gold, 2.2);
    star(136, 157, 8);
  },
);

const lightning = decorate(({ ctx, hue, path, linear, star, dot }) => {
  const flash = hue("#ffd024");
  const bolt = "M110 85 L160 85 L112 160 L154 160 L58 280 L85 192 L42 192Z";
  ctx.save();
  ctx.translate(5, 7);
  path(bolt, "#362058", "#25103e", 6);
  ctx.restore();
  path(
    bolt,
    linear(72, 157, 133, 184, [
      mix(flash, 255, 0.68),
      flash,
      mix(flash, 0, 0.23),
    ]),
    ink,
    7,
  );
  path(bolt, null, cream, 3.4);
  path("M114 92 L144 92 L103 155 L119 114 L71 164Z", "#ffffffe0");
  path("M112 160 L154 160 L92 222 L132 171 L105 171Z", "#fff9");
  path("M85 192 L94 185 L69 255Z", cream);
  star(56, 114, 14);
  star(134, 243, 12);
  dot(61, 92, 3, cream);
  dot(152, 229, 4, cream);
});

const pearls = decorate(
  ({ hue, path, linear, pearl, dot, gold, star }) => {
    const stone = hue("#198d76");
    const strands = "M28 87 Q100 189 172 103 M28 129 Q100 246 172 115";
    path(strands, null, bronze, 3.6);
    path(strands, null, gold, 2.5);
    for (let row = 0; row < 2; row++) {
      const drop = row ? 62 : 47;
      for (let i = -6; i <= 6; i++) {
        const t = i / 6;
        const x = 100 + t * 72;
        const y = (row ? 184 : 142) - drop * t * t + (row ? -7 : 8) * t;
        pearl(x, y, 6 + (1 - Math.abs(t)) * 2.5, row ? "#ffedda" : "#f6d6d6");
      }
    }
    dot(100, 198, 8, null, bronze, 6);
    dot(100, 198, 8, null, gold, 4);
    const pendant =
      "M100 200 C90 217 72 232 77 248 C84 273 116 273 123 248 C128 232 110 217 100 200Z";
    path(pendant, stone, bronze, 8);
    path(
      pendant,
      linear(77, 221, 117, 251, [
        mix(stone, 255, 0.65),
        stone,
        mix(stone, 0, 0.44),
        stone,
      ]),
      gold,
      6,
    );
    path("M100 213 L84 242 L101 232 L117 242 L100 255Z", "#fff7");
    path("M100 213 L101 232 L84 242Z", "#fff9");
    star(86, 233, 7);
    star(127, 86, 11);
    star(53, 205, 6);
    star(146, 192, 8);
  },
);

const quartz = decorate(({ ctx, hue, path, linear, star, pearl }) => {
  const gem = hue("#9671ff");
  function point(x, y, angle, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    path(
      "M0 -133 L29 -91 L24 -18 L0 0 L-24 -18 L-29 -91Z",
      linear(-28, -63, 31, -63, [
        mix(color, 255, 0.76),
        color,
        mix(color, 0, 0.4),
      ]),
      ink,
      3.4,
    );
    path("M0 -133 L-9 -78 L-29 -91Z", "#fff9");
    path("M0 -133 L-9 -78 L29 -91Z", mix(color, 255, 0.48));
    path("M-9 -78 L-6 -20 L-24 -18 L-29 -91Z", "#fffe");
    path("M-9 -78 L29 -91 L24 -18 L6 -42Z", "#fff4");
    path("M-24 -18 L-6 -20 L24 -18 L0 0Z", "#4b148566");
    path("M-29 -91 L-9 -78 L29 -91 M-9 -78 L-6 -20", null, white, 2.3);
    ctx.restore();
  }
  point(101, 225, -0.65, 0.69, "#49e5d5");
  point(100, 221, 0.53, 0.79, "#fe95bf");
  point(99, 244, 0.02, 1.16, gem);
  pearl(65, 227, 7);
  pearl(138, 213, 5);
  star(69, 151, 11);
  star(146, 95, 8);
  star(121, 254, 9);
});

const orbit = decorate(
  ({ ctx, hue, path, dot, linear, star, pearl, gradient }) => {
    const shade = hue("#8274ef");
    const ring = "M27 176 C27 153 173 153 173 176 C173 199 27 199 27 176Z";
    ctx.save();
    ctx.translate(100, 176);
    ctx.rotate(-0.46);
    ctx.translate(-100, -176);
    path(ring, null, bronze, 12);
    path(ring, null, linear(26, 161, 169, 190), 9);
    const planet = dot(
      100,
      176,
      45,
      gradient(ctx.createRadialGradient(82, 149, 1, 96, 173, 49), [
        cream,
        mix(shade, 255, 0.33),
        shade,
        mix(shade, 0, 0.5),
      ]),
      ink,
      3,
    );
    ctx.save();
    ctx.clip(planet);
    path(
      "M54 151 Q102 169 143 149 M58 166 Q109 184 149 164 M66 203 Q106 222 138 200",
      null,
      "#ffe3c082",
      6,
    );
    path(
      "M51 157 Q105 177 145 155 M49 173 Q112 193 149 172",
      null,
      "#fff9",
      2.6,
    );
    ctx.restore();
    const front = "M27 176 C27 199 173 199 173 176";
    path(front, null, bronze, 12);
    path(front, null, linear(26, 164, 162, 198), 9);
    path(front, null, "#fff9", 1.5);
    ctx.restore();
    star(67, 105, 12);
    star(121, 247, 11);
    star(92, 145, 8);
    pearl(139, 111, 5);
    pearl(61, 239, 4.5);
  },
);

export const charms = [
  { id: "satinBow", name: "Satin bow", draw: bow },
  { id: "eclipse", name: "Eclipse", draw: eclipse },
  { id: "evilEye", name: "Evil eye", draw: eye },
  { id: "locket", name: "Locket", draw: locket },
  { id: "lightning", name: "Lightning", draw: lightning },
  { id: "pearls", name: "Pearls", draw: pearls },
  { id: "quartz", name: "Quartz", draw: quartz },
  { id: "orbit", name: "Orbit", draw: orbit },
];
