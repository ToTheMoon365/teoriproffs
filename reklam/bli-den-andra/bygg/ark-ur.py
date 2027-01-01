# A sheet of chosen pictures out of a finished film: ark-ur.py <film.mp4> <sheet.jpg> <width of each> <columns> <picture | from-to-step> …
import sys, subprocess, numpy as np; from PIL import Image, ImageDraw
F, TO, w, c = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); h = w * 16 // 9; fs = []
for r in sys.argv[5:]: a = [int(x) for x in r.split('-')]; fs += [a[0]] if len(a) == 1 else list(range(a[0], a[1] + 1, a[2] if len(a) > 2 else 1))
want = sorted(set(fs)); p = subprocess.run(['ffmpeg', '-v', 'error', '-i', F, '-fps_mode', 'passthrough', '-vf', "select='" + '+'.join(f'eq(n\\,{n})' for n in want) + f"',scale={w}:{h}:flags=area", '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE).stdout
g = np.frombuffer(p, 'u1').reshape(-1, h, w, 3); o = Image.new('RGB', (c * (w + 4), ((len(fs) + c - 1) // c) * (h + 4)), 'white')
for k, f in enumerate(fs): i = Image.fromarray(g[want.index(f)]); ImageDraw.Draw(i).text((6, 4), str(f), fill=(200, 0, 60)); o.paste(i, (k % c * (w + 4), k // c * (h + 4)))
o.save(TO, quality=90)
