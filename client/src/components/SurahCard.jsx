import { useNavigate } from 'react-router-dom';
import { ar, pagesLabel, placeLabel, RATING_LABELS } from '../lib/format.js';

export default function SurahCard({ surah }) {
  const navigate = useNavigate();
  const open = () => navigate(`/surah/${surah.n}`);

  return (
    <article
      className={`surah-card${surah.rating >= 9 ? ' is-mastered' : ''}`}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={`سورة ${surah.ar} — ${pagesLabel(surah)}`}
    >
      <div className="surah-card__main">
        <span className="medallion" aria-hidden="true">
          {ar(surah.n)}
        </span>
        <div className="surah-card__text">
          <h3>{surah.ar}</h3>
          <p>
            {placeLabel(surah.place)} • {ar(surah.ayat)} آية • {pagesLabel(surah)}
          </p>
        </div>
      </div>
      <div className="surah-card__rating">
        <span className={`surah-card__score${surah.rating ? '' : ' is-empty'}`}>
          {surah.rating ? `${ar(surah.rating)}/١٠` : '—'}
        </span>
        <span className={surah.rating ? 'rating-note' : 'rating-note rating-note--empty'}>
          {surah.rating ? RATING_LABELS[surah.rating] : 'لسه من غير تقييم'}
        </span>
        <span className="surah-card__pages">
          {ar(surah.ratedPages)}/{ar(surah.pageCount)} صفحة
        </span>
      </div>
    </article>
  );
}
