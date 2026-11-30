
import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { proto } from "baileys";
import { sendSoundSticker } from "../lib/send-sound.js";

const webp = fs.readFileSync("/tmp/lt/q_10_45_384.webp");
const ogg = fs.readFileSync("/tmp/a_out.ogg");
let sent = null;
const sock = {
  waUploadToServer: async () => ({ mediaUrl: "https://mmg/x", directPath: "/v/x" }),
  relayMessage: async (jid, msg) => { sent = msg; return "MID1"; },
};
await sendSoundSticker(sock, "6281@s.whatsapp.net", null, { webp, ogg, seconds: 13 });
const wire = proto.Message.encode(sent).finish();
console.log("wire", wire.length, "| tag134:", wire.includes(Buffer.from([0xb2,0x08])), "| tag26:", wire.includes(Buffer.from([0xd2,0x01])), "| seconds:", sent.audioStickerMessage.message.stickerMessage.audioMessage.seconds);
