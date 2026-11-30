
import { extractUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp, cleanupDir } from "../lib/convert.js";
import { FFMPEG, FFPROBE } from "../lib/media-bin.js";
console.log("using ffmpeg:", FFMPEG, "| ffprobe:", FFPROBE);
const u = extractUrl("https://vt.tiktok.com/ZSsmrvShm/");
const dir = makeLinkDir();
try {
  const dl = await downloadLink(u.href, { dir, maxSeconds: 8 });
  console.log("downloaded", dl.bytes, "dur", dl.duration);
  const r = await videoToStickerWebp(dl.file, { maxSeconds: 6, packName: "Stickerfox", author: "xsrazy.dev" });
  console.log("sticker", r.webp.length, "under500:", r.webp.length <= 500000);
} catch (e) { console.log("ERR:", e.message); }
cleanupDir(dir);
