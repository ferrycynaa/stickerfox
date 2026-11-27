/*
 * ##\   ##\                                                           ##\
 * ## |  ## |                                                          ## |
 * \##\ ##  | #######\  ######\  ######\  ########\ ##\   ##\     ####### | ######\ ##\    ##\
 *  \####  / ##  _____|##  __##\ \____##\ \____##  |## |  ## |   ##  __## |##  __##\\##\  ##  |
 *  ##  ##<  \######\  ## |  \__|####### |  #### _/ ## |  ## |   ## /  ## |######## |\##\##  /
 * ##  /\##\  \____##\ ## |     ##  __## | ##  _/   ## |  ## |   ## |  ## |##   ____| \###  /
 * ## /  ## |#######  |## |     \####### |########\ \####### |##\\####### |\#######\   \#  /
 * \__|  \__|\_______/ \__|      \_______|\________| \____## |\__|\_______| \_______|   \_/
 *                                                  ##\   ## |
 *                                                  \######  |
 *                                                   \______/
 *
 * WhatsApp SoundSticker Bot
 * Copyright 2026 xsrazy.dev - Apache License 2.0
 */

// FIGlet "big_money-nw" art for the text "Xsrazy.dev", with every "$"
// replaced by "#". The art is 92 columns wide. This exact art is locked
// by the project spec; do not reflow or re-space it.
export const ART_LINES = [
  "##\\   ##\\                                                           ##\\",
  "## |  ## |                                                          ## |",
  "\\##\\ ##  | #######\\  ######\\  ######\\  ########\\ ##\\   ##\\     ####### | ######\\ ##\\    ##\\",
  " \\####  / ##  _____|##  __##\\ \\____##\\ \\____##  |## |  ## |   ##  __## |##  __##\\\\##\\  ##  |",
  " ##  ##<  \\######\\  ## |  \\__|####### |  #### _/ ## |  ## |   ## /  ## |######## |\\##\\##  /",
  "##  /\\##\\  \\____##\\ ## |     ##  __## | ##  _/   ## |  ## |   ## |  ## |##   ____| \\###  /",
  "## /  ## |#######  |## |     \\####### |########\\ \\####### |##\\\\####### |\\#######\\   \\#  /",
  "\\__|  \\__|\\_______/ \\__|      \\_______|\\________| \\____## |\\__|\\_______| \\_______|   \\_/",
  "                                                 ##\\   ## |",
  "                                                 \\######  |",
  "                                                  \\______/"
];

export const ART_WIDTH = 92;

// The line under the art. In the locked banner image the "W" starts at
// x=743 of a 1148 px wide image, which is column 59 of the 92-column art.
export const SUBTITLE = 'WhatsApp SoundSticker bot';
export const SUBTITLE_COLUMN = 59;

// Full-spectrum rainbow: hue sweeps red -> orange -> yellow -> green ->
// cyan -> blue -> purple across the full width of the art.
function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function hueAtColumn(col) {
  const t = ART_WIDTH <= 1 ? 0 : col / (ART_WIDTH - 1);
  return Math.round(t * 275); // 0 = red ... 275 = purple
}

function colorize(text, startColumn) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ') { out += ' '; continue; }
    const [r, g, b] = hslToRgb(hueAtColumn(startColumn + i), 0.95, 0.6);
    out += `\x1b[38;2;${r};${g};${b}m${ch}`;
  }
  return out + '\x1b[0m';
}

// Plain version (no color), used when stdout is not a TTY.
export function bannerLines() {
  return [...ART_LINES, ' '.repeat(SUBTITLE_COLUMN) + SUBTITLE];
}

export function printBanner(out = process.stdout) {
  if (out.isTTY) {
    for (const line of ART_LINES) out.write(colorize(line, 0) + '\n');
    out.write(' '.repeat(SUBTITLE_COLUMN) + colorize(SUBTITLE, SUBTITLE_COLUMN) + '\n');
  } else {
    for (const line of bannerLines()) out.write(line + '\n');
  }
}
