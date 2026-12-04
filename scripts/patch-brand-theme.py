import json, re, pathlib

base = pathlib.Path('/home/sandbox/quran-app/client')

# --- App: mount the toggle above the routes ---
app = base / 'src/App.jsx'
s = app.read_text(encoding='utf-8')
if 'ThemeToggle' not in s:
    s = s.replace(
        "import SurahPage from './pages/SurahPage.jsx';",
        "import SurahPage from './pages/SurahPage.jsx';\nimport ThemeToggle from './components/ThemeToggle.jsx';",
    )
    s = s.replace(
        "  return (\n    <Routes>",
        "  return (\n    <>\n      <ThemeToggle />\n      <Routes>",
    )
    s = s.replace("    </Routes>\n  );", "      </Routes>\n    </>\n  );")
    app.write_text(s, encoding='utf-8')
print('App ok:', 'ThemeToggle' in app.read_text(encoding='utf-8'))

# --- Home: the real brand mark instead of the sparkle ---
home = base / 'src/pages/Home.jsx'
h = home.read_text(encoding='utf-8')
h = h.replace(
    """          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 2l2.2 5.6L20 9.8l-5.8 2.2L12 17.6 9.8 12 4 9.8l5.8-2.2z" />
            </svg>
          </span>""",
    """          <span className="brand__mark" aria-hidden="true">
            <img src="/brand-mark.png" alt="" width="38" height="38" />
          </span>""",
)
home.write_text(h, encoding='utf-8')
print('Home ok:', 'brand-mark.png' in h)

# --- brand mark styling: the PNG brings its own green tile ---
css = base / 'src/styles.css'
c = css.read_text(encoding='utf-8')
c = c.replace(
    """  display: grid;
  place-items: center;
  background: linear-gradient(140deg, var(--green-700), var(--green-900));
  box-shadow: var(--shadow-sm);
}

.brand__mark svg {
  width: 20px;
  height: 20px;
  fill: var(--gold-soft);
}""",
    """  display: grid;
  place-items: center;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.brand__mark img {
  width: 100%;
  height: 100%;
  display: block;
}""",
)
css.write_text(c, encoding='utf-8')
print('css mark ok:', '.brand__mark img' in c)

# --- index.html: icons + first-paint theme ---
idx = base / 'index.html'
i = idx.read_text(encoding='utf-8')
i = i.replace(
    '    <link rel="icon" href="/icon.svg" type="image/svg+xml" />\n    <link rel="apple-touch-icon" href="/icon.svg" />',
    '    <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />\n'
    '    <link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png" />\n'
    '    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
)
theme_boot = """    <script>
      (function () {
        try {
          var saved = localStorage.getItem('qawem.theme');
          var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
          document.documentElement.dataset.theme = dark ? 'dark' : 'light';
          var m = document.querySelector('meta[name="theme-color"]');
          if (m) m.setAttribute('content', dark ? '#0e1512' : '#0b3d2a');
        } catch (e) {}
      })();
    </script>
"""
if 'qawem.theme' not in i:
    i = i.replace('    <link rel="preload"', theme_boot + '    <link rel="preload"')
idx.write_text(i, encoding='utf-8')
print('index ok:', 'favicon-32.png' in i and 'qawem.theme' in i)

# --- manifest icons ---
man = base / 'public/manifest.webmanifest'
m = json.loads(man.read_text(encoding='utf-8'))
m['icons'] = [
    {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
    {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
    {"src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
]
man.write_text(json.dumps(m, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('manifest ok')
