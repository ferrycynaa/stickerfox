/*
 * ##\   ##\                                                           ##\
 * ## |  ## |                                                          ## |
 * \##\ ##  | #######\  ######\  ######\  ########\ ##\   ##\     ####### | ######\ ##\    ##\
 *  \####  / ##  _____|##  __##\ \____##\ \____##  |## |  ## |   ##  __## |##  __##\\##\  ##  |
 *  ##  ##<  \######\  ## |     ##  __## | ##  _/   ## |  ## |   ## /  ## |######## |\##\##  /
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

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const USER_STATE_PATH = path.join(ROOT, 'data', 'user-state.json');

// The welcome text and the reminder share one throttle: whichever of
// them was sent last, the next info reply waits a full day.
export const INFO_THROTTLE_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Per-user state for the private-chat info replies, keyed by the chat
// JID of the 1:1 conversation:
//   welcomedAt   epoch ms of the last info reply (welcome or reminder)
//   hasCompleted the user has finished at least one sticker
//   muted        the user replied STOP and gets silence until INGATKAN
// Kept in memory and mirrored to data/user-state.json on every change,
// so it survives restarts. State is a nicety, never a hard dependency:
// a broken or missing file just means everyone starts fresh.
// ---------------------------------------------------------------------------

let cache = null;

function load() {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(fs.readFileSync(USER_STATE_PATH, 'utf8'));
    cache = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cache = {};
  }
  return cache;
}

function save() {
  try {
    fs.mkdirSync(path.dirname(USER_STATE_PATH), { recursive: true });
    fs.writeFileSync(USER_STATE_PATH, JSON.stringify(load(), null, 2) + '\n', 'utf8');
  } catch { /* best-effort: losing state must never break the bot */ }
}

export function getUserState(key) {
  const u = load()[key] || {};
  return {
    welcomedAt: Number(u.welcomedAt) || 0,
    hasCompleted: !!u.hasCompleted,
    muted: !!u.muted
  };
}

export function updateUserState(key, patch) {
  const all = load();
  all[key] = { ...getUserState(key), ...patch };
  save();
  return all[key];
}

export function infoReplyDue(state, now = Date.now()) {
  return now - (state.welcomedAt || 0) >= INFO_THROTTLE_MS;
}
