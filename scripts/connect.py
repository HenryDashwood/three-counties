import collections
import heapq
import json
import math

from dated import legs, stations

H, L, G, P = json.load(open("olddata"))
parent = {}


def find(p):
    parent.setdefault(p, p)
    if parent[p] != p:
        parent[p] = find(parent[p])
    return parent[p]


adj = collections.defaultdict(list)


def connect(p, q, j):
    a, b = find(p), find(q)
    if a != b:
        parent[a] = b
    for u, v in [(p, q), (q, p)]:
        adj[u].append((v, j))


def line(j, p, q):
    G[j].extend([round(v, 1) for v in p + q])


count = 0
extra = {}
for k, p, q, d in sorted(legs, key=lambda l: (l[3], math.dist(l[1], l[2]))):
    k = k.split(".")[0]
    if d:
        if find(p) == find(q):
            continue
        j = (
            3
            if k in ["ireby", "largepot", "riftpot", "lowdouk", "nnepot"]
            else 2
            if k
            in [
                "nottspot",
                "nottsii",
                "lostjohns",
                "gavelpot",
                "shortdrop",
                "bigmeanie",
                "deathsheadhole",
            ]
            else 1
            if k
            in [
                "pippikinpot",
                "pipsink",
                "byegeorge",
                "linkpot",
                "witchesii",
                "witchescave",
                "mistral",
                "peterson",
            ]
            else 0
            if p[1] > 1000
            else 4
        )
        extra[frozenset((p, q))] = j
    connect(p, q, 0)

G.extend([[], [], []])
S = stations


def trace(p, pixels, q):
    xy = (
        [p[:2]] + [((52 - v) / 0.189, (221.5 - u) / 0.189) for u, v in pixels] + [q[:2]]
    )
    ds = [0]
    for a, b in zip(xy, xy[1:]):
        ds.append(ds[-1] + math.dist(a, b))
    points = (
        [p]
        + [
            (x, y, p[2] + (q[2] - p[2]) * d / ds[-1])
            for (x, y), d in zip(xy[1:-1], ds[1:-1])
        ]
        + [q]
    )
    print("trace", round(ds[-1]), p, q)
    for a, b in zip(points, points[1:]):
        connect(a, b, 5)
        line(5, a, b)


junction = (-566.0, 790.0, 211.0)
trace(
    S["deathsheadhole.deathshead_3ljsump.51"],
    [
        (185, 143),
        (177, 149),
        (159, 151),
        (150, 158),
        (140, 160),
        (133, 155),
        (125, 157),
        (115, 163),
        (105, 158),
        (97, 159),
        (89, 152),
        (84, 148),
        (87, 143),
    ],
    S["pippikinpot.poohsrevenge.1"],
)
# fork on mapped line
fork = ((52 - 152) / 0.189, (221.5 - 89) / 0.189)
node = min(adj, key=lambda v: math.dist(v[:2], fork))
trace(node, [(83, 153), (77, 156)], junction)
trace(junction, [(71, 171), (68, 186), (68, 197)], S["witchesii.alcovesump.4"])
trace(
    S["nottsii.paaschendale.inlet1.23"],
    [(436, 66), (440, 63), (441, 59), (446, 58), (445, 53), (448, 49)],
    S["nottspot.lowerstreamway.32"],
)
trace(
    S["nottspot.lowerstreamway.35"],
    [(456, 41), (464, 34), (474, 25), (483, 19)],
    S["ireby.ireby2.canal.1"],
)
p0 = S["topsink.t01c.001"]
end = S["largepot.entrance"]
queue = [(0, p0)]
dist = {p0: 0}
prev = {}
while queue:
    d, p = heapq.heappop(queue)
    if d > dist[p]:
        continue
    for q, j in adj[p]:
        val = d + math.dist(p, q)
        if val < dist.get(q, 1e10):
            dist[q] = val
            prev[q] = (p, j)
            heapq.heappush(queue, (val, q))
print(dist[end])
q = end
pip = {v for k, v in S.items() if "pipsump1." in k}
while q != p0:
    p, j = prev[q]
    if frozenset((p, q)) in extra:
        line(extra[frozenset((p, q))], p, q)
        count += 1
    if j != 5:
        line(5 if p in pip and q in pip else 6, p, q)
    q = p
print("lengths", list(map(len, G)))

alcove = [
    v
    for k, v in S.items()
    if k.startswith("witchesii.alcovesump.")
    and k.split(".")[-1] not in ["0", "1", "2", "4", "5", "6", "7"]
]
for k, p, q, d in legs:
    if p in alcove and q in alcove:
        line(7, p, q)
print(len(G[7]) / 6)
for i, j in [(4, 0), (0, 1), (1, 2), (2, 3)]:
    line(6, S["witchesii.alcovesump." + str(i)], S["witchesii.alcovesump." + str(j)])
json.dump([H, L, G, P], open("data", "w"), separators=(",", ":"))
