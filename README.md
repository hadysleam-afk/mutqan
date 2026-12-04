# قاوم بجد — Qawem Bgad

مصحف للحفظ: كل سورة بصور صفحاتها من مصحف المدينة (٦٠٤ صفحة)، وتحت كل صفحة تقييم من ١ لـ١٠، ونسبة ما حفظته من القرآن.

التقييمات بتتحفظ على جهاز المستخدم بس (localStorage) — السيرفر بيخدم الصور وبيانات السور وبس، ومفيش أي API بيقرأ أو بيكتب تقدّم حد. النقل بين الأجهزة بالنسخة الاحتياطية JSON من داخل التطبيق.

A Qur'an memorization tracker: all 114 surahs with their mushaf page images and a 1-5 mastery rating per surah.

## Stack

- **Client:** React 18 + Vite, RTL Arabic UI, self-hosted Amiri Quran / Cairo fonts, no UI framework.
- **Server:** plain Node.js (no npm dependencies), `node:sqlite` for ratings, a cached image proxy for the page images.
- **Images:** Madani mushaf, 604 pages at 1260×2038, fetched from public mirrors through the server and cached on disk. Four mirrors are tried in order, so one dead link does not break the app.

## Run locally

```bash
npm run build      # installs client deps and builds the React app
npm start          # http://localhost:3000
```

Data lives in `data/` (`pages/` for the image cache only; progress is kept in the browser). Override with `DATA_DIR`.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/surahs` | 114 surahs with their current rating + summary stats |
| PUT | `/api/ratings/:surah` | `{"rating": 0-5}`, `0` clears the rating |
| GET | `/api/export` | JSON backup of every rating |
| POST | `/api/import` | Restore a backup (`{"ratings":[{"surah":1,"rating":5}]}`) |
| GET | `/img/:page` | Page image (1-604), proxied and cached |

## Ratings

| Stars | Meaning |
| --- | --- |
| ٩ | متقن |
| ٤ | قريب من الإتقان |
| ٣ | حافظها نص نص |
| ٢ | محتاج مراجعة |
| ١ | بدأت فيها |

Ratings are stored on the server and mirrored in the browser, so the app still opens and keeps your last choices if the server is cold or offline. Use the backup section at the bottom of the home page to download or restore a JSON copy.

## Deploy

Build command `npm run build`, start command `npm start`. Node 22.13+ is required (`node:sqlite`).

On hosts with an ephemeral filesystem (free tiers), the server database resets when the instance restarts; the browser copy and the JSON backup are the durable record.

## Credits

Page images: the Madani mushaf (King Fahd Complex layout) as distributed by the public `quran.com-images` generator and its mirrors. Fonts: Amiri Quran and Cairo (SIL Open Font License).
