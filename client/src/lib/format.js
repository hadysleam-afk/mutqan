const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export const ar = (value) => String(value).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

export const RATING_LABELS = {
  1: 'بدأت فيها',
  2: 'محتاج مراجعة',
  3: 'حافظها نص نص',
  4: 'قريب من الإتقان',
  5: 'متقن',
};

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
