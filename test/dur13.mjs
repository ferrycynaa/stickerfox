
import { extractUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp, cleanupDir } from "../lib/convert.js";
import { prepareStickerAudio } from "../lib/soundsticker.js";
const u = extractUrl("https://vt.tiktok.com/ZSsmrvShm/");
const dir = makeLinkDir();
const t0 = Date.now();
try {
  const dl = await downloadLink(u.href, { dir, maxSeconds: 15 });
  const r = await videoToStickerWebp(dl.file, { maxSeconds: 13, maxBytes: 1000000, packName: "T", author: "x" });
  const a = await prepareStickerAudio(dl.file, r.seconds);
  console.log("13s 1MB budget ->", r.webp.length, "bytes frame", JSON.stringify(r.frame), "audio", a.length, "ms", Date.now()-t0);
} catch (e) { console.log("ERR", e.message); }
cleanupDir(dir);
