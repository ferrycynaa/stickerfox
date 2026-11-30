# Changelog

This file is updated regularly as the project moves. For the full story, see the commit history and the Releases page.

## Unreleased

- Link support: a TikTok/YouTube/Facebook/Instagram/X/Vimeo URL sent on its own, as a command caption, or as the replied message is downloaded with yt-dlp and runs through the normal sticker flow (`allowLinks`, `maxLinkSeconds`).
- Sticker size: the quality ladder now also shrinks the canvas (0.8 → 0.4) when fps/quality alone cannot get under the 500 KB animated sticker limit; real portrait clips were still landing at 620 KB before.

<!-- autopush: 2026-11-30 -->
