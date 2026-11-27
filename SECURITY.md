# Security Policy

## Reporting a vulnerability

If you find a security problem in this bot, please report it privately first so it can be fixed before it is public.

- Email: email@xsrazy.dev
- Subject: start with `[Security] WhatsApp SoundSticker Bot`
- Include what the problem is, how to reproduce it, and what it could allow someone to do.

Please do not open a public issue for a vulnerability, and give the maintainer a reasonable amount of time to ship a fix before writing about it anywhere else.

## Never commit your session or config

Running this bot creates files that contain your login session and personal data. Anyone who gets these files can take over the WhatsApp number connected to the bot.

Never commit, upload, or share:

- The `auth/` folder (WhatsApp session keys)
- The `auth-zaileys/` folder (converted session keys)
- The `data/` folder (per-user state)
- Your real `config.json` (it can hold personal settings)

These paths are already listed in `.gitignore`. If you fork this repo, double check that your fork did not pick any of them up before you push. If you ever committed them by accident, disconnect the number from WhatsApp (Settings, Linked Devices) right away and treat the session as burned.

## Supported versions

Only the latest version on the `main` branch is supported. Fixes land there first.
