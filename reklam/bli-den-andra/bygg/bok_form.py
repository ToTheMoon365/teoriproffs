import numpy as np
def rise(u): u = min(1., abs(u)); return .42 + .72 * (1 - np.exp(-7.5 * u)) * (1 - .45 * u)
