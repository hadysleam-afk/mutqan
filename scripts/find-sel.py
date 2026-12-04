import re

p = '/home/sandbox/quran-app/client/src/styles.css'
lines = open(p, encoding='utf-8').read().split('\n')
targets = [100, 625, 696, 851, 1340, 1411]
for t in targets:
    sel = None
    for i in range(t - 1, 0, -1):
        s = lines[i].strip()
        if s.endswith('{') and not s.startswith('@') and not s.startswith('color') and ':' not in s:
            sel = s[:-1].strip()
            break
    print(t, '->', sel)
