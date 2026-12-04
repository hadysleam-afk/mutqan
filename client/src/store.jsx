import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import baseSurahs from './data/surahs.json';

const RATINGS_KEY = 'mutqan.ratings.v1';
const LAST_KEY = 'mutqan.last.v1';
const StoreCtx = createContext(null);

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: app still works in memory */
  }
}

export function StoreProvider({ children }) {
  const [ratings, setRatings] = useState(() => readLocal(RATINGS_KEY, {}));
  const [online, setOnline] = useState(true);
  const [ready, setReady] = useState(false);
  const ratingsRef = useRef(ratings);
  ratingsRef.current = ratings;

  const pushRating = useCallback(async (surah, rating) => {
    try {
      const res = await fetch(`/api/ratings/${surah}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rating }),
      });
      setOnline(res.ok);
    } catch {
      setOnline(false);
    }
  }, []);

  const reload = useCallback(async () => {
    try {
      const res = await fetch('/api/surahs', { cache: 'no-store' });
      if (!res.ok) throw new Error('offline');
      const data = await res.json();
      const server = {};
      for (const s of data.surahs || []) if (s.rating) server[s.n] = s.rating;
      setRatings(server);
      writeLocal(RATINGS_KEY, server);
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/surahs', { cache: 'no-store' });
        if (!res.ok) throw new Error('offline');
        const data = await res.json();
        if (!alive) return;
        const server = {};
        for (const s of data.surahs || []) if (s.rating) server[s.n] = s.rating;
        const local = readLocal(RATINGS_KEY, {});
        // The device keeps the newest choice; anything the server has and the
        // device does not is pulled down, anything the device has and the
        // server does not is pushed up.
        const merged = { ...server, ...local };
        setRatings(merged);
        writeLocal(RATINGS_KEY, merged);
        setOnline(true);
        for (const [key, value] of Object.entries(merged)) {
          if (server[key] !== value) pushRating(Number(key), value);
        }
      } catch {
        if (alive) setOnline(false);
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [pushRating]);

  const setRating = useCallback(
    (surah, rating) => {
      const next = { ...ratingsRef.current };
      if (rating > 0) next[surah] = rating;
      else delete next[surah];
      setRatings(next);
      writeLocal(RATINGS_KEY, next);
      pushRating(surah, rating > 0 ? rating : 0);
    },
    [pushRating],
  );

  const surahs = useMemo(
    () => baseSurahs.map((s) => ({ ...s, rating: ratings[s.n] || 0 })),
    [ratings],
  );

  const stats = useMemo(() => {
    const byRating = {};
    for (let i = 1; i <= 10; i += 1) byRating[i] = 0;
    for (const s of surahs) if (s.rating) byRating[s.rating] = (byRating[s.rating] || 0) + 1;
    const rated = surahs.filter((s) => s.rating > 0).length;

    // Memorised share of the whole mushaf, weighted by pages: a surah rated
    // 8 or more counts as memorised and carries all of its pages. Neighbouring
    // surahs share their boundary page, so pages are counted once each.
    const pageSpan = (s) => {
      const out = [];
      for (let p = s.from; p <= s.to; p += 1) out.push(p);
      return out;
    };
    const allPages = new Set();
    for (const s of surahs) for (const p of pageSpan(s)) allPages.add(p);
    const memorisedPageSet = new Set();
    for (const s of surahs) {
      if (s.rating >= 8) for (const p of pageSpan(s)) memorisedPageSet.add(p);
    }
    const totalPages = allPages.size;
    const memorisedPages = memorisedPageSet.size;
    const memorisedPercent = (memorisedPages / totalPages) * 100;
    return {
      total: surahs.length,
      rated,
      unrated: surahs.length - rated,
      byRating,
      percent: Math.round(((byRating[9] + byRating[10]) / surahs.length) * 100),
      bands: {
        mastered: byRating[9] + byRating[10],
        near: byRating[7] + byRating[8],
        half: byRating[5] + byRating[6],
        review: byRating[1] + byRating[2] + byRating[3] + byRating[4],
      },
      totalPages,
      memorisedPages,
      memorisedPercent: Math.round(memorisedPercent),
      ajzaa: Math.round((memorisedPercent / 100) * 30 * 10) / 10,
    };
  }, [surahs]);

  const value = useMemo(
    () => ({ surahs, stats, setRating, online, ready, reload }),
    [surahs, stats, setRating, online, ready, reload],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore outside provider');
  return ctx;
}

export const lastSurah = {
  get() {
    return readLocal(LAST_KEY, 0) || 0;
  },
  set(n) {
    writeLocal(LAST_KEY, n);
  },
};
