# Battle Angelz

**Series 1: Genesis.** A fast, turn-based trading card game you play in the browser: 33 Angels, a type chart, card overlays, blessings and support cards, and games that take under 5 minutes.

**[Play it now](https://kaiotei.github.io/battleangelz/)** | **[Download (.zip)](https://github.com/Kaiotei/battleangelz/releases/latest/download/battleangelz.zip)** | from [13 &lt;33 Covenant](https://1333covenant.com/games.html)

## Play

- **Online:** open the Play link above and choose **Train Against AI**.
- **Offline:** download the zip, unzip it and open `index.html` in your browser.

Rules, the type chart and the full roster of 33 Angels are in **Game Guide** (`guide.html`).

## What works without a server

This repository is the front end only, so it runs on any static host.

| Feature | Static copy | Needs the game server |
|---|---|---|
| Guest play vs AI | yes | |
| Game guide | yes | |
| Accounts, sign-in, stats | | yes |
| Live multiplayer (Socket.IO) | | yes |
| Solana wallet / NFT deck check | | yes |

Without a server, sign-in and multiplayer show a short message saying so, and guest play keeps working.

## Files

| File | What it is |
|---|---|
| `index.html`, `start.css` | Main menu |
| `game-board.html`, `game-board.css`, `game-engine.js` | The battle board and game rules engine |
| `angel-data.js`, `cards-template.json` | The 33 Angels, attacks, overlays and blessings |
| `guide.html`, `guide.css` | Game guide |
| `signin.html`, `signup.html`, `auth.*`, `profile.*` | Account and wallet pages (server features) |
| `winner.html`, `loser.html`, `end-game.css` | End-of-game screens |
| `assets/` | Card art and logo (see license below) |

## License

- **Code:** MIT, see `LICENSE`.
- **Artwork, logo and characters:** Copyright (c) 2026 Kaiotei. All rights reserved, see `ASSETS-LICENSE.txt`.