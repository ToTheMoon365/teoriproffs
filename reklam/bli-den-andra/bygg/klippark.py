# A sheet of finished pictures: klippark.py <layers> <out.jpg> <width of each> <columns> <frame> …
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from klipp import *; from concurrent.futures import ThreadPoolExecutor
D, TO, w, c = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); fs = []
for q in sys.argv[5:]:
    if '-' in q: a, b, s = [int(x) for x in q.split('-')]; fs += list(range(a, b, s))
    else: fs.append(int(q))
h = w * 16 // 9; n = (len(fs) + c - 1) // c; o = Image.new('RGB', (c * (w + 4), n * (h + 4)), 'white')
for k, f in enumerate(fs): i = Image.fromarray(done(f, D, w, h)); ImageDraw.Draw(i).text((6, 4), str(f), fill=(10, 30, 60)); o.paste(i, (k % c * (w + 4), k // c * (h + 4)))
o.save(TO, quality=90); print(o.size, len(fs))
