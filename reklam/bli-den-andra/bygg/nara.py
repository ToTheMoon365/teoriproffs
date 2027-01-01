# Close pictures of one place, picture after picture: nara.py <layers> <out.jpg> <size> <from:to:step:x:y> …
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from vagar import *; from klipp import *
D, TO, z = sys.argv[1], sys.argv[2], int(sys.argv[3]); rows = []
for q in sys.argv[4:]:
    a, b, s, x, y = [int(v) for v in q.split(':')]; row = []
    for f in range(a, b + 1, s): i = Image.fromarray(done(f, D, W_, H_) if False else done(f, D, 1080, 1920)); x0, y0 = min(max(0, x - z // 2), 1080 - z), min(max(0, y - z // 2), 1920 - z); c = i.crop((x0, y0, x0 + z, y0 + z)); ImageDraw.Draw(c).text((6, 4), str(f), fill=(200, 0, 60)); row.append(c)
    rows.append(row)
n = max(len(r) for r in rows); o = Image.new('RGB', (n * (z + 4), len(rows) * (z + 4)), 'white')
for j, r in enumerate(rows):
    for i, c in enumerate(r): o.paste(c, (i * (z + 4), j * (z + 4)))
o.save(TO, quality=92); print(o.size)
