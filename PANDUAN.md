# WhatsApp SoundSticker Bot

Bot WhatsApp yang mengubah video menjadi stiker. Kirim video, bot membalas dengan stiker hasil jadinya.

Dibuat oleh [xsrazy.dev](https://xsrazy.dev)

## Yang Dibutuhkan

Sebelum mulai, pastikan ini sudah siap:

1. Komputer Windows, macOS, atau Linux.
2. Node.js versi 20 atau lebih baru. Cek dengan membuka Cmd/terminal lalu ketik `node -v`. Kalau muncul nomor versi, berarti sudah terpasang. Kalau belum, unduh dan pasang dari https://nodejs.org (pilih versi LTS), lalu tutup dan buka lagi Cmd-nya.
3. Koneksi internet, dipakai saat install pertama kali dan selama bot berjalan.
4. Nomor WhatsApp aktif untuk jadi nomor bot.

ffmpeg TIDAK perlu dipasang manual. ffmpeg dan ffprobe sudah termasuk di dalam paket dan ikut terpasang otomatis lewat `npm start`.

## Cara Install dan Menjalankan (Pertama Kali)

Ikuti satu per satu:

1. Ekstrak file ZIP bot ini ke folder mana saja, misalnya `wa-soundsticker-bot` di Downloads.
2. Buka folder hasil ekstraknya.
3. Buka Cmd di dalam folder itu. Caranya: klik kolom alamat (address bar) di File Explorer, ketik `cmd`, lalu tekan Enter. Cmd akan terbuka tepat di folder tersebut.
4. Di Cmd, ketik perintah ini lalu tekan Enter:

   ```
   npm start
   ```

5. Tunggu proses install selesai. Perintah ini memasang semua kebutuhan bot secara otomatis, termasuk ffmpeg. Install pertama kali memang lebih lama karena semuanya diunduh dulu. Bot langsung jalan sendiri begitu install selesai, tidak perlu perintah lain.
6. Muncul tampilan setup (wizard) langkah 1 dari 4: pilih bahasa bot. Ketik `1` untuk English atau `2` untuk Bahasa Indonesia, lalu tekan Enter.
7. Langkah 2 dari 4: nama profil WhatsApp. Pilih `1` untuk mengganti nama profil nomor bot menjadi SoundSticker Bot dengan About "xsrazy.dev", atau `2` untuk membiarkan nama nomor apa adanya.
8. Langkah 3 dari 4: nama paket stiker. Pilih `1` untuk memakai nama bawaan "SoundSticker Bot", atau `2` untuk mengetik nama paket sendiri.
9. Langkah 4 dari 4: mode akses. Pilih `1` agar bot bisa dipakai semua orang, atau `2` agar hanya pemilik nomor yang bisa memakai bot.
10. Jawaban kamu tersimpan otomatis. Selanjutnya pilih cara menghubungkan bot:
    - Pilih `1` untuk kode QR: buka WhatsApp di HP, masuk ke menu Perangkat Tertaut (Linked Devices), pilih Tautkan Perangkat, lalu arahkan kamera ke kode QR di layar. Kode QR berganti tiap 20 detik dan bot memberi 3 kali kesempatan; kalau ketiganya lewat, jalankan ulang botnya.
    - Pilih `2` untuk kode pairing: ketik nomor WhatsApp bot (format bebas, misalnya 08xxx, +62xxx, atau 62xxx), cek nomor hasil konversi yang ditampilkan, pilih `1` untuk lanjut. Muncul kode 8 karakter. Di HP, buka Perangkat Tertaut, pilih Tautkan Perangkat, pilih opsi menautkan dengan nomor telepon, lalu masukkan kode itu.
11. Kalau muncul panel hijau "Berhasil terhubung", bot sudah aktif dan siap menerima perintah. Biarkan jendela Cmd tetap terbuka selama bot dipakai.

## Menjalankan Berikutnya

1. Buka folder bot.
2. Buka Cmd di folder itu seperti langkah di atas.
3. Ketik `npm start` lalu Enter.

Selesai. Tidak ada wizard dan tidak perlu scan lagi, bot langsung terhubung memakai sesi yang tersimpan.

## Cara Pakai

| Perintah | Fungsi |
| --- | --- |
| `/soundsticker` | Mengubah video yang sudah ada suaranya menjadi stiker |
| `/stickerwithoutsound` | Mengubah video bisu menjadi stiker; bot akan meminta kamu mengirim VN (voice note) atau file audio sebagai suaranya |

Cara mengirim perintahnya:

1. Kirim video ke nomor bot dengan perintah sebagai caption-nya, atau
2. Balas (reply) sebuah video dengan perintah tersebut.

Aturan mainnya:

1. Durasi stiker mengikuti panjang videonya, dipotong di batas `maxVideoSeconds` (bawaan 20 detik). Video 8 detik jadi stiker 8 detik; video 25 detik jadi 20 detik pertama. Catatan: WhatsApp sendiri memutar sekitar 10 detik pertama suara stiker, jadi di atas itu audionya kemungkinan terpotong saat diputar.
2. Suara mengikuti sisi terpendek: audio yang lebih panjang dari video akan dipotong, audio yang lebih pendek dibiarkan apa adanya dan tidak diulang (loop).
3. Untuk perintah `/stickerwithoutsound`, VN atau file audio harus dikirim dalam batas waktu 2 menit setelah bot memintanya (batas ini bisa diubah di config).
4. Bar hitam atau putih di tepi video dipotong otomatis sebelum diproses.
5. Tips kualitas: kirim video sebagai Dokumen (lampirkan, lalu pilih Dokumen) supaya WhatsApp tidak mengompres videonya dan hasil stiker tetap tajam. Bot menerima video biasa maupun video yang dikirim sebagai dokumen.

## Stiker dari Link (TikTok, YouTube, Facebook, Instagram, X, Vimeo)

Tidak perlu punya videonya. Kirim saja link-nya, atau balas pesan yang berisi link:

1. Cukup kirim link TikTok/YouTube/Facebook/Instagram/X/Vimeo ke bot → video diunduh (hanya bagian awal, maksimal `maxLinkSeconds`), suara aslinya dipakai, stiker bersuara terkirim.
2. Mau suaranya dari VN sendiri? Tulis `/stickerwithoutsound` sebelum link-nya — sama seperti video bisu, bot menyimpan videonya lalu menunggu VN/audio kamu.

Fitur ini butuh **yt-dlp** di komputer/server tempat bot jalan (bukan paket npm, harus dipasang sendiri):

```
# Linux/macOS
sudo curl -sSL -o /usr/local/bin/yt-dlp https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp
sudo chmod +x /usr/local/bin/yt-dlp
# Windows: unduh yt-dlp.exe, taruh di folder bot, lalu ganti YTDLP_BIN=yt-dlp.exe di setelan lingkungan
```

Kalau `yt-dlp` tidak ada, bot hanya membalas bahwa fitur link butuh yt-dlp; fitur video biasa tetap jalan. Untuk postingan Facebook/Instagram yang perlu login, setel `YTDLP_COOKIES` ke jalur file cookies (`--cookies`) dan `YTDLP_PROXY` bila butuh proxy. Matikan fitur link lewat `"allowLinks": false` di `config.json`.

Kalau ada yang chat nomor bot tanpa perintah, bot membalas sambutan berisi cara pakai. Yang sudah pernah bikin stiker cuma diingatkan sekali sehari, dan bisa membalas STOP kalau tidak mau diingatkan lagi (balas INGATKAN buat menyalakan pengingatnya lagi).

## Pengaturan

Semua jawaban wizard tersimpan di file `config.json`. Isinya antara lain bahasa, nama paket stiker, mode akses, kode negara bawaan (62), batas tunggu audio (120000 = 2 menit), dan durasi video maksimal (6 detik). File ini boleh diedit manual.

Mau mengulang setup dari awal? Hapus `config.json`, lalu jalankan lagi botnya.

## Kalau Ada Masalah

1. Muncul "'npm' is not recognized" atau "'node' is not recognized": Node.js belum terpasang, atau Cmd belum dibuka ulang setelah memasang Node.js. Pasang Node.js dari https://nodejs.org, tutup Cmd, buka lagi.
2. Bot membalas "Videonya ga bisa diproses": jalankan ulang `npm start` supaya install-nya dilengkapi lagi, lalu coba video lain. Pastikan juga durasi video tidak lebih dari 6 detik.
3. Bot terus meminta scan atau muncul panel merah "Sesi mati": sesi login sudah tidak berlaku. Tutup bot (Ctrl + C), hapus folder `auth-zaileys` di dalam folder bot, jalankan lagi `npm start`, lalu hubungkan ulang.
4. Kode QR selalu kelewat: pakai cara kode pairing saja, tidak ada batas 20 detik.
5. Mau ganti bahasa, nama paket, atau mode akses: hapus `config.json` lalu jalankan lagi botnya, wizard akan muncul lagi dari awal.
6. Bot tidak merespons perintah: pastikan jendela Cmd bot masih terbuka dan panelnya menunjukkan "Berhasil terhubung". Perintah harus persis `/soundsticker` atau `/stickerwithoutsound`, tanpa teks lain di pesan yang sama.

## Risiko

Bot ini memakai library tidak resmi (Zaileys), jadi ada risiko nomor WhatsApp dibatasi atau diblokir oleh WhatsApp. Gunakan nomor cadangan kalau nomor utama kamu terlalu berharga untuk dipertaruhkan.

## Credits

Created by xsrazy.dev - https://xsrazy.dev

## License

Apache License 2.0. Lihat file LICENSE untuk teks lengkapnya.
