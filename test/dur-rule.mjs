
import { extractUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp, cleanupDir } from "../lib/convert.js";
import { prepareStickerAudio } from "../lib/soundsticker.js";
for (const href of ["https://www.tiktok.com/@tiktok/video/7106594312292453675", "https://vt.tiktok.com/ZSsmrvShm/"]) {
  const dir = makeLinkDir(); const t0 = Date.now();
  try {
    const dl = await downloadLink(extractUrl(href).href, { dir, maxSeconds: 22 });
    const r = await videoToStickerWebp(dl.file, { maxSeconds: 20, maxBytes: 1000000, packName: "T", author: "x" });
    const a = await prepareStickerAudio(dl.file, r.seconds);
    console.log(`src ${Math.round(dl.duration)}s -> sticker ${r.seconds}s ${r.webp.length}B ${r.frame.w}x${r.frame.h} audio ${a.length}B ${Math.round((Date.now()-t0)/1000)}s`);
  } catch (e) { console.log("ERR", e.message); }
  cleanupDir(dir);
}
