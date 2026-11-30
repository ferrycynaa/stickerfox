
import { extractUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp, cleanupDir } from "../lib/convert.js";
const u = extractUrl("https://www.tiktok.com/@tiktok/video/7106594312292453675");
const dir = makeLinkDir();
const dl = await downloadLink(u.href, { dir, maxSeconds: 8 });
console.log("downloaded", dl.bytes, "bytes");
const r = await videoToStickerWebp(dl.file, { maxSeconds: 6, packName: "Link Test", author: "xsrazy.dev" });
console.log("sticker bytes", r.webp.length, "under500:", r.webp.length <= 500000, "frame", JSON.stringify(r.frame), "secs", r.seconds);
cleanupDir(dir);
