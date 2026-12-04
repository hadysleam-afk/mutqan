import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Stars from '../components/Stars.jsx';
import SurahCard from '../components/SurahCard.jsx';
import { useStore, lastSurah } from '../store.jsx';
import { ar, normalize, pagesLabel, RATING_LABELS } from '../lib/format.js';

const FILTERS = [
  { key: 'all', label: 'الكل', test: () => true },
  { key: '5', label: 'متقن', test: (s) => s.rating === 5 },
  { key: '4', label: 'قريب من الإتقان', test: (s) => s.rating === 4 },
  { key: '3', label: 'حافظها نص نص', test: (s) => s.rating === 3 },
  { key: 'low', label: 'محتاج مراجعة', test: (s) => s.rating === 1 || s.rating === 2 },
  { key: '0', label: 'لسه ما بدأتش', test: (s) => s.rating === 0 },
];

export default function Home() {
  const { surahs, stats, setRating, online, reload } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const continueSurah = useMemo(() => {
    const n = lastSurah.get();
    return surahs.find((s) => s.n === n) || null;
  }, [surahs]);

  const visible = useMemo(() => {
    const q = normalize(query);
    const active = FILTERS.find((f) => f.key === filter) || FILTERS[0];
    return surahs.filter((s) => {
      if (!active.test(s)) return false;
      if (!q) return true;
      return (
        normalize(s.ar).includes(q) ||
        normalize(s.en).includes(q) ||
        String(s.n) === q ||
        normalize(`${s.n}`) === q
      );
    });
  }, [surahs, query, filter]);

  const ringLength = 2 * Math.PI * 52;
  const mastered = stats.byRating[5];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 2l2.2 5.6L20 9.8l-5.8 2.2L12 17.6 9.8 12 4 9.8l5.8-2.2z" />
            </svg>
          </span>
          <div className="brand__text">
            <strong>مُتقَن</strong>
            <span>مصحف الحفظ والتقييم</span>
          </div>
        </div>
        <span className={`sync-dot${online ? '' : ' is-off'}`} title={online ? 'متزامن مع السيرفر' : 'شغال من الذاكرة المحلية'}>
          {online ? 'متزامن' : 'أوفلاين'}
        </span>
      </header>

      <main className="shell">
        <section className="hero">
          <div className="hero__copy">
            <p className="eyebrow">١١٤ سورة</p>
            <h1>اعرف إيه اللي متقن، وإيه اللي محتاج مراجعة</h1>
            <p className="hero__sub">
              صور صفحات المصحف كاملة، وتحت كل سورة تقييم من ١ لـ٥ عشان تعرف موقعك في الحفظ من نظرة واحدة.
            </p>
          </div>
          <div className="ring" aria-label={`${mastered} سورة متقنة من ١١٤`}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="ring__bg" cx="60" cy="60" r="52" />
              <circle
                className="ring__fg"
                cx="60"
                cy="60"
                r="52"
                strokeDasharray={`${(mastered / 114) * ringLength} ${ringLength}`}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="ring__label">
              <strong>{ar(mastered)}</strong>
              <span>متقن</span>
            </div>
          </div>
        </section>

        <section className="stats" aria-label="ملخص الحفظ">
          <div className="stat">
            <b>{ar(mastered)}</b>
            <span>متقن</span>
          </div>
          <div className="stat">
            <b>{ar(stats.byRating[4])}</b>
            <span>قريب من الإتقان</span>
          </div>
          <div className="stat">
            <b>{ar(stats.byRating[3])}</b>
            <span>نص نص</span>
          </div>
          <div className="stat">
            <b>{ar(stats.byRating[1] + stats.byRating[2])}</b>
            <span>محتاج مراجعة</span>
          </div>
          <div className="stat">
            <b>{ar(stats.unrated)}</b>
            <span>لسه ما بدأتش</span>
          </div>
        </section>

        {continueSurah ? (
          <Link to={`/surah/${continueSurah.n}`} className="continue">
            <span className="continue__label">كمّل من حيث ما وقفت</span>
            <span className="continue__title">سورة {continueSurah.ar}</span>
            <span className="continue__meta">{pagesLabel(continueSurah)}</span>
            <span className="continue__arrow" aria-hidden="true">
              ←
            </span>
          </Link>
        ) : null}

        <section className="controls">
          <label className="search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M16.5 16.5L21 21" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث باسم السورة أو رقمها"
              aria-label="ابحث باسم السورة أو رقمها"
            />
          </label>
          <div className="chips" role="tablist" aria-label="تصفية السور">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`chip${filter === f.key ? ' is-active' : ''}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        <section className="grid" aria-live="polite">
          {visible.map((s) => (
            <SurahCard key={s.n} surah={s} onRate={setRating} />
          ))}
          {!visible.length ? (
            <p className="empty">مفيش سورة بالاسم ده. جرب رقم السورة أو اسمها بالعربي.</p>
          ) : null}
        </section>

        <details className="legend">
          <summary>نسخة احتياطية من التقييمات</summary>
          <div className="backup">
            <a className="btn" href="/api/export" download="mutqan-backup.json">
              نزّل نسخة
            </a>
            <label className="btn">
              استورد نسخة
              <input
                type="file"
                accept="application/json,.json"
                onChange={async (event) => {
                  const file = event.target.files && event.target.files[0];
                  event.target.value = '';
                  if (!file) return;
                  try {
                    const data = JSON.parse(await file.text());
                    const res = await fetch('/api/import', {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify(data),
                    });
                    if (!res.ok) throw new Error('import failed');
                    await reload();
                  } catch {
                    alert('الملف مش واضح، جرب ملف النسخة الاحتياطية نفسه.');
                  }
                }}
              />
            </label>
          </div>
        </details>

        <details className="legend">
          <summary>إيه معنى التقييم؟</summary>
          <ul>
            {[5, 4, 3, 2, 1].map((i) => (
              <li key={i}>
                <Stars value={i} readOnly size="xs" />
                <span>{RATING_LABELS[i]}</span>
              </li>
            ))}
          </ul>
        </details>

        <footer className="foot">
          <p>
            صور المصحف: مصحف المدينة (٦٠٤ صفحة). تقييمك بيتحفظ على السيرفر وبيتزامن مع أي جهاز تفتح منه.
          </p>
        </footer>
      </main>
    </div>
  );
}
