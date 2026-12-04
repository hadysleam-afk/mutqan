// Builds the ayah line shown above the reader from a machine-readable
// transcription of the Madinah mushaf (Tanzil Uthmani via alquran.cloud),
// so the string is never typed by hand. The line keeps the opening words up
// to the first waqf mark; the full ayah is stored too.
import { writeFile } from 'node:fs/promises';

const SURAH = 19;
const AYAH = 12;
const res = await fetch(`https://api.alquran.cloud/v1/ayah/${SURAH}:${AYAH}/quran-uthmani`);
if (!res.ok) throw new Error(`ayah fetch failed: ${res.status}`);
const data = await res.json();
const full = data.data.text;
const edition = data.data.edition;
if (!full) throw new Error('empty ayah text');

// First waqf mark (U+06D6..U+06DC, U+06DE..U+06E1) ends the opening phrase.
const marks = /[\u06D6-\u06DC\u06DE-\u06E1\u06E9]/;
const cut = full.search(marks);
const line = (cut > 0 ? full.slice(0, cut) : full).trim();

await writeFile(
  new URL('../client/src/data/ayah-banner.json', import.meta.url),
  JSON.stringify(
    {
      surah: SURAH,
      ayah: AYAH,
      line,
      full,
      source: 'https://api.alquran.cloud/v1/ayah/19:12/quran-uthmani',
      edition: `${edition.identifier} — ${edition.englishName}`,
    },
    null,
    2,
  ) + '\n',
  'utf8',
);
console.log('line:', line);
console.log('full:', full);
