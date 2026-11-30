
import { extractUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp, cleanupDir } from "../lib/convert.js";
const u = extractUrl("https://vt.tiktok.com/ZSsmrvShm/");
const dir = makeLinkDir();
const t0 = Date.now();
try {
  const dl = await downloadLink(u.href, { dir, maxSeconds: 13 });
  const r = await videoToStickerWebp(dl.file, { maxSeconds: 10, packName: "T", author: "x" });
  console.log("10s ->", r.webp.length, "bytes frame", JSON.stringify(r.frame), "ms", Date.now() - t0);
} catch (e) { console.log("ERR", e.message); }
cleanupDir(dir);
