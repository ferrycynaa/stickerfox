/*
 * WhatsApp SoundSticker Bot
 * Copyright 2026 xsrazy.dev - Apache License 2.0
 */

// ---------------------------------------------------------------------------
// Link → video. A message that only carries a URL (TikTok, YouTube Shorts,
// Facebook, Instagram, X, ...) is downloaded with yt-dlp, cut to the first
// `maxSeconds` seconds and handed to the normal sticker pipeline. The point
// is that nothing changes downstream: the result is an ordinary video file
// exactly like one the user recorded.
//
// yt-dlp is a separate binary (not an npm package): the README/PANDUAN says
// how to install it. When it is missing, the feature answers with a plain
// "not installed" text instead of an exception, and the rest of the bot keeps
// working.
// ---------------------------------------------------------------------------

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FFMPEG } from './media-bin.js';

export const YTDLP = process.env.YTDLP_BIN || 'yt-dlp';

// Only these hosts are accepted. Anything else would fall through to
// yt-dlp's generic extractor, which happily fetches arbitrary pages.
const HOSTS = [
  'tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com',
  'youtube.com', 'youtu.be', 'm.youtube.com', 'music.youtube.com',
  'facebook.com', 'fb.watch', 'm.facebook.com',
  'instagram.com', 'instagr.am',
  'twitter.com', 'x.com',
  'vimeo.com', 'dailymotion.com', 'dai.ly',
  'twitch.tv'
];

const URL_RE = /https?:\/\/[^\s<>"']+/i;

// First http(s) URL in a text, or null.
export function extractUrl(text) {
  if (!text) return null;
  const m = String(text).match(URL_RE);
  if (!m) return null;
  const raw = m[0].replace(/[),.;!?]+$/, '');
  try {
    const u = new URL(raw);
    return { href: u.href, host: u.hostname.toLowerCase().replace(/^www\./, '') };
  } catch {
    return null;
  }
}

export function isSupportedUrl(url) {
  if (!url) return false;
  return HOSTS.some((h) => url.host === h || url.host.endsWith(`.${h}`));
}

function runYtdlp(args, timeoutMs) {
  return new Promise((resolve, reject) => {
    execFile(YTDLP, args, { timeout: timeoutMs, maxBuffer: 1024 * 1024 * 8 }, (err, stdout, stderr) => {
      if (err) {
        const e = new Error(String(stderr || err.message).split('\n').filter(Boolean).slice(-1)[0] || err.message);
        e.code = err.killed ? 'TIMEOUT' : 'YTDLP';
        reject(e);
        return;
      }
      resolve(stdout);
    });
  });
}

export async function hasYtdlp() {
  try {
    await runYtdlp(['--version'], 10000);
    return true;
  } catch {
    return false;
  }
}

// Download the first `maxSeconds` of a link into `dir`. Resolves
// { file, title, duration, bytes }. The caller owns `dir`.
export async function downloadLink(href, { dir, maxSeconds = 60, maxBytes = 80 * 1024 * 1024, timeoutMs = 120000 }) {
  const section = `*0-${Math.max(1, Math.min(600, Math.floor(maxSeconds)))}`;
  const out = path.join(dir, 'src.%(ext)s');
  const args = [
    '--no-playlist',
    '--no-warnings',
    '--newline',
    '--js-runtimes', 'node',
    '--max-filesize', '80M',
    '--download-sections', section,
    '--force-keyframes-at-cuts',
    // Prefer a muxed mp4 at ≤720p; anything that is not video+audio gets
    // merged by yt-dlp using the bundled ffmpeg.
    '-f', 'bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720]/bv*+ba/b',
    '--print', 'after_move:title=%(title).80s',
    '--print', 'after_move:duration=%(duration)s',
    '-o', out,
    href
  ];
  // Pin yt-dlp to the same ffmpeg the bot uses for cutting/merging.
  if (path.isAbsolute(FFMPEG)) args.push('--ffmpeg-location', path.dirname(FFMPEG));
  if (process.env.YTDLP_COOKIES) args.push('--cookies', process.env.YTDLP_COOKIES);
  if (process.env.YTDLP_PROXY) args.push('--proxy', process.env.YTDLP_PROXY);

  const stdout = await runYtdlp(args, timeoutMs);
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('src.'));
  if (!files.length) throw new Error('no file produced');

  const file = path.join(dir, files[0]);
  const bytes = fs.statSync(file).size;
  if (maxBytes && bytes > maxBytes) throw new Error('file too large');

  const title = (stdout.match(/^title=(.*)$/m)?.[1] || '').replace(/\s+/g, ' ').trim();
  const duration = Number(stdout.match(/^duration=([\d.]+)$/m)?.[1] || 0);
  return { file, title, duration, bytes };
}

// Temp dir for one download job. Same convention as lib/convert.js but kept
// here so a failed download still cleans up after itself.
export function makeLinkDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'soundsticker-link-'));
}
