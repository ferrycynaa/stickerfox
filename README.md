<p align="center">
  <img src="assets/01-banner.png" alt="WhatsApp SoundSticker Bot" width="100%">
</p>

<h1 align="center">WhatsApp SoundSticker Bot</h1>

<p align="center">
  by <a href="https://xsrazy.dev"><strong>xsrazy.dev</strong></a>
</p>

<p align="center">
  A WhatsApp bot that turns videos into sound stickers. Send a video, get a sticker that plays sound.
</p>

<p align="center">
  <a href="https://opensource.org/licenses/Apache-2.0"><img src="https://img.shields.io/badge/License-Apache_2.0-blue.svg" alt="License: Apache 2.0"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node-%3E%3D_20-339933?logo=node.js&logoColor=white" alt="Node.js 20 or newer"></a>
  <img src="https://img.shields.io/badge/version-1.0.0-informational" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/platform-Windows_%7C_macOS_%7C_Linux-lightgrey" alt="Windows, macOS, Linux">
</p>

<p align="center">
  <strong>English</strong> · <a href="README-ID.md">Bahasa Indonesia</a>
</p>

## Screenshots

<table>
  <tr>
    <td><img src="assets/02-language.png" alt="Step 1: choose language"></td>
    <td><img src="assets/03-profile.png" alt="Step 2: WhatsApp profile name"></td>
    <td><img src="assets/04-pack.png" alt="Step 3: sticker pack name"></td>
    <td><img src="assets/06-access.png" alt="Step 4: access mode"></td>
  </tr>
  <tr>
    <td><img src="assets/07-connect.png" alt="Choose connection method"></td>
    <td><img src="assets/07b-connect-pairing.png" alt="Connect with pairing code, start"></td>
    <td><img src="assets/08-qr.png" alt="Connect with QR code"></td>
    <td><img src="assets/09-number.png" alt="Enter your number"></td>
  </tr>
  <tr>
    <td><img src="assets/10-confirm.png" alt="Confirm your number"></td>
    <td><img src="assets/11-pairing.png" alt="Pairing code"></td>
    <td><img src="assets/12-connected.png" alt="Connected panel and live log"></td>
    <td><img src="assets/12b-connected-qr.png" alt="Connected via QR"></td>
  </tr>
  <tr>
    <td><img src="assets/14-video.png" alt="Send a video with the command"></td>
    <td><img src="assets/15-proses.png" alt="Bot processing the video"></td>
    <td><img src="assets/16-hasil.png" alt="Sound sticker result"></td>
    <td><img src="assets/13-dead.png" alt="Session expired panel"></td>
  </tr>
</table>

## Features

<table width="100%">
<colgroup><col width="35%"><col width="65%"></colgroup>
<tr><td>🎬 <strong>Two commands, that's it</strong></td><td><code>/soundsticker</code> + <code>/stickerwithoutsound</code></td></tr>
  <tr><td>🔗 <strong>Link in, sticker out</strong></td><td>Send a TikTok/YouTube/Facebook/Instagram link, the video's own sound becomes the sticker</td></tr>
<tr><td>🎙️ <strong>Two-step flow</strong></td><td>Silent video, the bot asks for a voice note or audio</td></tr>
<tr><td>✂️ <strong>Smart sync</strong></td><td>Follows the shorter side, up to 13 seconds</td></tr>
<tr><td>🧙 <strong>4-step wizard</strong></td><td>One-time setup in the terminal, saved</td></tr>
<tr><td>📟 <strong>Live terminal panel</strong></td><td>Timestamped activity log</td></tr>
<tr><td>📱 <strong>QR or pairing code</strong></td><td>Session saved, connects again instantly</td></tr>
<tr><td>💬 <strong>Typo correction</strong></td><td>Closest guess + list of valid commands</td></tr>
<tr><td>📦 <strong>ffmpeg bundled</strong></td><td>Runs on Node.js alone, no other install</td></tr>
</table>

## Requirements

<table width="100%">
<colgroup><col width="35%"><col width="65%"></colgroup>
<tr><td>🟢 <strong>Node.js</strong></td><td>Node.js version 20 or newer is required to run the bot</td></tr>
<tr><td>🟡 <strong>WhatsApp number (spare)</strong></td><td>A WhatsApp number, used only for the bot</td></tr>
<tr><td>🔵 <strong>Terminal</strong></td><td>Any terminal app on Windows, macOS, or Linux</td></tr>
</table>

## Installation

```bash
$ git clone https://github.com/Xsrazydotdev/WhatsApp-SoundSticker-bot.git
# WhatsApp SoundSticker Bot

> Turunan Apache-2.0 dari repo ini. Tambahan di atas kode asli: **stiker dari link** (TikTok/YouTube/Facebook/Instagram) lewat yt-dlp, plus ladder ukuran stiker yang berhenti di bawah 500 KB.
$ npm start
# first run: installs everything, then the setup wizard runs
# later runs: connects right away with the saved session
```

## Commands

Send the command as the caption of a video, or reply to a video with the command.

| Command | What it does | Type |
| --- | --- | --- |
| `/soundsticker` | The video's own audio becomes the sticker's sound | **Video with sound** |
| `/stickerwithoutsound` | The bot asks for a voice note or audio file to use as the sound | **Silent video / GIF** |

Good to know:

- The sticker and its sound are trimmed to the configure limit (default 13 s), following whichever is shorter. WhatsApp plays ~10 s of the audio.
- Send the video as a **Document** (attach, then Document) so WhatsApp does not compress it and your sticker stays sharp.
- The sound plays when the speaker icon on the sticker is tapped. Sound stickers are a newer WhatsApp feature and are still rolling out, so they play on updated WhatsApp versions.
- Chat the bot without a command and it replies with a short welcome and the how-to. People who already made a sticker get a one-line reminder instead, at most once a day. Reply `STOP` to mute reminders, `INGATKAN` to turn them back on.
- Works in private chats and groups.

## Configuration

Everything lives in `config.json`, created by the setup wizard on the first run. You can edit it by hand anytime:

| Key | What it controls |
| --- | --- |
| `language` | Bot and terminal language: `en` or `id` |
| `packName` | Sticker pack name (default: `SoundSticker Bot`) |
| `accessMode` | `everyone` for everyone, or `owner` for owner only |
| `defaultCountryCode` | Country code used to normalize numbers that start with `0` (default: `62`) |
| `audioWaitMs` | How long the bot waits for your voice note or audio after `/stickerwithoutsound`, in milliseconds (default: `120000`, which is 2 minutes) |
| `maxVideoSeconds` | Maximum video length the bot accepts, in seconds (default: `6`) |
| `setProfileName` | `true` renames the bot's WhatsApp profile to "SoundSticker Bot" on connect |

Want different wording? Every message the bot sends can be overridden under the `texts` key.

The sticker publisher name is always **xsrazy.dev**. It is part of the bot itself and cannot be changed in the config.

## Warning: ban risk

> [!WARNING]
> This bot uses an unofficial WhatsApp connection (Zaileys, built on Baileys), which goes against WhatsApp's Terms of Service. Accounts can be restricted or banned without warning. **Use a spare number, not your main one**, and use the bot at your own risk.

## Support this project

If this bot helps you, consider supporting its development.

<p align="center">
  <a href="https://github.com/sponsors/xsrazy"><img src="assets/support/icon-githubsponsors.png" width="72" alt="GitHub Sponsors"></a>
  &nbsp;&nbsp;
  <a href="https://ko-fi.com/xsrazy"><img src="assets/support/icon-kofi.png" width="72" alt="Ko-fi"></a>
  &nbsp;&nbsp;
  <a href="https://buymeacoffee.com/xsrazy"><img src="assets/support/icon-buymeacoffee.png" width="72" alt="Buy Me a Coffee"></a>
  &nbsp;&nbsp;
  <a href="https://paypal.me/xsrazydev"><img src="assets/support/icon-paypal.png" width="72" alt="PayPal"></a>
  &nbsp;&nbsp;
  <a href="https://patreon.com/Xsrazy"><img src="assets/support/icon-patreon.png" width="72" alt="Patreon"></a>
  &nbsp;&nbsp;
  <a href="https://sociabuzz.com/xsrazy"><img src="assets/support/fav-sociabuzz.com.png" width="72" alt="SociaBuzz"></a>
  &nbsp;&nbsp;
  <a href="https://saweria.co/xsrazy"><img src="assets/support/fav-saweria.co.png" width="72" alt="Saweria"></a>
  &nbsp;&nbsp;
  <a href="https://trakteer.id/xsrazy"><img src="assets/support/fav-trakteer.id.png" width="72" alt="Trakteer"></a>
</p>

<p align="center">
  GitHub Sponsors &nbsp;·&nbsp; Ko-fi &nbsp;·&nbsp; Buy Me a Coffee &nbsp;·&nbsp; PayPal &nbsp;·&nbsp; Patreon &nbsp;·&nbsp; SociaBuzz &nbsp;·&nbsp; Saweria &nbsp;·&nbsp; Trakteer
</p>

<p align="center">Every donation helps keep this project free and maintained.</p>

## Contributors

<p align="center">Thanks to everyone who has contributed to this project:</p>

<p align="center">
  <a href="https://github.com/Xsrazydotdev/WhatsApp-SoundSticker-bot/graphs/contributors"><img src="https://github.com/Xsrazydotdev.png" width="64" alt="xsrazy"></a>
</p>

<p align="center">Want to help? Open an issue or a pull request.</p>

## Credits

<p align="center">
  <strong>Designed and built from scratch by <a href="https://xsrazy.dev">xsrazy.dev</a></strong><br>
  One idea. One builder. Zero shortcuts.
</p>

## License

Licensed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).
