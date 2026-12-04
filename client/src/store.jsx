import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import baseSurahs from './data/surahs.json';

const PAGES_KEY = 'mutqan.pages.v1';
const NOTES_KEY = 'qawem.notes.v1';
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
  // Progress never leaves the device: it lives in this browser's local
  // storage, and the server is only a reader for page images.
  const [pages, setPages] = useState(() => readLocal(PAGES_KEY, {}));
  const [notes, setNotes] = useState(() => readLocal(NOTES_KEY, {}));
  const [ready, setReady] = useState(false);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const notesRef = useRef(notes);
  notesRef.current = notes;

  useEffect(() => {
    setReady(true);
  }, []);

  const reload = useCallback(async () => {
    setPages(readLocal(PAGES_KEY, {}));
  }, []);

  const setPageRating = useCallback((page, rating) => {
    const next = { ...pagesRef.current };
    if (rating > 0) next[page] = rating;
    else delete next[page];
    setPages(next);
    writeLocal(PAGES_KEY, next);
  }, []);

  const setPageNote = useCallback((page, note) => {
    const next = { ...notesRef.current };
    const empty = !note || (!(note.tags && note.tags.length) && !note.text);
    if (empty) delete next[page];
    else next[page] = note;
    setNotes(next);
    writeLocal(NOTES_KEY, next);
  }, []);

  const exportData = useCallback(() => ({
    app: 'mutqan',
    exportedAt: new Date().toISOString(),
    pages: Object.entries(pagesRef.current)
      .filter(([, rating]) => rating > 0)
      .map(([page, rating]) => ({ page: Number(page), rating })),
    notes: notesRef.current,
  }), []);

  const importData = useCallback((data) => {
    const next = { ...pagesRef.current };
    let applied = 0;
    for (const item of Array.isArray(data && data.pages) ? data.pages : []) {
      const page = Number(item && item.page);
      const rating = Number(item && item.rating);
      if (!(page >= 1 && page <= TOTAL_PAGES)) continue;
      if (!Number.isInteger(rating) || rating < 1 || rating > 10) continue;
      next[page] = rating;
      applied += 1;
    }
    // Backups from the surah-rating version carry a surah number instead.
    const byN = new Map(baseSurahs.map((s) => [s.n, s]));
    for (const item of Array.isArray(data && data.ratings) ? data.ratings : []) {
      const s = byN.get(Number(item && item.surah));
      const rating = Number(item && item.rating);
      if (!s || !Number.isInteger(rating) || rating < 1 || rating > 10) continue;
      for (let p = s.from; p <= s.to; p += 1) {
        next[p] = rating;
        applied += 1;
      }
    }
    setPages(next);
    writeLocal(PAGES_KEY, next);
    if (data && data.notes && typeof data.notes === 'object') {
      const merged = { ...notesRef.current, ...data.notes };
      setNotes(merged);
      writeLocal(NOTES_KEY, merged);
    }
    return applied;
  }, []);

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
    () => ({ surahs, pages, notes, stats, setPageRating, setPageNote, ready, reload, exportData, importData }),
    [surahs, pages, notes, stats, setPageRating, setPageNote, ready, reload, exportData, importData],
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
