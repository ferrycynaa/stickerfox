
import { createHandler } from "../lib/handler.js";
import { STRINGS } from "../lib/strings.js";
import { DEFAULTS } from "../lib/config.js";

const cfg = { ...DEFAULTS, language: "id", allowLinks: true, maxVideoSeconds: 6, audioWaitMs: 8000 };
const sent = [];
const logs = [];
const screen = { active: false, log: (l, t) => { logs.push(`${l}: ${t}`); }, start(){}, setPanel(){}, stop(){} };

class Builder {
  constructor(jid, kind, payload) { this.jid = jid; this.kind = kind; this.p = payload; }
  reply() { return this; }
  then(res, rej) {
    const key = { id: `K${sent.length + 1}` };
    sent.push({ kind: this.kind, jid: this.jid, p: this.p, key });
    return Promise.resolve(key).then(res, rej);
  }
}
const client = {
  send: (jid) => ({
    text: (t) => new Builder(jid, "text", t),
    sticker: (b, o) => new Builder(jid, "sticker", { bytes: b.length, sound: !!o?.sound, soundBytes: o?.sound?.length || 0 }),
  }),
  edit: (key) => ({ text: async (t) => { sent.push({ kind: "edit", key, p: t }); } }),
  socket: { user: { id: "628111@s.whatsapp.net" } },
};

const h = createHandler({ client, cfg, screen, strings: STRINGS.id });
h.setSelfId("628111@s.whatsapp.net");

const mk = (text) => ({
  roomId: "628999@s.whatsapp.net", senderId: "628999@s.whatsapp.net", isGroup: false,
  isFromMe: false, isOld: false, chatType: "text", text, media: null,
  message: () => ({ key: { id: `IN${Math.random()}` } }), replied: async () => null,
});

console.log("=== 1. link tak didukung");
await h.onMessage(mk("https://example.com/artikel"));
console.log(sent.at(-1).kind, "|", String(sent.at(-1).p).slice(0, 60));

console.log("=== 2. link TikTok polos");
await h.onMessage(mk("https://www.tiktok.com/@tiktok/video/7106594312292453675"));
for (const s of sent.slice(-6)) console.log(" ", s.kind, "|", String(s.p?.bytes ? s.p.bytes + " bytes sound=" + s.p.sound + " audio=" + s.p.soundBytes : s.p).slice(0, 90).replace(/\n/g, " "));

console.log("=== 3. /stickerwithoutsound + link YouTube");
sent.length = 0;
await h.onMessage(mk("/stickerwithoutsound https://youtu.be/dQw4w9WgXcQ"));
for (const s of sent) console.log(" ", s.kind, "|", String(s.p?.bytes ? s.p.bytes + " bytes sound=" + s.p.sound + " audio=" + s.p.soundBytes : s.p).slice(0, 90).replace(/\n/g, " "));
console.log("sessions aktif:", h.sessions.size);
h.sessions.forEach((v) => { clearTimeout(v.timer); });
