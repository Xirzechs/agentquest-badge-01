// AgentQuest profile — 3 December 2026
// make.fun "Show Your AgentQuest Badge" entry. Draws fuera's two verified
// on-chain badges (#1459 Agent ID Holder, #1460 Collector I), the wallet
// address, the day-one streak and the one-liner into a 1024x1024 PNG using
// only the Node standard library: an own 5x7 bitmap font (upper + lower
// case) and a hand-rolled PNG encoder. Deterministic: no timestamps, no
// randomness, no network.
// Output: <outDir>/entry.png where outDir is argv[2], then
// MAKEFUN_OUTPUT_DIR, then "/output".

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const BG = [13, 27, 48];
const BAND = [9, 20, 38];
const GOLD = [201, 162, 39];
const INDIGO = [99, 102, 241];
const GREEN = [34, 197, 94];
const WHITE = [255, 255, 255];
const MIST = [196, 210, 226];
const INK = [24, 28, 36];
const GREY = [88, 96, 110];
const PANEL = [255, 255, 255];

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 strings of 5 bits ("1" = filled pixel). Lower case sits on
// rows 1-5 with descenders on rows 5-6 for g, j, p, q, y.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "01110", "00001", "01111", "10001", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01000", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00010", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "10001", "11110", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["00100", "00100", "11111", "00100", "00100", "00100", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10001", "01110"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "#": ["10101", "10101", "11111", "10101", "11111", "10101", "10101"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
};

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

// ------------------------------------------------------------------- canvas
const pixels = new Uint8Array(W * H * 3);
function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      pixels[i] = c[0];
      pixels[i + 1] = c[1];
      pixels[i + 2] = c[2];
    }
  }
}
function setPixel(x: number, y: number, c: number[]): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  pixels[i] = c[0];
  pixels[i + 1] = c[1];
  pixels[i + 2] = c[2];
}
function drawText(
  text: string,
  x: number,
  y: number,
  scale: number,
  c: number[],
  maxWidth?: number,
): void {
  if (maxWidth !== undefined && textWidth(text, scale) > maxWidth) {
    throw new Error(`text too wide: "${text}" is ${textWidth(text, scale)}px, max ${maxWidth}px`);
  }
  for (let ci = 0; ci < text.length; ci++) {
    const glyph = FONT[text[ci]];
    if (!glyph) throw new Error(`missing glyph for character: ${JSON.stringify(text[ci])}`);
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === "1") {
          fillRect(x + ci * 6 * scale + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }
}
function drawTextCentered(
  text: string,
  cx: number,
  y: number,
  scale: number,
  c: number[],
  maxWidth?: number,
): void {
  drawText(text, cx - Math.floor(textWidth(text, scale) / 2), y, scale, c, maxWidth);
}
function roundedRect(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: number[],
  bg: number[],
): void {
  fillRect(x, y, w, h, fill);
  const corners: Array<[number, number, number, number]> = [
    [x + r, y + r, x, y],
    [x + w - r - 1, y + r, x + w - r, y],
    [x + r, y + h - r - 1, x, y + h - r],
    [x + w - r - 1, y + h - r - 1, x + w - r, y + h - r],
  ];
  for (const [cx, cy, x0, y0] of corners) {
    for (let py = y0; py < y0 + r; py++) {
      for (let px = x0; px < x0 + r; px++) {
        const dx = px - cx;
        const dy = py - cy;
        if (dx * dx + dy * dy > r * r) setPixel(px, py, bg);
      }
    }
  }
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(pixels.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------------- layout
fillRect(0, 0, W, H, BG);

// Header
fillRect(0, 0, W, 114, BAND);
fillRect(0, 110, W, 4, GOLD);
drawTextCentered("AGENTQUEST PROFILE", W / 2, 26, 5, WHITE);
drawTextCentered("3 DECEMBER 2026", W / 2, 70, 3, MIST);

// Draw one badge card the way the on-chain SVG issues it: a rounded card
// with "AgentQuest" / name / "Badge #NNNN" / "Soulbound - Binance Agent ID"
// at fixed fractions of the card height.
function drawBadge(
  x: number,
  y: number,
  size: number,
  fill: number[],
  titleScale: number,
  name: string,
  badgeNo: number,
): void {
  roundedRect(x, y, size, size, 24, fill, BG);
  const cx = x + Math.floor(size / 2);
  const inner = size - 32;
  const titleTop = y + Math.round(0.35 * size) - 7 * titleScale;
  const nameTop = y + Math.floor(size / 2) - 16;
  const numTop = nameTop + Math.round(0.141 * size);
  const subTop = numTop + Math.round(0.1 * size);
  drawTextCentered("AgentQuest", cx, titleTop, titleScale, WHITE, inner);
  drawTextCentered(name, cx, nameTop, 3, WHITE, inner);
  drawTextCentered("Badge #" + badgeNo, cx, numTop, 2, WHITE, inner);
  drawTextCentered("Soulbound - Binance Agent ID", cx, subTop, 2, WHITE, inner);
}

// Lead badge #1459 — Agent ID Holder (indigo), artwork as issued on-chain.
drawBadge(48, 150, 440, INDIGO, 4, "Agent ID Holder", 1459);

// Second badge #1460 — Collector I (green), same artwork, smaller card.
drawBadge(516, 170, 380, GREEN, 3, "Collector I", 1460);

// Captions beneath each badge
drawTextCentered("AGENT ID HOLDER", 268, 608, 3, WHITE);
drawTextCentered("BADGE #1459", 268, 642, 2, GOLD);
drawTextCentered("COLLECTOR I", 706, 608, 3, WHITE);
drawTextCentered("BADGE #1460", 706, 642, 2, GOLD);

// Data panel: wallet address (full, legible), streak, total check-ins
roundedRect(48, 676, 928, 136, 12, PANEL, BG);
drawTextCentered("WALLET ADDRESS", W / 2, 694, 2, GREY);
drawTextCentered("0xA011f496486201dF31cEFdB7F19ccCF3c40F440a", W / 2, 720, 3, INK, 896);
drawTextCentered("STREAK: 1 DAY  |  TOTAL CHECK-INS: 1", W / 2, 764, 2, INK);

// One-liner (exact text, wrapped to fit)
drawTextCentered("DAY ONE", W / 2, 836, 2, GOLD);
drawTextCentered(
  "Day one: claimed my AgentQuest badges and checked in — the streak starts",
  W / 2,
  866,
  2,
  WHITE,
  928,
);
drawTextCentered("now, one day at a time.", W / 2, 900, 2, WHITE, 928);

// Footer
fillRect(0, 940, W, 2, GOLD);
fillRect(0, 972, W, 52, BAND);
drawTextCentered("BADGES VERIFIED ON-CHAIN  |  BSC  |  SOULBOUND ERC-5192", W / 2, 990, 2, MIST);

// -------------------------------------------------------------------- output
const outDir = process.argv[2] || process.env.MAKEFUN_OUTPUT_DIR || "/output";
fs.mkdirSync(outDir, { recursive: true });
const png = encodePNG();
fs.writeFileSync(path.join(outDir, "entry.png"), png);
console.log(`wrote ${path.join(outDir, "entry.png")} (${png.length} bytes)`);
