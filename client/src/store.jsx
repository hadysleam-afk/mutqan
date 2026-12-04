import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import baseSurahs from './data/surahs.json';

const PAGES_KEY = 'mutqan.pages.v1';
const LAST_KEY = 'mutqan.last.v1';
export const TOTAL_PAGES = 604;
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
  const [pages, setPages] = useState(() => readLocal(PAGES_KEY, {}));
  const [online, setOnline] = useState(true);
  const [ready, setReady] = useState(false);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  const pushPage = useCallback(async (page, rating) => {
    try {
      const res = await fetch(`/api/pages/${page}`, {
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
      const res = await fetch('/api/pages', { cache: 'no-store' });
      if (!res.ok) throw new Error('offline');
      const data = await res.json();
      const server = {};
      for (const p of data.pages || []) if (p.rating) server[p.page] = p.rating;
      setPages(server);
      writeLocal(PAGES_KEY, server);
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/pages', { cache: 'no-store' });
        if (!res.ok) throw new Error('offline');
        const data = await res.json();
        if (!alive) return;
        const server = {};
        for (const p of data.pages || []) if (p.rating) server[p.page] = p.rating;
        const local = readLocal(PAGES_KEY, {});
        // The device keeps the newest choice; anything the server has and the
        // device does not is pulled down, anything the device has and the
        // server does not is pushed up.
        const merged = { ...server, ...local };
        setPages(merged);
        writeLocal(PAGES_KEY, merged);
        setOnline(true);
        for (const [key, value] of Object.entries(merged)) {
          if (server[key] !== value) pushPage(Number(key), value);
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
  }, [pushPage]);

  const setPageRating = useCallback(
    (page, rating) => {
      const next = { ...pagesRef.current };
      if (rating > 0) next[page] = rating;
      else delete next[page];
      setPages(next);
      writeLocal(PAGES_KEY, next);
      pushPage(page, rating > 0 ? rating : 0);
    },
    [pushPage],
  );

  // A surah carries the average of the pages that have a rating.
  const surahs = useMemo(
    () =>
      baseSurahs.map((s) => {
        let sum = 0;
        let rated = 0;
        for (let p = s.from; p <= s.to; p += 1) {
          const v = pages[p];
          if (v) {
            sum += v;
            rated += 1;
          }
        }
        return {
          ...s,
          rating: rated ? Math.round(sum / rated) : 0,
          ratedPages: rated,
          pageCount: s.to - s.from + 1,
        };
      }),
    [pages],
  );

  const stats = useMemo(() => {
    const byRating = {};
    for (let i = 1; i <= 10; i += 1) byRating[i] = 0;
    let rated = 0;
    let memorised = 0;
    let locked = 0;
    for (const value of Object.values(pages)) {
      if (!value) continue;
      byRating[value] = (byRating[value] || 0) + 1;
      rated += 1;
      if (value >= 8) memorised += 1;
      if (value === 10) locked += 1;
    }
    const percent = (memorised / TOTAL_PAGES) * 100;
    const bands = {
      mastered: surahs.filter((s) => s.rating >= 9).length,
      near: surahs.filter((s) => s.rating >= 7 && s.rating <= 8).length,
      half: surahs.filter((s) => s.rating >= 5 && s.rating <= 6).length,
      review: surahs.filter((s) => s.rating >= 1 && s.rating <= 4).length,
    };
    return {
      totalPages: TOTAL_PAGES,
      ratedPages: rated,
      memorisedPages: memorised,
      lockedPages: locked,
      unratedPages: TOTAL_PAGES - rated,
      byRating,
      bands,
      memorisedPercent: Math.round(percent * 10) / 10,
      ajzaa: Math.round((percent / 100) * 30 * 10) / 10,
      quarter: percent >= 75 ? 3 : percent >= 50 ? 2 : percent >= 25 ? 1 : 0,
    };
  }, [pages, surahs]);

  const value = useMemo(
    () => ({ surahs, pages, stats, setPageRating, online, ready, reload }),
    [surahs, pages, stats, setPageRating, online, ready, reload],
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
