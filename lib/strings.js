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

// Terminal UI strings. The wizard, the connect screens and the status
// panels follow the language picked in step 1 of the wizard; both sets
// below mirror the approved terminal screens word for word.

export const STRINGS = {
  en: {
    stepLabel: (x, total) => `STEP ${x} OF ${total}`,
    hint: 'Type the number of your choice, then press Enter',
    steps: [
      {
        title: 'Choose your language',
        expl: [
          'This sets the language for every message the bot sends',
          'on WhatsApp. Ini mengatur bahasa semua pesan bot di WhatsApp.'
        ],
        options: [
          ['English', 'The bot speaks English on WhatsApp'],
          ['Bahasa Indonesia', 'Bot ngomong Bahasa Indonesia di WhatsApp']
        ]
      },
      {
        title: 'WhatsApp profile name',
        expl: [
          'This is the name people see when they open the profile',
          'of your bot number.'
        ],
        options: [
          ['SoundSticker Bot', 'About: "xsrazy.dev" - people instantly know this is a sticker bot'],
          ['Leave it as it is', 'Keep the name your WhatsApp number already has']
        ]
      },
      {
        title: 'Sticker pack name',
        expl: [
          'This name shows up when people open the pack info of a',
          'sticker the bot made. The author "xsrazy.dev" always sits',
          "below it, and that part can't be changed."
        ],
        options: [
          ['SoundSticker Bot', 'Use the default name, ready to go'],
          ['Type your own name', 'You pick the pack name yourself']
        ]
      },
      {
        title: 'Who can use this bot?',
        expl: ['This sets who is allowed to make stickers with your bot.'],
        options: [
          ['Everyone', 'Anyone can use it, groups included'],
          ['Owner only', 'Only you can use this bot']
        ]
      }
    ],
    packNameTitle: 'Type the sticker pack name',
    packNameExpl: ['This name shows on the pack info of every sticker the bot makes.'],
    setupDoneTitle: 'Setup complete',
    summaryLabels: { language: 'Language', profile: 'WA profile', pack: 'Sticker pack', access: 'Access' },
    languageName: 'English',
    profileKeepSummary: "Your number's name (leave it as it is)",
    accessNames: { everyone: 'Everyone', owner: 'Owner only' },
    connectTitle: 'How do you want to connect?',
    connectOptions: [
      ['QR code', 'Scan it with WhatsApp on your phone'],
      ['Pairing code', 'Type your number, the bot gives you an 8-character code']
    ],
    qrTitle: 'Scan this QR code with WhatsApp',
    qrExpl: ['Open WhatsApp on your phone, go to Settings, Linked devices,', 'Link a device, then point the camera at this code.'],
    qrWaiting: 'Waiting for the scan...',
    qrExpired: 'That QR code expired, here is a new one.',
    tooManyQr: 'Three QR codes came and went with no scan. The bot stopped.',
    runAgain: 'Run node bot.js again when you are ready.',
    numberTitle: 'Your WhatsApp number',
    numberHelp: 'Type your WhatsApp number. Starting with 0 is fine, the bot fixes it for you. Or use your country code, for example: {example}.',
    numberInvalid: 'That number looks wrong. Check it, then type it again.',
    tooManyTries: 'Too many wrong tries. The bot stopped.',
    confirmTitle: 'Is this number right?',
    confirmExpl: ['The pairing code will be made for this number:'],
    confirmOptions: [
      ['Continue', 'The number is right, get the pairing code'],
      ['Change number', 'Type the number again from the start']
    ],
    pairingTitle: 'Your pairing code',
    pairingExpl: [
      'On your phone open WhatsApp, go to Settings, Linked devices,',
      'Link a device, Link with phone number instead, then type this code:'
    ],
    pairingWaiting: 'Waiting for the code to be entered...',
    methodNames: { qr: 'QR code', pairing: 'Pairing code', saved: 'Saved session' },
    connected: {
      title: '✓ Connected!',
      rows: { number: 'Bot number', name: 'Account name', method: 'Method', pack: 'Sticker pack' },
      ready: 'The bot is ready. All activity shows up in the log below.'
    },
    reconnecting: {
      title: '… Reconnecting',
      ready: 'The connection dropped. The bot keeps trying on its own, you do not need to do anything.'
    },
    dead: {
      title: '× Session dead',
      rows: { number: 'Bot number', name: 'Account name', status: 'Status', reason: 'Reason' },
      status: "The bot stopped, this session can't be used anymore",
      reason: 'Logged out from the phone, or no longer valid',
      hint: 'Run node bot.js again to connect again from the start.'
    },
    profileSetNote: 'Profile name set to "SoundSticker Bot", About set to "xsrazy.dev".',
    log: {
      started: 'The bot started listening for incoming messages',
      command: 'Command {cmd} from {name} ({source})',
      sourceGroup: 'group: {group}',
      sourcePrivate: 'private',
      videoIn: 'Video received, turning it into a sticker...',
      link: 'Link {url} from {name} ({source})',
      linkDone: 'Link fetched ({seconds}s): {title}',
      linkMissing: 'yt-dlp is not installed, link support is off',
      linkFailed: 'Link download failed for {name}: {error}',
      soundOn: 'Sound attached to the sticker',
      noSound: 'Sound could not be attached yet, sticker sent without sound',
      sentGroup: 'Sticker sent to the group: {group}',
      sentTo: 'Sticker sent to {name}',
      waitAudio: 'Video saved, waiting for a voice note or audio ({minutes} minutes)',
      audioIn: 'Audio received from {name}, attaching it...',
      audioTimeout: 'No audio from {name}, the session expired',
      failed: 'Processing failed for {name}: {error}',
      ignoredOwner: 'Command from {name} ignored (owner only mode)',
      infoWelcome: 'Welcome text sent to {name}',
      infoReminder: 'Reminder text sent to {name}',
      mutedOnLog: 'Reminders muted for {name} (STOP)',
      mutedOffLog: 'Reminders back on for {name} (INGATKAN)',
      dropped: 'Connection dropped, reconnecting...',
      retry: 'Reconnect failed, trying again...',
      deadLog: 'Session dead: this number has been logged out',
      stopped: 'The bot stopped. Run it again to connect again.'
    }
  },

  id: {
    stepLabel: (x, total) => `LANGKAH ${x} DARI ${total}`,
    hint: 'Ketik nomor pilihan kamu, terus tekan Enter',
    steps: [
      {
        title: 'Choose your language',
        expl: [
          'This sets the language for every message the bot sends',
          'on WhatsApp. Ini mengatur bahasa semua pesan bot di WhatsApp.'
        ],
        options: [
          ['English', 'The bot speaks English on WhatsApp'],
          ['Bahasa Indonesia', 'Bot ngomong Bahasa Indonesia di WhatsApp']
        ]
      },
      {
        title: 'Nama profil WhatsApp',
        expl: ['Nama ini yang orang liat pas buka profil nomor bot kamu.'],
        options: [
          ['SoundSticker Bot', 'About: "xsrazy.dev" - orang langsung tau ini bot stiker'],
          ['Biarin apa adanya', 'Tetap pake nama nomor WhatsApp kamu sekarang']
        ]
      },
      {
        title: 'Nama paket stiker',
        expl: [
          'Nama ini muncul pas orang buka info paket stiker hasil bot.',
          'Di bawahnya selalu ada author "xsrazy.dev", itu ga bisa diubah.'
        ],
        options: [
          ['SoundSticker Bot', 'Pake nama bawaan, langsung jalan'],
          ['Ketik nama sendiri', 'Kamu yang nentuin nama paketnya']
        ]
      },
      {
        title: 'Siapa aja yang bisa pake bot ini?',
        expl: ['Ini ngatur siapa aja yang boleh bikin stiker lewat bot kamu.'],
        options: [
          ['Semua orang', 'Siapa aja bisa pake, termasuk di grup'],
          ['Owner only', 'Cuma kamu yang bisa pake bot ini']
        ]
      }
    ],
    packNameTitle: 'Ketik nama paket stikernya',
    packNameExpl: ['Nama ini muncul di info paket tiap stiker hasil bot.'],
    setupDoneTitle: 'Setup selesai',
    summaryLabels: { language: 'Bahasa', profile: 'Profil WA', pack: 'Paket stiker', access: 'Mode akses' },
    languageName: 'Bahasa Indonesia',
    profileKeepSummary: 'Nama nomor kamu (biarin apa adanya)',
    accessNames: { everyone: 'Semua orang', owner: 'Owner only' },
    connectTitle: 'Mau konek pake cara apa?',
    connectOptions: [
      ['Kode QR', 'Scan pake kamera WhatsApp di HP kamu'],
      ['Kode pairing', 'Ketik nomor, bot ngasih kode 8 karakter']
    ],
    qrTitle: 'Scan kode QR ini pake WhatsApp',
    qrExpl: ['Buka WhatsApp di HP kamu, masuk ke Setelan, Perangkat tertaut,', 'Tautkan perangkat, terus arahin kamera ke kode ini.'],
    qrWaiting: 'Nunggu kode di-scan...',
    qrExpired: 'Kode QR itu udah lewat, ini kode yang baru.',
    tooManyQr: 'Tiga kode QR lewat tanpa ada yang di-scan. Bot berhenti.',
    runAgain: 'Jalanin ulang node bot.js pas kamu udah siap.',
    numberTitle: 'Nomor WhatsApp kamu',
    numberHelp: 'Ketik nomer WhatsApp kamu. Mulai 08 juga bisa, bot benerin sendiri. Atau langsung pake kode negara, contoh: {example}.',
    numberInvalid: 'Nomernya kayaknya salah. Cek lagi ya, terus ketik ulang.',
    tooManyTries: 'Udah 3x salah. Bot berhenti.',
    confirmTitle: 'Nomor ini udah bener?',
    confirmExpl: ['Kode pairing bakal dibuat buat nomor ini:'],
    confirmOptions: [
      ['Lanjut', 'Nomornya udah bener, minta kode pairing'],
      ['Ubah nomor', 'Ketik ulang nomornya dari awal']
    ],
    pairingTitle: 'Kode pairing kamu',
    pairingExpl: [
      'Di HP kamu buka WhatsApp, masuk ke Setelan, Perangkat tertaut,',
      'Tautkan perangkat, Tautkan dengan nomor telepon, terus ketik kode ini:'
    ],
    pairingWaiting: 'Nunggu kodenya diketik di HP...',
    methodNames: { qr: 'Kode QR', pairing: 'Kode pairing', saved: 'Sesi lama' },
    connected: {
      title: '✓ Berhasil terhubung!',
      rows: { number: 'Nomor bot', name: 'Nama akun', method: 'Metode', pack: 'Paket stiker' },
      ready: 'Bot siap. Semua aktivitas muncul di log bawah ini.'
    },
    reconnecting: {
      title: '… Lagi nyambung ulang',
      ready: 'Koneksi putus. Bot nyoba nyambung sendiri, kamu ga usah ngapa-ngapain.'
    },
    dead: {
      title: '× Sesi mati',
      rows: { number: 'Nomor bot', name: 'Nama akun', status: 'Status', reason: 'Penyebab' },
      status: 'Bot berhenti, sesi ga bisa dipake lagi',
      reason: 'Sesi di-logout dari HP atau udah ga valid',
      hint: 'Jalanin ulang node bot.js buat konek lagi dari awal.'
    },
    profileSetNote: 'Nama profil diatur jadi "SoundSticker Bot", About jadi "xsrazy.dev".',
    log: {
      started: 'Bot mulai dengerin pesan masuk',
      command: 'Command {cmd} dari {name} ({source})',
      sourceGroup: 'grup: {group}',
      sourcePrivate: 'pribadi',
      videoIn: 'Video diterima, lagi diubah jadi stiker...',
      link: 'Link {url} dari {name} ({source})',
      linkDone: 'Link diambil ({seconds} detik): {title}',
      linkMissing: 'yt-dlp belum terpasang, fitur link mati',
      linkFailed: 'Gagal ambil link buat {name}: {error}',
      soundOn: 'Suaranya ditempel ke stiker',
      noSound: 'Suaranya belum bisa ditempel, stiker terkirim tanpa suara',
      sentGroup: 'Stiker terkirim ke grup: {group}',
      sentTo: 'Stiker terkirim ke {name}',
      waitAudio: 'Video kesimpen, nunggu VN atau audio ({minutes} menit)',
      audioIn: 'Audio diterima dari {name}, lagi ditempel...',
      audioTimeout: 'Ga ada audio dari {name}, sesinya berakhir',
      failed: 'Proses buat {name} gagal: {error}',
      ignoredOwner: 'Command dari {name} diabaikan (mode owner only)',
      infoWelcome: 'Teks sambutan terkirim ke {name}',
      infoReminder: 'Teks pengingat terkirim ke {name}',
      mutedOnLog: 'Pengingat dimatiin buat {name} (STOP)',
      mutedOffLog: 'Pengingat dinyalain lagi buat {name} (INGATKAN)',
      dropped: 'Koneksi putus, lagi nyambung ulang...',
      retry: 'Nyambung ulang gagal, nyoba lagi...',
      deadLog: 'Sesi mati: nomor ini udah ke-logout',
      stopped: 'Bot berhenti. Jalanin ulang buat konek lagi.'
    }
  }
};

export function fill(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? String(vars[k]) : `{${k}}`));
}