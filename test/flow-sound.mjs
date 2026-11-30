
import { createHandler } from "../lib/handler.js";
import { STRINGS } from "../lib/strings.js";
import { DEFAULTS } from "../lib/config.js";
import { proto } from "baileys";
import { randomBytes } from "node:crypto";

const cfg = { ...DEFAULTS, language: "id", maxVideoSeconds: 13, maxStickerBytes: 1000000, audioWaitMs: 5000 };
const sent = [];
const screen = { active: false, log(){}, start(){}, stop(){}, setPanel(){} };
let relayed = null;
const sock = {
  waUploadToServer: async () => ({ mediaUrl: "https://mmg/x", directPath: "/v/x" }),
  relayMessage: async (jid, msg) => { relayed = msg; return "MID"; },
  user: { id: "628111@s.whatsapp.net" },
};
class B { constructor(k, p){this.k=k;this.p=p;} reply(){return this;} then(r){ sent.push(this); return Promise.resolve({ id: "K" }).then(r); } }
const client = { socket: sock, send: () => ({ text: (t) => new B("text", t), sticker: (b,o) => new B("sticker", { sound: !!o?.sound }) }), edit: () => ({ text: async () => {} }) };
const h = createHandler({ client, cfg, screen, strings: STRINGS.id });
h.setSelfId("628111@s.whatsapp.net");
await h.onMessage({
  roomId: "628999@s.whatsapp.net", senderId: "628999@s.whatsapp.net", isGroup: false, isFromMe: false, isOld: false,
  chatType: "text", text: "https://vt.tiktok.com/ZSsmrvShm/", media: null, message: () => ({ key: { id: "A" } }), replied: async () => null,
});
const sm = relayed?.audioStickerMessage?.message?.stickerMessage;
console.log("relayed:", !!relayed, "| seconds:", sm?.audioMessage?.seconds, "| ptt:", sm?.audioMessage?.ptt, "| animated:", sm?.isAnimated);
const wire = proto.Message.encode(relayed).finish();
console.log("wire bytes", wire.length, "tag134:", wire.includes(Buffer.from([0xb2,0x08])), "tag26:", wire.includes(Buffer.from([0xd2,0x01])));
h.sessions.forEach((v) => clearTimeout(v.timer));
