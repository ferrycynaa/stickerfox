<p align="center">
  <img src="assets-id/01-banner.png" alt="WhatsApp SoundSticker Bot" width="100%">
</p>

<h1 align="center">WhatsApp SoundSticker Bot</h1>

<p align="center">
  by <a href="https://xsrazy.dev"><strong>xsrazy.dev</strong></a>
</p>

<p align="center">
  A WhatsApp bot that turns videos into sound stickers. Send a video, get a sticker that plays sound.
</p>

<p align="center">
  <a href="https://opensource.org/licenses/Apache-2.0"><img src="https://img.shields.io/badge/License-Apache_2.0-blue.svg" alt="Lisensi: Apache 2.0"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node-%3E%3D_20-339933?logo=node.js&logoColor=white" alt="Node.js 20 atau lebih baru"></a>
  <img src="https://img.shields.io/badge/version-1.0.0-informational" alt="Versi 1.0.0">
  <img src="https://img.shields.io/badge/platform-Windows_%7C_macOS_%7C_Linux-lightgrey" alt="Windows, macOS, Linux">
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>Bahasa Indonesia</strong>
</p>

## Screenshots

<table>
  <tr>
    <td><img src="assets-id/02-bahasa.png" alt="Langkah 1: pilih bahasa"></td>
    <td><img src="assets-id/03-profil.png" alt="Langkah 2: nama profil WhatsApp"></td>
    <td><img src="assets-id/04-paket.png" alt="Langkah 3: nama paket stiker"></td>
    <td><img src="assets-id/06-akses.png" alt="Langkah 4: mode akses"></td>
  </tr>
  <tr>
    <td><img src="assets-id/07-konek.png" alt="Pilih cara konek"></td>
    <td><img src="assets-id/07b-konek-pairing.png" alt="Konek pakai kode pairing, mulai"></td>
    <td><img src="assets-id/08-qr.png" alt="Konek pakai kode QR"></td>
    <td><img src="assets-id/09-nomor.png" alt="Masukkan nomor kamu"></td>
  </tr>
  <tr>
    <td><img src="assets-id/10-konfirmasi.png" alt="Konfirmasi nomor kamu"></td>
    <td><img src="assets-id/11-pairing.png" alt="Kode pairing"></td>
    <td><img src="assets-id/12-terhubung.png" alt="Panel terhubung dan log live"></td>
    <td><img src="assets-id/12b-terhubung-qr.png" alt="Terhubung lewat QR"></td>
  </tr>
  <tr>
    <td><img src="assets-id/14-video.png" alt="Kirim video pakai command"></td>
    <td><img src="assets-id/15-proses.png" alt="Bot memproses video"></td>
    <td><img src="assets-id/16-hasil.png" alt="Hasil stiker bersuara"></td>
    <td><img src="assets-id/13-sesi-mati.png" alt="Panel sesi berakhir"></td>
  </tr>
</table>

## Fitur

<table width="100%">
<colgroup><col width="35%"><col width="65%"></colgroup>
<tr><td>🎬 <strong>Dua command saja</strong></td><td><code>/soundsticker</code> + <code>/stickerwithoutsound</code></td></tr>
<tr><td>🎙️ <strong>Alur 2 langkah</strong></td><td>Video bisu, bot minta VN atau audio</td></tr>
<tr><td>✂️ <strong>Sinkron otomatis</strong></td><td>Ikuti durasi video, maksimal 20 detik</td></tr>
<tr><td>🧙 <strong>Wizard 4 langkah</strong></td><td>Setup sekali di terminal, kesimpen</td></tr>
<tr><td>📟 <strong>Panel terminal live</strong></td><td>Log aktivitas berstempel jam</td></tr>
<tr><td>📱 <strong>QR atau pairing code</strong></td><td>Sesi tersimpan, langsung konek lagi</td></tr>
<tr><td>💬 <strong>Koreksi command typo</strong></td><td>Dikasih tebakan + daftar command valid</td></tr>
<tr><td>📦 <strong>ffmpeg bundled</strong></td><td>Jalan cuma modal Node.js, tanpa install lain</td></tr>
</table>

## Persyaratan

<table width="100%">
<colgroup><col width="35%"><col width="65%"></colgroup>
<tr><td>🟢 <strong>Node.js</strong></td><td>Node.js versi 20 atau lebih baru</td></tr>
<tr><td>🟡 <strong>Nomor WhatsApp khusus</strong></td><td>Nomor cadangan, khusus buat bot</td></tr>
<tr><td>🔵 <strong>Terminal</strong></td><td>Terminal di Windows, macOS, atau Linux</td></tr>
</table>

## Instalasi

```bash
$ git clone https://github.com/Xsrazydotdev/WhatsApp-SoundSticker-bot.git
$ cd WhatsApp-SoundSticker-bot
$ npm start
# pertama kali: install otomatis, wizard setup jalan
# berikutnya: langsung konek pakai sesi tersimpan
```

## Command

Kirim command sebagai caption video, atau balas video pakai command-nya.

| Command | Fungsinya | Jenis |
| --- | --- | --- |
| `/soundsticker` | Audio asli video dijadiin suara stikernya | **Video bersuara** |
| `/stickerwithoutsound` | Bot minta VN atau audio buat suaranya | **Video bisu / GIF** |

Perlu diketahui:

- Durasi stiker mengikuti video, dipotong di batas config (bawaan 20 detik), dan selalu ngikutin sisi yang paling pendek. WhatsApp memutar sekitar 10 detik pertama suaranya.
- Kirim video sebagai **Dokumen** (lampirkan, lalu pilih Dokumen) supaya WhatsApp tidak mengompresnya dan stiker kamu tetap tajam.
- Suaranya bunyi pas ikon speaker di stikernya di-tap. Stiker bersuara itu fitur WhatsApp yang lebih baru dan masih digulirkan bertahap, jadi bunyinya jalan di WhatsApp versi terbaru.
- Chat bot tanpa command, bot membalas dengan sambutan singkat plus cara pakai. Orang yang sudah pernah bikin stiker cuma dapat pengingat satu baris, maksimal sekali sehari. Balas `STOP` buat mematikan pengingat, `INGATKAN` buat menyalakan lagi.
- Jalan di chat pribadi dan grup.

## Konfigurasi

Semua pengaturan ada di `config.json`, dibuat oleh wizard setup di jalan pertama. Bisa kamu edit manual kapan pun:

| Key | Fungsinya |
| --- | --- |
| `language` | Bahasa bot dan terminal: `en` atau `id` |
| `packName` | Nama paket stiker (bawaan: `SoundSticker Bot`) |
| `accessMode` | `everyone` buat semua orang, atau `owner` khusus owner |
| `defaultCountryCode` | Kode negara buat normalisasi nomor yang diawali `0` (bawaan: `62`) |
| `audioWaitMs` | Berapa lama bot menunggu voice note atau audio kamu sesudah `/stickerwithoutsound`, dalam milidetik (bawaan: `120000`, alias 2 menit) |
| `maxVideoSeconds` | Durasi video maksimum yang diterima bot, dalam detik (bawaan: `6`) |
| `setProfileName` | `true` mengganti nama profil WhatsApp bot jadi "SoundSticker Bot" pas terhubung |

Mau kata-kata yang beda? Setiap pesan yang dikirim bot bisa diganti lewat key `texts`.

Nama penerbit stiker selalu **xsrazy.dev**. Itu bagian dari botnya sendiri dan tidak bisa diganti lewat config.

## Peringatan: risiko banned

> [!WARNING]
> Bot ini memakai koneksi WhatsApp tidak resmi (Zaileys, dibangun di atas Baileys), yang melanggar Ketentuan Layanan WhatsApp. Akun bisa dibatasi atau dibanned tanpa peringatan. **Pakai nomor cadangan, jangan nomor utama**, dan pakai bot ini dengan risiko kamu sendiri.

## Dukung project ini

Kalau bot ini membantu kamu, pertimbangkan buat mendukung pengembangannya.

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

<p align="center">Setiap donasi membantu project ini tetap gratis dan terawat.</p>

## Contributors

<p align="center">Terima kasih buat semua yang sudah berkontribusi ke project ini:</p>

<p align="center">
  <a href="https://github.com/Xsrazydotdev/WhatsApp-SoundSticker-bot/graphs/contributors"><img src="https://github.com/Xsrazydotdev.png" width="64" alt="xsrazy"></a>
</p>

<p align="center">Mau ikut bantu? Buka issue atau pull request.</p>

## Credits

<p align="center">
  <strong>Dirancang dan dibangun dari nol oleh <a href="https://xsrazy.dev">xsrazy.dev</a></strong><br>
  Satu ide. Satu pembuat. Tanpa jalan pintas.
</p>

## License

Dilindungi [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).
