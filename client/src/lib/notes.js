import baseSurahs from '../data/surahs.json';
import { ar } from './format.js';

const surahName = (n) => (baseSurahs.find((s) => s.n === n) || {}).ar || '';

// The reasons he picks from, in the order they show. Two of them carry an ayah
// range so the note says exactly where the problem is.
export const NOTE_PRESETS = [
  { id: 'mistake', label: 'غلطت في آية', range: true },
  { id: 'review', label: 'محتاج أراجع من آية', range: true },
  { id: 'forgot', label: 'نسيت أول الصفحة', range: false },
  { id: 'slow', label: 'بطيء في القراءة', range: false },
  { id: 'other', label: 'حاجة تانية', range: false },
];

const presetById = (id) => NOTE_PRESETS.find((p) => p.id === id) || null;

// Every ayah that sits on this page, in order, tagged with its surah.
export function pageAyahs(segments) {
  const out = [];
  for (const [s, from, to] of segments || []) {
    for (let a = from; a <= to; a += 1) out.push({ s, a });
  }
  return out;
}

const key = (v) => `${v.s}:${v.a}`;

function parseKey(value) {
  if (typeof value !== 'string') return null;
  const [s, a] = value.split(':').map(Number);
  if (!Number.isInteger(s) || !Number.isInteger(a)) return null;
  return { s, a };
}

export function noteSummary(note, segments, surahName) {
  if (!note) return '';
  const parts = [];
  const range = noteRange(note);
  for (const id of note.tags || []) {
    const preset = presetById(id);
    if (!preset) continue;
    if (preset.range && range) parts.push(`${preset.label} ${range.label}`);
    else parts.push(preset.label);
  }
  if (note.text) parts.push(`«${note.text}»`);
  return parts.join(' · ');
}

export function noteRange(note) {
  const from = parseKey(note && note.from);
  const to = parseKey(note && note.to);
  if (!from || !to) return null;
  // Order the two ends so the note reads forwards even if he picked them the
  // other way round, including across a surah boundary on the same page.
  const before = (a, b) => (a.s < b.s || (a.s === b.s && a.a <= b.a) ? [a, b] : [b, a]);
  const [first, last] = before(from, to);
  const sameSurah = first.s === last.s;
  let label;
  if (sameSurah && first.a === last.a) label = `${surahName(first.s)} ${ar(first.a)}`;
  else if (sameSurah) label = `${surahName(first.s)} ${ar(first.a)}–${ar(last.a)}`;
  else label = `${surahName(first.s)} ${ar(first.a)} لـ${surahName(last.s)} ${ar(last.a)}`;
  return { from: first, to: last, label };
}

export function hasNote(note) {
  if (!note) return false;
  return Boolean((note.tags && note.tags.length) || note.text);
}
