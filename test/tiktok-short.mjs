
import { extractUrl, isSupportedUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp, cleanupDir } from "../lib/convert.js";
const u = extractUrl("https://vt.tiktok.com/ZSsPs5aXM/");
console.log("url:", u?.href, "supported:", isSupportedUrl(u));
const dir = makeLinkDir();
try {
  const dl = await downloadLink(u.href, { dir, maxSeconds: 8 });
  console.log("downloaded", dl.bytes, "bytes, dur", dl.duration, "| title:", JSON.stringify(dl.title));
  const r = await videoToStickerWebp(dl.file, { maxSeconds: 6, packName: "Stickerfox", author: "xsrazy.dev" });
  console.log("sticker", r.webp.length, "bytes under500:", r.webp.length <= 500000, "frame", JSON.stringify(r.frame));
} catch (e) { console.log("ERR:", e.message); }
cleanupDir(dir);
