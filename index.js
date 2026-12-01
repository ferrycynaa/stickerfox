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

import './lib/net-fix.js';
import { printBanner } from './lib/banner.js';
import { Prompt, Screen } from './lib/ui.js';
import { loadConfig, saveConfig, configExists, sessionExists } from './lib/config.js';
import { runWizard, askConnectMethod, askPairingNumber } from './lib/wizard.js';
import { startBot } from './lib/connect.js';

async function main() {
  printBanner();
  process.stdout.write('\n');

  const prompt = new Prompt();

  // First run: the setup wizard asks 4 questions, once, and the answers
  // are saved to config.json. Later runs skip straight to connecting.
  let cfg = configExists() ? loadConfig() : null;
  if (!cfg) {
    const wiz = await runWizard(prompt);
    if (!wiz) { prompt.close(); return; } // input closed mid-wizard
    cfg = saveConfig(wiz);
  }

  // No saved session yet: ask how to connect (every run until a session
  // exists). With a session, the bot reconnects on its own.
  let method = 'saved';
  let phoneNumber = process.env.CONNECT_PHONE || null;
  const forced = (process.env.CONNECT_METHOD || '').toLowerCase();
  if (!sessionExists()) {
    if (forced === 'pairing' || forced === 'qr') {
      // Headless: no prompts, so the bot can be paired under systemd and
      // restarted automatically while a code is being typed.
      method = forced;
    } else {
      method = await askConnectMethod(prompt, cfg);
      if (method === null) { prompt.close(); return; }
    }
    if (method === 'pairing') {
      if (!phoneNumber) {
        phoneNumber = await askPairingNumber(prompt, cfg);
        if (phoneNumber === null) { prompt.close(); return; }
        if (phoneNumber === 'abort') { prompt.close(); process.exit(1); }
      }
    }
  }
  prompt.close();

  const screen = new Screen();
  await startBot({ cfg, method, phoneNumber, screen });
  // The socket keeps the event loop alive from here on.
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
