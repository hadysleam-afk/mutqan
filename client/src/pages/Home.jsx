import Foot from '../components/Foot.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import InstallHint from '../components/InstallHint.jsx';
import BrandMark from '../components/BrandMark.jsx';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Stars from '../components/Stars.jsx';
import SurahCard from '../components/SurahCard.jsx';
import { useStore, lastSurah } from '../store.jsx';
import { ar, BANDS, inBand, normalize, pagesLabel, RATING_LABELS, MAX_RATING } from '../lib/format.js';

const FILTERS = [
  { key: 'all', label: 'الكل', test: () => true },
  ...BANDS.map((band) => ({
    key: band.key,
    label: band.label,
    test: (s) => inBand(s.rating, band),
  })),
  { key: '0', label: 'لسه ما بدأتش', test: (s) => s.rating === 0 },
];

const QUARTERS = [
  { at: 25, label: 'الربع' },
  { at: 50, label: 'النص' },
  { at: 75, label: 'تلات أرباع' },
];

const STAGES = [
  'لسه في الربع الأول',
  'عدّيت الربع',
  'عدّيت النص',
  'عدّيت التلات أرباع',
  'ختمت القرآن',
];

export default function Home() {
  const { surahs, stats, reload, exportData, importData } = useStore();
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
  const percent = stats.memorisedPercent;
  const percentLabel = `${ar(Number.isInteger(percent) ? percent : percent.toFixed(1))}٪`;
  const ajzaaLabel = ar(stats.ajzaa.toFixed(1));
  const stage = percent >= 100 ? STAGES[4] : STAGES[stats.quarter];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <BrandMark size={36} />
          </span>
          <div className="brand__text">
            <strong>قاوم بجد</strong>
            <span>الجنة تستاهل</span>
          </div>
        </div>
        <div className="header-side">
          <span className="signature">
            <span className="sig-name">هادي سليم</span>
            <span className="sig-ayah">يَا يَحْيَىٰ خُذِ الْكِتَابَ بِقُوَّةٍ</span>
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main className="shell">
        <section className="hero">
          <div className="hero__copy">
            <p className="eyebrow">١١٤ سورة · ٦٠٤ صفحة</p>
            <h1>اعرف إيه اللي متقن، وإيه اللي محتاج مراجعة</h1>
            <p className="tagline">قاوم بجد، الجنة تستاهل</p>
            <p className="hero__sub">
              صور صفحات المصحف، وتحت كل صفحة تقييم من ١ لـ١٠. الصفحة اللي تقييمها ١٠ تبقى مقفولة ومتقنة.
            </p>
          </div>
          <div className="ring" aria-label={`حفظت ${percent}٪ من القرآن، حوالي ${stats.ajzaa} جزء`}>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="ring__bg" cx="60" cy="60" r="52" />
              <circle
                className="ring__fg"
                cx="60"
                cy="60"
                r="52"
                strokeDasharray={`${(percent / 100) * ringLength} ${ringLength}`}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="ring__label">
              <strong>{percentLabel}</strong>
              <span>من القرآن</span>
            </div>
          </div>
        </section>

        <section className="quarter" aria-label="موقعك من القرآن">
          <div className="quarter__head">
            <strong className="quarter__stage">{stage}</strong>
            <span className="quarter__pct">{percentLabel}</span>
          </div>
          <p className="quarter__meta">
            {ar(stats.memorisedPages)} صفحة متقنة من {ar(stats.totalPages)} · حوالي {ajzaaLabel} جزء
          </p>
          <div className="quarter__bar" role="img" aria-label={`${percent}٪ من القرآن`}>
            <span className="quarter__fill" style={{ width: `${Math.min(100, percent)}%` }} />
            {QUARTERS.map((q) => (
              <span key={q.at} className={`quarter__tick${percent >= q.at ? ' is-done' : ''}`} style={{ insetInlineStart: `${q.at}%` }}>
                <i />
                <em>{q.label}</em>
              </span>
            ))}
          </div>
        </section>

        <section className="stats" aria-label="ملخص الحفظ">
          <div className="stat">
            <b>{ar(stats.lockedPages)}</b>
            <span>صفحة مقفولة</span>
          </div>
          <div className="stat">
            <b>{ar(stats.memorisedPages)}</b>
            <span>صفحة متقنة (٨+)</span>
          </div>
          <div className="stat">
            <b>{ar(stats.ratedPages)}</b>
            <span>صفحة مقيّمة</span>
          </div>
          <div className="stat">
            <b>{ar(stats.unratedPages)}</b>
            <span>صفحة لسه</span>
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
          <div className="controls__row">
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
          <InstallHint />
          </div>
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
            <SurahCard key={s.n} surah={s} />
          ))}
          {!visible.length ? (
            <p className="empty">مفيش سورة بالاسم ده. جرب رقم السورة أو اسمها بالعربي.</p>
          ) : null}
        </section>

        <details className="legend">
          <summary>نسخة احتياطية من التقييمات</summary>
          <div className="backup">
            <button
              type="button"
              className="btn"
              onClick={() => {
                const data = JSON.stringify(exportData(), null, 2);
                const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
                const a = document.createElement('a');
                a.href = url;
                a.download = `qawem-bgad-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
              }}
            >
              نزّل نسخة
            </button>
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
                    const applied = importData(data);
                    if (!applied) throw new Error('nothing imported');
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
            {Array.from({ length: MAX_RATING }, (_, k) => MAX_RATING - k).map((i) => (
              <li key={i}>
                <Stars value={i} readOnly size="xs" />
                <span>
                  {ar(i)} — {RATING_LABELS[i]}
                </span>
              </li>
            ))}
          </ul>
        </details>

        <footer className="foot">
          <p>
            صور المصحف: مصحف المدينة (٦٠٤ صفحة). تقييمك محفوظ على جهازك ده بس، وبيتنقل بين الأجهزة بالنسخة الاحتياطية.
          </p>
          <Foot />
        </footer>
      </main>
    </div>
  );
}
