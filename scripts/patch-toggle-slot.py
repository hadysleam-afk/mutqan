import pathlib

base = pathlib.Path('/home/sandbox/quran-app/client')

# ThemeToggle: chip placement for headers, float kept for anywhere else
tog = base / 'src/components/ThemeToggle.jsx'
s = tog.read_text(encoding='utf-8')
s = s.replace(
    "export default function ThemeToggle() {",
    "export default function ThemeToggle({ placement = 'chip' }) {",
)
s = s.replace(
    '      className="theme-toggle"',
    '      className={`theme-toggle theme-toggle--${placement}`}',
)
tog.write_text(s, encoding='utf-8')
print('toggle ok:', 'placement' in s)

# App: no floating button any more, each header places it
app = base / 'src/App.jsx'
a = app.read_text(encoding='utf-8')
a = a.replace("      <ThemeToggle />\n", "")
a = a.replace("import ThemeToggle from './components/ThemeToggle.jsx';\n", "")
app.write_text(a, encoding='utf-8')
print('app ok:', 'ThemeToggle' not in a)

# Home: the chip slot becomes the theme button
home = base / 'src/pages/Home.jsx'
h = home.read_text(encoding='utf-8')
h = h.replace(
    """        <span className="sync-dot" title="تقييماتك محفوظة على جهازك بس، مش على السيرفر">
          على جهازك
        </span>""",
    """        <ThemeToggle />""",
)
if 'ThemeToggle' in h and "import ThemeToggle" not in h:
    h = h.replace(
        "import Foot from '../components/Foot.jsx';",
        "import Foot from '../components/Foot.jsx';\nimport ThemeToggle from '../components/ThemeToggle.jsx';",
    )
home.write_text(h, encoding='utf-8')
print('home ok:', 'ThemeToggle' in h and 'sync-dot' not in h)

# SurahPage: same chip, next to the back link
sp = base / 'src/pages/SurahPage.jsx'
p = sp.read_text(encoding='utf-8')
p = p.replace(
    """        <Link to="/" className="back">
          <span aria-hidden="true">→</span> الرئيسية
        </Link>""",
    """        <div className="reader-head__left">
          <ThemeToggle />
          <Link to="/" className="back">
            <span aria-hidden="true">→</span> الرئيسية
          </Link>
        </div>""",
)
if "import ThemeToggle" not in p:
    p = p.replace(
        "import Foot from '../components/Foot.jsx';",
        "import Foot from '../components/Foot.jsx';\nimport ThemeToggle from '../components/ThemeToggle.jsx';",
    )
sp.write_text(p, encoding='utf-8')
print('surah ok:', 'reader-head__left' in p)

# CSS: chip look, matched to the pill it replaces
css = base / 'src/styles.css'
c = css.read_text(encoding='utf-8')
old_start = c.find('/* --- theme switch, one tap from anywhere --- */')
old_end = c.find('.theme-toggle svg {')
new = """/* --- theme switch: sits where the «على جهازك» chip used to --- */
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 30px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid rgba(18, 90, 61, 0.14);
  background: var(--green-100);
  color: var(--accent);
  font-size: 11px;
  font-family: inherit;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.theme-toggle--float {
  position: fixed;
  inset-block-start: calc(env(safe-area-inset-top, 0px) + 10px);
  inset-inline-start: 10px;
  z-index: 40;
  box-shadow: var(--shadow-sm);
}
.reader-head__left {
  display: flex;
  align-items: center;
  gap: 8px;
}
[data-theme='dark'] .theme-toggle {
  background: #1b2a23;
  border-color: rgba(158, 208, 180, 0.22);
  color: var(--accent);
}
"""
c = c[:old_start] + new + c[old_end:]
c = c.replace(
    """.theme-toggle svg {
  width: 20px;
  height: 20px;""",
    """.theme-toggle svg {
  width: 15px;
  height: 15px;""",
)
css.write_text(c, encoding='utf-8')
print('css ok:', '.reader-head__left' in c)
