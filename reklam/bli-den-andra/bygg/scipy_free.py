# The few things of SciPy that Blender's Python lacks: a soft line through places, and a softening
import numpy as np
def pchip(x, y, q):
    """A line through the places that never swings past them."""
    h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0] = 0; m[-1] = 0; q = np.clip(q, x[0], x[-1]); i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, len(x) - 2); t = (q - x[i]) / h[i]; return y[i] * (2 * t ** 3 - 3 * t ** 2 + 1) + m[i] * h[i] * (t ** 3 - 2 * t ** 2 + t) + y[i + 1] * (3 * t ** 2 - 2 * t ** 3) + m[i + 1] * h[i] * (t ** 3 - t ** 2)
def smooth(Y, s):
    k = int(s * 4); w = np.exp(-.5 * (np.arange(-k, k + 1) / s) ** 2); w /= w.sum(); Y2 = Y if Y.ndim > 1 else Y[:, None]; p = np.pad(Y2, ((k, k), (0, 0)), mode='edge'); o = np.stack([np.convolve(p[:, j], w, 'valid') for j in range(Y2.shape[1])], 1); return o if Y.ndim > 1 else o[:, 0]
