# The short film for TikTok, Instagram and Facebook: 1184 pictures, 19.7 seconds. It is the long film, driven faster between its places.
# 112.5 beats a minute as before: a beat is 32 pictures, a bar 128. Every world gets two beats.
import numpy as np
END = 1184; LIT, LANDS, SHRINK, PHONE, LOGO = 256, 384, 806, 832, 960
# from here to there the film goes as evenly as this: (first picture here, last here, first picture of the long film, how many of its pictures for each one here)
WORLDS = [(416, 464, 714, 1), (480, 528, 952, 2), (544, 592, 1214, 1), (608, 656, 1482, 2), (672, 720, 1722, 2), (736, 784, 1990, 2)]
PAGES = [(848, 'lektion', 1), (872, 'koll', 1), (896, 'sim', 1), (920, 'hem', 1)]; RIGHT, TAP = 882, 944
OFF = 1728                                     # the logo: the picture f here is the picture f + OFF of the long film
def _speeds():
    """How many pictures of the long film go into each picture here, from the first car to where the phone begins."""
    v = np.ones(SHRINK); g = np.interp(np.arange(LIT, LANDS + 1), [256, 290, 316, 330, 350, 384], [256, 290, 380, 402, 440, 512]); k = np.hanning(13); k /= k.sum(); d = np.diff(g); d = np.convolve(np.pad(d, 6, 'edge'), k, 'valid'); v[LIT:LANDS] = d * (512 - 256) / d.sum()
    at, now, last = 398, 512 + 14 * 1.15, 1.15; v[LANDS:at] = 1.15
    for a, b, o, s in WORLDS + [(796, SHRINK, 2336, 6.8)]:
        n = a - at; w = (np.arange(n) + .5) / n; base = last * (1 - w) + s * w; hump = np.sin(np.pi * w) ** 2; v[at:a] = base + hump * (o - now - base.sum()) / hump.sum(); v[a:b] = s; now = o + s * (b - a); at, last = b, s
    return v
SPEED = _speeds(); EDGE = np.concatenate([[0.], np.cumsum(SPEED)]); CUT = np.round(EDGE + 1e-6).astype(int)
def of(f):
    """The pictures of the long film that the picture f here is the middle of."""
    a, b = int(CUT[f]), int(CUT[f + 1]); return list(range(a, max(b, a + 1)))
if __name__ == '__main__':
    print('ends at', EDGE[-1]); [print(f, of(f)[0], of(f)[-1], len(of(f))) for f in list(range(284, 420, 4)) + list(range(460, 484, 2)) + list(range(716, 806))]
