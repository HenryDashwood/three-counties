import collections
import json
import math

from dated import dates, legs

H, L, G, P, pr, events = json.load(open("histdata"))
E = {e[0]: e for e in events}


def add(y, t, b, pt, src):
    E[y] = [y, t, b, pt, src, []]


add(
    1927,
    "A compass survey",
    "Foley, Kennedy and their companion surveyed the known part of Lost Johns’ at Easter. The entrance passage is highlighted as a reference.",
    [73, -352, 353],
    "yrc",
)
add(
    1929,
    "Surveying the Master Cave",
    "Kennedy, Scott and Hicks surveyed past Groundsheet Junction and about 300 yards along the Master Cave. The highlighted limit follows approximately 274 m of the modern downstream survey.",
    [-54, -331, 220],
    "yrc",
)
add(
    1934,
    "Pippikin on paper",
    "Simpson’s sheet shows Pippikin and Nippikin. The marked 170 ft depth gives an approximate limit for the entrance series, decades before the major extensions.",
    [-179, 1098, 320],
    "2228",
)
add(
    1959,
    "Lost Johns’ on plan",
    "The 1959 plan shows the shaft complex and a long streamway. The timeline adds passages beyond the 1929 survey here.",
    [73, -352, 353],
    "1353",
)
add(
    1969,
    "Lyle Cavern and Ireby II",
    "Explorers found Lyle Cavern in Lost Johns’. A separate Northern Cave Club sheet already shows Ireby II, seven years before the Notts connection.",
    [176, -1422, 273],
    "1127",
)
add(
    1986,
    "Notts II on paper",
    "The 1985–86 plan records the first extensions beyond the flooded passage. Committee Pot would provide dry access in 2000.",
    [-77, -1101, 250],
    "1722",
)
add(
    1992,
    "Wretched Rabbit",
    "A separate entrance survey records Wretched Rabbit on the side of Ease Gill. This is a map date, not a claim of first discovery.",
    [633, 1677, 319],
    "619",
)


def edge(p, q):
    return tuple(sorted(tuple(round(x, 1) for x in r) for r in (p, q)))


names = {edge(p, q): n for n, p, q, d in legs}


def yr(y, n, p, q):
    k = n.split(".")[0]
    if k == "bullpotofthewitches":
        return 1919 if n.endswith(("bw01", "bw02")) else None
    if k == "pippikinpot" and n.endswith(".pip") and min(p[2], q[2]) >= 268:
        return 1934
    if k == "lancasterhole":
        if n.endswith(".l1"):
            return 1946
        if n.endswith((".l2", ".col", ".gv")):
            return 1948
        if n.endswith((".l3", ".l4", ".l5")):
            return 1949
        if n.endswith(".mtgs"):
            return 1970
        return 1967
    if k == "nottspot" and any(
        a in n for a in ["centre", "left", "adamson", "acrobat", "btroute"]
    ):
        return 1967
    if k == "lostjohns" and y == 1928:
        if n.endswith("lj01"):
            return 1927
        if n.endswith(("lj02", "lj03", "lj04")):
            return 1928
        if (
            n.endswith(("lj05", "lj06"))
            or n.endswith("lj07")
            and max(p[1], q[1]) < -125
        ):
            return 1929
        return 1959
    if k == "ireby" and "ireby2" in n:
        return 1969
    if k == "nottsii" and y == 1985:
        return 1986
    if (
        k == "nottsii"
        and y == 2000
        and not any(a in n for a in ["committee", "countlazlo", "inlet7"])
    ):
        return 2011
    if (
        k == "largepot"
        and y == 1982
        and not n.endswith(
            (
                ".large1",
                ".large2",
                ".large3",
                ".large4",
                ".large5",
                ".large6",
                ".large7",
                ".large8",
                ".large9",
            )
        )
    ):
        return 2010
    if k == "topsink" and y == 1952 and not n.split(".")[1].startswith("t01"):
        return 1956
    return y


groups = collections.defaultdict(list)
for e in events:
    y = e[0]
    g = e[5]
    for i in range(0, len(g), 6):
        a = g[i : i + 6]
        p, q = a[:3], a[3:]
        k = yr(y, names.get(edge(p, q), ""), p, q)
        if k:
            groups[k].append(a)
for a in [G[0][i : i + 6] for i in range(0, len(G[0]), 6)]:
    if names.get(edge(a[:3], a[3:]), "").startswith("wretchedrabbit.wra"):
        groups[1992].append(a)
for y, e in E.items():
    e[5] = [
        v for a in sorted(groups[y], key=lambda a: math.dist(a[:3], e[3])) for v in a
    ]
E[1919][2] = (
    "The surviving redraw shows the main cavern and Burnett’s passage. Only the corresponding survey groups are shown here."
)
E[1928][2] = (
    "The Yorkshire Ramblers completed the descent after several seasons of surveying. The Centipede and Dome routes are highlighted."
)
E[1928][4] = "yrc"
E[2024][4] = "nne"
E[1946][2] = (
    "Lancaster Hole opened up Casterton Fell. Cavers also explored Notts Pot. Its surviving sheet mixes 1946 and 1967 work, so several routes appear later."
)
E[1949][2] = (
    "Ireby Fell Cavern was explored. In Lancaster Hole, a surviving plan shows the far passage between Snail Cavern and Stop Pot."
)
E[1956][2] = (
    "Pool Sink joined Ease Gill Caverns. The upper caverns sheet shows how far the passages below Top Sink had grown."
)
E[1967][2] = (
    "The Cave Research Group published its Ease Gill survey. The Notts Pot plan also credits new measurements on several routes this year."
)
E[2011][2] = (
    "On 6 November, the dig from Notts II reached Lyle Cavern in Lost Johns’. The three counties were connected. Gold also includes earlier branches grouped here."
)
events = sorted(E.values())

records = []
count = 0
total = 0
for y in sorted(set(dates) - {0}):
    rows = [(n, p, q) for yy, (n, p, q, d) in zip(dates, legs) if yy == y and not d]
    if not rows:
        continue
    n = collections.Counter(n.split(".")[0] for n, p, q in rows).most_common(1)[0][0]
    pt = next(p for k, p, q in rows if k.split(".")[0] == n)
    g = [round(v, 1) for _, p, q in rows for v in p + q]
    count += len(rows)
    km = sum(math.dist(p, q) for _, p, q in rows) / 1000
    total += km
    records.append(
        [
            y,
            f"{len(rows):,} dated legs",
            f"{km:.2f} km recorded for this year. Through {y}, the files contain {count:,} dated legs totalling {total:.1f} km. Includes resurveys.",
            list(map(round, pt)),
            "bca",
            g,
        ]
    )
json.dump([H, L, G, P, pr, events, records], open("data", "w"), separators=(",", ":"))
