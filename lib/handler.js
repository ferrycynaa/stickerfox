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
import { botTexts, audioWaitMinutes, STICKER_AUTHOR } from './config.js';
import { getUserState, updateUserState, infoReplyDue } from './userstate.js';
import { fill } from './strings.js';
import { probe, videoToStickerWebp, makeJobDir, cleanupDir } from './convert.js';
import { prepareStickerAudio } from './soundsticker.js';
import { extractUrl, isSupportedUrl, downloadLink, makeLinkDir, hasYtdlp } from './link.js';
import { sendSoundSticker } from './send-sound.js';

const COMMANDS = ['/soundsticker', '/stickerwithoutsound'];

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

export function digitsOf(jid) {
  if (!jid) return '';
  return String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
}

// A video sent as a file/document keeps its original quality (WhatsApp
// does not re-encode documents), so the bot accepts those too. Works on
// a Zaileys MediaAttachment ({ mimetype, fileName }) just like it did
// on the raw Baileys document message.
function isVideoDocument(media) {
  if (!media) return false;
  if (String(media.mimetype || '').startsWith('video/')) return true;
  return /\.(mp4|mov|mkv|webm|3gp|avi|m4v)$/i.test(String(media.fileName || ''));
}

function isVideoMedia(media) {
  if (!media) return false;
  if (media.type === 'video') return true;
  if (media.type === 'document') return isVideoDocument(media);
  return false;
}

function closestCommand(token) {
  // Nearest of the two valid commands, for the "did you mean" guess.
  const dist = (a, b) => {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return dp[a.length][b.length];
  };
  return COMMANDS.reduce((best, c) => (dist(token, c) < dist(token, best) ? c : best), COMMANDS[0]);
}

// ---------------------------------------------------------------------------
// The handler. One instance per connection; holds the "waiting for audio"
// sessions of the two-step /stickerwithoutsound flow. Fed with Zaileys
// MessageContext objects (client.on('message')). The client is built
// with ignoreMe: false, so the owner's own messages arrive too: his
// commands typed on the phone ARE fromMe messages and must be served,
// while the bot's own stage texts, stickers and done texts carry no
// command and fall through the same filters as before - no loops.
// ---------------------------------------------------------------------------

export function createHandler({ client, cfg, screen, strings }) {
  const texts = botTexts(cfg);
  const sessions = new Map(); // `${chat}|${sender}` -> session
  const groupNameCache = new Map();
  let selfId = '';

  // Message keys of everything this handler sends. The bot's own
  // output echoes back as fromMe messages (the client runs with
  // ignoreMe: false); remembering the keys lets onMessage tell the
  // bot's own stage texts, stickers and info replies apart from real
  // incoming messages, so an echo never routes as a new message.
  const ownSentIds = new Set();
  function rememberOwn(key) {
    const id = key?.id || key?.key?.id;
    if (!id) return;
    ownSentIds.add(String(id));
    if (ownSentIds.size > 300) {
      for (const v of ownSentIds) {
        ownSentIds.delete(v);
        if (ownSentIds.size <= 200) break;
      }
    }
  }

  function setSelfId(id) { selfId = id || ''; }

  const ownerDigits = () => digitsOf(selfId) || digitsOf(client.socket?.user?.id);

  // The chat JID to answer to. NOTE: Zaileys' ctx.chatId is the
  // message's own key id in this version, NOT the chat - the room JID
  // is ctx.roomId (fall back to the raw key if it is ever missing).
  function jidOf(ctx) {
    return ctx.roomId || ctx.message()?.key?.remoteJid || '';
  }

  async function sourceLabel(ctx) {
    const jid = jidOf(ctx);
    if (ctx.isGroup) {
      let name = groupNameCache.get(jid);
      if (!name) {
        name = (await ctx.roomName().catch(() => null)) || 'group';
        groupNameCache.set(jid, name);
      }
      return { isGroup: true, groupName: name, label: fill(strings.log.sourceGroup, { group: name }) };
    }
    return { isGroup: false, groupName: null, label: strings.log.sourcePrivate };
  }

  function isAllowed(ctx) {
    if (cfg.accessMode !== 'owner') return true;
    if (ctx.isFromMe) return true;
    return digitsOf(ctx.senderId) === ownerDigits();
  }

  function nameOf(ctx) {
    return ctx.senderName || digitsOf(ctx.senderId);
  }

  async function bufferToFile(buffer, fileBase) {
    const dir = makeJobDir();
    const file = path.join(dir, fileBase);
    fs.writeFileSync(file, buffer);
    return { dir, file };
  }

  // Send a text, quoting the message it answers to (same as the old
  // Baileys flow). Resolves to the sent message's key.
  async function sendText(jid, text, quotedCtx) {
    let builder = client.send(jid).text(text);
    if (quotedCtx) builder = builder.reply(quotedCtx.message());
    const key = await builder;
    rememberOwn(key);
    return key;
  }

  async function sendSticker(jid, webp, opts) {
    const key = await client.send(jid).sticker(webp, opts);
    rememberOwn(key);
    return key;
  }

  // A finished sticker in a private chat marks that user as someone
  // who knows how the bot works: from then on, stray messages earn
  // the short reminder instead of the full welcome text.
  function markCompleted(ctx) {
    if (ctx.isGroup) return;
    const jid = jidOf(ctx);
    if (jid) updateUserState(jid, { hasCompleted: true });
  }

  // The info replies for private chats whose message is not a
  // command: the full welcome text for people who never finished a
  // sticker, the one-line reminder for people who did. Muted users
  // get silence, and the shared 24-hour throttle keeps either text
  // from repeating. Only ever answers messages that truly come from
  // the other side of the chat (the caller decides that).
  async function maybeInfoReply(ctx, fromOtherSide) {
    if (!fromOtherSide) return;
    if (!isAllowed(ctx)) return;
    const jid = jidOf(ctx);
    if (!jid) return;
    const state = getUserState(jid);
    if (state.muted) return;
    if (!infoReplyDue(state)) return;
    updateUserState(jid, { welcomedAt: Date.now() });
    const name = nameOf(ctx);
    if (state.hasCompleted) {
      screen.log('info', fill(strings.log.infoReminder, { name }));
      await sendText(jid, texts.reminder, ctx).catch(() => {});
    } else {
      screen.log('info', fill(strings.log.infoWelcome, { name }));
      await sendText(jid, texts.welcome, ctx).catch(() => {});
    }
  }

  async function editProgress(key, text) {
    try { await client.edit(key).text(text); } catch { /* edit is best-effort */ }
  }

  // Shared tail of both flows: convert the saved video, prepare the
  // sound, send the sticker, report honestly. The 3 process stages are
  // edited inside ONE message: when the caller already sent stage 1 it
  // passes that message key in and stages 2-3 edit the same message.
  // The sticker goes out through Zaileys, which attaches the sound
  // (StickerMessage field 26 - see lib/soundsticker.js). If the sound
  // send throws, the sticker is sent again without sound and the
  // no-sound texts are used, exactly like the old honest fallback.
  async function finishSticker({ jid, quotedCtx, videoFile, audioFile, name, source, progressKey = null }) {
    let key = progressKey;
    if (key) await editProgress(key, texts.stage2);
    else key = await sendText(jid, texts.stage2, quotedCtx);
    try {
      const { webp, seconds, hasAudio } = await videoToStickerWebp(videoFile, {
        maxSeconds: cfg.maxVideoSeconds,
        maxBytes: cfg.maxStickerBytes,
        packName: cfg.packName,
        author: STICKER_AUTHOR
      });
      await editProgress(key, texts.stage3);
      let audioBuffer = null;
      if (audioFile) audioBuffer = await prepareStickerAudio(audioFile, seconds);
      else if (hasAudio) audioBuffer = await prepareStickerAudio(videoFile, seconds);

      let soundAttached = false;
      let stickerKey = null;
      if (audioBuffer) {
        try {
          // Own relay first: the library's sender cuts the sound at 6 s.
          const sock = client.socket;
          if (!sock?.relayMessage) throw new Error('raw socket unavailable');
          const sent = await sendSoundSticker(sock, jid, null, { webp, ogg: audioBuffer, seconds });
          stickerKey = { id: sent.id };
          soundAttached = true;
        } catch (err) {
          screen.log('error', `Sound sticker send failed (${err.message || err}), sending the sticker without sound`);
          stickerKey = await sendSticker(jid, webp, {
            animated: true,
            packageName: cfg.packName,
            authorName: STICKER_AUTHOR
          });
        }
      } else {
        stickerKey = await sendSticker(jid, webp, {
          animated: true,
          packageName: cfg.packName,
          authorName: STICKER_AUTHOR
        });
      }
      if (process.env.DEBUGMSG) {
        screen.log('info', `DEBUGMSG sticker key=${stickerKey?.id || '-'} sound=${soundAttached} seconds=${seconds} webpBytes=${webp.length}`);
      }

      if (soundAttached) screen.log('step', strings.log.soundOn);
      else if (audioBuffer) screen.log('wait', strings.log.noSound);
      screen.log('ok', source.isGroup
        ? fill(strings.log.sentGroup, { group: source.groupName })
        : fill(strings.log.sentTo, { name }));
      await sendText(jid, soundAttached ? texts.done : texts.noSound, quotedCtx);
      return { sent: true, soundAttached };
    } catch (err) {
      screen.log('error', fill(strings.log.failed, { name, error: err.message || String(err) }));
      await sendText(jid, texts.failed, quotedCtx).catch(() => {});
      return { sent: false, error: err };
    }
  }

  async function handleSoundSticker(ctx, video) {
    const jid = jidOf(ctx);
    const name = nameOf(ctx);
    const source = await sourceLabel(ctx);
    screen.log('info', fill(strings.log.command, { cmd: '/soundsticker', name, source: source.label }));
    const progressKey = await sendText(jid, texts.stage1, ctx);
    screen.log('step', strings.log.videoIn);
    let job = null;
    try {
      const buffer = await video.media.buffer();
      job = await bufferToFile(buffer, 'video.mp4');
      const res = await finishSticker({ jid, quotedCtx: ctx, videoFile: job.file, audioFile: null, name, source, progressKey });
      if (res?.sent) markCompleted(ctx);
    } catch (err) {
      screen.log('error', fill(strings.log.failed, { name, error: err.message || String(err) }));
      await sendText(jid, texts.failed, ctx).catch(() => {});
    } finally {
      if (job) cleanupDir(job.dir);
    }
  }

  async function handleStickerWithoutSound(ctx, video) {
    const jid = jidOf(ctx);
    const sender = ctx.senderId || '';
    const name = nameOf(ctx);
    const source = await sourceLabel(ctx);
    screen.log('info', fill(strings.log.command, { cmd: '/stickerwithoutsound', name, source: source.label }));
    let job = null;
    try {
      const buffer = await video.media.buffer();
      job = await bufferToFile(buffer, 'video.mp4');
      const info = await probe(job.file);
      void info; // probed for parity with the old flow (early corruption check)
      startAudioSession({ jid, sender, jobDir: job.dir, videoFile: job.file, name, source, originCtx: ctx });
      screen.log('wait', fill(strings.log.waitAudio, { minutes: audioWaitMinutes(cfg) }));
      await sendText(jid, fill(texts.askAudio, { minutes: audioWaitMinutes(cfg) }), ctx);
    } catch (err) {
      if (job) cleanupDir(job.dir);
      screen.log('error', fill(strings.log.failed, { name, error: err.message || String(err) }));
      await sendText(jid, texts.failed, ctx).catch(() => {});
    }
  }

  // Register (or replace) the "waiting for the sound" session of one user.
  // The timeout releases the temp dir, so an abandoned flow never leaks
  // files; a second /stickerwithoutsound from the same user supersedes the
  // first one and frees its dir too.
  function startAudioSession({ jid, sender, jobDir, videoFile, name, source, originCtx }) {
    const key = `${jid}|${sender}`;
    const old = sessions.get(key);
    if (old) { clearTimeout(old.timer); cleanupDir(old.jobDir); }
    const timer = setTimeout(async () => {
      const sess = sessions.get(key);
      if (!sess) return;
      sessions.delete(key);
      cleanupDir(sess.jobDir);
      screen.log('wait', fill(strings.log.audioTimeout, { name }));
      await sendText(jid, texts.timeout, sess.originCtx).catch(() => {});
    }, cfg.audioWaitMs);
    sessions.set(key, { jobDir, videoFile, timer, name, source, originCtx });
    return key;
  }

  // A message that carries a link to a video (directly, or as the message
  // being replied to). The link is downloaded with yt-dlp and then follows
  // the exact same two flows as an uploaded video: `mode === 'askAudio'`
  // registers a session and asks for a voice note, otherwise the video's own
  // audio becomes the sticker's sound.
  async function handleLink(ctx, url, mode) {
    const jid = jidOf(ctx);
    const sender = ctx.senderId || '';
    const name = nameOf(ctx);
    const source = await sourceLabel(ctx);
    screen.log('info', fill(strings.log.link, { url: url.href, name, source: source.label }));

    if (!(await hasYtdlp())) {
      screen.log('error', strings.log.linkMissing);
      await sendText(jid, texts.linkMissing, ctx).catch(() => {});
      return;
    }

    const progressKey = await sendText(jid, texts.linkStage, ctx);
    const dir = makeLinkDir();
    let keep = false;
    try {
      // Never pull more of the link than the sticker can use.
      const wantSeconds = Math.max(10, cfg.maxVideoSeconds + 2);
      const dl = await downloadLink(url.href, { dir, maxSeconds: Math.min(wantSeconds, cfg.maxLinkSeconds) });
      screen.log('step', fill(strings.log.linkDone, { seconds: Math.round(dl.duration || 0), title: dl.title || url.host }));

      if (mode === 'askAudio') {
        keep = true;
        startAudioSession({ jid, sender, jobDir: dir, videoFile: dl.file, name, source, originCtx: ctx });
        await editProgress(progressKey, fill(texts.askAudio, { minutes: audioWaitMinutes(cfg) }));
        screen.log('wait', fill(strings.log.waitAudio, { minutes: audioWaitMinutes(cfg) }));
        return;
      }

      const res = await finishSticker({ jid, quotedCtx: ctx, videoFile: dl.file, audioFile: null, name, source, progressKey });
      if (res?.sent) markCompleted(ctx);
    } catch (err) {
      screen.log('error', fill(strings.log.linkFailed, { name, error: err.message || String(err) }));
      await editProgress(progressKey, texts.linkFailed).catch(() => {});
    } finally {
      if (!keep) cleanupDir(dir);
    }
  }

  async function handleAudioForSession(ctx) {
    const jid = jidOf(ctx);
    const sender = ctx.senderId || '';
    const key = `${jid}|${sender}`;
    const sess = sessions.get(key);
    if (!sess) return false;
    sessions.delete(key);
    clearTimeout(sess.timer);
    screen.log('step', fill(strings.log.audioIn, { name: sess.name }));
    let audioJob = null;
    try {
      const buffer = await ctx.media.buffer();
      audioJob = await bufferToFile(buffer, 'audio.ogg');
      const res = await finishSticker({
        jid,
        quotedCtx: ctx,
        videoFile: sess.videoFile,
        audioFile: audioJob.file,
        name: sess.name,
        source: sess.source
      });
      if (res?.sent) markCompleted(ctx);
    } catch (err) {
      screen.log('error', fill(strings.log.failed, { name: sess.name, error: err.message || String(err) }));
      await sendText(jid, texts.failed, ctx).catch(() => {});
    } finally {
      cleanupDir(sess.jobDir);
      if (audioJob) cleanupDir(audioJob.dir);
    }
    return true;
  }

  // The video this message quotes, if any (direct media is checked by
  // the caller). Resolves the quoted context through Zaileys' store.
  async function findQuotedVideo(ctx) {
    const quoted = await ctx.replied().catch(() => null);
    if (quoted && isVideoMedia(quoted.media)) return { kind: 'quoted', media: quoted.media };
    return null;
  }

  // Main entry, wired to client.on('message').
  async function onMessage(ctx) {
    try {
      if (!ctx) return;
      // History replays (isOld) are not new commands - with one
      // exception: a FRESH echo of the account's own message. The
      // owner's phone-sent messages arrive live (isOld false), but a
      // message this device just sent (the self-test, or the owner
      // sending from this linked device) only ever comes back as an
      // old-flagged echo, and it is a real command if it is fresh.
      // Stale echoes and other people's replays stay skipped, exactly
      // like the old Baileys 'notify'-only filter behaved.
      if (ctx.isOld) {
        const fresh = Date.now() - (ctx.timestamp || 0) < 2 * 60 * 1000;
        if (!ctx.isFromMe || !fresh) return;
      }
      const jid = jidOf(ctx);
      if (!jid || jid === 'status@broadcast' || ctx.isBroadcast) return;

      // The bot's own output echoing back is not an incoming message.
      const incomingId = ctx.message()?.key?.id;
      if (incomingId && ownSentIds.has(String(incomingId))) return;

      const isPrivate = !ctx.isGroup;
      // Info replies live in private chats and answer messages that
      // truly come from the other side. The one exception is the
      // owner's self-chat: his own number IS the bot, so a message he
      // types to himself counts as the other side there. His outgoing
      // messages inside other people's chats never trigger a reply.
      const owner = ownerDigits();
      const selfChat = isPrivate && owner !== '' && digitsOf(jid) === owner;
      const fromOtherSide = isPrivate && (!ctx.isFromMe || selfChat);

      // A voice note / audio file may belong to a pending session.
      // That flow goes first and is never intercepted; a plain audio
      // message with no session falls through to the routing below.
      if (ctx.media?.type === 'audio') {
        if (await handleAudioForSession(ctx)) return;
      }

      const text = (ctx.text || ctx.media?.caption || '').trim();
      const token = text.startsWith('/') ? text.split(/\s+/)[0].toLowerCase() : null;
      const isCommandAttempt = !!token;

      // STOP / INGATKAN: exact plain-text switches for the info
      // replies, checked before anything else a user can type. They
      // work while muted - muted means the bot stays quiet, it never
      // stops listening for these two words.
      const isPlainText = ctx.chatType === 'text' || !ctx.media || ctx.media?.type === 'text';
      if (fromOtherSide && isPlainText && isAllowed(ctx)) {
        const word = text.toUpperCase();
        if (word === 'STOP' || word === 'INGATKAN') {
          if (word === 'STOP') {
            updateUserState(jid, { muted: true });
            screen.log('info', fill(strings.log.mutedOnLog, { name: nameOf(ctx) }));
            await sendText(jid, texts.mutedOn, ctx).catch(() => {});
          } else {
            updateUserState(jid, { muted: false });
            screen.log('info', fill(strings.log.mutedOffLog, { name: nameOf(ctx) }));
            await sendText(jid, texts.mutedOff, ctx).catch(() => {});
          }
          return;
        }
      }

      const directVideo = isVideoMedia(ctx.media) ? { kind: 'direct', media: ctx.media } : null;

      // Link flows, before everything else that deals with text: a URL on
      // its own, or as the caption of a command, or in the message being
      // replied to, works exactly like an uploaded video. A message that
      // only carries an unsupported URL gets told so instead of the welcome
      // text; a URL buried in ordinary prose is left to the normal routing.
      if (cfg.allowLinks !== false && !directVideo) {
        const quotedText = (await ctx.replied().catch(() => null))?.text;
        const url = extractUrl(text) || extractUrl(quotedText);
        const bare = !!url && (token !== null || text.replace(url.href, '').trim() === '');
        if (url && bare) {
          if (!isAllowed(ctx)) {
            screen.log('wait', fill(strings.log.ignoredOwner, { name: nameOf(ctx) }));
            return;
          }
          if (!isSupportedUrl(url)) {
            await sendText(jid, texts.linkUnsupported, ctx).catch(() => {});
            return;
          }
          await handleLink(ctx, url, token === '/stickerwithoutsound' ? 'askAudio' : 'sound');
          return;
        }
      }

      if (!isCommandAttempt) {
        // Not a command: in a private chat this earns the welcome or
        // reminder text (a bare video usually means the caption was
        // forgotten). In groups it stays ignored, exactly as before.
        await maybeInfoReply(ctx, fromOtherSide);
        return;
      }

      const video = directVideo || (await findQuotedVideo(ctx));
      const carriesCommand = !!video || ctx.chatType === 'text' || ctx.chatType === 'video';

      if (!isAllowed(ctx)) {
        screen.log('wait', fill(strings.log.ignoredOwner, { name: nameOf(ctx) }));
        return;
      }

      if (token === '/soundsticker' || token === '/stickerwithoutsound') {
        if (!video) {
          // A valid command with no video attached: answer with the
          // usage text (the correction template explains the how).
          await sendText(jid, fill(texts.wrongCommand, { guess: token }), ctx);
          return;
        }
        if (token === '/soundsticker') await handleSoundSticker(ctx, video);
        else await handleStickerWithoutSound(ctx, video);
        return;
      }

      if (isCommandAttempt && carriesCommand) {
        // Unregistered "/" command: correction + closest guess + the
        // list of valid commands (all inside the locked template).
        await sendText(jid, fill(texts.wrongCommand, { guess: closestCommand(token) }), ctx);
      }
    } catch (err) {
      screen.log('error', `Handler error: ${err.message || String(err)}`);
    }
  }

  return { onMessage, sessions, setSelfId };
}
