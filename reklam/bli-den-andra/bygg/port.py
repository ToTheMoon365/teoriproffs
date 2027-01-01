# The door of Övning: the questions stand as gates across the road. The right answer turns green, and the gate opens.
from verktyg import *
from bok import pop
CW, CH = 8.6, 8.6 * 2260 / 1640; KX = (1.9, 6.0, 10.1); ANSWER, RISE = 80, 26
def gate(g, f0, FR):
    fl = FR.astype(float); edge = mat('cardedge', '#ffffff', .5, coat=.15); k = CW / 1640; z0 = .58; TEX = FILM + 'tex/'
    for n, x in enumerate(KX):
        side = 1; f = f0 + RISE + n * 7; h = empty(f'hinge{n}', (x, side * CW / 2, z0), parent=g); t = np.maximum((fl - (f0 + (100, 96, 92)[n])) / 60, 0); swing = spring(t, 1.05, .46); bake(h, 'rotation_euler', FR, np.stack([0 * t, 0 * t, side * math.radians(104) * swing], 1))
        # it lies on the road with its face up, and gets up
        up = empty(f'up{n}', (0, -side * CW / 2, 0), parent=h); q = spring((fl - f) / 60, 1.5, .50); bake(up, 'rotation_euler', FR, np.stack([0 * q, math.radians(90) * (1 - q), 0 * q], 1)); s = np.maximum(.0001, ease((fl - f + 6) / 12.)); bake(up, 'scale', FR, np.stack([s] * 3, 1)); b = empty(f'card{n}', (0, 0, 0), (0, 0, -90), up)
        plate(CW, CH, .24, .62, mat(f'kort{n}', '#ffffff', .5, image=TEX + f'kort{n + 1}.png', coat=.15), at=(0, -.0, CH / 2), parent=b, bev=.03, uv=True, name='card'); plate(CW, CH, .30, .62, mat(('mintb', 'navyb', 'mintb')[n], ('#18b581', '#26405f', '#18b581')[n], .45, coat=.3), at=(0, .16, CH / 2), parent=b, bev=.09, name='back')
        if n: continue
        aw, ah = 1440 * k, 280 * k
        for j in range(3):
            zc = CH - (1250 + j * 332 + 140) * k; a = empty(f'answer{j}', (0, -.10, zc), parent=b); pop(a, FR, f0 + 44 + j * 6, 1., 2.6, .5); plate(aw, ah, .09, 84 * k, mat(f'svar{j}', '#ffffff', .5, image=TEX + f'svar{j + 1}.png'), at=(0, -.05, 0), parent=a, bev=.02, uv=True, name='answer')
            if j == 2:
                r = plate(aw, ah, .09, 84 * k, mat('ratt', '#ffffff', .4, image=TEX + 'ratt.png', coat=.2), at=(0, .05, 0), turn=(180, 0, 0), parent=a, bev=.02, uv=True, name='right'); q = spring((fl - (f0 + ANSWER)) / 60, 2.2, .46); bake(a, 'rotation_euler', FR, np.stack([-math.pi * q, 0 * q, 0 * q], 1)); out = np.sin(np.pi * np.clip((fl - f0 - ANSWER + 2) / 26., 0, 1)); bake(a, 'location', FR, np.stack([0 * out, -.10 - 1.1 * out, 0 * out + zc], 1)); big = 1 + .13 * ease((fl - f0 - ANSWER) / 14.); b0 = np.maximum(.0001, spring((fl - f0 - 50) / 60., 2.6, .5)); bake(a, 'scale', FR, np.stack([b0 * big] * 3, 1))
