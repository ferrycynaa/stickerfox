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

import readline from 'node:readline';
import { execSync } from 'node:child_process';

// ---------------------------------------------------------------------------
// ANSI helpers
// ---------------------------------------------------------------------------

export const A = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36;1m',
  green: '\x1b[32;1m',
  yellow: '\x1b[33;1m',
  red: '\x1b[31;1m',
  gray: '\x1b[90m',
  white: '\x1b[37m'
};

const ANSI_RE = /\x1b\[[0-9;]*m/g;

export function visibleLength(s) {
  return String(s).replace(ANSI_RE, '').length;
}

function termWidth() {
  return (process.stdout.columns && process.stdout.columns > 40) ? process.stdout.columns : 100;
}

// ---------------------------------------------------------------------------
// Panels and cards (the styled terminal look locked by the spec:
// no plain text, everything sits inside a drawn panel)
// ---------------------------------------------------------------------------

export function panel(lines, color = A.cyan) {
  const width = Math.min(
    Math.max(...lines.map((l) => visibleLength(l))) + 4,
    termWidth() - 2
  );
  const inner = width - 4;
  const out = [];
  out.push(color + '╭' + '─'.repeat(width - 2) + '╮' + A.reset);
  for (const line of lines) {
    const clipped = visibleLength(line) > inner ? line.slice(0, inner) : line;
    const pad = inner - visibleLength(clipped);
    out.push(color + '│ ' + A.reset + clipped + ' '.repeat(pad) + color + ' │' + A.reset);
  }
  out.push(color + '╰' + '─'.repeat(width - 2) + '╯' + A.reset);
  return out.join('\n');
}

export function choiceCard(num, title, desc) {
  const lines = [
    `${A.bold}${num}.${A.reset}  ${A.bold}${title}${A.reset}`,
    `    ${A.gray}${desc}${A.reset}`
  ];
  return panel(lines, A.dim);
}

export function progressPills(step, total = 4) {
  let s = '';
  for (let i = 1; i <= total; i++) s += i <= step ? `${A.cyan}▰${A.reset}` : `${A.gray}▱${A.reset}`;
  return s;
}

export function stepScreen({ stepLabel, step, title, expl, cards, hint }) {
  const lines = [];
  lines.push(`${A.cyan}${A.bold}${stepLabel}${A.reset}   ${progressPills(step)}`);
  lines.push(`${A.bold}${title}${A.reset}`);
  lines.push('');
  for (const e of expl) lines.push(`${A.gray}${e}${A.reset}`);
  const body = [panel(lines, A.cyan)];
  for (const c of cards) body.push(c);
  if (hint) body.push(`${A.gray}${hint}${A.reset}`);
  return body.join('\n');
}

export function clearScreen(out = process.stdout) {
  if (!out.isTTY) return;
  // Wipe the viewport AND the scrollback, so a finished setup step
  // leaves nothing behind: only the banner and the current step show.
  // On Windows the classic `cls` is the one clear that always works in
  // cmd.exe, so it goes first there.
  if (process.platform === 'win32') {
    try {
      execSync('cls', { stdio: 'inherit' });
      return;
    } catch { /* fall through to the ANSI clear */ }
  }
  out.write('\x1b[2J\x1b[3J\x1b[H');
}

// ---------------------------------------------------------------------------
// Prompt: one readline instance for the whole setup flow. Resolves null
// when stdin closes (EOF), so a piped or closed input never hangs or
// crashes the bot.
// ---------------------------------------------------------------------------

export class Prompt {
  constructor(input = process.stdin, output = process.stdout) {
    this.output = output;
    this.lines = [];    // lines that arrived before anyone asked
    this.waiters = [];  // resolve functions waiting for a line
    this.closed = false;
    this.rl = readline.createInterface({ input, output, terminal: !!output.isTTY });
    // Buffer every line ourselves. rl.question() loses piped lines that
    // arrive while no question is pending (the whole input drains in
    // one go), which would kill the wizard on any scripted or pasted
    // input; a queue does not have that problem.
    this.rl.on('line', (line) => {
      const waiter = this.waiters.shift();
      if (waiter) waiter(line);
      else this.lines.push(line);
    });
    this.rl.on('close', () => {
      this.closed = true;
      let waiter;
      while ((waiter = this.waiters.shift())) waiter(this.lines.length ? this.lines.shift() : null);
    });
  }

  ask(question) {
    if (question) this.output.write(question);
    if (this.lines.length) return Promise.resolve(this.lines.shift());
    if (this.closed) return Promise.resolve(null);
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  close() {
    try { this.rl.close(); } catch { /* already closed */ }
  }
}

// Ask until the answer is one of `valid` (or input closes -> null).
export async function askChoice(prompt, valid) {
  for (;;) {
    const answer = await prompt.ask(`${A.bold}> ${A.reset}`);
    if (answer === null) return null;
    const v = answer.trim();
    if (valid.includes(v)) return v;
    // Invalid pick: just ask again, the cards stay on screen above.
  }
}

// ---------------------------------------------------------------------------
// Pinned status panel + scrolling log.
//
// On a TTY the terminal is split in two: the status panel stays pinned
// at the top (ANSI scroll region) and log lines scroll underneath it.
// Without a TTY everything degrades to plain sequential lines.
// ---------------------------------------------------------------------------

const LEVEL_COLOR = {
  info: A.white,
  step: A.gray,
  ok: A.green,
  wait: A.yellow,
  error: A.red
};

export function timestamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export class Screen {
  constructor(out = process.stdout) {
    this.out = out;
    this.tty = !!out.isTTY;
    this.panelLines = [];
    this.active = false;
  }

  start(panelLines) {
    this.panelLines = panelLines;
    if (!this.tty) {
      this.out.write(panelLines.join('\n') + '\n');
      return;
    }
    try {
      const rows = this.out.rows || 40;
      this.out.write('\x1b[2J\x1b[H');
      this.out.write(panelLines.join('\n') + '\n');
      // Scroll region: everything below the panel.
      this.out.write(`\x1b[${panelLines.length + 1};${rows}r`);
      this.out.write(`\x1b[${panelLines.length + 1};1H`);
      this.active = true;
    } catch { this.active = false; }
  }

  setPanel(panelLines) {
    this.panelLines = panelLines;
    if (!this.tty || !this.active) {
      if (!this.tty) this.out.write(panelLines.join('\n') + '\n');
      return;
    }
    try {
      const rows = this.out.rows || 40;
      this.out.write('\x1b[s');                 // save cursor (log area)
      this.out.write('\x1b[1;1H');              // go to the top
      for (const line of panelLines) this.out.write('\x1b[2K' + line + '\n');
      this.out.write(`\x1b[${panelLines.length + 1};${rows}r`);
      this.out.write('\x1b[u');                 // back to the log area
    } catch { /* keep going without the pinned panel */ }
  }

  log(level, text) {
    const color = LEVEL_COLOR[level] || A.white;
    const line = `${A.gray}${timestamp()}${A.reset}  ${color}${text}${A.reset}`;
    this.out.write(line + '\n');
  }

  stop() {
    if (this.tty && this.active) {
      try {
        this.out.write('\x1b[r');               // reset scroll region
        const rows = this.out.rows || 40;
        this.out.write(`\x1b[${rows};1H\n`);
      } catch { /* nothing to clean up */ }
      this.active = false;
    }
  }
}

// Render the status panel (connected / reconnecting / dead) as lines.
export function statusPanel({ title, color, rows, footer }) {
  const lines = [`${color}${A.bold}${title}${A.reset}`, ''];
  for (const [k, v] of rows) lines.push(`${A.gray}${k}:${A.reset}  ${A.bold}${v}${A.reset}`);
  if (footer) { lines.push(''); lines.push(footer); }
  return panel(lines, color).split('\n');
}
