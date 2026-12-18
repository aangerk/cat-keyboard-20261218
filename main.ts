// Deny Everything: The Cat on the Keyboard
// One original cartoon picture -> /output/entry.png (1024x1024 PNG).
//
// The gag, in one glance: a huge orange tabby is sitting ON the keyboard,
// caught mid-crime. One paw is still planted on a glowing, depressed
// ENTER key; the other paw is raised beside its face in a "stop, wasn't
// me" denial. Its eyes are wide and side-glancing, brows up, mouth a tiny
// flat line -- pure innocent denial. Behind it the monitor glows with the
// gibberish it just typed (ASDFGHJKL;;; / QWERTYUIOP[] / ZXCVBNM,./) in a
// message addressed TO: BOSS, already stamped SENT! in red. A loose
// keycap has popped off and is flying away. The face, the ENTER paw and
// the SENT stamp carry the joke at thumbnail size; no caption needed.
//
// The picture is drawn programmatically below (flat vector shapes
// rasterised with 2x supersampling, then PNG-encoded), so the program is
// fully deterministic and self-contained: Node standard library only
// (node:fs, node:path, node:zlib), no network, no clock, no randomness,
// no external assets, and no embedded image blob.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

type RGB = [number, number, number];

const SIZE = 1024;
const SS = 2; // supersampling factor for anti-aliasing
const S = SIZE * SS;
const buf = new Uint8Array(S * S * 3);

function hex(h: string): RGB {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

// Palette: deep teal-navy room, glowing cyan screen, orange tabby hero.
const INK = hex("#1d2433"); // outlines
const BG_TOP = hex("#12303e");
const BG_BOT = hex("#0b1e2a");
const BEZEL = hex("#16222f");
const SCREEN_TOP = hex("#d8f6ff");
const SCREEN_BOT = hex("#9fdcf5");
const SCREEN_INK = hex("#14425e");
const HIGHLIGHT = hex("#ffe066");
const RED = hex("#e63946");
const KEYBOARD = hex("#2b3a4f");
const KEY = hex("#e9eff8");
const KEY_SHADE = hex("#c3d2e6");
const FUR = hex("#f59b3c");
const FUR_DARK = hex("#d97706");
const FUR_DEEP = hex("#b45309");
const CREAM = hex("#fff3e0");
const PINK = hex("#f78fb3");
const WHITE = hex("#ffffff");

// --- raster core -----------------------------------------------------------
// Every shape is painted in 1024-space over its bounding box; the pixel
// test decides coverage. Painting order is painter's algorithm.

function paint(
  x0: number, y0: number, x1: number, y1: number,
  color: RGB, alpha: number,
  inside: (x: number, y: number) => boolean,
): void {
  const px0 = Math.max(0, Math.floor(x0 * SS));
  const py0 = Math.max(0, Math.floor(y0 * SS));
  const px1 = Math.min(S - 1, Math.ceil(x1 * SS));
  const py1 = Math.min(S - 1, Math.ceil(y1 * SS));
  for (let py = py0; py <= py1; py++) {
    const y = (py + 0.5) / SS;
    let i = (py * S + px0) * 3;
    for (let px = px0; px <= px1; px++, i += 3) {
      const x = (px + 0.5) / SS;
      if (!inside(x, y)) continue;
      if (alpha >= 1) {
        buf[i] = color[0]; buf[i + 1] = color[1]; buf[i + 2] = color[2];
      } else {
        buf[i] = Math.round(buf[i] * (1 - alpha) + color[0] * alpha);
        buf[i + 1] = Math.round(buf[i + 1] * (1 - alpha) + color[1] * alpha);
        buf[i + 2] = Math.round(buf[i + 2] * (1 - alpha) + color[2] * alpha);
      }
    }
  }
}

function rect(x: number, y: number, w: number, h: number, color: RGB, alpha = 1): void {
  paint(x, y, x + w, y + h, color, alpha, (px, py) => px >= x && px < x + w && py >= y && py < y + h);
}

function rrect(x: number, y: number, w: number, h: number, r: number, color: RGB, alpha = 1): void {
  paint(x, y, x + w, y + h, color, alpha, (px, py) => {
    const qx = Math.max(x + r - px, px - (x + w - r), 0);
    const qy = Math.max(y + r - py, py - (y + h - r), 0);
    return qx * qx + qy * qy <= r * r && px >= x && px < x + w && py >= y && py < y + h;
  });
}

// Rounded rect with a dark outline: paint the outline colour grown by `o`,
// then the fill on top.
function orrect(x: number, y: number, w: number, h: number, r: number, fill: RGB, o = 7): void {
  rrect(x - o, y - o, w + 2 * o, h + 2 * o, r + o, INK);
  rrect(x, y, w, h, r, fill);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, color: RGB, alpha = 1, rot = 0): void {
  const c = Math.cos(rot), s = Math.sin(rot);
  const ex = Math.sqrt(rx * rx * c * c + ry * ry * s * s);
  const ey = Math.sqrt(rx * rx * s * s + ry * ry * c * c);
  paint(cx - ex, cy - ey, cx + ex, cy + ey, color, alpha, (px, py) => {
    const dx = px - cx, dy = py - cy;
    const u = (dx * c + dy * s) / rx;
    const v = (-dx * s + dy * c) / ry;
    return u * u + v * v <= 1;
  });
}

function oellipse(cx: number, cy: number, rx: number, ry: number, fill: RGB, o = 7, rot = 0): void {
  ellipse(cx, cy, rx + o, ry + o, INK, 1, rot);
  ellipse(cx, cy, rx, ry, fill, 1, rot);
}

function poly(points: Array<[number, number]>, color: RGB, alpha = 1): void {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  paint(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), color, alpha, (px, py) => {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i], [xj, yj] = points[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}

// Thick line segment with round caps.
function capsule(x1: number, y1: number, x2: number, y2: number, w: number, color: RGB, alpha = 1): void {
  const r = w / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  paint(
    Math.min(x1, x2) - r, Math.min(y1, y2) - r,
    Math.max(x1, x2) + r, Math.max(y1, y2) + r,
    color, alpha, (px, py) => {
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      const ex = px - (x1 + t * dx), ey = py - (y1 + t * dy);
      return ex * ex + ey * ey <= r * r;
    },
  );
}

// Outlined thick segment (limbs, tail): dark under-stroke, colour on top.
function ocapsule(x1: number, y1: number, x2: number, y2: number, w: number, fill: RGB, o = 7): void {
  capsule(x1, y1, x2, y2, w + 2 * o, INK);
  capsule(x1, y1, x2, y2, w, fill);
}

// Circular arc stroke, angles in radians.
function arc(cx: number, cy: number, r: number, w: number, a0: number, a1: number, color: RGB, alpha = 1): void {
  paint(cx - r - w, cy - r - w, cx + r + w, cy + r + w, color, alpha, (px, py) => {
    const dx = px - cx, dy = py - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (Math.abs(d - r) > w / 2) return false;
    let a = Math.atan2(dy, dx);
    while (a < a0) a += Math.PI * 2;
    return a <= a1;
  });
}

// --- bitmap font (5x7) -----------------------------------------------------
// Only the glyphs the picture needs. Each glyph is 7 rows of 5 bits.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "#...."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", "#...."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "[": [".###.", ".#...", ".#...", ".#...", ".#...", ".#...", ".###."],
  "]": [".###.", "...#.", "...#.", "...#.", "...#.", "...#.", ".###."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

// Draw text with its top-left at (x, y); `scale` is the size of one font
// pixel. Optional rotation (radians) about the text's centre, for the
// SENT stamp. Glyph pixels are slightly rounded by overpainting is not
// needed -- supersampling softens the edges.
function text(str: string, x: number, y: number, scale: number, color: RGB, rot = 0): void {
  const w = str.length * 6 * scale - scale;
  const h = 7 * scale;
  const cx = x + w / 2, cy = y + h / 2;
  const c = Math.cos(rot), s = Math.sin(rot);
  const place = (lx: number, ly: number): [number, number] => {
    const dx = lx - w / 2, dy = ly - h / 2;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  };
  for (let ci = 0; ci < str.length; ci++) {
    const glyph = FONT[str[ci]] ?? FONT[" "];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] !== "#") continue;
        const lx = ci * 6 * scale + col * scale;
        const ly = row * scale;
        if (rot === 0) {
          rect(x + lx, y + ly, scale, scale, color);
        } else {
          poly([
            place(lx, ly), place(lx + scale, ly),
            place(lx + scale, ly + scale), place(lx, ly + scale),
          ], color);
        }
      }
    }
  }
}

function textWidth(str: string, scale: number): number {
  return str.length * 6 * scale - scale;
}

// Rotated rounded-rect outline (the SENT stamp frame): four capsules.
function stampFrame(cx: number, cy: number, w: number, h: number, rot: number, color: RGB, lw: number): void {
  const c = Math.cos(rot), s = Math.sin(rot);
  const corner = (dx: number, dy: number): [number, number] => [cx + dx * c - dy * s, cy + dx * s + dy * c];
  const p = [corner(-w / 2, -h / 2), corner(w / 2, -h / 2), corner(w / 2, h / 2), corner(-w / 2, h / 2)];
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4];
    capsule(a[0], a[1], b[0], b[1], lw, color);
  }
}

// --- the scene -------------------------------------------------------------

function lerp(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function drawScene(): void {
  // Room: vertical gradient + screen glow halo.
  for (let y = 0; y < SIZE; y += 4) rect(0, y, SIZE, 4, lerp(BG_TOP, BG_BOT, y / SIZE));
  ellipse(512, 330, 520, 340, hex("#2e7ea6"), 0.35);
  ellipse(512, 330, 430, 275, hex("#57b8dd"), 0.3);

  // Monitor bezel and glowing screen.
  orrect(84, 48, 856, 520, 38, BEZEL, 8);
  paint(116, 80, 908, 536, SCREEN_TOP, 1, (px, py) => {
    const r = 22, x = 116, y = 80, w = 792, h = 456;
    const qx = Math.max(x + r - px, px - (x + w - r), 0);
    const qy = Math.max(y + r - py, py - (y + h - r), 0);
    return qx * qx + qy * qy <= r * r && px >= x && px < x + w && py >= y && py < y + h;
  });
  // Screen gradient wash (lighter at top) + header band.
  rect(116, 300, 792, 236, SCREEN_BOT, 0.55);
  rect(116, 80, 792, 62, hex("#ffffff"), 0.45);
  ellipse(852, 111, 13, 13, RED);
  ellipse(812, 111, 13, 13, HIGHLIGHT);
  ellipse(772, 111, 13, 13, hex("#2ec4b6"));
  text("NEW MESSAGE", 148, 98, 5, SCREEN_INK);

  // The crime scene on screen: addressed to the boss, pure keyboard-mash.
  text("TO: BOSS", 148, 162, 7, RED);
  rrect(136, 288, 618, 66, 10, HIGHLIGHT, 0.85);
  text("ASDFGHJKL;", 148, 222, 8, SCREEN_INK);
  text("QWERTYUIOP[]", 148, 297, 8, SCREEN_INK);
  text("ZXCVBNM,./", 148, 372, 8, SCREEN_INK);
  // Already sent. The red stamp is the twist.
  stampFrame(762, 222, 272, 100, -0.21, RED, 9);
  stampFrame(762, 222, 248, 78, -0.21, RED, 4);
  text("SENT!", 762 - textWidth("SENT!", 8) / 2, 222 - 28, 8, RED, -0.21);
  // A faint paw print left on the screen glass: signed work (review pass).
  ellipse(838, 492, 26, 20, SCREEN_INK, 0.35, -0.3);
  ellipse(802, 462, 11, 14, SCREEN_INK, 0.35, -0.4);
  ellipse(830, 452, 11, 14, SCREEN_INK, 0.35, -0.15);
  ellipse(858, 456, 11, 14, SCREEN_INK, 0.35, 0.15);
  ellipse(880, 472, 10, 13, SCREEN_INK, 0.35, 0.4);

  // Keyboard in perspective, filling the bottom of the frame.
  poly([[150, 792], [874, 792], [972, 1024], [52, 1024]], INK);
  poly([[162, 804], [862, 804], [952, 1024], [72, 1024]], KEYBOARD);
  const rows: Array<[number, number, string]> = [
    [814, 40, "1234567890-="],
    [862, 46, "QWERTYUIOP[]"],
    [916, 52, "ASDFGHJKL;,."],
    [976, 42, "ZXCVBNM,./[]"],
  ];
  for (const [ry, rh, labels] of rows) {
    const t = (ry - 792) / 232;
    const left = 168 + (82 - 168) * t;
    const right = 856 + (942 - 856) * t;
    const kw = (right - left) / labels.length;
    for (let i = 0; i < labels.length; i++) {
      const kx = left + i * kw + 3;
      rrect(kx, ry + 4, kw - 6, rh - 6, 8, KEY_SHADE);
      rrect(kx, ry, kw - 6, rh - 6, 8, KEY);
      text(labels[i], kx + kw / 2 - 8, ry + rh / 2 - 11, 3, hex("#5b6b82"));
    }
  }
  // Spacebar (mostly sat on, edges visible either side of the belly).
  orrect(352, 972, 320, 44, 12, KEY, 5);

  // (The ENTER key is drawn later, over the haunch, so the paw-on-key
  // beat stays readable; see below.)

  // Cat shadow pooling on the keys.
  ellipse(512, 992, 370, 42, hex("#000000"), 0.35);

  // Tail curling along the bottom-right edge of the keyboard, tip tucked
  // low so it never competes with the ENTER paw above it.
  ocapsule(700, 985, 862, 1006, 52, FUR);
  ocapsule(862, 1006, 946, 972, 48, FUR);
  ellipse(950, 968, 27, 27, CREAM);
  capsule(810, 982, 820, 1018, 14, FUR_DEEP);
  capsule(892, 982, 910, 1008, 14, FUR_DEEP);

  // A loose keycap, popped off and flying away.
  const kc: Array<[number, number]> = [[128, 700], [202, 676], [226, 750], [152, 774]];
  poly(kc, KEY);
  for (let i = 0; i < 4; i++) capsule(kc[i][0], kc[i][1], kc[(i + 1) % 4][0], kc[(i + 1) % 4][1], 9, INK);
  text("A", 177 - textWidth("A", 6) / 2, 725 - 21, 6, SCREEN_INK, -0.32);
  arc(177, 725, 78, 7, Math.PI * 0.95, Math.PI * 1.45, WHITE, 0.8);
  arc(177, 725, 98, 7, Math.PI * 1.0, Math.PI * 1.4, WHITE, 0.5);

  // Body sitting squarely ON the keyboard.
  oellipse(512, 872, 262, 196, FUR, 8);
  oellipse(512, 918, 152, 132, CREAM, 0);
  // Body stripes, kept inside the silhouette.
  capsule(300, 800, 345, 845, 17, FUR_DEEP);
  capsule(288, 862, 338, 895, 17, FUR_DEEP);
  capsule(724, 800, 679, 845, 17, FUR_DEEP);
  capsule(736, 862, 686, 895, 17, FUR_DEEP);
  // Haunches and feet planted on the front keys.
  oellipse(302, 918, 104, 88, FUR, 7);
  oellipse(722, 918, 104, 88, FUR, 7);
  oellipse(288, 988, 88, 38, CREAM, 6);
  capsule(258, 968, 258, 992, 6, INK);
  capsule(302, 964, 302, 990, 6, INK);

  // Raised denying paw (viewer left): palm out, "stop -- wasn't me".
  // Kept clear of the head silhouette so the whole palm reads.
  ocapsule(372, 806, 252, 668, 94, FUR);
  capsule(306, 742, 348, 772, 15, FUR_DEEP);
  arc(208, 572, 96, 8, Math.PI * 0.62, Math.PI * 1.38, WHITE, 0.85);
  arc(208, 572, 120, 8, Math.PI * 0.72, Math.PI * 1.28, WHITE, 0.5);
  oellipse(208, 575, 60, 74, CREAM, 7);
  ellipse(208, 599, 27, 21, PINK);
  ellipse(166, 535, 13, 16, PINK);
  ellipse(194, 521, 13, 16, PINK);
  ellipse(223, 521, 13, 16, PINK);
  ellipse(250, 535, 13, 16, PINK);

  // The ENTER key: oversized, red, glowing, pressed down. Drawn over the
  // haunch and wide enough that its label stays visible beside the paw.
  rrect(612, 900, 356, 108, 22, HIGHLIGHT, 0.8);
  orrect(624, 912, 332, 88, 18, RED, 7);
  // Pressed-to-the-bottom shading along the key's top edge (review pass).
  rrect(632, 918, 316, 14, 7, hex("#000000"), 0.28);
  text("ENTER", 778, 912 + 24, 6, WHITE);

  // The guilty paw (viewer right), still planted on ENTER. Cream "sock"
  // toes spread wide so red key shows between them; the paw sits on the
  // left half of the key so the ENTER label stays fully visible.
  ocapsule(648, 798, 706, 884, 102, FUR);
  capsule(672, 832, 714, 812, 15, FUR_DEEP);
  oellipse(692, 918, 78, 52, CREAM, 7);
  // Toes flattened and splayed under pressure (review pass).
  oellipse(620, 890, 27, 26, CREAM, 6, -0.5);
  oellipse(666, 878, 28, 27, CREAM, 6, -0.18);
  oellipse(714, 878, 28, 27, CREAM, 6, 0.18);
  oellipse(758, 892, 25, 24, CREAM, 6, 0.5);
  // Sparkles where paw meets key.
  for (const [sx, sy, sr] of [[668, 884, 20], [918, 866, 16], [902, 986, 14]] as Array<[number, number, number]>) {
    poly([[sx, sy - sr], [sx + sr * 0.32, sy - sr * 0.32], [sx + sr, sy], [sx + sr * 0.32, sy + sr * 0.32],
      [sx, sy + sr], [sx - sr * 0.32, sy + sr * 0.32], [sx - sr, sy], [sx - sr * 0.32, sy - sr * 0.32]], HIGHLIGHT);
  }

  // Ears: left up, right folded flat in embarrassment.
  const earL: Array<[number, number]> = [[348, 412], [326, 262], [472, 342]];
  poly(earL, FUR);
  for (let i = 0; i < 3; i++) capsule(earL[i][0], earL[i][1], earL[(i + 1) % 3][0], earL[(i + 1) % 3][1], 13, INK);
  poly([[362, 382], [350, 300], [432, 348]], PINK);
  const earR: Array<[number, number]> = [[556, 340], [694, 268], [680, 414]];
  poly(earR, FUR);
  for (let i = 0; i < 3; i++) capsule(earR[i][0], earR[i][1], earR[(i + 1) % 3][0], earR[(i + 1) % 3][1], 13, INK);
  poly([[694, 268], [636, 356], [712, 372]], FUR_DARK);
  capsule(694, 268, 636, 356, 10, INK);
  capsule(636, 356, 712, 372, 10, INK);

  // Head: huge, close-up, carrying the whole gag.
  oellipse(512, 528, 240, 210, FUR, 8);
  // Cheek fluff zigzags.
  poly([[292, 560], [238, 596], [296, 622], [252, 664], [322, 672]], FUR);
  poly([[732, 560], [786, 596], [728, 622], [772, 664], [702, 672]], FUR);
  // Forehead stripes.
  capsule(462, 342, 456, 396, 17, FUR_DEEP);
  capsule(512, 334, 512, 392, 17, FUR_DEEP);
  capsule(562, 342, 568, 396, 17, FUR_DEEP);
  capsule(330, 500, 382, 514, 15, FUR_DEEP);
  capsule(694, 500, 642, 514, 15, FUR_DEEP);

  // Muzzle, nose, tiny "o" mouth of pure innocence, one fang.
  ellipse(512, 630, 124, 74, CREAM);
  oellipse(512, 602, 27, 18, PINK, 5);
  capsule(512, 620, 512, 634, 6, INK);
  oellipse(512, 652, 14, 17, hex("#7c2d12"), 5);
  // Blush.
  ellipse(368, 606, 42, 24, PINK, 0.55);
  ellipse(656, 606, 42, 24, PINK, 0.55);
  // Whiskers.
  for (const [x1, y1, x2, y2] of [
    [428, 612, 322, 592], [428, 634, 326, 640], [432, 654, 344, 684],
    [596, 612, 702, 592], [596, 634, 698, 640], [592, 654, 680, 684],
  ] as Array<[number, number, number, number]>) capsule(x1, y1, x2, y2, 5, FUR_DEEP, 0.9);

  // Eyes: huge, wide, pupils side-glancing away from the evidence.
  oellipse(424, 502, 55, 71, WHITE, 7);
  oellipse(600, 502, 55, 71, WHITE, 7);
  ellipse(396, 482, 25, 36, INK);
  ellipse(572, 482, 25, 36, INK);
  ellipse(388, 468, 9, 12, WHITE);
  ellipse(564, 468, 9, 12, WHITE);
  ellipse(406, 496, 5, 7, WHITE);
  ellipse(582, 496, 5, 7, WHITE);
  // Brows arched inner-high in two segments (review pass): raised in
  // innocent appeal, not pressed flat into a glare.
  capsule(360, 408, 408, 388, 12, INK);
  capsule(408, 388, 458, 382, 12, INK);
  capsule(664, 408, 616, 388, 12, INK);
  capsule(616, 388, 566, 382, 12, INK);

  // One nervous sweat drop.
  poly([[786, 356], [758, 414], [814, 414]], INK);
  oellipse(786, 420, 29, 30, hex("#57c7e8"), 6);
  poly([[786, 366], [766, 412], [806, 412]], hex("#57c7e8"));
  ellipse(776, 412, 7, 10, WHITE, 0.85);
}

// --- PNG encoding (deterministic, Node stdlib only) ------------------------

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(): Buffer {
  // Downsample the supersampled buffer by box average.
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 3));
  let o = 0;
  for (let y = 0; y < SIZE; y++) {
    raw[o++] = 0; // filter: none
    for (let x = 0; x < SIZE; x++) {
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let dy = 0; dy < SS; dy++) {
          for (let dx = 0; dx < SS; dx++) {
            sum += buf[((y * SS + dy) * S + (x * SS + dx)) * 3 + ch];
          }
        }
        raw[o++] = Math.round(sum / (SS * SS));
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function selfCheck(bytes: Buffer): void {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== sig[i]) throw new Error("gate: not a PNG (bad signature)");
  }
  if (bytes.length > 1_048_576) throw new Error(`gate: ${bytes.length} bytes exceeds 1 MiB`);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== 1024 || height !== 1024) {
    throw new Error(`gate: image is ${width}x${height}, need 1024x1024`);
  }
}

drawScene();
const bytes = encodePng();
selfCheck(bytes);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), bytes);
console.log(`wrote ${bytes.length} bytes (1024x1024 PNG) to ${join(outDir, "entry.png")}`);
