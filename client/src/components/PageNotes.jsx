import { useMemo, useState } from 'react';
import baseSurahs from '../data/surahs.json';
import { ar } from '../lib/format.js';
import { NOTE_PRESETS, hasNote, pageAyahs } from '../lib/notes.js';

const nameOf = (n) => (baseSurahs.find((s) => s.n === n) || {}).ar || '';

export default function PageNotes({ note, segments, onChange }) {
  const [open, setOpen] = useState(false);
  const ayahs = useMemo(() => pageAyahs(segments), [segments]);
  const tags = (note && note.tags) || [];
  const withRange = NOTE_PRESETS.some((p) => p.range && tags.includes(p.id));
  const wantsText = tags.includes('other');
  const multiSurah = useMemo(() => new Set(ayahs.map((a) => a.s)).size > 1, [ayahs]);

  const label = (v) => (multiSurah ? `${nameOf(v.s)} ${ar(v.a)}` : `آية ${ar(v.a)}`);
  const value = (v) => `${v.s}:${v.a}`;

  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  const from = note && note.from ? note.from : first ? value(first) : '';
  const to = note && note.to ? note.to : last ? value(last) : '';

  const update = (patch) => onChange({ tags, from, to, text: '', ...(note || {}), ...patch });

  const toggle = (preset) => {
    const next = tags.includes(preset.id) ? tags.filter((t) => t !== preset.id) : [...tags, preset.id];
    update({ tags: next });
  };

  if (!open && !hasNote(note)) {
    return (
      <button type="button" className="notes__add" onClick={() => setOpen(true)}>
        + زوّد ملاحظة على الصفحة
      </button>
    );
  }

  return (
    <div className="notes">
      <div className="notes__chips">
        {NOTE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`notes__chip${tags.includes(preset.id) ? ' is-on' : ''}`}
            aria-pressed={tags.includes(preset.id)}
            onClick={() => toggle(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {withRange ? (
        <div className="notes__range">
          <label>
            <span>من</span>
            <select value={from} onChange={(event) => update({ from: event.target.value })}>
              {ayahs.map((v) => (
                <option key={value(v)} value={value(v)}>
                  {label(v)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>لـ</span>
            <select value={to} onChange={(event) => update({ to: event.target.value })}>
              {ayahs.map((v) => (
                <option key={value(v)} value={value(v)}>
                  {label(v)}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {wantsText ? (
        <input
          className="notes__text"
          type="text"
          value={(note && note.text) || ''}
          placeholder="اكتب اللي تحب تفتكره"
          onChange={(event) => update({ text: event.target.value })}
        />
      ) : null}

      {hasNote(note) ? (
        <button type="button" className="notes__clear" onClick={() => onChange({ tags: [], from, to, text: '' })}>
          امسح الملاحظة
        </button>
      ) : null}
    </div>
  );
}
