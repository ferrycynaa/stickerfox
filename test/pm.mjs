
import fs from "node:fs";
import { prepareWAMessageMedia } from "baileys";
const webp = fs.readFileSync("/tmp/lt/q_10_45_384.webp");
const ogg = fs.readFileSync("/tmp/a_out.ogg");
const send = async () => ({ mediaUrl: "https://mmg/x", directPath: "/v/x" });
for (const opts of [{ upload: send }, { upload: send, logger: { level: "silent", child(){return this}, debug(){}, info(){}, warn(){}, error(){}, trace(){} } }, { upload: send, mediaTypeOverride: "image/webp" }]) {
  try {
    const m = await prepareWAMessageMedia({ sticker: webp, audio: ogg }, opts);
    console.log("keys:", Object.keys(m));
  } catch (e) { console.log("ERR:", e.message); }
}
