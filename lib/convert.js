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

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildStickerExif, injectExif } from './exif.js';
import { FFMPEG, FFPROBE } from './media-bin.js';

// ---------------------------------------------------------------------------
// Media conversion with ffmpeg.
//
// Rules locked by the spec:
// - The sticker is an animated WebP whose frame FOLLOWS the video's
//   own frame: same aspect ratio, longest side scaled to 512, never
//   padded into a square. A 9:16 video becomes a 288x512 sticker, a
//   16:9 video becomes 512x288, a square video stays 512x512. Bars
//   baked into the video (black or white) are detected and cropped
//   away first, so the frame follows the real picture, not the bars.
// - The video is cut to at most 6 seconds, the same cap the sound
//   gets, so picture and sound always end together.
// - Sync follows the SHORTEST side: longer audio is cut to the video,
//   shorter audio is left as it is and is never looped.
// ---------------------------------------------------------------------------

export const MAX_STICKER_BYTES = 500 * 1000; // WhatsApp animated sticker limit

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 1024 * 1024 * 16 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${cmd} failed: ${String(stderr || err.message).slice(-400)}`));
      else resolve(stdout);
    });
  });
}

export function makeJobDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'soundsticker-'));
}

export function cleanupDir(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* temp dir, ignore */ }
}

// Probe a media file. Returns { duration, audioDuration, hasAudio,
// width, height } - durations in seconds, dimensions in pixels (0 when
// the file has no video stream).
export async function probe(file) {
  const out = await run(FFPROBE, [
    '-v', 'error', '-show_streams', '-show_format', '-of', 'json', file
  ]);
  const info = JSON.parse(out);
  const formatDur = parseFloat(info.format?.duration || '0') || 0;
  let audioDuration = 0;
  let hasAudio = false;
  let width = 0;
  let height = 0;
  for (const s of info.streams || []) {
    if (s.codec_type === 'audio') {
      hasAudio = true;
      audioDuration = parseFloat(s.duration || info.format?.duration || '0') || 0;
    }
    if (s.codec_type === 'video' && !width) {
      width = parseInt(s.width || '0', 10) || 0;
      height = parseInt(s.height || '0', 10) || 0;
    }
  }
  return { duration: formatDur, audioDuration, hasAudio, width, height };
}

// Output frame for a sticker: the video's own aspect ratio with the
// longest side at 512 (WhatsApp's sticker canvas cap). Dimensions are
// rounded to even numbers, which keeps the ratio within a pixel while
// staying friendly to strict decoders. Unknown dimensions fall back
// to the classic 512x512 square.
export function stickerFrame(width, height) {
  if (!width || !height) return { w: 512, h: 512 };
  const s = 512 / Math.max(width, height);
  const even = (n) => Math.max(2, Math.round((n * s) / 2) * 2);
  return { w: even(width), h: even(height) };
}

// One cropdetect pass over the video. cropdetect only knows how to
// find BLACK borders, so with `negate` the picture is inverted first
// and the same detector finds WHITE bars instead. `preCrop` limits
// the scan to a rectangle found by an earlier pass (the returned
// rectangle is offset back into full-frame coordinates). Returns the
// winning rectangle (most frequent across all frames, so a few odd
// scenes cannot drag the crop away from the bars that are really
// there), or null when the pass produced nothing. Plausibility
// guards are the caller's job, not this pass's.
async function cropdetectPass(inputFile, negate, preCrop = null) {
  const filters = [];
  if (preCrop) filters.push(`crop=${preCrop.w}:${preCrop.h}:${preCrop.x}:${preCrop.y}`);
  if (negate) filters.push('negate');
  filters.push('cropdetect=limit=24:round=2:reset=0');
  let stderr = '';
  try {
    await new Promise((resolve, reject) => {
      execFile(FFMPEG, [
        '-v', 'info',
        '-i', inputFile,
        '-vf', filters.join(','),
        '-f', 'null', '-'
      ], { maxBuffer: 1024 * 1024 * 32 }, (err, stdout, errOut) => {
        stderr = String(errOut || '');
        if (err && !stderr.includes('crop=')) reject(err);
        else resolve();
      });
    });
  } catch {
    return null;
  }
  const counts = new Map();
  for (const m of stderr.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)) {
    const key = m.slice(1).join(':');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  let bestKey = null;
  let bestCount = 0;
  for (const [key, count] of counts) {
    if (count > bestCount) { bestKey = key; bestCount = count; }
  }
  if (!bestKey) return null;
  const [w, h, x, y] = bestKey.split(':').map((n) => parseInt(n, 10));
  return { w, h, x: x + (preCrop ? preCrop.x : 0), y: y + (preCrop ? preCrop.y : 0) };
}

function intersectRects(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.w, b.x + b.w);
  const bottom = Math.min(a.y + a.h, b.y + b.h);
  return { w: right - x, h: bottom - y, x, y };
}

// Detect bars baked into the video itself (letterbox/pillarbox),
// black or white, and return the crop rectangle { w, h, x, y } of
// the real picture, or null when there is nothing worth cropping.
//
// Two chained detections run, one per bar colour order. A single
// pass per colour is NOT enough: cropdetect only trusts a border
// that is dark along the whole side, so in a video with black bars
// top and bottom plus white bars on the sides, each pass is blind to
// its own bars on the axis the other colour occupies. Chaining fixes
// that: the first pass removes one colour's bars, and inside that
// rectangle the second colour's bars suddenly run the full side and
// get detected. The two chains' rectangles are intersected, so a
// side is only cut where a chain actually proved a bar. A "crop"
// that keeps less than half the picture is treated as a misread and
// ignored.
export async function detectContentCrop(inputFile, width, height) {
  if (!width || !height) return null;
  const full = { w: width, h: height, x: 0, y: 0 };
  async function chain(firstNegate) {
    const first = (await cropdetectPass(inputFile, firstNegate)) || full;
    const second = (await cropdetectPass(inputFile, !firstNegate, first)) || first;
    return intersectRects(first, second);
  }
  const [a, b] = await Promise.all([chain(false), chain(true)]);
  const r = intersectRects(a, b);
  if (r.w <= 0 || r.h <= 0) return null;
  if (r.w >= width && r.h >= height) return null; // no bars
  if (r.w * r.h < width * height * 0.5) return null; // implausible, ignore
  return r;
}

// Convert a video (or GIF) file into an animated sticker WebP buffer
// with the pack EXIF already inside. `packName` and `author` go into
// the EXIF; the author always comes from the locked constant in
// lib/config.js, never from user input at this point.
export async function videoToStickerWebp(inputFile, { maxSeconds = 6, maxBytes = MAX_STICKER_BYTES, packName, author }) {
  const info = await probe(inputFile);
  const stickerSeconds = Math.max(0.1, Math.min(info.duration || maxSeconds, maxSeconds));
  const dir = makeJobDir();
  try {
    // Quality ladder: start near the top (sharp first) and only trade
    // fps, quality and finally sticker SIZE down until the file fits the
    // WhatsApp animated sticker size limit. Measured on real portrait
    // clips: 512 px can stay above the limit even at 6 fps, so the last
    // rungs shrink the canvas (0.7 -> 0.55 -> 0.4 of it) instead of
    // sending an oversized sticker. Compression level 3 on purpose:
    // level 6 made a single 5 second encode take 30+ seconds (measured)
    // for a file that was still over the limit.
    // Shrinking the canvas is the last resort, so the ladder walks every
    // scale from full size down and, inside each scale, lowers fps/quality
    // first. The first rung that fits wins, which keeps the biggest size
    // that still meets the limit instead of jumping straight to a tiny
    // sticker.
    const FRAMES = [
      [20, 80], [15, 70], [12, 60], [10, 45], [8, 35], [6, 25]
    ];
    const ladder = [];
    for (const s of [1, 0.8, 0.65, 0.5, 0.4]) {
      for (const [fps, q] of FRAMES) ladder.push({ fps, q, s });
    }
    // Bars baked into the video (black or white) are cut away first,
    // so the sticker frame follows the real picture, bars excluded.
    const crop = await detectContentCrop(inputFile, info.width, info.height);
    const frame = stickerFrame(crop ? crop.w : info.width, crop ? crop.h : info.height);
    let best = null;
    let used = { w: frame.w, h: frame.h };
    for (const step of ladder) {
      const outFile = path.join(dir, `sticker-${step.fps}-${step.q}-${step.s}.webp`);
      const w = Math.max(2, Math.round((frame.w * step.s) / 2) * 2);
      const h = Math.max(2, Math.round((frame.h * step.s) / 2) * 2);
      const vf = [
        ...(crop ? [`crop=${crop.w}:${crop.h}:${crop.x}:${crop.y}`] : []),
        `fps=${step.fps}`,
        `scale=${w}:${h}:flags=lanczos`,
        'format=rgba'
      ].join(',');
      await run(FFMPEG, [
        '-y', '-v', 'error',
        '-i', inputFile,
        '-t', String(stickerSeconds),
        '-vf', vf,
        '-c:v', 'libwebp_anim',
        '-lossless', '0',
        '-compression_level', '3',
        '-q:v', String(step.q),
        '-loop', '0',
        '-an',
        outFile
      ]);
      const buf = fs.readFileSync(outFile);
      if (!best || buf.length < best.length) { best = buf; used = { w, h }; }
      if (buf.length <= maxBytes) { best = buf; used = { w, h }; break; }
    }
    const withExif = injectExif(best, buildStickerExif(packName, author));
    return { webp: withExif, seconds: stickerSeconds, hasAudio: info.hasAudio, audioSeconds: info.audioDuration, frame: used, crop };
  } finally {
    cleanupDir(dir);
  }
}
