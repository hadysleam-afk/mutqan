'use strict';
/**
 * Mutqan server: serves the React build, a small ratings API and a cached
 * proxy for the 604 mushaf page images.
 */
const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const PROJECT = path.join(ROOT, '..');
const DIST = path.join(PROJECT, 'client', 'dist');
const DATA_DIR = process.env.DATA_DIR || path.join(PROJECT, 'data');
const CACHE_DIR = path.join(DATA_DIR, 'pages');
const DB_FILE = path.join(DATA_DIR, 'mutqan.db');
const TOTAL_PAGES = 604;
const CACHE_MAX_BYTES = Number(process.env.CACHE_MAX_MB || 400) * 1024 * 1024;

const surahs = require('./data/surahs.json');

fs.mkdirSync(CACHE_DIR, { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS ratings (
    surah INTEGER PRIMARY KEY CHECK (surah BETWEEN 1 AND 114),
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
    updated_at TEXT NOT NULL
  );
`);

// Ratings moved from a 1-5 scale to 1-10: rescale anything stored earlier.
const ratingsSql = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='ratings'").get();
if (ratingsSql && /BETWEEN 1 AND 5/.test(ratingsSql.sql || '')) {
  db.exec(`
    ALTER TABLE ratings RENAME TO ratings_old;
    CREATE TABLE ratings (
      surah INTEGER PRIMARY KEY CHECK (surah BETWEEN 1 AND 114),
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
      updated_at TEXT NOT NULL
    );
    INSERT INTO ratings (surah, rating, updated_at)
      SELECT surah, MIN(rating * 2, 10), updated_at FROM ratings_old;
    DROP TABLE ratings_old;
  `);
}

const selectRatings = db.prepare('SELECT surah, rating, updated_at FROM ratings');
const selectOne = db.prepare('SELECT rating, updated_at FROM ratings WHERE surah = ?');
const upsertRating = db.prepare(`
  INSERT INTO ratings (surah, rating, updated_at) VALUES (?, ?, ?)
  ON CONFLICT(surah) DO UPDATE SET rating = excluded.rating, updated_at = excluded.updated_at
`);
const deleteRating = db.prepare('DELETE FROM ratings WHERE surah = ?');

// The unit the user rates is the page (1-604). A surah's rating is the average
// of the pages that carry a rating, and the whole-Qur'an percentage counts the
// pages rated 8 or more.
db.exec(`
  CREATE TABLE IF NOT EXISTS page_ratings (
    page INTEGER PRIMARY KEY CHECK (page BETWEEN 1 AND 604),
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);
const selectPages = db.prepare('SELECT page, rating, updated_at FROM page_ratings ORDER BY page');
const selectPageOne = db.prepare('SELECT rating, updated_at FROM page_ratings WHERE page = ?');
const upsertPage = db.prepare(`
  INSERT INTO page_ratings (page, rating, updated_at) VALUES (?, ?, ?)
  ON CONFLICT(page) DO UPDATE SET rating = excluded.rating, updated_at = excluded.updated_at
`);
const deletePage = db.prepare('DELETE FROM page_ratings WHERE page = ?');
const pagesInRange = db.prepare('SELECT rating FROM page_ratings WHERE page BETWEEN ? AND ?');

// Surah-level ratings (the first model) spread across their pages, once.
const migrated = db.prepare("SELECT value FROM meta WHERE key = 'pages_migrated'").get();
if (!migrated) {
  const byN = new Map(surahs.map((s) => [s.n, s]));
  const now = new Date().toISOString();
  let moved = 0;
  for (const r of selectRatings.all()) {
    const s = byN.get(r.surah);
    if (!s) continue;
    for (let p = s.from; p <= s.to; p += 1) {
      upsertPage.run(p, r.rating, r.updated_at || now);
      moved += 1;
    }
  }
  db.prepare("INSERT INTO meta (key, value) VALUES ('pages_migrated', ?)").run(now);
  if (moved) console.log(`migrated ${moved} surah ratings into page ratings`);
}

const pad3 = (n) => String(n).padStart(3, '0');

// Page sources, tried in order. The first two are the official KFGQPC Madinah
// mushaf (V4, 1441H) as vector pages: sharp at any zoom and small on the wire.
// The rest are raster fallbacks of the same edition.
const IMAGE_SOURCES = [
  (p) => `https://cdn.jsdelivr.net/gh/quran-ws/quran-svg@main/mushafs/hafs/kfqc/svg/${pad3(p)}.svg`,
  (p) => `https://raw.githubusercontent.com/quran-ws/quran-svg/main/mushafs/hafs/kfqc/svg/${pad3(p)}.svg`,
  (p) => `https://cdn.jsdelivr.net/gh/akram-seid/quran-hd-images@main/images/${pad3(p)}.jpg`,
  (p) => `https://cdn.jsdelivr.net/gh/tarekeldeeb/madina_images@w1024/w1024_page${pad3(p)}.png`,
];

const gzip = (buf) => new Promise((resolve, reject) =>
  zlib.gzip(buf, { level: 9 }, (err, out) => (err ? reject(err) : resolve(out))),
);

const inflight = new Map();
let cacheBytes = 0;

async function initCache() {
  try {
    const files = await fsp.readdir(CACHE_DIR);
    for (const f of files) {
      const st = await fsp.stat(path.join(CACHE_DIR, f)).catch(() => null);
      if (st && st.isFile()) cacheBytes += st.size;
    }
  } catch { /* fresh cache */ }
}

async function evictIfNeeded() {
  if (cacheBytes <= CACHE_MAX_BYTES) return;
  const entries = [];
  for (const f of await fsp.readdir(CACHE_DIR)) {
    const full = path.join(CACHE_DIR, f);
    const st = await fsp.stat(full).catch(() => null);
    if (st && st.isFile()) entries.push({ full, size: st.size, at: st.mtimeMs });
  }
  entries.sort((a, b) => a.at - b.at);
  for (const e of entries) {
    if (cacheBytes <= CACHE_MAX_BYTES) break;
    await fsp.unlink(e.full).catch(() => {});
    cacheBytes -= e.size;
  }
}

// Browsers fall back to a 300x150 box for an SVG with no width/height, and can
// rasterise the page at that tiny size. Give it its viewBox size instead.
function withSvgSize(buf) {
  const text = buf.toString('utf8');
  const m = text.match(/<svg\b[^>]*>/);
  if (!m) return buf;
  const tag = m[0];
  if (/\swidth=/.test(tag) && /\sheight=/.test(tag)) return buf;
  const vb = tag.match(/viewBox="([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)"/);
  if (!vb) return buf;
  const sized = tag.replace('<svg', `<svg width="${Math.round(Number(vb[3]))}" height="${Math.round(Number(vb[4]))}"`);
  return Buffer.from(text.replace(tag, sized), 'utf8');
}

function sniffMime(buf) {
  const head = buf.toString('utf8', 0, 200).trimStart();
  if (head.startsWith('<?xml') || head.startsWith('<svg')) return 'image/svg+xml';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return 'application/octet-stream';
}

async function downloadPage(page) {
  let lastErr = null;
  for (const makeUrl of IMAGE_SOURCES) {
    const url = makeUrl(page);
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(25000),
        headers: { 'user-agent': 'Mutqan/1.0 (+quran memorization app)', accept: 'image/*' },
      });
      if (!res.ok) { lastErr = new Error(`${res.status} from ${url}`); continue; }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 5000) { lastErr = new Error(`tiny body from ${url}`); continue; }
      const mime = sniffMime(buf);
      if (!mime.startsWith('image/')) { lastErr = new Error(`not an image from ${url}`); continue; }
      return { buf, mime, source: url };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('no image source available');
}

async function getPage(page) {
  const file = path.join(CACHE_DIR, `${page}.img`);
  const cached = await fsp.readFile(file).catch(() => null);
  if (cached) {
    const mime = sniffMime(cached);
    return { buf: cached, mime };
  }
  if (inflight.has(page)) return inflight.get(page);
  const job = (async () => {
    const { buf, mime } = await downloadPage(page);
    await fsp.writeFile(file, buf).catch(() => {});
    cacheBytes += buf.length;
    evictIfNeeded().catch(() => {});
    return { buf, mime };
  })().finally(() => inflight.delete(page));
  inflight.set(page, job);
  return job;
}

function stats() {
  const rows = selectPages.all();
  const byRating = {};
  for (let i = 1; i <= 10; i += 1) byRating[i] = 0;
  let memorised = 0;
  let locked = 0;
  for (const r of rows) {
    byRating[r.rating] = (byRating[r.rating] || 0) + 1;
    if (r.rating >= 8) memorised += 1;
    if (r.rating === 10) locked += 1;
  }
  const percent = (memorised / TOTAL_PAGES) * 100;
  return {
    totalPages: TOTAL_PAGES,
    ratedPages: rows.length,
    memorisedPages: memorised,
    lockedPages: locked,
    byRating,
    percent: Math.round(percent * 10) / 10,
    ajzaa: Math.round((percent / 100) * 30 * 10) / 10,
  };
}

function surahRating(s) {
  const rows = pagesInRange.all(s.from, s.to);
  if (!rows.length) return 0;
  const sum = rows.reduce((a, r) => a + r.rating, 0);
  return Math.round(sum / rows.length);
}

function surahList() {
  return surahs.map((s) => {
    const rows = pagesInRange.all(s.from, s.to);
    const rating = rows.length ? Math.round(rows.reduce((a, r) => a + r.rating, 0) / rows.length) : 0;
    return { ...s, rating, ratedPages: rows.length, pageCount: s.to - s.from + 1 };
  });
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  });
  res.end(body);
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

async function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const full = path.join(DIST, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!full.startsWith(DIST)) return false;
  const st = await fsp.stat(full).catch(() => null);
  if (st && st.isFile()) {
    const ext = path.extname(full).toLowerCase();
    const immutable = rel.startsWith('/assets/');
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'content-length': st.size,
      'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end(), true;
    fs.createReadStream(full).pipe(res);
    return true;
  }
  return false;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
  res.setHeader('x-frame-options', 'SAMEORIGIN');

  try {
    if (pathname === '/api/health') return sendJson(res, 200, { ok: true, pages: TOTAL_PAGES });

    if (pathname === '/api/surahs' && req.method === 'GET') {
      return sendJson(res, 200, { surahs: surahList(), stats: stats() });
    }

    if (pathname === '/api/stats' && req.method === 'GET') {
      return sendJson(res, 200, stats());
    }

    if (pathname === '/api/pages' && req.method === 'GET') {
      return sendJson(res, 200, {
        pages: selectPages.all().map((r) => ({ page: r.page, rating: r.rating, updatedAt: r.updated_at })),
        stats: stats(),
      });
    }

    const pageMatch = pathname.match(/^\/api\/pages\/(\d{1,3})$/);
    if (pageMatch && (req.method === 'PUT' || req.method === 'POST')) {
      const page = Number(pageMatch[1]);
      if (!(page >= 1 && page <= TOTAL_PAGES)) return sendJson(res, 400, { error: 'رقم الصفحة غير صحيح' });
      const body = await readBody(req);
      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 0 || rating > 10) {
        return sendJson(res, 400, { error: 'التقييم لازم يكون من 0 لـ10' });
      }
      if (rating === 0) deletePage.run(page);
      else upsertPage.run(page, rating, new Date().toISOString());
      const row = selectPageOne.get(page);
      return sendJson(res, 200, {
        page,
        rating: row ? row.rating : 0,
        updatedAt: row ? row.updated_at : null,
        stats: stats(),
      });
    }

    const rateMatch = pathname.match(/^\/api\/ratings\/(\d{1,3})$/);
    if (rateMatch && (req.method === 'PUT' || req.method === 'POST')) {
      const n = Number(rateMatch[1]);
      if (!(n >= 1 && n <= 114)) return sendJson(res, 400, { error: 'رقم السورة غير صحيح' });
      const body = await readBody(req);
      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 0 || rating > 10) {
        return sendJson(res, 400, { error: 'التقييم لازم يكون من 0 لـ10' });
      }
      if (rating === 0) deleteRating.run(n);
      else upsertRating.run(n, rating, new Date().toISOString());
      const row = selectOne.get(n);
      return sendJson(res, 200, { surah: n, rating: row ? row.rating : 0, updatedAt: row ? row.updated_at : null, stats: stats() });
    }

    if (pathname === '/api/export' && req.method === 'GET') {
      return sendJson(res, 200, {
        app: 'mutqan',
        exportedAt: new Date().toISOString(),
        pages: selectPages.all().map((r) => ({ page: r.page, rating: r.rating, updatedAt: r.updated_at })),
      });
    }

    if (pathname === '/api/import' && req.method === 'POST') {
      const body = await readBody(req, 512 * 1024);
      const now = new Date().toISOString();
      let applied = 0;
      for (const item of Array.isArray(body.pages) ? body.pages : []) {
        const page = Number(item && item.page);
        const rating = Number(item && item.rating);
        if (!(page >= 1 && page <= TOTAL_PAGES)) continue;
        if (!Number.isInteger(rating) || rating < 1 || rating > 10) continue;
        upsertPage.run(page, rating, now);
        applied += 1;
      }
      // Backups from the surah-rating version carry a surah number instead.
      const byN = new Map(surahs.map((s) => [s.n, s]));
      for (const item of Array.isArray(body.ratings) ? body.ratings : []) {
        const s = byN.get(Number(item && item.surah));
        const rating = Number(item && item.rating);
        if (!s || !Number.isInteger(rating) || rating < 1 || rating > 10) continue;
        for (let p = s.from; p <= s.to; p += 1) {
          upsertPage.run(p, rating, now);
          applied += 1;
        }
      }
      return sendJson(res, 200, { imported: applied, stats: stats() });
    }

    const imgMatch = pathname.match(/^\/img\/(\d{1,3})$/);
    if (imgMatch && (req.method === 'GET' || req.method === 'HEAD')) {
      const page = Number(imgMatch[1]);
      if (!(page >= 1 && page <= TOTAL_PAGES)) return sendJson(res, 404, { error: 'صفحة غير موجودة' });
      const got = await getPage(page);
      const mime = got.mime;
      const buf = mime === 'image/svg+xml' ? withSvgSize(got.buf) : got.buf;
      const wantsGzip = /gzip/.test(req.headers['accept-encoding'] || '');
      if (mime === 'image/svg+xml' && wantsGzip) {
        const gz = await gzip(buf);
        res.writeHead(200, {
          'content-type': mime,
          'content-encoding': 'gzip',
          'content-length': gz.length,
          'cache-control': 'public, max-age=2592000',
          'vary': 'Accept-Encoding',
          etag: `"p${page}-gz-${buf.length}"`,
        });
        return res.end(req.method === 'HEAD' ? undefined : gz);
      }
      res.writeHead(200, {
        'content-type': mime,
        'content-length': buf.length,
        'cache-control': 'public, max-age=2592000',
        etag: `"p${page}-${buf.length}"`,
      });
      return res.end(req.method === 'HEAD' ? undefined : buf);
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (await serveStatic(req, res, pathname)) return;
      // SPA fallback
      const index = path.join(DIST, 'index.html');
      const html = await fsp.readFile(index).catch(() => null);
      if (html) {
        res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-cache' });
        return res.end(req.method === 'HEAD' ? undefined : html);
      }
      return sendJson(res, 404, { error: 'الواجهة مش مبنية. شغل npm run build' });
    }

    sendJson(res, 404, { error: 'not found' });
  } catch (err) {
    console.error('request failed', pathname, err.message);
    if (!res.headersSent) sendJson(res, 502, { error: 'تعذر تحميل الصفحة دلوقتي، جرب تاني' });
    else res.end();
  }
});

initCache().then(() => {
  server.listen(PORT, () => {
    console.log(`Mutqan running on http://localhost:${PORT} (data: ${DATA_DIR})`);
  });
});
