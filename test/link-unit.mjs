
import { extractUrl, isSupportedUrl, downloadLink, makeLinkDir } from "../lib/link.js";
import { videoToStickerWebp } from "../lib/convert.js";
import { prepareStickerAudio } from "../lib/soundsticker.js";
import { cleanupDir } from "../lib/convert.js";
import fs from "node:fs";

const cases = [
  "https://www.tiktok.com/@tiktok/video/7106594312292453675",
  "cek ini dong https://youtu.be/dQw4w9WgXcQ keren",
  "/soundsticker https://fb.watch/abcXYZ/",
  "https://instagram.com/reel/abc",
  "https://example.com/page",
];
for (const c of cases) {
  const u = extractUrl(c);
  console.log(JSON.stringify(c).slice(0, 55), "->", u?.href || null, "supported:", isSupportedUrl(u));
}
const u = extractUrl("https://www.tiktok.com/@tiktok/video/7106594312292453675");
const dir = makeLinkDir();
const dl = await downloadLink(u.href, { dir, maxSeconds: 60 });
console.log("downloaded", dl.bytes, "bytes dur", dl.duration, "title", JSON.stringify(dl.title));
const r = await videoToStickerWebp(dl.file, { maxSeconds: 6, packName: "Link Test", author: "xsrazy.dev" });
console.log("sticker bytes", r.webp.length, "under 500KB:", r.webp.length <= 500000, "frame", JSON.stringify(r.frame));
const a = await prepareStickerAudio(dl.file, r.seconds);
console.log("sound bytes", a.length, "seconds", r.seconds);
cleanupDir(dir);
