import json
import math

import numpy as np
from dated import stations as S

H, L, G, P = json.load(open("data2"))
raw = np.array(G[5]).reshape(-1, 2, 3)


def chain(start, end, reverse=False):
    l = raw[start:end].copy()
    if reverse:
        l = l[::-1, ::-1]
    assert np.all(l[1:, 0] == l[:-1, 1])
    return np.vstack((l[0, 0], l[:, 1]))


def lines(ps):
    return np.stack((ps[:-1], ps[1:]), 1).round(1).flatten().tolist()


pip = raw[33:, ::-1]
old = {tuple(sorted((tuple(a), tuple(b)))) for a, b in pip}


def remove(g, old):
    return [
        v
        for a, b in np.array(g).reshape(-1, 2, 3)
        if tuple(sorted((tuple(a), tuple(b)))) not in old
        for v in [*a, *b]
    ]


G[1] = remove(G[1], old)
profiles = []


def make(ps, knots, drop=0):
    ds = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ps[:, :2], axis=0), axis=1))]
    ds /= ds[-1]
    t = np.unique(
        np.r_[ds, np.linspace(0, 1, math.ceil(ds[-1] * 120)), [a for a, b in knots]]
    )
    z = np.interp(t, *zip(*knots))
    pts = np.array([np.interp(t, ds, ps[:, 0]), np.interp(t, ds, ps[:, 1]), z]).T
    if drop:
        pts = np.vstack((ps[0], ps[0] - [0, 0, 15], pts))
    profiles.append(lines(pts))


a = chain(0, 11)
b = chain(11, 14, True)
c = chain(14, 21)
# Register Gavel's deeper section to the map trace using northing.
gs = np.array([S["gavelpot.downstreamgavel." + str(i)] for i in range(32, 46)])
d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(a[:, :2], axis=0), axis=1))]
k = (
    [(0, a[0, 2]), (0.05, a[0, 2] - 5), (0.28, a[0, 2] - 5)]
    + [(np.interp(y, a[:, 1], d) / d[-1], z) for x, y, z in gs]
    + [(0.93, b[0, 2] - 25), (1, b[0, 2] - 27)]
)
make(a, k)
base = b[0, 2]
make(b, [(0, base - 20), (0.04, base - 20), (0.36, base - 27), (1, base - 27)], True)
make(
    c,
    [
        (0, base - 27),
        (0.20, 186),
        (0.48, c[-1, 2] - 31),
        (0.62, 182),
        (0.81, 186),
        (0.90, 201),
        (0.97, 205),
        (1, c[-1, 2]),
    ],
)
n = chain(21, 28, True)
z = n[0, 2]
make(
    n,
    [
        (0, z),
        (0.065, z - 9),
        (0.38, z - 8),
        (0.52, z - 8),
        (0.63, z - 5),
        (0.77, z - 8),
        (0.80, z - 8),
        (1, n[-1, 2]),
    ],
)
i = chain(28, 33)
make(i, [(0, i[0, 2]), (0.025, i[0, 2] - 6), (1, i[-1, 2])])
w = np.vstack((pip[0, 0], pip[:, 1]))[::-1]
z = w[0, 2]
make(
    w,
    [
        (0, z),
        (0.09, z - 3),
        (0.32, z - 3),
        (0.44, z - 2),
        (0.72, z - 4),
        (0.9, z - 3),
        (1, w[-1, 2]),
    ],
)
G[5] = sum(profiles, [])
profiles.append(G[7])
# retain separate archival geometry for Gavel
g = np.array(
    [S["gavelpot.downstreamgavel." + str(i)] for i in ["sumppool", *range(1, 46)]]
)
profiles.append(lines(g))
G.append(profiles[-1])
G[2] = remove(
    G[2],
    {tuple(sorted((tuple(a), tuple(b)))) for a, b in np.array(G[8]).reshape(-1, 2, 3)},
)
for p in profiles:
    a = np.array(p).reshape(-1, 3)
    print(len(a), a[0], a[-1], min(a[:, 2]))
json.dump([H, L, G, P, profiles], open("data", "w"), separators=(",", ":"))
