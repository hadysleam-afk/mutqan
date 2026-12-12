import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Stars from '../components/Stars.jsx';
import PageNotes from '../components/PageNotes.jsx';
import pageAyahMap from '../data/page-ayahs.json';
import Foot from '../components/Foot.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { hasNote, noteSummary } from '../lib/notes.js';
import { useStore, lastSurah } from '../store.jsx';
import { ar, pagesLabel, placeLabel, RATING_LABELS } from '../lib/format.js';


const JUZ_START = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
function juzOf(page) {
  let juz = 1;
  for (let i = 0; i < JUZ_START.length; i += 1) if (page >= JUZ_START[i]) juz = i + 1;
  return juz;
}

function PageBlock({ page, rating, note, segments, onRate, onNote, onOpen }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('loading');
  const locked = rating === 10;

  return (
    <figure className={`page${locked ? ' is-locked' : ''}`}>
      <div className="page-frame">
        <div className="page-banner">
          <span className="pb-juz">الجزء {ar(juzOf(page))}</span>
          <span className="pb-page">{ar(page)}</span>
        </div>
        <div className="page-sheet">
      <button type="button" className="page__open" onClick={onOpen} aria-label={`افتح صفحة ${page} بالحجم الكامل`}>
        {state !== 'error' ? (
          <img
            key={attempt}
            src={`/img/${String(page).padStart(3, '0')}.svg${attempt ? `?retry=${attempt}` : ''}`}
            alt={`صفحة ${page} من المصحف`}
            loading="lazy"
            decoding="async"
            onLoad={() => setState('ready')}
            onError={() => setState('error')}
          />
        ) : null}
        {state === 'loading' ? <span className="page__skeleton" aria-hidden="true" /> : null}
        {state === 'error' ? (
          <span className="page__error">
            <span>الصفحة مش راضية تتحمل دلوقتي.</span>
            <span
              className="page__retry"
              role="button"
              tabIndex={0}
              onClick={(event) => {
                event.stopPropagation();
                setState('loading');
                setAttempt((a) => a + 1);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.stopPropagation();
                  setState('loading');
                  setAttempt((a) => a + 1);
                }
              }}
            >
              جرّب تاني
            </span>
          </span>
        ) : null}
      </button>
        </div>
      </div>

      <figcaption className="page__foot">
        <span className="page__num">صفحة {ar(page)}</span>
        <span className={rating ? 'page__note' : 'page__note page__note--empty'}>
          {rating ? `${ar(rating)}/١٠ — ${RATING_LABELS[rating]}` : 'لسه من غير تقييم'}
        </span>
        <button
          type="button"
          className={`page__lock${locked ? ' is-on' : ''}`}
          onClick={() => onRate(locked ? 0 : 10)}
          aria-pressed={locked}
        >
          {locked ? 'مقفولة ✓' : 'قفلها'}
        </button>
      </figcaption>

      <div className="page__rate">
        <Stars value={rating} onChange={onRate} size="sm" />
      </div>

      {rating > 0 && rating < 8 ? (
        <PageNotes note={note} segments={segments} onChange={onNote} />
      ) : null}
      {rating > 0 && rating < 8 && hasNote(note) ? (
        <p className="page__note-line">{noteSummary(note)}</p>
      ) : null}
    </figure>
  );
}

function Viewer({ page, pages, rating, onRate, onClose, onStep }) {
  const [zoom, setZoom] = useState(1);
  const stage = useRef(null);
  const index = pages.indexOf(page);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') onStep(1);
      if (event.key === 'ArrowRight') onStep(-1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, onStep]);

  useEffect(() => {
    setZoom(1);
    if (stage.current) stage.current.scrollTop = 0;
  }, [page]);

  // After a zoom change the page is wider than the stage: start at its
  // inline edge (the right edge in Arabic) so the first word is in view.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    el.scrollLeft = 0;
    el.scrollTop = 0;
  }, [zoom]);

  const locked = rating === 10;

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`صفحة ${page}`}>
      <div className="viewer__bar">
        <button type="button" onClick={onClose} aria-label="اقفل العرض">
          ✕
        </button>
        <span className="viewer__title">
          صفحة {ar(page)} · {ar(index + 1)}/{ar(pages.length)}
        </span>
        <span className="viewer__zoom">
          <button type="button" onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))} aria-label="صغّر">
            −
          </button>
          <span>{ar(Math.round(zoom * 100))}٪</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))))} aria-label="كبّر">
            +
          </button>
        </span>
      </div>

      <div className="viewer__stage" ref={stage}>
        <img src={`/img/${String(page).padStart(3, '0')}.svg`} alt={`صفحة ${page} من المصحف`} style={{ width: `${zoom * 100}%` }} />
      </div>

      <div className="viewer__nav">
        <button type="button" disabled={index <= 0} onClick={() => onStep(-1)}>
          السابقة
        </button>
        <button type="button" className={`viewer__lock${locked ? ' is-on' : ''}`} onClick={() => onRate(locked ? 0 : 10)}>
          {locked ? 'مقفولة ✓' : 'قفل الصفحة'}
        </button>
        <button type="button" disabled={index >= pages.length - 1} onClick={() => onStep(1)}>
          التالية
        </button>
      </div>
    </div>
  );
}

export default function SurahPage() {
  const { n } = useParams();
  const num = Number(n);
  const navigate = useNavigate();
  const { surahs, pages: ratings, notes, setPageRating, setPageNote } = useStore();
  const surah = surahs.find((s) => s.n === num);
  const [open, setOpen] = useState(0);

  const pages = useMemo(() => {
    const out = [];
    if (!surah) return out;
    for (let p = surah.from; p <= surah.to; p += 1) out.push(p);
    return out;
  }, [surah]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (surah) lastSurah.set(surah.n);
    setOpen(0);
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

  const prev = surahs.find((s) => s.n === num - 1);
  const next = surahs.find((s) => s.n === num + 1);
  const step = (dir) => {
    const i = pages.indexOf(open);
    const target = pages[i + dir];
    if (target) setOpen(target);
  };

  return (
    <div className="app app--reader">
      <header className="reader-head">
        <div className="reader-head__left">
          <Link to="/" className="back">
            <span aria-hidden="true">→</span> الرئيسية
          </Link>
          <ThemeToggle />
        </div>
        <span className="signature">
          <span className="sig-name">هادي سليم</span>
          <span className="sig-ayah">يَا يَحْيَىٰ خُذِ الْكِتَابَ بِقُوَّةٍ</span>
        </span>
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
          <PageBlock
            key={page}
            page={page}
            rating={ratings[page] || 0}
            note={notes[page] || null}
            segments={pageAyahMap[page] || []}
            onRate={(value) => setPageRating(page, value)}
            onNote={(value) => setPageNote(page, value)}
            onOpen={() => setOpen(page)}
          />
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
            <span>تقييم السورة (متوسط صفحاتها)</span>
            <strong>{surah.rating ? `${ar(surah.rating)}/١٠ — ${RATING_LABELS[surah.rating]}` : 'لسه من غير تقييم'}</strong>
          </div>
          <div className="ratebar__progress">
            <span>
              {ar(surah.ratedPages)} من {ar(surah.pageCount)} صفحة مقيّمة
            </span>
          </div>
        </div>
      </div>

      <Foot />

      {open ? (
        <Viewer
          page={open}
          pages={pages}
          rating={ratings[open] || 0}
          onRate={(value) => setPageRating(open, value)}
          onClose={() => setOpen(0)}
          onStep={step}
        />
      ) : null}
    </div>
  );
}
