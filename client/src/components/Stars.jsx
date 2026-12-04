import { useState } from 'react';
import { MAX_RATING, RATING_LABELS } from '../lib/format.js';

const STAR_PATH =
  'M12 2.6l2.95 5.98 6.6.96-4.78 4.66 1.13 6.57L12 17.68 6.1 20.77l1.13-6.57L2.45 9.54l6.6-.96z';

export default function Stars({ value = 0, onChange, size = 'md', readOnly = false }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div
      className={`stars stars--${size}`}
      onMouseLeave={() => setHover(0)}
      role={readOnly ? 'img' : 'group'}
      aria-label={readOnly ? `التقييم ${value} من ${MAX_RATING}` : `تقييم الحفظ من ١ لـ${MAX_RATING}`}
    >
      {Array.from({ length: MAX_RATING }, (_, k) => k + 1).map((i) => (
        <button
          key={i}
          type="button"
          className={`star${i <= shown ? ' is-on' : ''}`}
          tabIndex={readOnly ? -1 : 0}
          disabled={readOnly}
          aria-pressed={value === i}
          aria-label={`${i} من ${MAX_RATING} — ${RATING_LABELS[i]}`}
          title={RATING_LABELS[i]}
          onMouseEnter={() => !readOnly && setHover(i)}
          onFocus={() => !readOnly && setHover(i)}
          onClick={(event) => {
            event.stopPropagation();
            event.preventDefault();
            if (readOnly) return;
            onChange(value === i ? 0 : i);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d={STAR_PATH} />
          </svg>
        </button>
      ))}
    </div>
  );
}
