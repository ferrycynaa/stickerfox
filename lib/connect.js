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

import { Client, FileAuthStore } from 'zaileys';
import qrcode from 'qrcode-terminal';
import { existsSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import pino from 'pino';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { SocksProxyAgent } from 'socks-proxy-agent';
import { fetchLatestWaWebVersion, fetchLatestBaileysVersion, Browsers } from 'baileys';

// If the environment routes traffic through an HTTP proxy (proxy env vars
// set), the WhatsApp websocket must tunnel through it too, otherwise the
// connection drops instantly. No proxy env = direct connection.
const PROXY_URL = process.env.https_proxy || process.env.HTTPS_PROXY || process.env.all_proxy || process.env.ALL_PROXY || '';
const proxyAgent = PROXY_URL
  ? (PROXY_URL.startsWith('socks') ? new SocksProxyAgent(PROXY_URL) : new HttpsProxyAgent(PROXY_URL))
  : undefined;
import { A, panel, statusPanel } from './ui.js';
import { STRINGS } from './strings.js';
import { AUTH_ZAILEYS_DIR, STICKER_AUTHOR } from './config.js';
import { ensureZaileysSession } from './session-convert.js';
import { createHandler, digitsOf } from './handler.js';
import { prettyPhone } from './wizard.js';
import { hasYtdlp } from './link.js';

const silent = pino({ level: 'silent' });
const MAX_QR_CODES = 10; // spec says 3; raised because QRs get relayed by hand through chat
                          // and a 20-second lifetime is easy to miss there

function qrToString(qr) {
  return new Promise((resolve) => {
    qrcode.generate(qr, { small: true }, (text) => resolve(text.replace(/\s+$/gm, '')));
  });
}

function formatPairingCode(code) {
  const clean = String(code || '').replace(/-/g, '');
  return clean.length === 8 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : String(code || '');
}

// ---------------------------------------------------------------------------
// Owns the WhatsApp connection for the whole life of the process, now
// through a Zaileys Client (Zaileys wraps the same Baileys rc14 and is
// what attaches the sound to stickers - see lib/soundsticker.js):
// first connect (QR / pairing code / saved session), the pinned status
// panel, automatic reconnects (yellow panel) and the dead-session end
// state (red panel, bot stops). Resolves once the first connection is
// open; the client keeps the process alive after that.
//
// Two Zaileys settings are load-bearing here:
// - ignoreMe: false. Zaileys' default (true) silently drops every
//   message sent by the account itself, which includes every command
//   the owner types on his phone. The handler filters the bot's own
//   non-command output itself, so this is safe.
// - authGuard maxQrAttempts / maxPairingAttempts: 3, the spec's limit;
//   when the budget runs out Zaileys fires 'auth-exhausted' and stops.
// ---------------------------------------------------------------------------
export async function startBot({ cfg, method, phoneNumber, screen, out = process.stdout }) {
  const s = STRINGS[cfg.language] || STRINGS.en;

  // One-time migration: a Baileys-era session in auth/ becomes a
  // Zaileys FileAuthStore session in auth-zaileys/ (auth/ is kept).
  ensureZaileysSession();
  const hasSession = existsSync(new URL('../auth-zaileys/creds.json', import.meta.url));

  let resolveReady;
  const ready = new Promise((resolve) => { resolveReady = resolve; });

  let qrCount = 0;
  let profileApplied = false;
  let selfTestStarted = false;
  let currentMethod = hasSession ? 'saved' : method;
  let lastIdentity = { number: '', name: '' };

  const identityRows = (extra = []) => [
    [s.connected.rows.number, lastIdentity.number || '-'],
    [s.connected.rows.name, lastIdentity.name || '-'],
    ...extra
  ];

  function showConnectedPanel() {
    screen.start(statusPanel({
      title: s.connected.title,
      color: A.green,
      rows: [
        ...identityRows([[s.connected.rows.method, s.methodNames[currentMethod] || currentMethod]]),
        [s.connected.rows.pack, `${cfg.packName} • xsrazy.dev`]
      ],
      footer: s.connected.ready
    }));
  }

  function showReconnectingPanel() {
    screen.setPanel(statusPanel({
      title: s.reconnecting.title,
      color: A.yellow,
      rows: identityRows([[s.connected.rows.method, s.methodNames[currentMethod] || currentMethod]]),
      footer: s.reconnecting.ready
    }));
  }

  function showDeadPanel() {
    const lines = statusPanel({
      title: s.dead.title,
      color: A.red,
      rows: [
        [s.dead.rows.number, lastIdentity.number || '-'],
        [s.dead.rows.name, lastIdentity.name || '-'],
        [s.dead.rows.status, s.dead.status],
        [s.dead.rows.reason, s.dead.reason]
      ],
      footer: s.dead.hint
    });
    if (screen.active) { screen.setPanel(lines); screen.stop(); }
    else out.write(lines.join('\n') + '\n');
  }

  // WhatsApp rejects clients whose advertised WA Web revision is too old
  // (close reason 405, "client_too_old"). Resolve the live revision from
  // web.whatsapp.com, fall back to the version published in Baileys, and
  // only then to the pinned one - a stale pin silently brings 405 back.
  let waVersion;
  try {
    waVersion = (await fetchLatestWaWebVersion({})).version;
  } catch {
    try {
      waVersion = (await fetchLatestBaileysVersion()).version;
    } catch {
      waVersion = [2, 3000, 1056653580];
    }
  }

  const client = new Client({
    auth: new FileAuthStore({ basePath: AUTH_ZAILEYS_DIR }),
    authType: currentMethod === 'pairing' ? 'pairing' : 'qr',
    ...(currentMethod === 'pairing' && phoneNumber ? { phoneNumber: digitsOf(phoneNumber) } : {}),
    qrTerminal: false,
    // statusLog stays ON for one reason: Zaileys only suppresses the
    // signal library's "Closing session" object dumps while it is on,
    // and those dumps would wreck the pinned-panel terminal UI. Its
    // own [zaileys] status lines are short and land in the log area.
    statusLog: true,
    ignoreMe: false,
    autoConnect: false,
    authGuard: { maxQrAttempts: MAX_QR_CODES, maxPairingAttempts: 3 },
    logger: silent,
    sticker: { packageName: cfg.packName, authorName: STICKER_AUTHOR },
    baileys: {
      ...(proxyAgent ? { agent: proxyAgent, fetchAgent: proxyAgent } : {}),
      version: waVersion,
      markOnlineOnConnect: false,
      syncFullHistory: false,
      generateHighQualityLinkPreview: false,
      browser: Browsers.macOS('Chrome')
    }
  });

  // A graceful close keeps the credentials usable: SIGTERM (systemd stop or
  // restart) ends the socket instead of letting it die, which WhatsApp was
  // treating as a logout and revoking the device.
  const shutdown = async () => {
    try { await client.end?.(undefined); } catch { /* already gone */ }
    setTimeout(() => process.exit(0), 400);
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);

  const handler = createHandler({ client, cfg, screen, strings: s });
  if (process.env.DEBUGMSG) {
    client.on('message', (ctx) => {
      screen.log('info', `DEBUGMSG room=${ctx.roomId} sender=${ctx.senderId} fromMe=${ctx.isFromMe} old=${ctx.isOld} type=${ctx.chatType} media=${ctx.media?.type || '-'} text=${JSON.stringify((ctx.text || '').slice(0, 40))}`);
    });
  }
  client.on('message', (ctx) => { void handler.onMessage(ctx); });
  client.on('error', ({ error }) => {
    screen.log('error', `Connection error: ${error?.message || error}`);
  });

  client.on('qr', async ({ qrString }) => {
    if (currentMethod === 'pairing') return; // pairing codes arrive on their own event
    qrCount++;
    if (qrCount > MAX_QR_CODES) {
      out.write(`${A.red}${s.tooManyQr}${A.reset}\n${A.gray}${s.runAgain}${A.reset}\n`);
      process.exit(1);
    }
    if (qrCount > 1) out.write(`${A.yellow}${s.qrExpired}${A.reset}\n`);
    try { writeFileSync(new URL('../qr-current.txt', import.meta.url), qrString); } catch { /* best effort */ }
    const qrText = await qrToString(qrString);
    out.write(panel([
      `${A.bold}${s.qrTitle}${A.reset}`,
      '',
      ...s.qrExpl.map((e) => `${A.gray}${e}${A.reset}`)
    ], A.cyan) + '\n');
    out.write(qrText + '\n');
    out.write(`${A.gray}${s.qrWaiting}${A.reset}\n`);
  });

  client.on('pairing-code', ({ code }) => {
    out.write(panel([
      `${A.bold}${s.pairingTitle}${A.reset}`,
      '',
      ...s.pairingExpl.map((e) => `${A.gray}${e}${A.reset}`),
      '',
      `   ${A.green}${A.bold}${formatPairingCode(code)}${A.reset}`,
      '',
      `${A.gray}${s.pairingWaiting}${A.reset}`
    ], A.cyan) + '\n');
  });

  client.on('auth-exhausted', () => {
    out.write(`${A.red}${s.tooManyQr}${A.reset}\n${A.gray}${s.runAgain}${A.reset}\n`);
    process.exit(1);
  });

  client.on('connect', async ({ me }) => {
    lastIdentity = {
      number: digitsOf(me?.id) || prettyPhone(phoneNumber || '').replace(/\D/g, ''),
      name: me?.name || ''
    };
    handler.setSelfId(me?.id || '');
    showConnectedPanel();
    screen.log('info', s.log.started);
    resolveReady(client);
    if (cfg.setProfileName && !profileApplied) {
      profileApplied = true;
      try {
        await client.profile.setName('SoundSticker Bot');
        await client.profile.setStatus('xyfox');
        screen.log('step', s.profileSetNote);
      } catch { /* profile rename is best-effort, the bot still runs */ }
    }
    if (cfg.allowLinks !== false) {
      hasYtdlp().then((ok) => {
        if (!ok) screen.log('wait', s.log.linkMissing);
      }).catch(() => {});
    }
    maybeSelfTest(me);
  });

  client.on('reconnecting', ({ attempt }) => {
    if (currentMethod !== 'saved') currentMethod = 'saved';
    if (screen.active) {
      showReconnectingPanel();
      screen.log('wait', attempt <= 1 ? s.log.dropped : s.log.retry);
    } else {
      out.write(`${A.yellow}${attempt <= 1 ? s.log.dropped : s.log.retry}${A.reset}\n`);
    }
  });

  client.on('disconnect', ({ reason, willReconnect }) => {
    if (reason === 'logged-out' || !willReconnect) {
      // A revoked session must not be resumed: leaving creds.json behind
      // makes the next start try the dead session, get 401 and die again
      // before a fresh pairing code can be used. Park the whole store.
      try {
        if (existsSync(AUTH_ZAILEYS_DIR)) {
          renameSync(AUTH_ZAILEYS_DIR, `${AUTH_ZAILEYS_DIR}.dead-${Date.now()}`);
        }
      } catch { /* best effort */ }
      showDeadPanel();
      screen.log('error', s.log.deadLog);
      screen.log('error', s.log.stopped);
      screen.stop();
      process.exit(0);
    }
  });

  // Temporary self-test, gated by env and off by default: shortly after
  // connecting, the bot sends a test video with a /soundsticker caption
  // to its own chat, and its own handler then processes it like a real
  // user command (the owner's commands are fromMe messages too).
  // SELFTEST=1 uses /tmp/long9.mp4 (9s, with audio), SELFTEST=silent
  // uses /tmp/silent6.mp4 (no audio track).
  function maybeSelfTest(me) {
    const mode = process.env.SELFTEST || '';
    if ((mode !== '1' && mode !== 'silent') || selfTestStarted) return;
    selfTestStarted = true;
    const file = mode === 'silent' ? '/tmp/silent6.mp4' : '/tmp/long9.mp4';
    const selfJid = `${digitsOf(me?.id)}@s.whatsapp.net`;
    setTimeout(async () => {
      try {
        screen.log('info', `SELFTEST: sending ${file} to the bot's own chat`);
        const buf = readFileSync(file);
        await client.send(selfJid).video(buf, { caption: '/soundsticker' });
        screen.log('info', 'SELFTEST: test video sent, the handler should process it now');
      } catch (err) {
        screen.log('error', `SELFTEST: could not send the test video: ${err.message || err}`);
      }
    }, 4000);
  }

  client.connect().catch((err) => {
    screen.log('error', `Connection failed: ${err?.message || err}`);
  });
  return ready;
}
