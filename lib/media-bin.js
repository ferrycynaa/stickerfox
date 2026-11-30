/*
 * ##\   ##\                                                           ##\
 * ## |  ## |                                                          ## |
 * \##\ ##  | #######\  ######\  ######\  ########\ ##\   ##\     ####### | ######\ ##\    ##\
 *  \####  / ##  _____|##  __##\ \____##\ \____##  |## |  ## |   ##  __## |##  __##\\##\  ##  |
 *  ##  ##<  \######\  ## |  \__|####### |  #### _/ ## |  ## |   ## /  ## |######## |\##\##  /
 * ##  /\##\  \____##\ ## |     ##  __## | ##  _/   ## |  ## |   ## |  ## |##   ____| \###  /
 * ## /  ## |#######  |## |     \####### |########\ \####### |##\\####### |\#######\   \#  /
 * \__|  \__|\_______/ \__|      \_______|\________| \____## |\__|\_______| \_______|   \_/
 *                                                  ##\   ## |
 *                                                  \######  |
 *                                                   \______/
 *
 * WhatsApp SoundSticker Bot
 * Copyright 2026 xsrazy.dev - Apache License 2.0
 */

// ffmpeg and ffprobe ship inside node_modules (the ffmpeg-static and
// @ffprobe-installer/ffprobe packages), so `npm install` is all anyone
// needs: no separate system install, nothing to add to PATH. When a
// bundled binary is somehow missing, fall back to the system names.
//
// A system binary wins over the bundled one when it exists: the bundled
// ffmpeg 7.0.2 static build segfaults (exit -11) on some yt-dlp TikTok
// range downloads, while the distro build handles them. FFMPEG_BIN /
// FFPROBE_BIN override both.
import { existsSync } from 'node:fs';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeInstaller from '@ffprobe-installer/ffprobe';

const SYSTEM_FFMPEG = ['/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg'].find((p) => existsSync(p));
const SYSTEM_FFPROBE = ['/usr/bin/ffprobe', '/usr/local/bin/ffprobe'].find((p) => existsSync(p));

export const FFMPEG = process.env.FFMPEG_BIN || SYSTEM_FFMPEG || ffmpegStatic || 'ffmpeg';
export const FFPROBE = process.env.FFPROBE_BIN || SYSTEM_FFPROBE || (ffprobeInstaller && ffprobeInstaller.path) || 'ffprobe';
