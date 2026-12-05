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

// ---------- Landmark scenery ----------
// Each landmark can replace some of its region's layers, so the Banana Grove
// actually has banana plants and the Misty Waterfall has a waterfall.
// Layers it doesn't replace come from the region.

/** A banana plant: soft stem, big drooping leaves, a bunch of bananas and a purple flower. */
function bananaPlant(x: number, base: number, h: number, withBunch: boolean) {
  const top = base - h;
  let out = cut(P("M" + (x - 7) + " " + base + " Q" + (x - 4) + " " + (base - h * 0.5) + " " + (x - 3) + " " + top +
    " L" + (x + 3) + " " + top + " Q" + (x + 4) + " " + (base - h * 0.5) + " " + (x + 7) + " " + base + "Z", "#9bb86a"));
  const leaves: [number, string][] = [[-160, "#5e9e4e"], [-125, "#78b85e"], [-95, "#6aae56"], [-60, "#78b85e"], [-25, "#5e9e4e"]];
  leaves.forEach(([deg, color]) => {
    out += cut("<g transform='translate(" + x + " " + top + ") rotate(" + deg + ")'>" +
      P("M0 0 Q16 -13 48 -8 Q57 -2 54 5 Q26 9 0 0Z", color) +
      "<path d='M2 0 Q26 -3 52 0' fill='none' stroke='#4a8a40' stroke-width='1.5'/></g>");
  });
  if (withBunch) {
    let bunch = "";
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const bx = x + 8 + c * 6 - r * 2, by = top + 16 + r * 9;
      bunch += "<path d='M" + bx + " " + by + " q5 -2 9 3 q-5 0 -9 -3z' fill='#f2cc3a'/>";
    }
    out += cut(bunch) + cut(P("M" + (x + 14) + " " + (top + 44) + " q-6 8 0 16 q6 -8 0 -16z", "#8a3a6a"));
  }
  return out;
}

/** Round leafy bushes. */
function bushes(xs: number[], base: number, colors: string[]) {
  return xs.map((x, i) => {
    const r = 16 + (i % 3) * 5;
    return cut(P("M" + (x - r) + " " + base + " Q" + (x - r) + " " + (base - r * 1.5) + " " + x + " " + (base - r * 1.5) +
      " Q" + (x + r) + " " + (base - r * 1.5) + " " + (x + r) + " " + base + "Z", colors[i % colors.length]));
  }).join("");
}

const flowers = (xs: number[], y: number) =>
  xs.map((x, i) => cut(circle(x, y - (i % 2) * 4, 3.2, ["#f4a6c8", "#fffaf0", "#f2cc3a"][i % 3]))).join("");

/** A fallen log with tree rings on the end. */
function fallenLog(x: number, base: number) {
  return cut(rect(x, base - 16, 74, 16, 8, "#9a6a45")) + cut(ellipse(x + 74, base - 8, 7, 8, "#c99a6a")) +
    "<ellipse cx='" + (x + 74) + "' cy='" + (base - 8) + "' rx='3.5' ry='4' fill='none' stroke='#9a6a45' stroke-width='1.2'/>" +
    cut(P("M" + (x + 20) + " " + (base - 16) + " q4 -10 10 -6 q-6 1 -10 6z", "#6aae56"));
}

/** A giant teak: thick buttressed trunk, spreading branches and big olive leaves. */
function giantTeak(x: number, base: number) {
  const trunk = "M" + (x - 34) + " " + base + " Q" + (x - 16) + " " + (base - 20) + " " + (x - 14) + " " + (base - 60) +
    " L" + (x - 12) + " " + (base - 92) + " L" + (x + 12) + " " + (base - 92) + " L" + (x + 14) + " " + (base - 60) +
    " Q" + (x + 16) + " " + (base - 20) + " " + (x + 34) + " " + base + "Z";
  const branches = line("M" + (x - 6) + " " + (base - 88) + " Q" + (x - 30) + " " + (base - 100) + " " + (x - 54) + " " + (base - 104) +
    " M" + (x + 6) + " " + (base - 88) + " Q" + (x + 30) + " " + (base - 102) + " " + (x + 56) + " " + (base - 106), "#7a5a3c", 7);
  const crown = [[-60, -112, 28, "#5f8f4a"], [-22, -126, 32, "#6f9e52"], [22, -124, 32, "#5f8f4a"], [60, -112, 28, "#6f9e52"], [0, -108, 30, "#7aa55a"]]
    .map(([dx, dy, r, c]) => cut(circle(x + (dx as number), base + (dy as number), r as number, c as string))).join("");
  const bigLeaves = [[-44, -96], [28, -100], [62, -98]].map(([dx, dy]) =>
    cut(P("M" + (x + dx) + " " + (base + dy) + " q10 -10 22 -2 q-10 10 -22 2z", "#8cb562"))).join("");
  return cut(P(trunk, "#8a6040")) + cut(branches) + crown + bigLeaves +
    line("M" + (x - 4) + " " + (base - 20) + " Q" + x + " " + (base - 60) + " " + (x - 2) + " " + (base - 96), "#6e4c30", 2);
}

/** Green cliffs with a waterfall pouring into a misty pool (fills a 600-wide far layer). */
function waterfallCliffs(w: number, h: number) {
  const fx = w / 2, top = 34;
  const hills = ridge(w, h, 118, 30, 40, "#a6d39a", 2);
  const rock = cut(P("M" + (fx - 150) + " " + (h + 20) + " L" + (fx - 130) + " 90 Q" + (fx - 100) + " " + (top + 16) + " " + (fx - 26) + " " + top +
    " L" + (fx + 26) + " " + top + " Q" + (fx + 96) + " " + (top + 12) + " " + (fx + 128) + " 86 L" + (fx + 150) + " " + (h + 20) + "Z", "#7aa874"));
  const moss = cut(P("M" + (fx - 118) + " 70 Q" + (fx - 96) + " " + (top + 8) + " " + (fx - 26) + " " + (top - 2) + " L" + (fx - 24) + " " + (top + 14) +
    " Q" + (fx - 90) + " " + (top + 26) + " " + (fx - 112) + " 84Z", "#9ccb88")) +
    cut(P("M" + (fx + 26) + " " + (top - 2) + " Q" + (fx + 94) + " " + (top + 6) + " " + (fx + 116) + " 68 L" + (fx + 112) + " 82 Q" + (fx + 88) + " " + (top + 22) + " " + (fx + 24) + " " + (top + 14) + "Z", "#9ccb88"));
  let fall = cut(rect(fx - 20, top, 40, h - top - 26, 4, "#bfe3f2"));
  for (let i = 0; i < 5; i++) {
    const x = fx - 14 + i * 7;
    fall += line("M" + x + " " + (top + 4) + " Q" + (x + 3) + " " + (h * 0.5) + " " + (x - 1) + " " + (h - 34), "#fffaf0", 2);
  }
  const pool = cut(ellipse(fx, h - 26, 62, 9, "#8fcbe8"));
  const mist = [[-30, h - 34, 16], [0, h - 40, 20], [30, h - 34, 15], [-52, h - 28, 12], [54, h - 28, 12]]
    .map(([dx, y, r]) => "<circle cx='" + (fx + dx) + "' cy='" + y + "' r='" + r + "' fill='#ffffff' opacity='0.6'/>").join("");
  return hills + rock + moss + fall + pool + mist;
}

export const STOP_SCENERY: Partial<Record<string, Partial<RegionArt>>> = {
  // Kerala Forest
  nursery: {
    mid: L(520, 170, roll(520, 170, 154, 8, "#74b57d") + bushes([40, 110, 300, 420, 490], 164, ["#5e9e5a", "#6fae5e", "#4f8f4e"]) +
      fern(180, 166, "#56a06c") + fallenLog(220, 166) + fern(380, 166, "#56a06c") + flowers([70, 96, 150, 330, 352, 460], 150) +
      lollipop(260, 158, 20, "#3f8a5a", "#56a06c")),
  },
  banana: {
    mid: L(520, 170, roll(520, 170, 154, 8, "#74b57d") + bananaPlant(60, 168, 92, true) + bananaPlant(170, 168, 72, false) +
      bananaPlant(290, 168, 100, true) + bananaPlant(410, 168, 84, true) + bananaPlant(490, 168, 66, false)),
  },
  waterfall: {
    far: L(600, 180, waterfallCliffs(600, 180)),
    mid: L(520, 170, roll(520, 170, 156, 8, "#74b57d") + fern(60, 166, "#56a06c") + stones([120, 150, 380, 410], 160) +
      palm(220, 168, 96) + fern(320, 166, "#56a06c") + fern(470, 166, "#3f8a5a")),
  },
  teak: {
    mid: L(520, 170, roll(520, 170, 154, 8, "#74b57d") + lollipop(60, 166, 18, "#3f8a5a", "#56a06c") + giantTeak(250, 168) +
      lollipop(440, 166, 22, "#3f8a5a", "#56a06c") + fern(150, 166, "#56a06c") + fern(360, 166, "#56a06c")),
  },
};

// ---------- Pieces for the other regions' landmarks ----------

/** Place a group drawn in local coordinates (base line at y = 0). */
const at = (x: number, y: number, body: string, s = 1, flip = false) =>
  "<g transform='translate(" + x + " " + y + ") scale(" + (flip ? -s : s) + " " + s + ")'>" + body + "</g>";
const strokeLine = (d: string, color: string, w: number) => "<path d='" + d + "' fill='none' stroke='" + color + "' stroke-width='" + w + "' stroke-linecap='round'/>";

/** Water across the bottom of a 520-wide middle layer. */
const waterStrip = (y: number, color = "#8fcbe8") =>
  cut(P("M-30 " + y + " Q130 " + (y - 4) + " 260 " + y + " Q390 " + (y + 4) + " 550 " + y + " L550 190 L-30 190Z", color)) +
  ripples([40, 180, 330, 450], y + 6, "#cbe9f4");
const pond = (x: number, y: number, rx: number, ry: number) => cut(ellipse(x, y, rx, ry, "#8fcbe8")) + ripples([x - rx * 0.6, x + rx * 0.1], y - 2, "#cbe9f4");

// animals (face left, feet at y = 0)
const giraffe = () => cut(
  [[-14, -46], [-4, -46], [12, -46], [20, -46]].map(([x, y]) => rect(x, y, 5, 46, 2, "#d99a40")).join("") +
  ellipse(2, -52, 24, 12, "#e5ab4e") + P("M-16 -56 L-36 -118 L-26 -120 L-6 -58Z", "#e5ab4e") + ellipse(-36, -120, 10, 5, "#e5ab4e") +
  [[-4, -54], [8, -50], [-14, -48], [-24, -90], [-30, -104], [14, -56]].map(([x, y]) => circle(x, y, 3.2, "#a8692a")).join("") +
  strokeLine("M-34 -125 l-2 -6 M-30 -125 l2 -6", "#a8692a", 2));
const hippoHead = () => cut(ellipse(0, -6, 24, 10, "#8f86a6") + ellipse(-18, -8, 10, 8, "#a79fbd") + circle(4, -15, 4, "#8f86a6") + circle(14, -14, 4, "#8f86a6") +
  circle(-14, -10, 1.6, "#3a3346") + circle(-22, -10, 1.6, "#3a3346"));
const quadruped = (body: string, legs: string, w: number, h: number) =>
  [[-w * 0.6, 0], [-w * 0.3, 0], [w * 0.3, 0], [w * 0.6, 0]].map(([x]) => rect(x - 3, -h, 6, h, 2, legs)).join("") + body;
const camel = () => cut(quadruped(ellipse(0, -52, 26, 13, "#d6a96a") + circle(2, -66, 12, "#d6a96a") +
  P("M-22 -56 Q-34 -80 -40 -96 L-32 -98 Q-24 -78 -12 -60Z", "#d6a96a") + ellipse(-40, -98, 9, 5, "#d6a96a"), "#c4935a", 18, 44));
const rhino = () => cut(quadruped(ellipse(0, -26, 30, 16, "#9a9aa2") + ellipse(-32, -24, 13, 10, "#9a9aa2") +
  P("M-42 -30 L-46 -46 L-36 -32Z", "#e8e2d6") + circle(-26, -36, 3, "#8a8a92"), "#88888f", 20, 16));
const deer = () => cut(quadruped(ellipse(0, -32, 18, 9, "#b07a4a") + P("M-12 -36 L-20 -52 L-14 -54 L-6 -38Z", "#b07a4a") + ellipse(-20, -54, 7, 4, "#b07a4a") +
  strokeLine("M-18 -58 l-4 -10 l-4 -2 M-22 -64 l3 -4 M-16 -58 l2 -10 l4 -2", "#7a5a3c", 1.6), "#9a6a40", 12, 28));
const croc = () => cut(P("M-40 -2 Q-36 -8 -20 -8 L20 -7 Q36 -6 46 -2 Q30 2 -20 2 Q-36 2 -40 -2Z", "#5f7a4a") +
  [-14, -4, 6, 16, 26].map((x) => P("M" + x + " -8 l3 -4 l3 4z", "#4f6a3e")).join("") + circle(-24, -9, 2, "#e8e080"));
const gorilla = () => cut(ellipse(0, -26, 22, 24, "#3d3a3f") + circle(-6, -54, 12, "#3d3a3f") + ellipse(-9, -51, 6, 5, "#6a6270") +
  rect(-24, -34, 9, 34, 4, "#3d3a3f") + rect(14, -30, 9, 30, 4, "#3d3a3f") + circle(-12, -56, 1.6, "#ffffff"));
const orangutan = () => cut(strokeLine("M-10 -30 Q-24 -60 -18 -92 M10 -30 Q26 -64 20 -92", "#c0602a", 6) + ellipse(0, -22, 14, 18, "#d0703a") +
  circle(0, -46, 10, "#d0703a") + ellipse(0, -44, 6, 5, "#e8b48a") + strokeLine("M-6 -6 l-4 10 M6 -6 l4 10", "#c0602a", 5));
const hornbill = () => cut(ellipse(0, -10, 14, 9, "#2e2e33") + circle(-12, -16, 6, "#2e2e33") + P("M-16 -18 Q-34 -16 -40 -8 Q-28 -12 -16 -13Z", "#f2b83a") +
  P("M-16 -22 Q-28 -26 -32 -18 L-18 -19Z", "#e2573a") + P("M12 -8 L30 -2 L12 -4Z", "#ffffff") + circle(-13, -18, 1.4, "#ffffff"));
const eagle = () => cut(ellipse(0, -14, 9, 13, "#6b4a30") + circle(0, -30, 7, "#ffffff") + P("M-6 -30 L-12 -28 L-6 -26Z", "#f2b83a") + rect(-5, -2, 10, 4, 1, "#f2b83a"));
const frog = () => cut(ellipse(0, -6, 10, 6, "#6fb35a") + circle(-5, -12, 3.5, "#6fb35a") + circle(5, -12, 3.5, "#6fb35a") + circle(-5, -12, 1.4, "#2a2a2a") + circle(5, -12, 1.4, "#2a2a2a"));
const butterfly = (c: string) => cut(ellipse(-5, -4, 6, 4, c) + ellipse(5, -4, 6, 4, c) + ellipse(-4, 2, 4, 3, c) + ellipse(4, 2, 4, 3, c) + rect(-1, -7, 2, 11, 1, "#3a3a3a"));
const person = (c: string) => circle(0, -26, 4, "#8a5a3a") + P("M-5 -20 L5 -20 L4 -6 L-4 -6Z", c) + strokeLine("M-2 -6 L-3 0 M2 -6 L3 0", "#5a3b1c", 2);
const pawPrints = (xs: number[], y: number) => xs.map((x, i) => {
  const yy = y + (i % 2) * 8;
  return "<g opacity='0.55'>" + ellipse(x, yy, 5, 4, "#8a6a40") + [-5, -2, 2, 5].map((dx) => circle(x + dx, yy - 6, 1.6, "#8a6a40")).join("") + "</g>";
}).join("");

// plants
function lotus(x: number, y: number, s = 1) {
  return cut(at(x, y, ellipse(0, 0, 18, 5, "#5e9e5a") + P("M0 -2 Q-12 -10 -10 -20 Q-4 -12 0 -16 Q4 -12 10 -20 Q12 -10 0 -2Z", "#f4a6c8") +
    P("M0 -4 Q-4 -14 0 -24 Q4 -14 0 -4Z", "#f9c6dc"), s));
}
function deadTree(x: number, base: number, h: number) {
  return cut(strokeLine("M" + x + " " + base + " L" + x + " " + (base - h) + " M" + x + " " + (base - h * 0.6) + " L" + (x - 24) + " " + (base - h * 0.85) +
    " M" + x + " " + (base - h * 0.75) + " L" + (x + 22) + " " + (base - h) + " M" + (x - 24) + " " + (base - h * 0.85) + " l-8 -10", "#8a6a4a", 5));
}
function mushroom(x: number, base: number, s: number, cap: string) {
  return cut(at(x, base, rect(-4, -18, 8, 18, 3, "#f1e7d6") + P("M-16 -16 Q-16 -34 0 -34 Q16 -34 16 -16Z", cap) +
    circle(-6, -25, 2.6, "#fffaf0") + circle(5, -28, 2, "#fffaf0") + circle(8, -20, 1.8, "#fffaf0"), s));
}
function rafflesia(x: number, base: number) {
  let petals = "";
  for (let i = 0; i < 5; i++) petals += "<g transform='rotate(" + i * 72 + ")'>" + ellipse(0, -16, 12, 14, "#c8402e") + circle(-3, -20, 2, "#f1d6c8") + circle(4, -14, 1.6, "#f1d6c8") + "</g>";
  return cut(at(x, base - 12, "<g transform='scale(1 0.55)'>" + petals + circle(0, 0, 9, "#8a2a20") + circle(0, 0, 5, "#5a1a14") + "</g>"));
}
const tallGrass = (xs: number[], base: number, h: number) =>
  xs.map((x, i) => grassClump(x, base, h * (0.85 + (i % 3) * 0.12), i % 2 ? ["#c9d27a", "#a7b85e"] : ["#b9c46a", "#9fb055"])).join("");
const shadeTree = (x: number, base: number) =>
  cut(rect(x - 2, base - 70, 4, 70, 1, "#8a6a4a")) + cut(ellipse(x, base - 74, 34, 9, "#6a9a52"));
const cinnamonTree = (x: number, base: number, s: number) =>
  cut(at(x, base, rect(-3, -40, 6, 40, 2, "#b0663a") + circle(-10, -46, 14, "#7aa55a") + circle(8, -50, 15, "#c46a4a") + circle(0, -60, 13, "#8cb562"), s));

// buildings and things
function pagoda(x: number, base: number) {
  return cut(at(x, base, rect(-40, -26, 80, 26, 2, "#f1e2c2") + rect(-10, -22, 20, 22, 8, "#8a5a3a") +
    P("M-50 -26 L-30 -46 L30 -46 L50 -26Z", "#d9583a") + P("M-38 -46 L-22 -64 L22 -64 L38 -46Z", "#e9744a") +
    P("M-26 -64 L-12 -80 L12 -80 L26 -64Z", "#d9583a") + P("M-4 -80 L0 -104 L4 -80Z", "#f2b83a")));
}
function bambooBridge(x0: number, x1: number, y: number) {
  let posts = "";
  for (let x = x0; x <= x1; x += 40) posts += rect(x - 2, y - 18, 4, 40, 1, "#9a7a3a");
  return cut(posts + rect(x0 - 10, y, x1 - x0 + 20, 6, 2, "#c4a04a") + strokeLine("M" + x0 + " " + (y - 16) + " L" + x1 + " " + (y - 16), "#9a7a3a", 3));
}
const canoe = (x: number, y: number, w: number, color = "#8a5a3a") =>
  cut(P("M" + (x - w / 2) + " " + (y - 6) + " Q" + x + " " + (y + 8) + " " + (x + w / 2) + " " + (y - 6) + "Z", color));
const sailboat = (x: number, y: number) => canoe(x, y, 70, "#7a5a3c") + cut(rect(x - 1, y - 60, 3, 56, 1, "#6a4a30")) + cut(P("M" + (x + 2) + " " + (y - 58) + " L" + (x + 34) + " " + (y - 12) + " L" + (x + 2) + " " + (y - 12) + "Z", "#fffaf0"));
const houseboat = (x: number, y: number) => canoe(x, y, 110, "#7a5a3c") + cut(P("M" + (x - 40) + " " + (y - 6) + " Q" + (x - 40) + " " + (y - 34) + " " + x + " " + (y - 36) + " Q" + (x + 40) + " " + (y - 34) + " " + (x + 40) + " " + (y - 6) + "Z", "#d9b36a")) +
  cut(rect(x - 14, y - 22, 28, 12, 6, "#6a4a30"));
const hut = (x: number, base: number, w: number, wall: string, roof: string) =>
  cut(rect(x - w / 2, base - w * 0.6, w, w * 0.6, 2, wall)) + cut(P("M" + (x - w * 0.65) + " " + (base - w * 0.55) + " L" + x + " " + (base - w * 1.1) + " L" + (x + w * 0.65) + " " + (base - w * 0.55) + "Z", roof)) +
  cut(rect(x - 5, base - 16, 10, 16, 4, "#6a4a30"));
const stiltHut = (x: number, base: number) =>
  cut(strokeLine("M" + (x - 18) + " " + base + " L" + (x - 18) + " " + (base - 30) + " M" + (x + 18) + " " + base + " L" + (x + 18) + " " + (base - 30) + " M" + x + " " + base + " L" + x + " " + (base - 30), "#8a6a4a", 4)) +
  hut(x, base - 30, 50, "#d9b36a", "#a8823a");
const mudHouse = (x: number, base: number, w: number) =>
  cut(P("M" + (x - w / 2) + " " + base + " L" + (x - w / 2) + " " + (base - w * 0.55) + " Q" + x + " " + (base - w * 0.75) + " " + (x + w / 2) + " " + (base - w * 0.55) + " L" + (x + w / 2) + " " + base + "Z", "#c98b5e")) +
  cut(rect(x - 5, base - 14, 10, 14, 4, "#6a4a30")) + strokeLine("M" + (x - w / 2 + 4) + " " + (base - w * 0.5) + " l-6 -4 M" + (x + w / 2 - 4) + " " + (base - w * 0.5) + " l6 -4", "#8a6a4a", 2);
const tent = (x: number, base: number) => cut(P("M" + (x - 34) + " " + base + " L" + x + " " + (base - 44) + " L" + (x + 34) + " " + base + "Z", "#e8d2a8")) +
  cut(P("M" + (x - 8) + " " + base + " L" + x + " " + (base - 30) + " L" + (x + 8) + " " + base + "Z", "#8a5a3a"));
const campfire = (x: number, base: number) => cut(strokeLine("M" + (x - 10) + " " + base + " L" + (x + 10) + " " + (base - 4) + " M" + (x + 10) + " " + base + " L" + (x - 10) + " " + (base - 4), "#7a5a3c", 4)) +
  cut(P("M" + (x - 8) + " " + (base - 4) + " Q" + (x - 6) + " " + (base - 22) + " " + x + " " + (base - 28) + " Q" + (x + 6) + " " + (base - 18) + " " + (x + 8) + " " + (base - 4) + "Z", "#f2a33a")) +
  P("M" + (x - 3) + " " + (base - 5) + " Q" + x + " " + (base - 16) + " " + (x + 3) + " " + (base - 5) + "Z", "#f2d46a");
const stars = (pts: number[][]) => pts.map(([x, y]) => P("M" + x + " " + (y - 5) + " L" + (x + 1.5) + " " + (y - 1.5) + " L" + (x + 5) + " " + y + " L" + (x + 1.5) + " " + (y + 1.5) + " L" + x + " " + (y + 5) + " L" + (x - 1.5) + " " + (y + 1.5) + " L" + (x - 5) + " " + y + " L" + (x - 1.5) + " " + (y - 1.5) + "Z", "#fff1b8")).join("");
function handRocks(x: number, base: number) {
  const fingers = [[-46, 70], [-22, 96], [2, 104], [26, 92], [50, 64]];
  return cut(P("M" + (x - 80) + " " + base + " Q" + (x - 70) + " " + (base - 40) + " " + x + " " + (base - 44) + " Q" + (x + 70) + " " + (base - 40) + " " + (x + 80) + " " + base + "Z", "#c98b5e")) +
    fingers.map(([dx, h]) => cut(rect(x + dx - 10, base - h, 20, h - 20, 10, "#d39a6a"))).join("");
}
function lionRock(x: number, base: number) {
  return cut(P("M" + (x - 90) + " " + base + " L" + (x - 74) + " " + (base - 80) + " Q" + (x - 60) + " " + (base - 104) + " " + x + " " + (base - 106) +
    " Q" + (x + 60) + " " + (base - 104) + " " + (x + 74) + " " + (base - 80) + " L" + (x + 90) + " " + base + "Z", "#b07a5a")) +
    cut(rect(x - 30, base - 118, 60, 14, 2, "#f1e7d6")) + cut(P("M" + (x - 36) + " " + (base - 118) + " L" + x + " " + (base - 132) + " L" + (x + 36) + " " + (base - 118) + "Z", "#d9583a")) +
    cut(rect(x - 70, base - 26, 140, 26, 4, "#3f8a5a"));
}
function stiltFisher(x: number, y: number) {
  return cut(strokeLine("M" + x + " " + (y + 20) + " L" + x + " " + (y - 26) + " M" + (x - 10) + " " + (y - 22) + " L" + (x + 10) + " " + (y - 22), "#7a5a3c", 3)) +
    cut(at(x, y - 24, person("#e2574c"))) + strokeLine("M" + (x + 4) + " " + (y - 40) + " Q" + (x + 30) + " " + (y - 60) + " " + (x + 44) + " " + (y - 10), "#5a3b1c", 1.2);
}
function nineArches(y: number) {
  let d = "M-30 " + (y - 30) + " L550 " + (y - 30) + " L550 200 L-30 200Z";
  let holes = "";
  for (let x = 10; x < 540; x += 58) holes += P("M" + x + " 200 L" + x + " " + (y + 10) + " Q" + x + " " + (y - 14) + " " + (x + 20) + " " + (y - 14) + " Q" + (x + 40) + " " + (y - 14) + " " + (x + 40) + " " + (y + 10) + " L" + (x + 40) + " 200Z", "#a6d39a");
  return cut(P(d, "#c9b089")) + holes + cut(rect(140, y - 52, 120, 20, 4, "#3f6fb3")) + cut(rect(264, y - 52, 70, 20, 4, "#5b8fd6")) +
    cut(rect(336, y - 52, 70, 20, 4, "#5b8fd6")) + [160, 200, 240, 280, 300, 350, 380].map((x) => rect(x, y - 47, 8, 7, 1, "#fff1b8")).join("");
}
function marketStall(x: number, base: number, awning: string) {
  let stripes = "";
  for (let i = 0; i < 4; i++) stripes += rect(x - 36 + i * 18, base - 70, 9, 14, 0, "#fffaf0");
  return cut(strokeLine("M" + (x - 34) + " " + base + " L" + (x - 34) + " " + (base - 60) + " M" + (x + 34) + " " + base + " L" + (x + 34) + " " + (base - 60), "#7a5a3c", 3)) +
    cut(rect(x - 40, base - 72, 80, 16, 2, awning) + stripes) + cut(rect(x - 34, base - 26, 68, 10, 2, "#a8823a")) +
    [[-22, "#e2574c"], [-8, "#f2a33a"], [6, "#7a4a2a"], [20, "#e8c27a"]].map(([dx, c]) => cut(circle(x + (dx as number), base - 31, 6, c as string))).join("");
}
function gopuram(x: number, base: number) {
  const tiers = ["#e9b84a", "#e2574c", "#5b8fd6", "#6bb26b", "#f2a33a"];
  let out = cut(rect(x - 44, base - 30, 88, 30, 2, "#f1e2c2")) + cut(rect(x - 10, base - 24, 20, 24, 9, "#6a4a30"));
  tiers.forEach((c, i) => { const w = 40 - i * 7, y = base - 30 - i * 16; out += cut(P("M" + (x - w) + " " + y + " L" + (x - w + 5) + " " + (y - 16) + " L" + (x + w - 5) + " " + (y - 16) + " L" + (x + w) + " " + y + "Z", c)); });
  return out + cut(P("M" + (x - 6) + " " + (base - 110) + " Q" + x + " " + (base - 124) + " " + (x + 6) + " " + (base - 110) + "Z", "#f2b83a"));
}
const shipwreck = (x: number, base: number) =>
  cut(P("M" + (x - 60) + " " + (base - 4) + " L" + (x - 50) + " " + (base - 34) + " L" + (x + 56) + " " + (base - 22) + " L" + (x + 64) + " " + base + "Z", "#7a5a3c")) +
  cut(strokeLine("M" + (x - 4) + " " + (base - 30) + " L" + (x + 12) + " " + (base - 96) + " M" + (x - 2) + " " + (base - 70) + " L" + (x + 30) + " " + (base - 62), "#6a4a30", 4)) +
  strokeLine("M" + (x - 40) + " " + (base - 22) + " L" + (x + 40) + " " + (base - 14), "#5a3b1c", 1.5);
const fogBank = (y: number, w: number) => [0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => "<ellipse cx='" + w * t + "' cy='" + (y - (i % 2) * 8) + "' rx='" + (w * 0.16) + "' ry='16' fill='#ffffff' opacity='0.65'/>").join("");
const rainLines = (w: number, h: number) => {
  let out = "";
  for (let i = 0; i < 26; i++) { const x = (i * 97) % w, y = (i * 53) % (h - 30); out += strokeLine("M" + x + " " + y + " l-5 16", "#9cc7e6", 2); }
  return out;
};
const greyCloud = (x: number, y: number, s: number) => cut(at(x, y, P("M0 0 q4 -24 28 -20 q10 -20 36 -9 q22 -5 26 16 q16 4 11 16 h-96 q-12 -2 -5 -3z", "#9aa6b6"), s));
const crackedMud = (w: number) => {
  let out = band(22, 4, "#d9b98a");
  for (let i = 0; i < 9; i++) { const x = (i * 47) % w + 10, y = 30 + (i * 13) % 40; out += strokeLine("M" + x + " " + y + " l10 6 l-4 10 M" + (x + 10) + " " + (y + 6) + " l12 -4", "#a8865a", 1.5); }
  return out;
};
const seaGround = (sand: string) => band(22, 5, sand) + band(50, 5, "#7cc4d8") + ripples([30, 180, 300], 62, "#cbe9f4") + band(80, 3, "#6fb7d8");
/** A forest elephant or a member of the herd, scaled. */
const elephantAt = (x: number, base: number, s: number, color: string, flip = false) => (flip ? at(x, 0, bigElephant(0, base, s, color), 1, true) : bigElephant(x, base, s, color));

const OTHER_STOPS: Record<string, Partial<RegionArt>> = {
  // Thai Riverlands
  lotus: { mid: L(520, 170, roll(520, 170, 154, 8, "#c9a46f") + bamboo(30, 170) + waterStrip(146) + lotus(120, 150) + lotus(200, 156, 1.2) + lotus(300, 150) + lotus(380, 158, 1.1) + bamboo(450, 170)) },
  temple: { mid: L(520, 170, roll(520, 170, 152, 10, "#c9a46f") + bamboo(40, 170) + pagoda(260, 166) + lanterns(150, 370, 30) + bamboo(450, 170)) },
  bridge: { mid: L(520, 170, roll(520, 170, 152, 10, "#c9a46f") + bamboo(20, 170) + waterStrip(150) + bambooBridge(110, 410, 128) + bamboo(450, 170)) },
  // Serengeti
  acacia: { mid: L(520, 170, roll(520, 170, 156, 8, "#d9ae62") + acacia(130, 168) + at(300, 166, giraffe()) + acacia(440, 168)) },
  waterhole: { mid: L(520, 170, roll(520, 170, 156, 8, "#d9ae62") + pond(250, 156, 150, 16) + at(200, 160, hippoHead()) + at(270, 162, hippoHead(), 0.9, true) + at(330, 158, hippoHead(), 0.8) + acacia(470, 168)) },
  kili: {
    far: L(600, 180, ridge(600, 180, 146, 8, 60, "#e5b680", 1) + peak(220, 160, 220, 150, "#c99a76") + peak(420, 160, 110, 80, "#d6a982")),
    mid: L(520, 170, roll(520, 170, 156, 8, "#d9ae62") + acacia(100, 168) + grassTri([220, 260, 380], 158, "#b8903b") + at(420, 166, giraffe(), 0.7)),
  },
  // Okavango Delta
  delta: { mid: L(520, 170, roll(520, 170, 154, 8, "#9cc77a") + palm(70, 164, 90) + waterStrip(150, "#7cc4d8") + lilies([180, 260, 340], 158) + at(260, 156, frog()) + reeds(420, 160) + reeds(460, 162)) },
  lily: { mid: L(520, 170, waterStrip(140, "#7cc4d8") + lilies([40, 110, 170, 240, 300, 370, 430, 490], 150) + lilies([80, 200, 320, 450], 162) + reeds(20, 150) + reeds(500, 150)) },
  mokoro: { mid: L(520, 170, roll(520, 170, 152, 8, "#9cc77a") + reeds(60, 156) + waterStrip(146, "#7cc4d8") + canoe(260, 154, 120) + cut(at(240, 148, person("#5b8fd6"))) +
    strokeLine("M232 114 L262 170", "#7a5a3c", 2.5) + reeds(440, 156)) },
  eagle: { mid: L(520, 170, roll(520, 170, 154, 8, "#9cc77a") + deadTree(260, 166, 120) + at(282, 47, eagle()) + reeds(100, 162) + reeds(420, 162) + palm(480, 166, 80)) },
  palmisle: { mid: L(520, 170, waterStrip(150, "#7cc4d8") + cut(ellipse(260, 152, 130, 14, "#cfd98f")) + palm(190, 150, 96) + palm(260, 148, 116) + palm(330, 150, 88) + reeds(40, 160) + reeds(490, 160)) },
  floodplain: {
    far: L(600, 180, cut(circle(230, 118, 34, "#f59a6a")) + ridge(600, 180, 136, 10, 60, "#d9a3b8", 3)),
    mid: L(520, 170, roll(520, 170, 154, 6, "#b99a7a") + reeds(60, 160) + at(220, 160, rhino().split("#9a9aa2").join("#5a4a4a").split("#88888f").join("#4a3a3a"), 0.9) + at(320, 160, rhino().split("#9a9aa2").join("#5a4a4a").split("#88888f").join("#4a3a3a"), 0.75, true) + reeds(470, 160)),
  },
  // Namib Desert
  dune: { far: L(600, 180, dunes(600, 180, 150, 110, "#e0875a", "#c9714a")), mid: L(520, 170, dunes(520, 170, 160, 50, "#eca36d", "#d98f5c")) },
  quiver: { mid: L(520, 170, dunes(520, 170, 162, 30, "#eca36d", "#d98f5c") + quiverTree(70, 164) + quiverTree(190, 160) + quiverTree(320, 164) + quiverTree(450, 160)) },
  riverbed: { mid: L(520, 170, dunes(520, 170, 160, 26, "#eca36d", "#d98f5c") + deadTree(120, 164, 70) + deadTree(380, 164, 56)), ground: L(400, 90, crackedMud(400) + band(80, 3, "#d9b98a")) },
  fog: { far: L(600, 180, dunes(600, 180, 140, 70, "#e8a57e", "#d99068") + fogBank(120, 600)), mid: L(520, 170, dunes(520, 170, 162, 24, "#eca36d", "#d98f5c") + fogBank(150, 520)) },
  shipwreck: { mid: L(520, 170, dunes(520, 170, 164, 18, "#f2c48d", "#e0a46a") + shipwreck(260, 166)), ground: L(400, 90, seaGround("#f2c48d")) },
  spring: { mid: L(520, 170, dunes(520, 170, 162, 24, "#eca36d", "#d98f5c") + pond(260, 160, 120, 12) + palm(170, 160, 90) + palm(350, 160, 100) + reeds(240, 160)) },
  // Congo Rainforest
  tunnel: { mid: L(520, 170, bigTree(90, 170, 120, "#2f6a3e", "#4f8f55") + bigTree(430, 170, 120, "#2f6a3e", "#4f8f55") + cut(P("M110 60 Q260 -30 410 60 Q260 10 110 60Z", "#3f7a4a")) + vines(200, 30, 90) + vines(320, 30, 80) + fern(260, 170, "#5e9e5a")) },
  gorilla: { mid: L(520, 170, bigTree(90, 170, 120, "#2f6a3e", "#4f8f55") + fern(200, 170, "#5e9e5a") + at(300, 168, gorilla()) + fern(400, 170, "#6fae5e") + vines(470, 40, 80)) },
  mushroom: { mid: L(520, 170, bigTree(80, 170, 110, "#2f6a3e", "#4f8f55") + fallenLog(170, 168) + mushroom(270, 168, 1.6, "#e2574c") + mushroom(310, 168, 1.1, "#f2a33a") + mushroom(350, 168, 1.3, "#e2574c") + fern(450, 170, "#5e9e5a")) },
  butterfly: { mid: L(520, 170, bigTree(70, 170, 110, "#2f6a3e", "#4f8f55") + waterStrip(156, "#7fb7c8") + fern(170, 160, "#5e9e5a") + fern(400, 160, "#5e9e5a") +
    [[230, 100, "#f2a33a"], [270, 80, "#5b8fd6"], [310, 110, "#e2574c"], [350, 70, "#f2c94c"], [290, 130, "#9b6bd6"]].map(([x, y, c]) => at(x as number, y as number, butterfly(c as string))).join("")) },
  rainy: { mid: L(520, 170, bigTree(100, 170, 125, "#2f6a3e", "#4f8f55") + bigTree(400, 170, 115, "#2f6a3e", "#4f8f55") + fern(250, 170, "#5e9e5a") + rainLines(520, 170)) },
  bai: { mid: L(520, 170, bigTree(40, 170, 110, "#2f6a3e", "#4f8f55") + cut(ellipse(260, 160, 160, 14, "#9b7a55")) + elephantAt(200, 162, 0.55, "#8a7a6a") + elephantAt(330, 164, 0.7, "#7a6a5a", true) + bigTree(490, 170, 110, "#2f6a3e", "#4f8f55")) },
  // Sahel Plains
  hand: { far: L(600, 180, ridge(600, 180, 142, 8, 60, "#e2b37e", 2) + handRocks(210, 144)), mid: L(520, 170, roll(520, 170, 156, 6, "#e3c27e") + acacia(110, 168) + grassTri([300, 360], 158, "#c9a44f")) },
  village: { mid: L(520, 170, roll(520, 170, 156, 6, "#e3c27e") + mudHouse(140, 164, 60) + mudHouse(230, 166, 48) + mudHouse(320, 164, 64) + baobab(450, 166)) },
  baobab: { mid: L(520, 170, roll(520, 170, 156, 6, "#e3c27e") + at(260, 166, baobab(0, 0), 1.35) + baobab(80, 166) + grassTri([400, 460], 158, "#c9a44f")) },
  caravan: { mid: L(520, 170, dunes(520, 170, 162, 26, "#e9c88e", "#d8b077") + at(160, 160, camel()) + at(260, 162, camel(), 0.95) + at(360, 160, camel(), 0.9)) },
  lake: { mid: L(520, 170, roll(520, 170, 156, 6, "#e3c27e") + pond(260, 158, 170, 16) + reeds(80, 160) + reeds(440, 160) + strokeLine("M200 70 q6 -6 12 0 q6 -6 12 0 M260 54 q5 -5 10 0 q5 -5 10 0", "#5a4a3a", 2)) },
  stars: {
    far: L(600, 180, stars([[60, 30], [140, 60], [220, 20], [300, 50], [380, 26], [460, 64], [540, 30], [100, 100], [500, 100]]) + ridge(600, 180, 142, 8, 60, "#5a4a6a", 2)),
    mid: L(520, 170, roll(520, 170, 156, 6, "#a88a6a") + tent(180, 164) + campfire(260, 166) + tent(360, 164) + at(300, 164, camel(), 0.7)),
  },
  // Sri Lankan Hills
  tea: { mid: L(520, 170, teaRow(-10, 530, 120, 12, "#4f8f4e") + teaRow(10, 530, 140, 12, "#5e9e5a") + teaRow(-20, 530, 160, 13, "#6fae5e") + cut(at(250, 150, person("#e2574c"))) + cut(at(380, 130, person("#f2a33a")))) },
  cinnamon: { mid: L(520, 170, roll(520, 170, 152, 8, "#7fbf7a") + cinnamonTree(60, 166, 1.1) + cinnamonTree(160, 166, 0.9) + cinnamonTree(260, 166, 1.2) + cinnamonTree(360, 166, 1) + cinnamonTree(460, 166, 1.1)) },
  gathering: { mid: L(520, 170, roll(520, 170, 152, 8, "#7fbf7a") + pond(260, 160, 200, 12) + elephantAt(110, 162, 0.6, "#8d9db8") + elephantAt(250, 164, 0.75, "#a9b8d0", true) + elephantAt(390, 162, 0.6, "#8d9db8")) },
  lionrock: { far: L(600, 180, roll(600, 180, 128, 22, "#8fc48a") + lionRock(220, 150)), mid: L(520, 170, roll(520, 170, 152, 8, "#7fbf7a") + palm(80, 164, 96) + palm(440, 166, 86)) },
  stilt: { mid: L(520, 170, waterStrip(130, "#7cc4d8") + stiltFisher(130, 130) + stiltFisher(260, 136) + stiltFisher(390, 128)), ground: L(400, 90, seaGround("#efd49e")) },
  arches: { mid: L(520, 170, roll(520, 170, 152, 8, "#7fbf7a") + nineArches(110) + palm(20, 170, 90) + palm(500, 170, 90)) },
  // Assam Grasslands
  tallgrass: { mid: L(520, 170, tallGrass([20, 80, 140, 200, 260, 320, 380, 440, 500], 170, 130)) },
  rhino: { mid: L(520, 170, roll(520, 170, 156, 6, "#a7c26a") + tallGrass([40, 110, 420, 490], 168, 100) + at(270, 166, rhino(), 1.4)) },
  estate: { mid: L(520, 170, teaRow(-10, 530, 150, 12, "#5e9e5a") + teaRow(-20, 530, 166, 13, "#6fae5e") + shadeTree(120, 150) + shadeTree(300, 150) + shadeTree(460, 150)) },
  brahmaputra: { mid: L(520, 170, waterStrip(120, "#9cc9dd") + sailboat(220, 140) + canoe(380, 150, 60) + tallGrass([20, 500], 130, 60)) },
  stilthouse: { mid: L(520, 170, roll(520, 170, 156, 6, "#a7c26a") + bamboo(40, 170) + stiltHut(180, 166) + stiltHut(320, 166) + bamboo(440, 170)) },
  swampdeer: { mid: L(520, 170, roll(520, 170, 156, 6, "#a7c26a") + pond(260, 160, 150, 14) + at(200, 158, deer()) + at(310, 160, deer(), 0.9, true) + reeds(60, 160) + reeds(470, 160)) },
  // Nepal Terai
  sal: { mid: L(520, 170, [20, 80, 140, 200, 260, 320, 380, 440, 500].map((x, i) => pine(x, 168, 1.1 + (i % 3) * 0.12)).join("")) },
  flags: { mid: L(520, 170, roll(520, 170, 156, 6, "#b2c98a") + pine(40, 168, 1) + strokeLine("M90 96 Q260 140 430 96 M90 110 Q260 154 430 110", "#8a6a4a", 2) + prayerFlags(90, 430, 60) + pine(480, 168, 1)) },
  croc: { mid: L(520, 170, roll(520, 170, 152, 6, "#b2c98a") + waterStrip(146, "#9fd0e0") + at(180, 158, croc()) + at(360, 162, croc(), 1.2, true) + pine(40, 168, 0.9) + pine(490, 168, 0.9)) },
  tharu: { mid: L(520, 170, roll(520, 170, 156, 6, "#b2c98a") + hut(140, 166, 60, "#e8d2a8", "#b8903b") + hut(260, 166, 50, "#d9b36a", "#a8823a") + hut(370, 166, 58, "#e8d2a8", "#b8903b") + petals([200, 230, 300, 330], 160)) },
  tiger: { mid: L(520, 170, tallGrass([20, 90, 160, 360, 430, 500], 170, 110) + pine(260, 168, 1.2)), ground: L(400, 90, band(22, 5, "#c9d6a0") + pawPrints([60, 110, 160, 210, 260, 310], 46) + band(80, 3, "#a9c48a")) },
  himalaya: { far: L(600, 180, peak(100, 160, 120, 150, "#9fb0c8") + peak(300, 160, 160, 170, "#8fa0ba") + peak(500, 160, 130, 150, "#9fb0c8") + ridge(600, 180, 150, 8, 50, "#c9d6a0", 2)) },
  // Borneo Rainforest
  mangrove: { mid: L(520, 170, waterStrip(150, "#a98a5e") + mangrove(80, 166) + mangrove(200, 168) + mangrove(320, 166) + mangrove(440, 168)) },
  orangutan: { mid: L(520, 170, bigTree(140, 170, 130, "#2f6a3e", "#5e9e5a") + strokeLine("M150 46 Q260 40 380 60", "#7a5a3c", 5) + at(270, 144, orangutan()) + vines(340, 60, 70) + fern(440, 170, "#5e9e5a")) },
  hornbill: { mid: L(520, 170, bigTree(260, 170, 130, "#2f6a3e", "#5e9e5a") + strokeLine("M270 70 L360 56", "#7a5a3c", 5) + at(350, 56, hornbill(), 1.3) + fern(100, 170, "#5e9e5a") + fern(460, 170, "#5e9e5a")) },
  rafflesia: { mid: L(520, 170, bigTree(70, 170, 120, "#2f6a3e", "#5e9e5a") + fern(170, 170, "#5e9e5a") + rafflesia(280, 168) + fern(380, 170, "#6fae5e") + vines(450, 40, 80)) },
  cousins: { mid: L(520, 170, waterStrip(140, "#a98a5e") + elephantAt(180, 160, 0.5, "#8a8f9a") + elephantAt(290, 162, 0.6, "#9aa0aa", true) + elephantAt(380, 158, 0.42, "#8a8f9a") + mangrove(40, 160) + mangrove(490, 160)) },
  kinabalu: { far: L(600, 180, ridge(600, 180, 140, 12, 40, "#a8c9b4", 4) + at(-80, 0, cut(P("M140 150 L220 50 L246 64 L266 20 L292 52 L316 14 L342 58 L366 44 L460 150Z", "#7f9f90")) + cut(ellipse(300, 52, 110, 16, "#fffaf0")) + cut(ellipse(200, 80, 60, 10, "#fffaf0")))) },
  // Homeward Kerala
  backwaters: { mid: L(520, 170, palm(40, 150, 100) + waterStrip(140, "#7fb7c8") + houseboat(220, 150) + houseboat(400, 156) + palm(500, 150, 90)) },
  coconut: { mid: L(520, 170, cut(at(0, 0, palm(80, 166, 110))) + palm(200, 166, 96) + palm(330, 166, 116) + palm(450, 166, 90) + [82, 84, 332, 336].map((x, i) => cut(circle(x + (i % 2) * 6, 60 + (i > 1 ? -10 : 0), 5, "#7a5a3c"))).join("")), ground: L(400, 90, seaGround("#efd49e")) },
  spice: { mid: L(520, 170, roll(520, 170, 156, 8, "#7fb57a") + marketStall(110, 166, "#e2574c") + marketStall(260, 166, "#5b8fd6") + marketStall(410, 166, "#6bb26b")) },
  festival: { mid: L(520, 170, roll(520, 170, 156, 8, "#7fb57a") + gopuram(260, 166) + lanterns(60, 460, 24) + elephantAt(110, 166, 0.6, "#a9b8d0") + elephantAt(410, 166, 0.6, "#a9b8d0", true) +
    cut(P("M84 112 L96 100 L108 112Z", "#f2b83a")) + cut(P("M412 112 L424 100 L436 112Z", "#f2b83a"))) },
  monsoon: { far: L(600, 180, ridge(600, 180, 120, 30, 40, "#b9a3b8", 5) + greyCloud(40, 70, 1.3) + greyCloud(240, 54, 1.6) + greyCloud(440, 74, 1.2) + rainLines(600, 180)),
    mid: L(520, 170, roll(520, 170, 156, 8, "#6fae6a") + palm(90, 166, 100) + palm(250, 166, 90) + palm(420, 166, 104) + rainLines(520, 170)) },
  home: { mid: L(520, 170, roll(520, 170, 156, 8, "#7fb57a") + palm(30, 166, 100) + lanterns(60, 470, 28) + elephantAt(150, 166, 0.85, "#8d9db8") + elephantAt(290, 166, 1, "#a9b8d0", true) + elephantAt(410, 166, 0.8, "#8d9db8") + petals([200, 240, 350, 380], 162)) },
};
Object.assign(STOP_SCENERY, OTHER_STOPS);

/** Landmarks with their own sky colour. `night` swaps the sun for the moon. */
export const STOP_SKY: Record<string, { sky: string; night?: boolean }> = {
  stars: { sky: "#3d4274", night: true },
  floodplain: { sky: "#f9c4a2" },
  monsoon: { sky: "#d6d4e0" },
};
export const MOON_XML = svg(120, 120, cut(circle(60, 60, 50, "#e9e4f6")) + cut(circle(60, 60, 34, "#f6f2dc")) + circle(48, 52, 6, "#e6dfbf") + circle(70, 72, 4, "#e6dfbf"));

/** Scenery for a landmark: its own layers where it has them, the region's otherwise. */
export function sceneFor(region: RegionId, stopId: string): RegionArt {
  return { ...SCENERY[region], ...(STOP_SCENERY[stopId] ?? {}) };
}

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
