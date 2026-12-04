p = '/home/sandbox/quran-app/client/src/styles.css'
s = open(p, encoding='utf-8').read()

block = """
/* translucent bars and pills need their own night values, not the cream ones */
[data-theme='dark'] .topbar {
  background: rgba(13, 20, 17, 0.88);
  border-bottom-color: var(--line);
}

[data-theme='dark'] .legend,
[data-theme='dark'] .back,
[data-theme='dark'] .ratebar {
  background: rgba(22, 31, 27, 0.9);
}

[data-theme='dark'] .notes__add,
[data-theme='dark'] .page__note-line {
  background: rgba(27, 42, 35, 0.75);
  border-color: rgba(158, 208, 180, 0.28);
}
"""

marker = "/* --- theme switch, one tap from anywhere --- */"
if "[data-theme='dark'] .topbar" not in s:
    s = s.replace(marker, block + '\n' + marker)
open(p, 'w', encoding='utf-8').write(s)
print('bars patched:', "[data-theme='dark'] .topbar" in s)
