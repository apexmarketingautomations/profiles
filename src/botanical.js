// All paths use a 200 × 400 nail. The editor supplies the polish under this layer.
const cream = "#fff5da",
  gilt = "#ffc363",
  pine = "#123737",
  dark = "#371632";
const rgb = (hex) =>
  (hex.length === 4
    ? hex
        .slice(1)
        .split("")
        .map((c) => c + c)
    : hex.slice(1).match(/../g)
  ).map((n) => parseInt(n, 16));
function tint(a, b, t) {
  const u = rgb(a),
    v = rgb(b);
  return (
    "#" +
    u
      .map((c, i) =>
        Math.round(c + (v[i] - c) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function botanical(id, name, paint) {
  return {
    id,
    name,
    draw(ctx, { base, accent, index = 1 }) {
      const [r, g, b] = rgb(base);
      const edge = r * 0.3 + g * 0.6 + b * 0.1 > 160 ? dark : cream;
      function at(x, y, s, angle, fn) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(s, s);
        fn();
        ctx.restore();
      }
      function finish(fill, stroke, width, path) {
        if (fill) {
          ctx.fillStyle = fill;
          path ? ctx.fill(path) : ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          path ? ctx.stroke(path) : ctx.stroke();
        }
      }
      const shape = (d, c, l, w = 1.4) => finish(c, l, w, new Path2D(d));
      const line = (d, c, w = 2) => shape(d, null, c, w);
      function oval(x, y, rx, ry, c, l, w = 1) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
        finish(c, l, w);
      }
      const dot = (x, y, r, c = cream) => oval(x, y, r, r, c);
      function grad(x1, y1, x2, y2, ...colors) {
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        colors.forEach((c, i) =>
          gradient.addColorStop(i / (colors.length - 1), c),
        );
        return gradient;
      }
      function leaf(x, y, s, a, c = "#53aa82") {
        at(x, y, s, a, () => {
          shape(
            "M0 0Q-33-28 0-72Q30-24 0 0",
            grad(-15, 0, 16, 0, pine, c, pine),
            pine,
            1.8,
          );
          line(
            "M0 0Q-5-39 0-68 M-1-21L10-37 M-2-29L-12-46 M-2-42L6-54",
            "#f7eabc",
            1.4,
          );
        });
      }
      function sprinkles() {
        for (const [x, y, s] of [
          [48, 99, 1],
          [154, 71, 0.68],
          [129, 296, 0.85],
          [66, 279, 0.48],
        ])
          at(x, y, s, 0, () => {
            shape(
              "M0-13Q1-1 10 0 Q1 1 0 13 Q-1 1-10 0 Q-1-1 0-13",
              gilt,
              edge,
              0.8,
            );
            dot(9, 13, 2);
            dot(-9, -8, 1.5);
          });
      }
      const spin = (n, fn) => {
        for (let i = 0; i < n; i++)
          at(0, 0, 1, (i * 2 * Math.PI) / n, () => fn(i));
      };
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.translate(100, 177);
      ctx.rotate((index - 2) * 0.055);
      ctx.scale(index % 2 ? 1 : -1, 1);
      ctx.translate(-100, -177);
      paint({
        at,
        shape,
        line,
        oval,
        dot,
        grad,
        leaf,
        sprinkles,
        spin,
        edge,
        accent,
        index,
        base,
      });
      ctx.restore();
    },
  };
}

const roses = botanical(
  "roses",
  "Roses",
  ({ at, shape, line, grad, leaf, sprinkles, accent }) => {
    const c = accent || "#d7254d",
      low = tint(c, dark, 0.67),
      high = tint(c, cream, 0.81);
    sprinkles();
    leaf(102, 208, 1.13, -1.95);
    leaf(117, 150, 1.2, 0.48);
    leaf(77, 153, 1.2, -0.24);
    leaf(89, 203, 1.38, -3.07);
    leaf(123, 173, 0.86, 1.5);
    function bloom(x, y, s, a) {
      at(x, y, s, a, () => {
        shape(
          "M-50-5Q-63-34-32-40Q-12-63 7-49Q47-55 47-20Q66 0 47 20Q39 51 3 49Q-40 61-41 26Q-61 18-50-5",
          low,
          cream,
          2,
        );
        for (let i = 0; i < 12; i++)
          at(0, 0, 1 - i * 0.072, i * 2.58, () => {
            shape(
              "M-51 0C-42-53 28-67 51-9Q27-29 12-16Q-27-26-51 0",
              grad(0, -45, 0, -7, high, c, low),
              low,
              1.4,
            );
            line("M-47-4Q-22-36 17-23", high, 2.4);
          });
        line("M-7 4Q-8-11 7-3Q7 3 1 2", high, 2);
      });
    }
    bloom(130, 220, 0.62, 0.6);
    bloom(65, 190, 0.67, -0.8);
    bloom(108, 148, 0.89, 0.37);
  },
);

const sakura = botanical(
  "sakura",
  "Sakura",
  ({ at, shape, line, dot, grad, leaf, spin, accent }) => {
    const c = accent || "#ff83b3",
      light = tint(c, cream, 0.8),
      core = tint(c, dark, 0.54);
    shape(
      "M11 325 Q32 241 99 187Q145 137 158 27Q161 131 104 195Q56 232 22 339",
      dark,
      gilt,
      1,
    );
    line(
      "M58 238Q64 196 47 133 M105 187Q135 169 176 179 M124 151Q132 106 77 62 M50 248Q110 259 138 226",
      dark,
      4.4,
    );
    leaf(54, 161, 0.56, -0.82);
    leaf(117, 247, 0.6, 2.3);
    for (const [x, y, s, a] of [
      [105, 90, 0.67, 0.2],
      [148, 176, 0.73, 0.6],
      [77, 211, 1, -0.1],
      [133, 232, 0.46, 0.7],
      [60, 144, 0.42, 0],
      [57, 281, 0.47, 0.9],
    ]) {
      at(x, y, s, a, () => {
        spin(5, () => {
          shape(
            "M0 0Q-30-18-9-34L-1-29L4-36Q28-27 0 0",
            grad(0, 0, 0, -32, core, c, light),
            cream,
            1.7,
          );
          line("M0 0Q-7-12-3-21", core, 1.1);
        });
        spin(8, () => {
          line("M0 0L0-12", core, 1.7);
          dot(0, -12, 2.1, gilt);
        });
        dot(0, 0, 3, cream);
      });
    }
    for (const [x, y] of [
      [48, 89],
      [93, 269],
      [148, 127],
      [157, 106],
      [106, 298],
    ])
      at(x, y, 1, x, () => shape("M0 0Q-11-19 5-14Q10-10 0 0", light, cream));
  },
);

const orchid = botanical(
  "orchid",
  "Orchid",
  ({ at, shape, line, grad, dot, sprinkles, accent }) => {
    const c = accent || "#a02aa6",
      flower = tint(c, cream, 0.73),
      low = tint(c, dark, 0.61);
    sprinkles();
    line("M65 357Q136 239 113 110Q99 64 53 44", pine, 4.6);
    for (const [x, y, s, a] of [
      [75, 76, 0.4, -0.81],
      [125, 131, 0.76, 0.38],
      [90, 225, 0.89, -0.38],
    ])
      at(x, y, s, a, () => {
        for (const rot of [0, -2.33, 2.33])
          at(0, 0, 1, rot, () => {
            shape(
              "M0 2Q-50-37-5-78Q31-58 0 2",
              grad(0, -74, 0, 0, cream, flower, c),
              cream,
              2.3,
            );
            line("M0 0Q-11-19-7-66", flower, 2);
          });
        for (const sign of [-1, 1])
          at(0, 0, 1, sign * 1.17, () => {
            shape(
              "M0 0C-62-18-42-70-13-75C39-90 49-31 0 0",
              grad(0, -79, 0, 0, cream, flower, c, low),
              cream,
              2.5,
            );
            for (let i = -2; i < 3; i++)
              line("M0 0Q" + i * 14 + "-33 " + i * 11 + "-59", flower, 1.25);
          });
        shape(
          "M0-9C-43-18-8 16-21 34Q0 50 21 34C9 18 43-18 0-9",
          low,
          cream,
          2.4,
        );
        for (let i = -2; i <= 2; i++)
          dot(i * 6, 26 - Math.abs(i) * 2, 2.1, flower);
        shape("M0-4L-8 10L0 19L8 10Z", gilt, cream);
        dot(0, -4, 6, cream);
      });
  },
);

const citrus = botanical(
  "citrus",
  "Citrus",
  ({ at, shape, line, dot, oval, grad, leaf, spin, accent }) => {
    const c = accent || "#ff9212";
    leaf(88, 134, 1.35, 0.53);
    leaf(117, 208, 1.24, 0.7);
    leaf(124, 263, 0.97, -2.64);
    leaf(102, 196, 1.31, -1.9);
    for (const [x, y, s, a] of [
      [48, 85, 0.61, 0.12],
      [124, 225, 0.88, -0.23],
      [78, 157, 1, 0.37],
    ])
      at(x, y, s, a, () => {
        dot(0, 0, 55, tint(c, dark, 0.25));
        dot(0, 0, 53, c);
        dot(0, 0, 48, cream);
        spin(9, (i) => {
          shape(
            "M0-5 Q-13-29-13-41Q0-47 13-41 Q12-25 0-5",
            grad(-13, -38, 13, -19, c, tint(c, cream, 0.44), c),
          );
          line("M-4-19L-8-36 M2-24L3-37", cream, 1.3);
          if (i % 3 === 0) oval(2, -21, 2.6, 5, cream);
        });
      });
  },
);

const hibiscus = botanical(
  "hibiscus",
  "Hibiscus",
  ({ at, shape, line, dot, grad, leaf, spin, sprinkles, accent }) => {
    const c = accent || "#ff523f",
      hi = tint(c, cream, 0.67),
      lo = tint(c, dark, 0.8);
    sprinkles();
    leaf(98, 165, 1.62, -0.45);
    leaf(113, 174, 1.66, 2.89);
    leaf(113, 114, 0.97, 0.62);
    leaf(81, 205, 1, -2.54);
    at(99, 170, 1, 0.23, () => {
      spin(5, () => {
        shape(
          "M0 0C-16-33-63-32-45-64Q-46-77-31-74Q-25-90-9-81Q3-93 14-76Q33-80 33-59Q47-46 23-27Z",
          grad(0, -82, 0, -2, hi, c, c, lo),
          cream,
          1.7,
        );
        for (let i = -3; i < 4; i++)
          line(
            "M0 0Q-8-25 " + i * 11 + " " + (-72 + Math.abs(i) * 6),
            hi,
            1.12,
          );
        shape("M0 0Q-22-21-15-36Q-9-13 7-34L3 0", lo);
      });
      dot(0, 0, 14, lo);
      line("M0 0Q40-22 44-65", cream, 5.5);
      for (let i = 0; i < 11; i++)
        dot(38 + i * 0.78 + (i % 2 ? 6 : -6), -37 - 2.82 * i, 3.75, gilt);
      dot(45, -70, 5, lo);
      dot(45, -70, 3, gilt);
    });
  },
);

const berries = botanical(
  "berry",
  "Berries",
  ({ at, shape, line, dot, grad, leaf, spin, accent }) => {
    const c = accent || "#ee2841";
    line("M122 -5Q114 32 88 54Q67 82 87 126M88 54Q164 124 115 213", pine, 4);
    leaf(78, 101, 0.8, -0.84);
    leaf(131, 152, 0.79, 0.86);
    for (const [x, y, s, a] of [
      [70, 157, 0.96, 0.29],
      [124, 234, 0.84, -0.42],
    ])
      at(x, y, s, a, () => {
        shape(
          "M0-31C-68-63-46 20 0 58C35 40 73-53 0-31",
          grad(-36, -24, 30, 28, tint(c, cream, 0.46), c, tint(c, dark, 0.46)),
          cream,
          2.2,
        );
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4 - j; i++)
            at((i - (3 - j) / 2) * 16, -14 + j * 18, 1, -0.1, () =>
              shape("M0 6Q-8-6 0-5Q8-5 0 6", gilt, dark, 0.8),
            );
        for (const a of [-1.9, -1.12, -0.23, 0.71, 1.61])
          leaf(1, -33, 0.46, a + Math.PI);
        line("M1-32L6-53", pine, 5);
      });
    for (const [x, y] of [
      [112, 87],
      [67, 239],
      [115, 313],
    ])
      at(x, y, 0.74, 0.2, () => {
        spin(5, () => dot(0, -14, 11, cream));
        dot(0, 0, 8, gilt);
      });
  },
);

const vine = botanical(
  "vine",
  "Vine",
  ({ at, shape, line, dot, leaf, grad, accent }) => {
    const c = accent || "#53ba8b";
    const stem = "M80 360C26 233 164 222 112 117Q93 82 113 27";
    line(stem, dark, 6);
    line(stem, gilt, 3);
    for (const [x, y, s, a] of [
      [69, 295, 0.89, -0.78],
      [72, 275, 0.84, 1.18],
      [89, 245, 1, -0.37],
      [113, 213, 0.91, 1.04],
      [126, 179, 0.86, -1.23],
      [124, 145, 0.92, 0.58],
      [107, 106, 0.94, -0.86],
      [104, 75, 0.71, 0.64],
    ]) {
      leaf(x, y, s, a, c);
      at(x, y, s, a, () => line("M0 0Q-5-39 0-68", gilt, 2.55));
    }
    for (const [x, y] of [
      [55, 121],
      [153, 205],
      [101, 284],
      [68, 178],
      [127, 84],
    ]) {
      dot(x, y, 6, grad(x - 5, y - 5, x + 3, y + 6, cream, gilt, "#92501d"));
      dot(x + 6, y + 11, 2.3, cream);
    }
  },
);

const sunbird = botanical(
  "sunbird",
  "Sunbird",
  ({ shape, line, dot, grad, leaf, sprinkles, accent }) => {
    const c = accent || "#04bea9",
      lo = tint(c, pine, 0.68),
      hi = tint(c, cream, 0.68);
    sprinkles();
    leaf(74, 296, 0.76, -0.67);
    leaf(100, 296, 0.91, 0.94);
    shape("M93 221Q57 259 62 305L116 213Z", lo, gilt);
    shape(
      "M91 218Q101 267 72 321L117 221Z",
      grad(80, 232, 90, 311, c, pine),
      cream,
    );
    shape("M106 186Q155 138 133 67Q89 127 91 179", lo, cream);
    shape(
      "M87 245C71 196 87 134 135 149Q158 152 145 173C115 192 146 217 87 245",
      grad(93, 152, 123, 224, c, lo, gilt, cream),
      cream,
      2,
    );
    shape(
      "M110 209C72 185 29 168 35 71Q101 99 110 209",
      grad(29, 85, 100, 188, hi, c, lo),
      cream,
      2,
    );
    for (let i = 0; i < 6; i++)
      line(
        "M101 197Q" +
          (47 + i * 9) +
          " 138 " +
          (39 + i * 9) +
          " " +
          (89 + i * 12),
        cream,
        1.8,
      );
    shape("M141 154L181 130L143 163", pine, gilt, 1);
    dot(134, 159, 5, dark);
    dot(135, 157, 1.9);
    line("M117 173Q124 179 141 172", hi, 2.4);
  },
);

export const garden = [
  roses,
  sakura,
  orchid,
  citrus,
  hibiscus,
  berries,
  vine,
  sunbird,
];
