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

// ===========================================================================
// SOUND STICKERS - VERIFIED PROTOCOL FACTS (checked 27 Nov 2026)
//
// 1. The sound of a sound sticker lives in StickerMessage field 26,
//    `audioMessage`: an embedded, completely normal AudioMessage (its
//    own uploaded media payload with url / directPath / mediaKey /
//    file hashes / mimetype / seconds). Confirmed in the current
//    official proto as published by whatsmeow (tulir's Go library,
//    package waE2E: StickerMessage oneof "audio", protobuf field 26)
//    and in the Zaileys source, which implements exactly this.
//
// 2. The Baileys 7.0.0-rc14 proto definitions shipped to this bot have
//    NO such field (StickerMessage ends at field 25 there), and its
//    generated encoder drops unknown fields, so a hand-built Baileys
//    message cannot carry the sound. That is why this bot sends sound
//    stickers through Zaileys (which wraps the same Baileys rc14):
//    Zaileys patches the StickerMessage encoder at runtime to append
//    field 26 after the regular encode, uploads the sticker and the
//    audio separately, and relays the message. See lib/handler.js for
//    the actual send call.
//
// 3. The sound payload format: mono Ogg Opus, at most 1 MB (the
//    @open-wa/stickers documentation agrees: mono Ogg Opus 48 kHz).
//    Zaileys re-encodes whatever it is given to Opus and cuts it to
//    6 seconds on its side, so this bot prepares the audio already
//    trimmed to the sticker's length (the sync rule: follow the
//    shortest side, never loop) and hands Zaileys the ready bytes.
//
// 4. Sound stickers are a WhatsApp Web / linked-device feature: the
//    official Cloud API rejects them, and the sound only plays on
//    WhatsApp apps that support the feature (it is still rolling
//    out). Sending works regardless; an unsupported app just shows a
//    normal sticker.
// ===========================================================================

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { makeJobDir, cleanupDir } from './convert.js';
import { FFMPEG } from './media-bin.js';

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 1024 * 1024 * 16 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${cmd} failed: ${String(stderr || err.message).slice(-400)}`));
      else resolve(stdout);
    });
  });
}

// Prepare the sound payload in the format sound stickers use: mono
// Ogg Opus at 48 kHz, at most 1 MB. `targetSeconds` is the sticker
// length; the sync rule (follow the shortest side) means the audio is
// cut to it when longer and left alone when shorter - ffmpeg -t does
// exactly that and never loops. The returned buffer is passed to
// Zaileys as the sticker's `sound` source (Zaileys re-encodes it to
// Opus and caps it at 6 seconds, which the sticker already obeys).
export async function prepareStickerAudio(inputFile, targetSeconds) {
  const dir = makeJobDir();
  try {
    const outFile = path.join(dir, 'sound.ogg');
    await run(FFMPEG, [
      '-y', '-v', 'error',
      '-i', inputFile,
      '-t', String(Math.max(0.1, targetSeconds)),
      '-vn',
      '-ac', '1',
      '-ar', '48000',
      '-c:a', 'libopus',
      '-b:a', '32k',
      outFile
    ]);
    const buf = fs.readFileSync(outFile);
    if (buf.length > 1024 * 1024) {
      throw new Error('Prepared sticker audio is over the 1 MB sound limit');
    }
    return buf;
  } finally {
    cleanupDir(dir);
  }
}
