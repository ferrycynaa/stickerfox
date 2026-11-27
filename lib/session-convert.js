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
import { AUTH_DIR, AUTH_ZAILEYS_DIR } from './config.js';

// ---------------------------------------------------------------------------
// One-time session migration: Baileys multi-file auth -> Zaileys
// FileAuthStore layout.
//
// Baileys (useMultiFileAuthState) keeps everything flat in one folder:
//   creds.json
//   <type>-<id>.json          (one file per signal key)
//
// Zaileys' FileAuthStore wants:
//   creds.json                 (same bytes, Baileys BufferJSON format)
//   signal/<type>/<sanitized-id>.json
//
// where <sanitized-id> replaces every character outside [a-zA-Z0-9._-]
// with "_" + the hex char code (Zaileys' own rule, verified against
// the installed zaileys 4.21.0 bundle). File CONTENTS are copied
// byte-for-byte; both stores serialize with Baileys' BufferJSON, so no
// value conversion is needed. The source folder is only ever read,
// never modified or deleted.
// ---------------------------------------------------------------------------

// SignalDataTypeMap keys of Baileys 7.0.0-rc14, longest first so the
// type prefix match below is unambiguous ('sender-key-memory' must
// win over 'sender-key').
const SIGNAL_TYPES = [
  'app-state-sync-version',
  'app-state-sync-key',
  'sender-key-memory',
  'identity-key',
  'lid-mapping',
  'device-list',
  'sender-key',
  'tctoken',
  'pre-key',
  'session'
];

export function sanitizeSignalId(id) {
  return String(id).replace(/[^a-zA-Z0-9._-]/g, (ch) => `_${ch.charCodeAt(0).toString(16)}`);
}

function parseSignalFileName(fileName) {
  if (!fileName.endsWith('.json')) return null;
  const base = fileName.slice(0, -'.json'.length);
  for (const type of SIGNAL_TYPES) {
    if (base.startsWith(`${type}-`)) {
      return { type, id: base.slice(type.length + 1) };
    }
  }
  return null;
}

// Convert srcDir (Baileys flat layout) into destDir (Zaileys layout).
// No-ops when destDir already holds a converted creds.json. Returns a
// report: { converted, reason?, credsCopied, total, byType, skipped }.
export function convertBaileysSession(srcDir = AUTH_DIR, destDir = AUTH_ZAILEYS_DIR) {
  const srcCreds = path.join(srcDir, 'creds.json');
  const destCreds = path.join(destDir, 'creds.json');
  if (fs.existsSync(destCreds)) {
    return { converted: false, reason: 'Zaileys session already exists', credsCopied: false, total: 0, byType: {}, skipped: [] };
  }
  if (!fs.existsSync(srcCreds)) {
    return { converted: false, reason: 'No Baileys session to convert', credsCopied: false, total: 0, byType: {}, skipped: [] };
  }

  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(srcCreds, destCreds);

  const byType = {};
  const skipped = [];
  let total = 0;
  for (const entry of fs.readdirSync(srcDir)) {
    if (entry === 'creds.json') continue;
    const parsed = parseSignalFileName(entry);
    if (!parsed) { skipped.push(entry); continue; }
    const typeDir = path.join(destDir, 'signal', parsed.type);
    fs.mkdirSync(typeDir, { recursive: true });
    fs.copyFileSync(path.join(srcDir, entry), path.join(typeDir, `${sanitizeSignalId(parsed.id)}.json`));
    byType[parsed.type] = (byType[parsed.type] || 0) + 1;
    total++;
  }
  return { converted: true, credsCopied: true, total, byType, skipped };
}

// Convert only when a Baileys session exists and no Zaileys session
// does yet. Safe to call on every start: after the first conversion it
// is a cheap existence check.
export function ensureZaileysSession() {
  if (fs.existsSync(path.join(AUTH_ZAILEYS_DIR, 'creds.json'))) {
    return { converted: false, reason: 'Zaileys session already exists' };
  }
  return convertBaileysSession(AUTH_DIR, AUTH_ZAILEYS_DIR);
}
