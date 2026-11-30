
import { extractUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp, cleanupDir } from "../lib/convert.js";
import { prepareStickerAudio } from "../lib/soundsticker.js";
const u = extractUrl("https://vt.tiktok.com/ZSsmrvShm/");
const dir = makeLinkDir();
const t0 = Date.now();
try {
  const dl = await downloadLink(u.href, { dir, maxSeconds: 22 });
  console.log("src", dl.bytes, "bytes dur", dl.duration);
  const r = await videoToStickerWebp(dl.file, { maxSeconds: 20, packName: "T", author: "x" });
  const a = await prepareStickerAudio(dl.file, r.seconds);
  console.log("20s -> sticker", r.webp.length, "bytes frame", JSON.stringify(r.frame), "audio", a.length, "bytes", "ms", Date.now() - t0);
} catch (e) { console.log("ERR", e.message); }
cleanupDir(dir);
