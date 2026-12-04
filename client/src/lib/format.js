const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export const ar = (value) => String(value).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

export const MAX_RATING = 10;

// Ten levels, from just started to fully mastered.
export const RATING_LABELS = {
  1: 'لسه بادئ',
  2: 'ضعيف',
  3: 'محتاج مراجعة',
  4: 'ناقصة',
  5: 'حافظها نص نص',
  6: 'مقبولة',
  7: 'كويسة',
  8: 'قريب من الإتقان',
  9: 'متقن',
  10: 'متقن تمامًا',
};

// The bands the app groups the ten levels into.
export const BANDS = [
  { key: 'mastered', label: 'متقن', min: 9, max: 10 },
  { key: 'near', label: 'قريب من الإتقان', min: 7, max: 8 },
  { key: 'half', label: 'نص نص', min: 5, max: 6 },
  { key: 'review', label: 'محتاج مراجعة', min: 1, max: 4 },
];

export const inBand = (rating, band) => rating >= band.min && rating <= band.max;

export function pagesLabel(s) {
  if (s.from === s.to) return `صفحة ${ar(s.from)}`;
  return `صفحات ${ar(s.from)}–${ar(s.to)}`;
}

export function placeLabel(place) {
  return place === 'makkah' ? 'مكية' : 'مدنية';
}

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function normalize(text) {
  return String(text)
    .replace(TASHKEEL, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
