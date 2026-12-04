import ayahBanner from '../data/ayah-banner.json';
import { ar } from '../lib/format.js';

// One quiet line at the bottom: the ayah, its reference, and the maker's name,
// all at the same small size so none of them reads as a headline.
export default function Foot() {
  return (
    <footer className="foot">
      <p className="foot__line">
        <span className="foot__ayah">{ayahBanner.line}</span>
        <span className="foot__ref">مريم {ar(ayahBanner.ayah)}</span>
        <span className="foot__sep" aria-hidden="true">·</span>
        <span className="foot__name">هادي سليم</span>
      </p>
    </footer>
  );
}
