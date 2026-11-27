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

import { A, panel, choiceCard, stepScreen, clearScreen, askChoice } from './ui.js';
import { printBanner } from './banner.js';
import { STRINGS, fill } from './strings.js';
import { DEFAULTS, DEFAULT_PACK_NAME } from './config.js';

// Every setup screen starts from a clean terminal: no history from the
// steps before it, just the banner header and the current screen.
function showHeader(out) {
  clearScreen(out);
  printBanner(out);
  out.write('\n');
}

function showStep(out, s, stepIdx) {
  showHeader(out);
  const def = s.steps[stepIdx];
  const cards = def.options.map(([t, d], i) => choiceCard(i + 1, t, d));
  out.write(stepScreen({
    stepLabel: s.stepLabel(stepIdx + 1, 4),
    step: stepIdx + 1,
    title: def.title,
    expl: def.expl,
    cards,
    hint: s.hint
  }) + '\n');
}

// ---------------------------------------------------------------------------
// The first-run setup wizard: 4 steps, asked once, saved to config.json.
// Returns the config object, or null when input closes mid-wizard.
// ---------------------------------------------------------------------------
export async function runWizard(prompt, out = process.stdout) {
  // Step 1: language. Shown bilingually because nothing is picked yet;
  // the English string set carries the bilingual step-1 screen.
  let s = STRINGS.en;
  showStep(out, s, 0);
  const langPick = await askChoice(prompt, ['1', '2']);
  if (langPick === null) return null;
  const language = langPick === '2' ? 'id' : 'en';
  s = STRINGS[language];

  // Step 2: WhatsApp profile name.
  showStep(out, s, 1);
  const profilePick = await askChoice(prompt, ['1', '2']);
  if (profilePick === null) return null;
  const setProfileName = profilePick === '1';

  // Step 3: sticker pack name.
  showStep(out, s, 2);
  const packPick = await askChoice(prompt, ['1', '2']);
  if (packPick === null) return null;
  let packName = DEFAULT_PACK_NAME;
  if (packPick === '2') {
    showHeader(out);
    out.write(panel([
      `${A.bold}${s.packNameTitle}${A.reset}`,
      '',
      ...s.packNameExpl.map((e) => `${A.gray}${e}${A.reset}`)
    ], A.cyan) + '\n');
    for (;;) {
      const typed = await prompt.ask(`${A.bold}> ${A.reset}`);
      if (typed === null) return null;
      const name = typed.trim().slice(0, 100);
      if (name) { packName = name; break; }
    }
  }

  // Step 4: access mode.
  showStep(out, s, 3);
  const accessPick = await askChoice(prompt, ['1', '2']);
  if (accessPick === null) return null;
  const accessMode = accessPick === '2' ? 'owner' : 'everyone';

  return {
    ...DEFAULTS,
    language,
    setProfileName,
    packName,
    accessMode,
    texts: {}
  };
}

// ---------------------------------------------------------------------------
// Setup-done screen (summary of the 4 picks) + how to connect.
// Returns 'qr' | 'pairing' | null (input closed).
// ---------------------------------------------------------------------------
export async function askConnectMethod(prompt, cfg, out = process.stdout) {
  const s = STRINGS[cfg.language] || STRINGS.en;
  showHeader(out);
  const rows = [
    [s.summaryLabels.language, s.languageName],
    [s.summaryLabels.profile, cfg.setProfileName ? 'SoundSticker Bot' : s.profileKeepSummary],
    [s.summaryLabels.pack, cfg.packName],
    [s.summaryLabels.access, s.accessNames[cfg.accessMode] || cfg.accessMode]
  ];
  const lines = [`${A.bold}${s.setupDoneTitle}${A.reset}`, ''];
  for (const [k, v] of rows) lines.push(`${A.gray}${k}:${A.reset}  ${A.bold}${v}${A.reset}`);
  lines.push('');
  lines.push(`${A.bold}${s.connectTitle}${A.reset}`);
  out.write(panel(lines, A.cyan) + '\n');
  for (const [i, [t, d]] of s.connectOptions.entries()) out.write(choiceCard(i + 1, t, d) + '\n');
  out.write(`${A.gray}${s.hint}${A.reset}\n`);
  const pick = await askChoice(prompt, ['1', '2']);
  if (pick === null) return null;
  return pick === '2' ? 'pairing' : 'qr';
}

// ---------------------------------------------------------------------------
// Pairing phone number: normalize, confirm, only then make the code.
// Rules locked by the spec:
// - leading "+" is dropped, the rest is used as-is
// - leading "0" is replaced by config.defaultCountryCode
// - already starting with a country code is used as-is
// - the normalized number is ALWAYS shown for confirmation first
// - a malformed number may be retried at most 3 times, then the bot stops
// Returns the normalized number string, 'abort', or null (input closed).
// ---------------------------------------------------------------------------
export function normalizePhone(raw, countryCode) {
  if (raw === null || raw === undefined) return null;
  let n = String(raw).replace(/[\s\-().]/g, '');
  if (n.startsWith('+')) n = n.slice(1);
  else if (n.startsWith('0')) n = String(countryCode) + n.slice(1);
  if (!/^\d{9,15}$/.test(n)) return null;
  return n;
}

export function prettyPhone(normalized) {
  const rest = normalized.slice(2);
  const grouped = rest.replace(/(\d{4})(?=\d)/g, '$1-');
  return `+${normalized.slice(0, 2)} ${grouped}`;
}

export async function askPairingNumber(prompt, cfg, out = process.stdout) {
  const s = STRINGS[cfg.language] || STRINGS.en;
  let invalid = 0;
  for (;;) {
    showHeader(out);
    const example = `${cfg.defaultCountryCode}81234567890`;
    out.write(panel([
      `${A.bold}${s.numberTitle}${A.reset}`,
      '',
      `${A.gray}${fill(s.numberHelp, { example })}${A.reset}`
    ], A.cyan) + '\n');
    const raw = await prompt.ask(`${A.bold}> ${A.reset}`);
    if (raw === null) return null;
    const normalized = normalizePhone(raw, cfg.defaultCountryCode);
    if (!normalized) {
      invalid++;
      if (invalid >= 3) {
        out.write(`${A.red}${s.tooManyTries}${A.reset}\n`);
        return 'abort';
      }
      out.write(`${A.yellow}${s.numberInvalid}${A.reset}\n`);
      continue;
    }
    // Mandatory confirmation for everyone, local or international.
    showHeader(out);
    out.write(panel([
      `${A.bold}${s.confirmTitle}${A.reset}`,
      '',
      ...s.confirmExpl.map((e) => `${A.gray}${e}${A.reset}`),
      `${A.bold}${prettyPhone(normalized)}${A.reset}`
    ], A.cyan) + '\n');
    for (const [i, [t, d]] of s.confirmOptions.entries()) out.write(choiceCard(i + 1, t, d) + '\n');
    out.write(`${A.gray}${s.hint}${A.reset}\n`);
    const pick = await askChoice(prompt, ['1', '2']);
    if (pick === null) return null;
    if (pick === '1') return normalized;
    // '2' = change number: loop back to the input, not counted as invalid.
  }
}
