# The last look at the finished film: slutkoll.py <film.mp4> <sheet.jpg>. It looks for pictures that jump or are empty, and makes a sheet of the whole film.
import sys, subprocess, json, numpy as np; from PIL import Image, ImageDraw
F, TO = sys.argv[1], sys.argv[2]; W, H, B = 270, 480, 30
i = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size,bit_rate:stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_frames,sample_rate,channels,color_space,color_transfer,color_primaries', '-of', 'json', F], capture_output=True, text=True).stdout)
for s in i['streams']: print({k: v for k, v in s.items() if k not in ('disposition', 'tags')})
print('duration', i['format']['duration'], 's,', round(int(i['format']['size']) / 1e6, 1), 'MB,', round(int(i['format']['bit_rate']) / 1e6, 1), 'Mbit/s')
a = subprocess.Popen(['ffmpeg', '-v', 'info', '-hide_banner', '-nostats', '-i', F, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-'], stderr=subprocess.PIPE, text=True)
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', F, '-vf', f'scale={W}:{H}:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE); q = []; n = 0; rows = []; tiles = []; same = 0
s_ = lambda x: x.reshape(H // B, B, W // B, B).mean((1, 3)); fps = eval(next(s['r_frame_rate'] for s in i['streams'] if 'width' in s)); every = int(round(fps * 1.25))
while True:
    d = p.stdout.read(W * H * 3)
    if len(d) < W * H * 3: break
    f = np.frombuffer(d, 'u1').reshape(H, W, 3).astype('f4')
    if n % every == 0: tiles.append((n, f.astype('u1')))
    q.append(f); n += 1
    if len(q) == 3:
        e, m = s_(np.abs(q[1] - (q[0] + q[2]) / 2).mean(-1)), s_(np.abs(q[2] - q[0]).mean(-1) / 2); k = e / (1.2 + m); j = np.unravel_index(k.argmax(), k.shape); rows.append((float(k.max()), n - 2, int(j[1] * B + B / 2) * 4, int(j[0] * B + B / 2) * 4, float(e[j]), float(m[j]), float(np.median(k)))); same += float(np.abs(q[1] - q[0]).max()) < 2; q.pop(0)
t = np.array([r[0] for r in rows]); w = np.array([r[6] for r in rows]); print(n, 'pictures read; the same as the one before:', same); print('jumps: middle %.2f, 99 %% %.2f; over the whole picture at most %.2f in picture %d' % (np.median(t), np.quantile(t, .99), w.max(), rows[int(w.argmax())][1]))
for r in sorted(rows, reverse=True)[:16]: print('  picture %d at x %d y %d: %.2f (mark %.1f, movement %.1f)' % r[1:4] .__add__((r[0], r[4], r[5])) if False else '  picture %d at x %d y %d: %.2f (mark %.1f, movement %.1f)' % (r[1], r[2], r[3], r[0], r[4], r[5]))
c = 10; o = Image.new('RGB', (c * (W + 4), ((len(tiles) + c - 1) // c) * (H + 4)), 'white')
for k, (f, x) in enumerate(tiles): g = Image.fromarray(x); ImageDraw.Draw(g).text((5, 3), f'{f / fps:.1f} s', fill=(10, 30, 60)); o.paste(g, (k % c * (W + 4), k // c * (H + 4)))
o.save(TO, quality=90); err = a.communicate()[1]; print('sound:', ' '.join(x.strip() for x in err.splitlines()[-14:] if any(y in x for y in ('I:', 'LRA:', 'Peak:'))))
