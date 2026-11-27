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

import crypto from 'node:crypto';

// ---------------------------------------------------------------------------
// WhatsApp sticker EXIF metadata.
//
// A sticker carries a small TIFF/EXIF block whose payload is JSON:
// sticker-pack-id, sticker-pack-name, sticker-pack-publisher (the
// author) and emojis. WhatsApp reads the pack name and the author from
// there when someone opens the pack info of a sticker.
// ---------------------------------------------------------------------------

export function buildStickerExif(packName, author) {
  const json = JSON.stringify({
    'sticker-pack-id': crypto.createHash('sha256').update(`${packName}|${author}`).digest('hex').slice(0, 32),
    'sticker-pack-name': packName,
    'sticker-pack-publisher': author,
    emojis: []
  });
  const jsonBuf = Buffer.from(json, 'utf8');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(jsonBuf.length, 0);
  // TIFF header + one IFD entry (tag 0x5741), payload right after it at
  // offset 22. This is the layout WhatsApp sticker tools have used for
  // years and the one the WhatsApp apps parse.
  const head = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00
  ]);
  const offsetBuf = Buffer.from([0x16, 0x00, 0x00, 0x00]);
  return Buffer.concat([head, lenBuf, offsetBuf, jsonBuf]);
}

// Walk the RIFF chunks of a WebP buffer. Returns [{type, start, size, dataStart}].
export function webpChunks(webp) {
  if (webp.length < 12 || webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Not a WebP file');
  }
  const chunks = [];
  let off = 12;
  while (off + 8 <= webp.length) {
    const type = webp.toString('ascii', off, off + 4);
    const size = webp.readUInt32LE(off + 4);
    chunks.push({ type, start: off, size, dataStart: off + 8 });
    off += 8 + size + (size % 2);
  }
  return chunks;
}

// Insert (or replace) the EXIF chunk and set the EXIF flag in VP8X so
// strict parsers see it too.
export function injectExif(webp, exif) {
  const chunks = webpChunks(webp);
  const parts = [webp.subarray(0, 12)];
  let hasVp8x = false;
  for (const c of chunks) {
    if (c.type === 'EXIF') continue; // replaced below
    let data = webp.subarray(c.dataStart, c.dataStart + c.size);
    if (c.type === 'VP8X' && data.length > 0) {
      hasVp8x = true;
      data = Buffer.from(data);
      data[0] = data[0] | 0x08; // EXIF flag
    }
    const head = Buffer.alloc(8);
    head.write(c.type, 0, 'ascii');
    head.writeUInt32LE(data.length, 4);
    parts.push(head, data);
    if (data.length % 2) parts.push(Buffer.from([0]));
  }
  if (!hasVp8x) {
    // Should not happen for ffmpeg libwebp_anim output (it writes VP8X),
    // but the EXIF chunk alone is still what WhatsApp reads first.
  }
  const exifHead = Buffer.alloc(8);
  exifHead.write('EXIF', 0, 'ascii');
  exifHead.writeUInt32LE(exif.length, 4);
  parts.push(exifHead, exif);
  if (exif.length % 2) parts.push(Buffer.from([0]));

  // parts[0] carries the old RIFF header whose size field is stale now;
  // fix it in place (Buffer.concat already returned a fresh buffer).
  const payload = Buffer.concat(parts);
  payload.writeUInt32LE(payload.length - 8, 4);
  return payload;
}

// Read the sticker EXIF JSON back out of a WebP buffer (used to verify
// the pack name and author really landed in the file).
export function readStickerExif(webp) {
  let chunks;
  try { chunks = webpChunks(webp); } catch { return null; }
  const exifChunk = chunks.find((c) => c.type === 'EXIF');
  if (!exifChunk) return null;
  const data = webp.subarray(exifChunk.dataStart, exifChunk.dataStart + exifChunk.size);
  // Find the JSON start: the payload begins right after the 22-byte
  // TIFF header described in buildStickerExif.
  const start = data.indexOf(0x7b); // '{'
  if (start < 0) return null;
  try { return JSON.parse(data.subarray(start).toString('utf8')); } catch { return null; }
}
