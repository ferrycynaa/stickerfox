/*
 * Sound-sticker relay, independent of the library's 6 second cap.
 *
 * The sending library (zaileys) converts and truncates the sound to 6
 * seconds inside its own builder. WhatsApp itself accepts longer audio on a
 * sticker (~10 s), so for longer stickers this module builds the message
 * itself and relays it:
 *
 *   Message.field134 = FutureProofMessage { message: { StickerMessage } }
 *   StickerMessage.field26 = AudioMessage
 *
 * Neither field exists in the bundled proto, so field 26 is appended at
 * encode time (the wrapper object survives because FutureProofMessage.message
 * is a full Message). The library's own sender stays the fallback: if
 * anything here throws, the caller retries the normal way and the sticker
 * still goes out.
 */

import { randomBytes } from 'node:crypto';
import { proto, prepareWAMessageMedia } from 'baileys';
import { generateMessageIDV2 } from 'baileys/lib/Utils/generics.js';

const TAG_STICKER_AUDIO = (26 << 3) | 2; // 210
const PATCHED = Symbol.for('stickerfox.soundSticker');

function patch() {
  const M = proto.Message;
  if (M[PATCHED]) return;
  M[PATCHED] = true;
  const encodeMessage = M.encode;
  M.encode = function patched(message, writer) {
    const wrapper = message?.audioStickerMessage;
    if (wrapper) delete message.audioStickerMessage;
    const w = encodeMessage.call(this, message, writer);
    if (wrapper) {
      message.audioStickerMessage = wrapper;
      M.FutureProofMessage.encode(wrapper, w.uint32((134 << 3) | 2).fork()).ldelim();
    }
    return w;
  };

  const encodeSticker = M.StickerMessage.encode;
  M.StickerMessage.encode = function patched(message, writer) {
    const hasAudio = !!message?.audioMessage;
    const audio = message?.audioMessage;
    if (hasAudio) delete message.audioMessage;
    const w = encodeSticker.call(this, message, writer);
    if (hasAudio) {
      message.audioMessage = audio;
      M.AudioMessage.encode(audio, w.uint32(TAG_STICKER_AUDIO).fork()).ldelim();
    }
    return w;
  };
}

function waveform(seed, length = 64) {
  const out = Buffer.alloc(length);
  for (let i = 0; i < length; i++) out[i] = 18 + ((seed[i % seed.length] || i) % 76);
  return out;
}

export async function sendSoundSticker(sock, jid, quoted, { webp, ogg, seconds, animated = true }) {
  if (!sock?.relayMessage || !sock?.waUploadToServer) throw new Error('socket cannot relay');
  patch();

  const upload = { upload: sock.waUploadToServer };
  const [stickerMedia, audioMedia] = await Promise.all([
    prepareWAMessageMedia({ sticker: webp }, upload),
    prepareWAMessageMedia(
      { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true },
      upload
    )
  ]);
  if (!stickerMedia?.stickerMessage || !audioMedia?.audioMessage) throw new Error('media upload incomplete');

  const stickerMessage = {
    ...stickerMedia.stickerMessage,
    isAnimated: animated,
    audioMessage: {
      ...audioMedia.audioMessage,
      mimetype: 'audio/ogg; codecs=opus',
      ptt: true,
      seconds: Math.max(1, Math.round(seconds || 1)),
      waveform: waveform(ogg)
    }
  };

  const message = {
    audioStickerMessage: { message: { stickerMessage } },
    messageContextInfo: { messageSecret: randomBytes(32) }
  };

  // relayMessage requires an options object: it destructures messageId out
  // of it. Passing undefined throws before anything is sent.
  const opts = { messageId: generateMessageIDV2(sock.user?.id) };
  if (quoted) opts.quoted = quoted;
  const id = await sock.relayMessage(jid, message, opts);
  return { id, message };
}
