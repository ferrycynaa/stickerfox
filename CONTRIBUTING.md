# Contributing to WhatsApp SoundSticker Bot

Thanks for helping out. This page covers how to get the bot running locally, how the code is laid out, how to test your changes, and how to send a pull request.

## Before you start

- You need Node.js 20 or newer.
- You need a WhatsApp number for the bot. Use a spare number, not your main one. This bot connects through an unofficial library, and WhatsApp can restrict or ban numbers that use it.
- Read [SECURITY.md](SECURITY.md) before your first run so you know which files must never be committed.

## Install and run locally

```bash
git clone https://github.com/Xsrazydotdev/WhatsApp-SoundSticker-bot.git
cd WhatsApp-SoundSticker-bot
npm start
```

That is all. On the first run, `npm start` installs every dependency by itself (ffmpeg and ffprobe included, nothing else to install), then walks you through a 4-step setup wizard in the terminal:

1. Language: English or Bahasa Indonesia
2. WhatsApp profile name for the bot number
3. Sticker pack name
4. Access mode: everyone, or owner only

After the wizard, pick how to connect: scan the QR code, or type your number and enter the 8-character pairing code. The session is saved in the `auth-zaileys` folder, so later runs connect right away with no wizard and no scanning.

## Project structure

- `index.js` and `bot.js`: entry points that start the bot.
- `lib/connect.js`: the WhatsApp connection, QR and pairing code login, reconnects.
- `lib/handler.js`: incoming messages, the two commands, the welcome and reminder flow.
- `lib/convert.js`: video conversion, automatic cropping of black and white bars.
- `lib/soundsticker.js` and `lib/exif.js`: building the sticker and writing its pack metadata.
- `lib/wizard.js`, `lib/ui.js`, `lib/banner.js`, `lib/strings.js`: the terminal setup wizard, panels, banner, and terminal texts.
- `lib/lang/en.json` and `lib/lang/id.json`: every message the bot sends on WhatsApp, per language.
- `lib/config.js`: reading and writing `config.json`.
- `lib/userstate.js`: per-user state for the welcome message and reminders.
- `lib/media-bin.js`: the bundled ffmpeg and ffprobe binaries.
- `config.example.json`: an example config. The real `config.json` is created by the wizard and stays out of git.

## Test your changes

There is no automated test suite yet, so testing is manual:

1. Start the bot with `npm start` and connect a spare WhatsApp number.
2. From a different phone, send the bot a short video with sound and the caption `/soundsticker`. You should get a sound sticker back. Tap the speaker icon on the sticker and confirm the sound plays.
3. Send a silent video with the caption `/stickerwithoutsound`. The bot should ask for a voice note or an audio file. Send one and confirm the sticker comes back with that sound.
4. Chat the bot with a plain message (no command) and confirm the welcome message arrives. Send a made-up command and confirm the bot replies with a correction.
5. Watch the terminal log while you test. Every step should be logged with a timestamp, and no step should crash the process.

Note what you tested in your pull request, and attach a screenshot or a log excerpt as proof.

## Send a pull request

1. Fork the repo and create a branch from `main`, named after your change (for example `fix/trim-short-audio` or `feat/new-language`).
2. Keep the change focused. One pull request, one topic.
3. Match the style of the code around you. Bot-facing texts belong in `lib/lang/*.json`, never hard-coded in the logic, and every new text needs both languages filled in.
4. Test manually with the steps above.
5. Open the pull request and fill in the template: what changed, how you tested it, and your proof (screenshot or log).
6. Wait for review. Small, well-tested changes get merged fastest.

By contributing, you agree that your contributions are licensed under the Apache License 2.0, the same license as the project.
