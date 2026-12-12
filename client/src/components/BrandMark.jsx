// The ق-and-mountain mark, drawn as vectors so it stays sharp at any size.
export default function BrandMark({ size = 34 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className="brand-mark">
      <path d="M8 34c6-1 9-4 9-9 0-4-3-7-7-7-3 0-5 2-5 5s2 5 5 5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22 38l7-13 7 13z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="39" cy="12" r="1.6" fill="currentColor" />
    </svg>
  );
}
