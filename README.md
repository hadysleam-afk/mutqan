# Mutqan (Qawem Bgad) — Qur'an memorization tracker

![Surah list](docs/screenshots/home.png)

[![Official app](https://img.shields.io/badge/live%20app-qawem--bgad.pages.dev-0f766e)](https://qawem-bgad.pages.dev)
[![React](https://img.shields.io/badge/React-18-61dafb)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22.13%2B-339933)](https://nodejs.org/)

A mushaf-shaped memorization tracker: every surah opens on its real Madinah-mushaf pages, and you rate your memorization page by page to see how much of the Qur'an you actually hold.

**Official app:** [qawem-bgad.pages.dev](https://qawem-bgad.pages.dev)

> This repository holds two builds. `main` is the first, server-backed version described below. Branch [`v2-look`](https://github.com/hadysleam-afk/mutqan/tree/v2-look) is the current official build — the one deployed at the link above — where ratings live on the device, there are no accounts, and each page is drawn inside the mushaf frame. Both read the same 604 page images.

---

## The problem

Memorizing the Qur'an is measured in pages, not chapters. Hifz students keep that count in their head or on a paper chart: which pages are solid, which are shaky, which were never really memorized. Apps that do track it usually reduce the Qur'an to a checklist of 114 surahs, which tells you nothing about the page you stumbled on last week.

Mutqan keeps the unit of work the page. You open a surah, see the actual mushaf page, rate it, and the app turns those ratings into a surah score and a percentage of the whole Qur'an — so the next revision session starts from evidence.

---

## What it does

- **The real mushaf** — all 604 Madinah-mushaf pages as sharp images, full width, zoomable, with surah, juz and page numbers.
- **Rate what you memorized** — a rating under each page; a surah's score is the average of its pages, and the home screen shows overall progress as a percentage and a juz equivalent.
- **Notes for weak pages** — pages rated below the threshold get a ready-to-pick note (mistake between ayah X and Y, review from ayah X, or free text).
- **Search and filter** — jump to a surah, filter by what needs revision.
- **Backup and restore** — export ratings as JSON and import them on another device or browser.
- **Arabic RTL interface** — self-hosted Amiri Quran and Cairo fonts, dark and light mode (mushaf pages always stay on paper white).
- **Installable** — web manifest and icons; opens from the home screen.

### Privacy

Ratings are the user's own data. In the official build they are stored only in the browser: there are no accounts and no server-side progress, and the API never reads or writes another person's ratings.

---

## Stack

| Layer | Choice |
| --- | --- |
| Client | React 18 + Vite, RTL Arabic UI, no UI framework |
| Server | Plain Node.js, no npm dependencies, `node:sqlite` for ratings |
| Images | Madinah mushaf, 604 pages at 1260×2038, proxied and cached on disk, four mirrors tried in order |
| Hosting | Cloudflare Pages (official build), Render (original build) |

---

## Run it locally

Requires Node.js 22.13 or newer.

```bash
npm run build      # installs the client dependencies and builds the React app
npm start          # http://localhost:3000
```

Data lives in `data/` (`pages/` is only the image cache; ratings are kept in the browser). Override the directory with `DATA_DIR`.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/surahs` | 114 surahs with their current rating and summary stats |
| PUT | `/api/ratings/:surah` | `{"rating": 0-10}`, `0` clears the rating |
| GET | `/api/export` | JSON backup of every rating |
| POST | `/api/import` | Restore a backup |
| GET | `/img/:page` | Page image (1-604), proxied and cached |

---

## Author

**Hady Sleam** — full-stack developer (Node.js, Laravel, SQL).

- GitHub: [@hadysleam-afk](https://github.com/hadysleam-afk)
- Portfolio: [hady-portfolio.pages.dev](https://hady-portfolio.pages.dev)

---

## Credits and limits

- Page artwork: the Madinah mushaf of the King Fahd Complex for the Printing of the Holy Qur'an, as distributed by the public `quran.com-images` generator and its mirrors. Fonts: Amiri Quran and Cairo (SIL Open Font License).
- On hosts with an ephemeral filesystem the server database resets on restart; the browser copy and the JSON backup are the durable record.
- The page images are the mushaf as printed, so the diacritics cannot be recoloured independently.
