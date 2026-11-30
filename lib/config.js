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

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONFIG_PATH = path.join(ROOT, 'config.json');
export const AUTH_DIR = path.join(ROOT, 'auth');
// The live session lives in the Zaileys FileAuthStore layout since the
// Zaileys rebuild. auth/ (the old Baileys layout) is kept untouched as
// the migration source / backup; see lib/session-convert.js.
export const AUTH_ZAILEYS_DIR = path.join(ROOT, 'auth-zaileys');
export const CREDIT = 'WhatsApp SoundSticker Bot - Copyright 2026 xsrazy.dev';

// The sticker author is locked in code on purpose. It is NOT a config
// field and no setting can change it; it goes into every sticker the
// bot makes.
export const STICKER_AUTHOR = 'xsrazy.dev';
export const DEFAULT_PACK_NAME = 'SoundSticker Bot';

export const DEFAULTS = {
  language: 'en',               // 'en' | 'id'
  setProfileName: false,        // true: rename the WA profile to "SoundSticker Bot"
  packName: DEFAULT_PACK_NAME,
  accessMode: 'everyone',       // 'everyone' | 'owner'
  defaultCountryCode: '62',
  audioWaitMs: 2 * 60 * 1000,   // wait for the voice note / audio: 2 minutes
  maxVideoSeconds: 13,           // WhatsApp plays about 10 s of sticker sound; 13 matches the
                                 // reference bot and leaves room for the clip's own pacing
  maxStickerBytes: 1000000,      // animated sticker budget (WhatsApp's documented cap is 500 KB,
                                 // 1 MB is accepted in practice and keeps the picture sharp)
  allowLinks: true,             // accept TikTok/YouTube/Facebook/... links
  maxLinkSeconds: 60,           // only the first N seconds of a link are fetched
  texts: {}                     // optional per-key overrides of lib/lang/*.json
};

export function configExists() {
  return fs.existsSync(CONFIG_PATH);
}

export function sessionExists() {
  return fs.existsSync(path.join(AUTH_ZAILEYS_DIR, 'creds.json'));
}

export function loadConfig() {
  if (!configExists()) return null;
  const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  delete raw._credit; // metadata only, the bot ignores it
  return { ...DEFAULTS, ...raw, texts: { ...(raw.texts || {}) } };
}

export function saveConfig(cfg) {
  const { _credit, ...rest } = cfg;
  const out = { _credit: CREDIT, ...DEFAULTS, ...rest };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
  return out;
}

// Bot chat texts: the language file is the base, config.texts can
// override any key (the spec lets the owner reword every notification).
const langCache = {};
export function botTexts(cfg) {
  const lang = cfg.language === 'id' ? 'id' : 'en';
  if (!langCache[lang]) {
    const file = path.join(ROOT, 'lib', 'lang', `${lang}.json`);
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    delete parsed._credit;
    langCache[lang] = parsed;
  }
  const merged = { ...langCache[lang], ...(cfg.texts || {}) };
  // `{seconds}` in the texts follows maxVideoSeconds (welcome/done lines).
  const seconds = String(cfg.maxVideoSeconds || DEFAULTS.maxVideoSeconds);
  for (const k of Object.keys(merged)) {
    if (typeof merged[k] === 'string') merged[k] = merged[k].replaceAll('{seconds}', seconds);
  }
  return merged;
}

export function audioWaitMinutes(cfg) {
  return Math.max(1, Math.round((cfg.audioWaitMs || DEFAULTS.audioWaitMs) / 60000));
}
