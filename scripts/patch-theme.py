import re

p = '/home/sandbox/quran-app/client/src/styles.css'
s = open(p, encoding='utf-8').read()

s = s.replace(
    "  --line: rgba(11, 61, 42, 0.1);",
    "  --accent-strong: var(--green-900);\n  --accent: var(--green-700);\n  --line: rgba(11, 61, 42, 0.1);",
)
s = re.sub(r"color: var\(--green-(900|800)\);", "color: var(--accent-strong);", s)
s = re.sub(r"color: var\(--green-700\);", "color: var(--accent);", s)

dark = """
/* --- night reading --- */
[data-theme='dark'] {
  --paper: #0d1411;
  --paper-deep: #0a100d;
  --surface: #161f1b;
  --ink: #e9efe9;
  --muted: #a6b5ab;
  --green-100: #1b2a23;
  --accent-strong: #dcece1;
  --accent: #9ed0b4;
  --gold: #e3c264;
  --gold-soft: #f0dda4;
  --star: #e7c451;
  --line: rgba(233, 239, 233, 0.14);
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.5);
  --shadow-md: 0 1px 2px rgba(0, 0, 0, 0.45), 0 12px 28px -18px rgba(0, 0, 0, 0.9);
  color-scheme: dark;
}

[data-theme='dark'] body {
  background: var(--paper);
  color: var(--ink);
}

[data-theme='dark'] .hero {
  background: linear-gradient(140deg, #10402e, #07130e);
  box-shadow: 0 18px 40px -28px rgba(0, 0, 0, 0.9);
}

/* the mushaf pages stay on a light card: full contrast, nothing dimmed */
[data-theme='dark'] .page img,
[data-theme='dark'] .viewer__stage img {
  background: #fffdf8;
}

[data-theme='dark'] .notes__chip,
[data-theme='dark'] .notes__range select,
[data-theme='dark'] .notes__text {
  background: #101a16;
  color: var(--ink);
  border-color: rgba(233, 239, 233, 0.18);
}

[data-theme='dark'] .notes__chip.is-on {
  background: var(--green-700);
  color: #f4f9f5;
}

[data-theme='dark'] .foot__line,
[data-theme='dark'] .foot__ayah,
[data-theme='dark'] .foot__ref,
[data-theme='dark'] .foot__name {
  color: #93a89b;
}

[data-theme='dark'] .foot__sep {
  color: #4c5c53;
}

/* --- theme switch, one tap from anywhere --- */
.theme-toggle {
  position: fixed;
  inset-block-start: calc(env(safe-area-inset-top, 0px) + 10px);
  inset-inline-start: 10px;
  z-index: 40;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  padding: 0;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--accent-strong);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  opacity: 0.92;
}
.theme-toggle svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
}
"""

if 'data-theme' not in s:
    s = s + dark
open(p, 'w', encoding='utf-8').write(s)
print('css patched:', 'data-theme' in s, '| accent tokens:', s.count('--accent-strong'))
