// Paper scenery tiles as SVG strings, ported from web-prototype/app.js.
// The web version used an SVG filter for the paper shadow; react-native-svg
// has no such filter, so cut() draws a brown shadow copy under each shape.
// Tiles run past both edges so they repeat without seams.
//
// Note: plain string concatenation on purpose. Expo Go's Hermes failed to
// parse this file when it used many long template literals.

import type { RegionId } from "../domain/content";

const SHADOW = "#5a3b1c";

function cut(inner: string): string {
  const shadow = inner
    .replace(/fill='(?!none)[^']*'/g, "fill='" + SHADOW + "'")
    .replace(/stroke='[^']*'/g, "stroke='" + SHADOW + "'");
  return "<g transform='translate(0 3)' opacity='0.16'>" + shadow + "</g>" +
    "<g transform='translate(0 1.5)' opacity='0.14'>" + shadow + "</g>" + inner;
}

const svg = (w: number, h: number, body: string) =>
  "<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "' viewBox='0 0 " + w + " " + h + "'>" + body + "</svg>";

/** A filled path. */
const P = (d: string, color: string) => "<path d='" + d + "' fill='" + color + "'/>";

function ridge(w: number, h: number, base: number, amp: number, step: number, color: string, seed: number) {
  let d = "M-30 " + base + " L0 " + base;
  for (let x = step, i = 0; x < w; x += step, i++) d += " L" + x + " " + (base - amp * (((i * 7 + seed) % 5) / 4));
  d += " L" + w + " " + base + " L" + (w + 30) + " " + base + " L" + (w + 30) + " " + (h + 20) + " L-30 " + (h + 20) + "Z";
  return cut(P(d, color));
}
function roll(w: number, h: number, base: number, amp: number, color: string) {
  return cut(P(
    "M-30 " + base + " L0 " + base + " Q" + w / 4 + " " + (base - amp) + " " + w / 2 + " " + base +
    " Q" + (3 * w) / 4 + " " + (base + amp) + " " + w + " " + base + " L" + (w + 30) + " " + base +
    " L" + (w + 30) + " " + (h + 20) + " L-30 " + (h + 20) + "Z", color));
}
/** A wavy band across a 400-wide ground tile, from y=base down past the bottom. */
function band(base: number, wobble: number, color: string) {
  return cut(P("M-30 " + base + " L0 " + base + " Q100 " + (base - wobble) + " 200 " + base + " Q300 " + (base + wobble) + " 400 " + base + " L430 " + base + " L430 110 L-30 110Z", color));
}
const rect = (x: number, y: number, w: number, h: number, rx: number, color: string) =>
  "<rect x='" + x + "' y='" + y + "' width='" + w + "' height='" + h + "' rx='" + rx + "' fill='" + color + "'/>";
const circle = (cx: number, cy: number, r: number, color: string) => "<circle cx='" + cx + "' cy='" + cy + "' r='" + r + "' fill='" + color + "'/>";
const ellipse = (cx: number, cy: number, rx: number, ry: number, color: string) =>
  "<ellipse cx='" + cx + "' cy='" + cy + "' rx='" + rx + "' ry='" + ry + "' fill='" + color + "'/>";
const leaf = (d: string, color: string, tx: number, ty: number, deg: number) =>
  "<path d='" + d + "' fill='" + color + "' transform='translate(" + tx + " " + ty + ") rotate(" + deg + ")'/>";

function lollipop(x: number, base: number, r: number, dark: string, light: string) {
  return cut(rect(x - 4, base - r * 2.2, 8, r * 2.2, 2, "#8a5a3a")) +
    cut(circle(x, base - r * 2.3, r, dark)) +
    cut(circle(x, base - r * 2.3, r * 0.58, light));
}
function palm(x: number, base: number, hgt: number) {
  const top = base - hgt;
  let leaves = "";
  [-150, -115, -70, -35, 10, 200].forEach((a, i) => {
    leaves += cut(leaf("M0 0 Q22 -13 46 -2 Q22 4 0 0Z", i % 2 ? "#3f8a5a" : "#56a06c", x, top, a));
  });
  const trunk = "M" + (x - 4) + " " + base + " Q" + (x + 6) + " " + (base - hgt / 2) + " " + (x - 2) + " " + top +
    " L" + (x + 4) + " " + top + " Q" + (x + 12) + " " + (base - hgt / 2) + " " + (x + 5) + " " + base + "Z";
  return cut(P(trunk, "#9a6a45")) + leaves;
}
function tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, color: string) {
  return P("M" + ax + " " + ay + " L" + bx + " " + by + " L" + cx + " " + cy + "Z", color);
}
function pine(x: number, base: number, s: number) {
  return cut(rect(x - 3, base - 20 * s, 6, 20 * s, 0, "#8a5a3a")) +
    cut(tri(x, base - 92 * s, x + 26 * s, base - 38 * s, x - 26 * s, base - 38 * s, "#2f7a4f")) +
    cut(tri(x, base - 70 * s, x + 32 * s, base - 18 * s, x - 32 * s, base - 18 * s, "#3f8a5a"));
}
function bamboo(x: number, base: number) {
  let out = "";
  [0, 14, 28].forEach((dx, i) => {
    const top = base - 120 + i * 16;
    out += cut(rect(x + dx, top, 10, base - top, 3, i === 1 ? "#a9cf7c" : "#93bf6c"));
    for (let y = top + 24; y < base - 6; y += 26) out += rect(x + dx, y, 10, 3, 0, "#6f9a50");
    out += cut(leaf("M0 0 Q14 -8 30 -1 Q14 3 0 0Z", "#7fae5c", x + dx + 6, top + 10, -20));
  });
  return out;
}
function acacia(x: number, base: number) {
  const pts: [number, number][] = [[-4, 0], [-2, -60], [-26, -88], [-20, -92], [2, -68], [22, -94], [28, -90], [6, -60], [6, 0]];
  const d = pts.map(([dx, dy], i) => (i ? " L" : "M") + (x + dx) + " " + (base + dy)).join("") + "Z";
  return cut(P(d, "#6b5135")) + cut(ellipse(x, base - 96, 60, 14, "#6f7f38")) + cut(ellipse(x + 8, base - 106, 40, 10, "#8c9b4a"));
}
const grassTri = (xs: number[], y: number, color: string) =>
  xs.map((x) => cut(P("M" + x + " " + y + " l5 -12 l5 12 l4 -9 l4 9Z", color))).join("");

// ---------- More paper pieces for the later regions ----------

const line = (d: string, color: string, width: number) =>
  "<path d='" + d + "' fill='none' stroke='" + color + "' stroke-width='" + width + "' stroke-linecap='round' stroke-linejoin='round'/>";

/** Smooth sand dunes that start and end at the same height (tile-safe). */
function dunes(w: number, h: number, base: number, amp: number, color: string, shade: string) {
  const crest1 = w * 0.3, crest2 = w * 0.75;
  const d = "M-30 " + base + " L0 " + base + " C" + w * 0.12 + " " + base + " " + (crest1 - 40) + " " + (base - amp) + " " + crest1 + " " + (base - amp) +
    " C" + (crest1 + 50) + " " + (base - amp) + " " + w * 0.48 + " " + (base - amp * 0.2) + " " + w * 0.55 + " " + (base - amp * 0.25) +
    " C" + (crest2 - 40) + " " + (base - amp * 0.8) + " " + (crest2 - 10) + " " + (base - amp * 0.75) + " " + crest2 + " " + (base - amp * 0.75) +
    " C" + (crest2 + 50) + " " + (base - amp * 0.7) + " " + w * 0.9 + " " + base + " " + w + " " + base +
    " L" + (w + 30) + " " + base + " L" + (w + 30) + " " + (h + 20) + " L-30 " + (h + 20) + "Z";
  // shadow side of each crest
  const s1 = P("M" + crest1 + " " + (base - amp) + " C" + (crest1 + 50) + " " + (base - amp) + " " + w * 0.48 + " " + (base - amp * 0.2) + " " + w * 0.55 + " " + (base - amp * 0.25) +
    " L" + w * 0.55 + " " + (h + 20) + " L" + (crest1 + 6) + " " + (h + 20) + "Z", shade);
  const s2 = P("M" + crest2 + " " + (base - amp * 0.75) + " C" + (crest2 + 50) + " " + (base - amp * 0.7) + " " + w * 0.9 + " " + base + " " + w + " " + base +
    " L" + w + " " + (h + 20) + " L" + (crest2 + 6) + " " + (h + 20) + "Z", shade);
  return cut(P(d, color)) + s1 + s2;
}

/** Flat-topped rock (mesa). */
function mesa(x: number, base: number, wTop: number, hgt: number, color: string) {
  return cut(P("M" + (x - wTop / 2 - 24) + " " + base + " L" + (x - wTop / 2) + " " + (base - hgt) + " L" + (x + wTop / 2) + " " + (base - hgt + 4) +
    " L" + (x + wTop / 2 + 20) + " " + base + "Z", color));
}

/** Snowy mountain peak. */
function peak(x: number, base: number, half: number, hgt: number, color: string) {
  const top = base - hgt;
  return cut(P("M" + (x - half) + " " + base + " L" + x + " " + top + " L" + (x + half) + " " + base + "Z", color)) +
    cut(P("M" + (x - half * 0.3) + " " + (top + hgt * 0.3) + " L" + x + " " + top + " L" + (x + half * 0.3) + " " + (top + hgt * 0.3) +
      " L" + (x + half * 0.12) + " " + (top + hgt * 0.24) + " L" + x + " " + (top + hgt * 0.33) + " L" + (x - half * 0.14) + " " + (top + hgt * 0.25) + "Z", "#fffaf0"));
}

function quiverTree(x: number, base: number) {
  const branches = [[-22, -78], [-10, -88], [6, -90], [20, -80]];
  let out = cut(P("M" + (x - 7) + " " + base + " L" + (x - 4) + " " + (base - 58) + " L" + (x + 4) + " " + (base - 58) + " L" + (x + 7) + " " + base + "Z", "#c9a46a"));
  out += cut(line(branches.map(([dx, dy]) => "M" + x + " " + (base - 56) + " Q" + (x + dx * 0.4) + " " + (base - 70) + " " + (x + dx) + " " + (base + dy)).join(" "), "#b8925a", 5));
  branches.forEach(([dx, dy]) => { out += cut(circle(x + dx, base + dy - 6, 9, "#7c9a6a")); });
  return out;
}

function baobab(x: number, base: number) {
  return cut(P("M" + (x - 22) + " " + base + " Q" + (x - 16) + " " + (base - 50) + " " + (x - 12) + " " + (base - 92) + " L" + (x + 12) + " " + (base - 92) +
    " Q" + (x + 16) + " " + (base - 50) + " " + (x + 22) + " " + base + "Z", "#a88566")) +
    cut(line("M" + (x - 10) + " " + (base - 90) + " L" + (x - 30) + " " + (base - 112) + " M" + x + " " + (base - 92) + " L" + (x + 2) + " " + (base - 118) +
      " M" + (x + 10) + " " + (base - 90) + " L" + (x + 32) + " " + (base - 110), "#a88566", 6)) +
    cut(ellipse(x - 30, base - 116, 14, 7, "#8fa65a")) + cut(ellipse(x + 2, base - 122, 14, 7, "#8fa65a")) + cut(ellipse(x + 34, base - 114, 14, 7, "#8fa65a"));
}

/** A big rainforest tree with buttress roots and a cloud of leaves. */
function bigTree(x: number, base: number, hgt: number, dark: string, light: string) {
  const top = base - hgt;
  return cut(P("M" + (x - 26) + " " + base + " Q" + (x - 10) + " " + (base - 14) + " " + (x - 8) + " " + (base - 40) + " L" + (x - 6) + " " + top +
    " L" + (x + 6) + " " + top + " L" + (x + 8) + " " + (base - 40) + " Q" + (x + 10) + " " + (base - 14) + " " + (x + 26) + " " + base + "Z", "#7a5a3c")) +
    cut(circle(x - 26, top + 6, 26, dark)) + cut(circle(x + 22, top + 2, 30, dark)) + cut(circle(x, top - 16, 28, light)) + cut(circle(x + 4, top + 10, 18, light));
}

function vines(x: number, top: number, len: number) {
  return line("M" + x + " " + top + " q6 " + len / 3 + " -2 " + (len * 2) / 3 + " q-6 " + len / 6 + " 2 " + len / 3, "#3f7a4a", 2.5);
}

function fern(x: number, base: number, color: string) {
  return cut(P("M" + x + " " + base + " Q" + (x - 20) + " " + (base - 22) + " " + (x - 30) + " " + (base - 8) + " Q" + (x - 14) + " " + (base - 10) + " " + x + " " + base + "Z", color)) +
    cut(P("M" + x + " " + base + " Q" + (x + 20) + " " + (base - 26) + " " + (x + 32) + " " + (base - 10) + " Q" + (x + 14) + " " + (base - 10) + " " + x + " " + base + "Z", color)) +
    cut(P("M" + x + " " + base + " Q" + (x - 4) + " " + (base - 30) + " " + (x + 2) + " " + (base - 36) + " Q" + (x + 6) + " " + (base - 18) + " " + x + " " + base + "Z", color));
}

/** A clump of tall grass blades. */
function grassClump(x: number, base: number, hgt: number, colors: string[]) {
  let out = "";
  for (let i = 0; i < 7; i++) {
    const dx = (i - 3) * 5, lean = (i - 3) * 4, hh = hgt * (0.7 + ((i * 37) % 30) / 100);
    out += P("M" + (x + dx - 3) + " " + base + " Q" + (x + dx + lean * 0.3) + " " + (base - hh * 0.6) + " " + (x + dx + lean) + " " + (base - hh) +
      " Q" + (x + dx + lean * 0.3 + 3) + " " + (base - hh * 0.5) + " " + (x + dx + 3) + " " + base + "Z", colors[i % colors.length]);
  }
  return cut(out);
}

function reeds(x: number, base: number) {
  let out = "";
  [-10, -3, 4, 11].forEach((dx, i) => {
    const top = base - 50 - (i % 2) * 14;
    out += rect(x + dx, top, 3, base - top, 1, "#8aa65a") + ellipse(x + dx + 1.5, top, 3.5, 9, "#9a6a45");
  });
  return cut(out);
}

function lilies(xs: number[], y: number) {
  return xs.map((x) => cut(ellipse(x, y, 11, 4, "#5e9e5a")) + cut(circle(x + 2, y - 3, 3.5, "#f4a6c8"))).join("");
}

/** Rows of rounded tea bushes. */
function teaRow(x0: number, x1: number, base: number, r: number, color: string) {
  let out = "";
  for (let x = x0; x <= x1; x += r * 1.7) out += cut(P("M" + (x - r) + " " + base + " Q" + (x - r) + " " + (base - r * 1.3) + " " + x + " " + (base - r * 1.3) +
    " Q" + (x + r) + " " + (base - r * 1.3) + " " + (x + r) + " " + base + "Z", color));
  return out;
}

function stupa(x: number, base: number) {
  return cut(rect(x - 30, base - 12, 60, 12, 2, "#f1e7d6")) +
    cut(P("M" + (x - 26) + " " + (base - 12) + " Q" + (x - 26) + " " + (base - 52) + " " + x + " " + (base - 54) + " Q" + (x + 26) + " " + (base - 52) + " " + (x + 26) + " " + (base - 12) + "Z", "#fffaf0")) +
    cut(rect(x - 4, base - 76, 8, 24, 2, "#e8c27a"));
}

function prayerFlags(x0: number, x1: number, y: number) {
  const colors = ["#5b8fd6", "#fffaf0", "#e2574c", "#6bb26b", "#f2c94c"];
  let out = line("M" + x0 + " " + y + " Q" + (x0 + x1) / 2 + " " + (y + 18) + " " + x1 + " " + y, "#8a735c", 1.5);
  const n = Math.floor((x1 - x0) / 16);
  for (let i = 1; i < n; i++) {
    const t = i / n, fx = x0 + (x1 - x0) * t, fy = y + 18 * 2 * t * (1 - t) * 2;
    out += "<rect x='" + (fx - 5) + "' y='" + fy + "' width='10' height='12' fill='" + colors[i % colors.length] + "'/>";
  }
  return cut(out);
}

function mangrove(x: number, base: number) {
  return cut(line("M" + (x - 24) + " " + base + " Q" + (x - 18) + " " + (base - 30) + " " + x + " " + (base - 40) +
    " M" + (x + 24) + " " + base + " Q" + (x + 18) + " " + (base - 30) + " " + x + " " + (base - 40) +
    " M" + (x - 8) + " " + base + " Q" + (x - 4) + " " + (base - 24) + " " + x + " " + (base - 40) +
    " M" + (x + 10) + " " + base + " Q" + (x + 6) + " " + (base - 24) + " " + x + " " + (base - 40), "#7a5a3c", 4)) +
    cut(rect(x - 4, base - 80, 8, 42, 3, "#7a5a3c")) + cut(circle(x - 16, base - 86, 20, "#4f8f55")) + cut(circle(x + 16, base - 90, 22, "#3f7a4a"));
}

/** A grown-up elephant silhouette (the herd waiting at home). Faces left. */
function bigElephant(x: number, base: number, s: number, color: string) {
  const X = (v: number) => x + v * s, Y = (v: number) => base + v * s;
  return cut(ellipse(X(0), Y(-52), 46 * s, 30 * s, color)) +
    cut(rect(X(-34), Y(-36), 14 * s, 36 * s, 6 * s, color)) + cut(rect(X(16), Y(-36), 14 * s, 36 * s, 6 * s, color)) +
    cut(circle(X(-44), Y(-66), 24 * s, color)) +
    cut(P("M" + X(-60) + " " + Y(-62) + " Q" + X(-74) + " " + Y(-40) + " " + X(-66) + " " + Y(-10) + " L" + X(-58) + " " + Y(-10) + " Q" + X(-62) + " " + Y(-36) + " " + X(-50) + " " + Y(-54) + "Z", color)) +
    cut(P("M" + X(-34) + " " + Y(-84) + " Q" + X(-6) + " " + Y(-86) + " " + X(-12) + " " + Y(-56) + " Q" + X(-24) + " " + Y(-48) + " " + X(-34) + " " + Y(-56) + "Z", "#9aa6bd"));
}

function lanterns(x0: number, x1: number, y: number) {
  let out = line("M" + x0 + " " + y + " Q" + (x0 + x1) / 2 + " " + (y + 22) + " " + x1 + " " + y, "#8a5a3a", 1.5);
  for (let i = 1; i < 6; i++) {
    const t = i / 6, fx = x0 + (x1 - x0) * t, fy = y + 22 * 4 * t * (1 - t);
    out += ellipse(fx, fy + 8, 6, 8, i % 2 ? "#f2a33a" : "#e2574c");
  }
  return cut(out);
}

const petals = (xs: number[], y: number) =>
  xs.map((x, i) => cut(circle(x, y + (i % 3) * 6, 3, ["#f2a33a", "#f2c94c", "#e2574c"][i % 3]))).join("");

const stones = (xs: number[], y: number) => xs.map((x, i) => cut(ellipse(x, y + (i % 2) * 5, 9 - (i % 3) * 2, 5, "#b8b3a6"))).join("");

/** Wavy lines on sand or water. */
const ripples = (xs: number[], y: number, color: string) =>
  xs.map((x, i) => line("M" + x + " " + (y + (i % 2) * 10) + " q12 -5 24 0 q12 5 24 0", color, 2.5)).join("");

export interface LayerArt { xml: string; w: number; h: number }
export interface RegionArt { far: LayerArt; mid: LayerArt; ground: LayerArt }

const L = (w: number, h: number, body: string): LayerArt => ({ xml: svg(w, h, body), w, h });

const kerala: RegionArt = {
  far: L(600, 180, ridge(600, 180, 118, 34, 40, "#a6d39a", 2)),
  mid: L(520, 170, palm(70, 170, 110) + lollipop(200, 170, 30, "#3f8a5a", "#56a06c") + pine(330, 170, 1) + palm(450, 170, 90) + roll(520, 170, 150, 12, "#74b57d")),
  ground: L(400, 90, band(22, 7, "#e9c48a") + band(72, 6, "#74b57d") + grassTri([20, 150, 290], 24, "#56a06c") + grassTri([80, 240, 360], 74, "#56a06c")),
};

const thai: RegionArt = {
  far: L(600, 180, ridge(600, 180, 122, 20, 50, "#f2b98f", 4) +
    cut(P("M412 120 L468 120 L458 98 L450 74 L444 50 L440 22 L436 50 L430 74 L422 98Z", "#e59a72")) +
    cut(P("M120 124 L152 124 L146 108 L140 90 L136 70 L132 90 L126 108Z", "#ea9f7a"))),
  mid: L(520, 170, roll(520, 170, 152, 10, "#c9a46f") + bamboo(50, 170) + bamboo(260, 170) + bamboo(430, 170)),
  ground: L(400, 90, band(22, 6, "#efd49e") + band(46, 6, "#8fcbe8") +
    "<path d='M30 62 h44 M170 72 h56 M300 60 h40' stroke='#fffaf0' stroke-width='4' stroke-linecap='round'/>" +
    band(82, 3, "#6fb7d8")),
};

const serengeti: RegionArt = {
  far: L(600, 180, ridge(600, 180, 140, 10, 60, "#e5b680", 1) +
    cut(P("M180 142 L300 46 L330 58 L360 44 L470 142Z", "#d39f72")) +
    cut(P("M282 60 L300 46 L330 58 L360 44 L378 58 L352 68 L330 62 L306 70Z", "#fffaf0"))),
  mid: L(520, 170, roll(520, 170, 156, 8, "#d9ae62") + acacia(110, 170) + acacia(390, 170)),
  ground: L(400, 90, band(22, 6, "#e6c066") + band(76, 6, "#d7a955") + grassTri([30, 170, 310], 24, "#b8903b") + grassTri([100, 250], 78, "#b8903b")),
};

const okavango: RegionArt = {
  far: L(600, 180, ridge(600, 180, 132, 10, 60, "#cfd98f", 3) + lollipop(140, 134, 10, "#8fae5a", "#a7c36e") + lollipop(170, 134, 8, "#8fae5a", "#a7c36e") + lollipop(430, 134, 11, "#8fae5a", "#a7c36e")),
  mid: L(520, 170, roll(520, 170, 154, 8, "#9cc77a") + palm(110, 160, 100) + reeds(250, 160) + reeds(290, 162) + palm(420, 162, 80)),
  ground: L(400, 90, band(22, 5, "#d9c98a") + band(42, 5, "#7cc4d8") + lilies([60, 140, 230, 320], 60) + ripples([20, 180, 300], 52, "#b9e3ef") + band(80, 3, "#8fbf6a") +
    grassTri([10, 200], 24, "#a7b86a")),
};

const namib: RegionArt = {
  far: L(600, 180, dunes(600, 180, 140, 80, "#e0875a", "#c9714a")),
  mid: L(520, 170, dunes(520, 170, 160, 40, "#eca36d", "#d98f5c") + quiverTree(150, 158) + quiverTree(400, 162)),
  ground: L(400, 90, band(22, 5, "#f2c48d") + ripples([30, 130, 240, 330], 40, "#e0a46a") + ripples([80, 280], 66, "#e0a46a") +
    cut(ellipse(200, 30, 10, 5, "#b9876a")) + cut(ellipse(360, 72, 7, 4, "#b9876a"))),
};

const congo: RegionArt = {
  far: L(600, 180, cut([40, 110, 180, 250, 320, 390, 460, 530, 600].map((x, i) => circle(x, 112 + (i % 2) * 10, 42 + (i % 3) * 6, i % 2 ? "#3f7a4a" : "#4f8f55")).join("") +
    circle(0, 112, 42, "#4f8f55")) + roll(600, 180, 128, 6, "#3f7a4a")),
  mid: L(520, 170, bigTree(110, 170, 120, "#2f6a3e", "#4f8f55") + vines(150, 50, 70) + fern(220, 170, "#5e9e5a") + bigTree(360, 170, 135, "#2f6a3e", "#4f8f55") + vines(330, 40, 90) + fern(470, 170, "#5e9e5a")),
  ground: L(400, 90, band(22, 5, "#5a8f4e") + band(50, 6, "#9b7a55") + fern(80, 30, "#6fae5e") + fern(290, 30, "#6fae5e") + band(80, 3, "#4f7f45")),
};

const sahel: RegionArt = {
  far: L(600, 180, ridge(600, 180, 142, 8, 60, "#e2b37e", 2) + mesa(140, 144, 60, 70, "#c98b5e") + mesa(250, 144, 34, 46, "#d39a6a") + mesa(470, 144, 80, 84, "#c98b5e")),
  mid: L(520, 170, roll(520, 170, 156, 6, "#e3c27e") + baobab(130, 162) + acacia(380, 168)),
  ground: L(400, 90, band(22, 5, "#ecd49a") + grassTri([40, 180, 320], 26, "#c9a44f") + stones([110, 250, 370], 60) + band(80, 3, "#ddbf82")),
};

const srilanka: RegionArt = {
  far: L(600, 180, roll(600, 180, 128, 22, "#8fc48a") +
    ripples([20, 120, 220, 320, 420, 520], 118, "#6fae6e") + ripples([60, 170, 280, 390, 500], 138, "#6fae6e")),
  mid: L(520, 170, roll(520, 170, 152, 8, "#7fbf7a") + teaRow(10, 230, 158, 14, "#5e9e5a") + palm(300, 164, 104) + stupa(420, 158)),
  ground: L(400, 90, band(22, 5, "#d98b6a") + band(56, 6, "#7fbf7a") + teaRow(20, 390, 62, 9, "#5e9e5a")),
};

const assam: RegionArt = {
  far: L(600, 180, ridge(600, 180, 112, 30, 50, "#b9c9d8", 1) + ridge(600, 180, 136, 16, 40, "#a3b8cc", 3)),
  mid: L(520, 170, roll(520, 170, 156, 6, "#a7c26a") + grassClump(40, 166, 90, ["#b9c46a", "#9fb055"]) + grassClump(120, 168, 110, ["#c9d27a", "#a7b85e"]) +
    lollipop(240, 168, 28, "#5e8f4e", "#7fae5c") + grassClump(340, 166, 100, ["#b9c46a", "#9fb055"]) + grassClump(440, 168, 84, ["#c9d27a", "#a7b85e"])),
  ground: L(400, 90, band(22, 5, "#a7c26a") + band(54, 6, "#9cc9dd") + ripples([40, 220], 66, "#cbe5ef") + band(84, 2, "#93b35e")),
};

const nepal: RegionArt = {
  far: L(600, 180, peak(120, 150, 110, 120, "#b5c3d6") + peak(300, 150, 140, 150, "#a3b3ca") + peak(480, 150, 120, 110, "#b5c3d6") + ridge(600, 180, 146, 10, 50, "#c9d6a0", 2)),
  mid: L(520, 170, roll(520, 170, 156, 6, "#b2c98a") + pine(60, 168, 1.1) + pine(130, 168, 0.85) + prayerFlags(170, 350, 60) + pine(390, 168, 1.15) + pine(460, 168, 0.9)),
  ground: L(400, 90, band(22, 5, "#c9d6a0") + band(48, 6, "#9fd0e0") + stones([50, 130, 210, 300, 370], 40) + band(80, 3, "#a9c48a")),
};

const borneo: RegionArt = {
  far: L(600, 180, ridge(600, 180, 136, 14, 40, "#a8c9b4", 4) +
    cut(P("M200 140 L250 70 L268 82 L282 40 L300 66 L318 34 L336 70 L356 62 L410 140Z", "#8fb3a0")) +
    cut(ellipse(300, 64, 70, 12, "#fffaf0"))),
  mid: L(520, 170, bigTree(90, 170, 130, "#2f6a3e", "#5e9e5a") + vines(60, 40, 80) + mangrove(250, 168) + bigTree(400, 170, 115, "#2f6a3e", "#5e9e5a") + vines(430, 55, 70)),
  ground: L(400, 90, band(22, 5, "#7fae6a") + band(46, 6, "#a98a5e") + ripples([30, 160, 290], 60, "#c9ab7e") + band(82, 3, "#6f9e5a")),
};

const homeward: RegionArt = {
  far: L(600, 180, ridge(600, 180, 120, 30, 40, "#d9a3b8", 5) + ridge(600, 180, 140, 14, 60, "#c98fa6", 1)),
  mid: L(520, 170, roll(520, 170, 156, 8, "#7fb57a") + palm(60, 164, 108) + lanterns(90, 300, 40) + bigElephant(250, 162, 1, "#a9b8d0") + bigElephant(370, 164, 0.8, "#8d9db8") + palm(470, 166, 92)),
  ground: L(400, 90, band(22, 6, "#e9c48a") + petals([30, 70, 120, 170, 210, 260, 310, 350, 390], 30) + band(70, 6, "#74b57d") + grassTri([60, 220, 340], 72, "#56a06c")),
};

export const SCENERY: Record<RegionId, RegionArt> = { kerala, thai, serengeti, okavango, namib, congo, sahel, srilanka, assam, nepal, borneo, homeward };

/** Sun and clouds (static sky art; clouds drift separately). */
export const SUN_XML = svg(120, 120, cut(circle(60, 60, 54, "#fbd29b")) + cut(circle(60, 60, 39, "#f8b06a")) + cut(circle(60, 60, 24, "#f58e4c")));
/** A paper cloud in any colour (grey rain clouds, pale snow clouds). */
export const cloudXml = (color: string) => svg(124, 44, cut(P("M6 40 q4 -24 28 -20 q10 -20 36 -9 q22 -5 26 16 q16 4 11 16 h-96 q-12 -2 -5 -3z", color)));
export const CLOUD_XML = cloudXml("#fffaf0");

/** Snow lying on the ground, across a tile of the given width. */
export const snowGroundXml = (w: number) => svg(w, 40, cut(P(
  "M-10 16 Q" + w * 0.15 + " 6 " + w * 0.3 + " 14 Q" + w * 0.5 + " 22 " + w * 0.68 + " 12 Q" + w * 0.85 + " 4 " + (w + 10) + " 14 L" + (w + 10) + " 50 L-10 50Z", "#fdfdfb")));

/** A small paper leaf for windy weather. */
export const leafXml = (color: string) => svg(26, 16, cut(P("M2 8 Q10 -2 24 6 Q12 16 2 8Z", color)) + "<path d='M3 8 L22 6' stroke='rgba(0,0,0,0.18)' stroke-width='1'/>");

/** A curly gust of wind. */
export const GUST_XML = svg(110, 24, "<path d='M2 14 Q20 4 38 12 T74 12 Q92 6 98 14 Q100 20 92 20' fill='none' stroke='#fffaf0' stroke-width='3' stroke-linecap='round' opacity='0.85'/>");
