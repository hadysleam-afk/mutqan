import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Stars from '../components/Stars.jsx';
import { useStore, lastSurah } from '../store.jsx';
import { ar, pagesLabel, placeLabel, RATING_LABELS } from '../lib/format.js';

function PageImage({ page }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('loading');

  return (
    <figure className={`page page--${state}`}>
      {state !== 'error' ? (
        <img
          key={attempt}
          src={`/img/${page}${attempt ? `?retry=${attempt}` : ''}`}
          alt={`صفحة ${page} من المصحف`}
          loading="lazy"
          decoding="async"
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
        />
      ) : null}
      {state === 'loading' ? <div className="page__skeleton" aria-hidden="true" /> : null}
      {state === 'error' ? (
        <div className="page__error">
          <p>الصفحة مش راضية تتحمل دلوقتي.</p>
          <button
            type="button"
            onClick={() => {
              setState('loading');
              setAttempt((a) => a + 1);
            }}
          >
            جرّب تاني
          </button>
        </div>
      ) : null}
      <figcaption>صفحة {ar(page)}</figcaption>
    </figure>
  );
}

export default function SurahPage() {
  const { n } = useParams();
  const num = Number(n);
  const navigate = useNavigate();
  const { surahs, setRating } = useStore();
  const surah = surahs.find((s) => s.n === num);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (surah) lastSurah.set(surah.n);
  }, [num, surah]);

  if (!surah) {
    return (
      <div className="app">
        <main className="shell">
          <p className="empty">السورة دي مش موجودة.</p>
          <Link className="back" to="/">
            رجوع للرئيسية
          </Link>
        </main>
      </div>
    );
  }

  const pages = [];
  for (let p = surah.from; p <= surah.to; p += 1) pages.push(p);
  const prev = surahs.find((s) => s.n === num - 1);
  const next = surahs.find((s) => s.n === num + 1);

  return (
    <div className="app app--reader">
      <header className="reader-head">
        <Link to="/" className="back">
          <span aria-hidden="true">→</span> الرئيسية
        </Link>
        <div className="reader-title">
          <span className="medallion medallion--lg" aria-hidden="true">
            {ar(surah.n)}
          </span>
          <div>
            <h1>سورة {surah.ar}</h1>
            <p>
              {placeLabel(surah.place)} • {ar(surah.ayat)} آية • {pagesLabel(surah)} • ترتيب النزول{' '}
              {ar(surah.order)}
            </p>
          </div>
        </div>
      </header>

      <main className="reader">
        {pages.map((page) => (
          <PageImage key={page} page={page} />
        ))}
      </main>

      <nav className="reader-nav" aria-label="التنقل بين السور">
        {prev ? (
          <button type="button" onClick={() => navigate(`/surah/${prev.n}`)}>
            <small>السورة السابقة</small>
            <strong>{prev.ar}</strong>
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button type="button" onClick={() => navigate(`/surah/${next.n}`)}>
            <small>السورة التالية</small>
            <strong>{next.ar}</strong>
          </button>
        ) : (
          <span />
        )}
      </nav>

      <div className="ratebar">
        <div className="ratebar__inner">
          <div className="ratebar__label">
            <span>تقييمك للسورة</span>
            <strong>{surah.rating ? RATING_LABELS[surah.rating] : 'لسه من غير تقييم'}</strong>
          </div>
          <Stars value={surah.rating} onChange={(value) => setRating(surah.n, value)} size="lg" />
        </div>
      </div>
    </div>
  );
}
