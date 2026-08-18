# Tarot

A static, single-page tarot reference app. Browse all 78 cards of the Rider-Waite-Smith deck,
read "The Black Shadow" interpretations, and keep your own personal notes on each card.

## Features

- **Full 78-card deck** — all 22 Major Arcana and all 56 Minor Arcana (Wands, Cups, Swords,
  Pentacles) have card artwork, sourced from the
  [Rider-Waite-Smith tarot deck (Geldard)](https://commons.wikimedia.org/wiki/Category:Rider-Waite-Smith_tarot_deck_(Geldard))
  collection on Wikimedia Commons.
- **Personal interpretations** — the "Your Interpretation" section on each card lets you add
  free-text notes. Notes are timestamped and appended, and save straight to your browser —
  no login, account, or server required.
- **The Black Shadow interpretation** — the reference reading for each card (long-form
  meanings by James Rioux, originally published on ata-tarot.com).
- **Three-Card Reading** — the "3-Card Reading" button draws 3 cards with a flip animation
  (Past / Present / Future). Click any card after the draw to view its full detail. Each
  reading can have multiple notes attached. A "New Reading" button resets with 3 fresh cards.
  Previously saved readings load automatically when you reopen the modal.
- Reading history — all readings are saved to local storage and reloaded on next open.
- Sidebar search/filter across the whole deck.
- **Random card** — the "Random Card" button in the sidebar jumps to a random card from the
  full 78 (never the one already open).

## Project structure

```
index.html      Page markup/layout — sidebar, card detail view, note form, reading modal
style.css       All styling — responsive layout, flip animation, mobile modal
tarot-data.js   Static data: card id, name, number, suit, and Black Shadow meaning for all 78 cards
db.js           Storage layer — SQLite (via sql.js), persisted to localStorage.
                Tables: card_notes, readings, reading_notes
app.js          UI logic — sidebar, card selection, slideshow, search, notes, 3-card reading
img/            Card artwork, one folder per suit
  major/        0.webp – 21.webp (The Fool … The World)
  wands/        1.webp – 14.webp (Ace … King)
  cups/         1.webp – 14.webp (Ace … King)
  swords/       1.webp – 14.webp (Ace … King)
  pentacles/    1.webp – 14.webp (Ace … King)
  back.webp     Card back image
```

Cards are looked up by id (e.g. `major-0`, `wands-11`), and `getCardImages()` in `app.js`
resolves that id straight to `img/<suit>/<number>.webp`.

## How notes and readings are saved

Notes and readings are stored client-side only, in a small SQLite database (via
[sql.js](https://sql.js.org/)) that's serialized into `localStorage` after every save. There's
no backend — everything lives in the browser that wrote it, so data doesn't sync across devices
or browsers and is cleared if site data/localStorage is cleared. Saving previously required a
special auth cookie to be set; that check has been removed since data never left the browser
anyway.

The database stores three tables: `card_notes` (per-card personal interpretations), `readings`
(card sets for each 3-card reading with timestamp), and `reading_notes` (notes attached to
individual readings). Readings are auto-saved when the modal closes; existing readings load
automatically on next open.

## Running locally

This is a static site with no build step — serve the directory with any static file server and
open `index.html`, e.g.:

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

# Big Thanks
The original interpretations were shared by James Rioux aka The Black Shadow circa 2000 on the ATA tarot site, until earlier this year it went away. Rehosting until I'm able to get all my own interpretations pulled from notebooks and published.
