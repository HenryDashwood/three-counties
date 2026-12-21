import json
import math

from dated import legs

H, L, G, P, prof = json.load(open("depthdata"))
events = []
for row in open("events"):
    y, title, body, pt, src = row.strip().split("|")
    events.append([int(y), title, body, list(map(int, pt.split(","))), src])
years = {e[0]: [] for e in events}
route = {
    tuple(sorted([tuple(G[6][i : i + 3]), tuple(G[6][i + 3 : i + 6])]))
    for i in range(0, len(G[6]), 6)
}


def date(n, p, q):
    k = n.split(".")[0]
    if k == "gavelpot":
        return (
            1885
            if "resurvey" in n or "gvl1" in n
            else 1975
            if "upstream" in n
            else 1970
        )
    if k == "deathsheadhole":
        return (
            (
                1975
                if tuple(sorted([tuple(round(x, 1) for x in r) for r in (p, q)]))
                in route
                else 2011
            )
            if "3ljsump" in n
            else 1898
        )
    if k == "lostjohns":
        if "notts2" in n:
            return 2011
        if "lyle" in n or "cresta" in n or "tube" in n:
            return 1969
        if "lj0" in n or "mainstreamway" in n:
            return 1928
        return None
    if k == "nottsii":
        if "bruno" in n:
            return 2011
        return 1985 if "mainstreamway" in n or "paaschendale" in n else 2000
    if k == "ireby":
        if "southeastinlet" in n:
            return 2010
        if "ireby2" in n:
            return 1976
        if "akahole" in n or "northeast" in n:
            return None
        return 1949
    if k == "riftpot":
        return 2013 if "lowdouk" in n else 2010 if "templeofdoom" in n else 1984
    if k == "lancasterhole":
        return (
            1946
            if n.split(".")[1] in ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "gv"]
            else 1949
        )
    if k == "pippikinpot":
        return 1989 if "pooh" in n else 1970
    return dict(
        gypsumcavern=1967,
        shortdrop=1898,
        bullpotofthewitches=1919,
        rumblinghole=1932,
        nottspot=1946,
        cowpot=1948,
        uppermaindrain=1950,
        middlemaindrain=1950,
        tridentseries=1950,
        oxfordpot=1950,
        slitsinks=1952,
        countypot=1952,
        topsink=1952,
        poolsink=1956,
        epc71=1971,
        linkpot=1978,
        largepot=1982,
        sylvesterpot=1989,
        witchesii=1997,
        witchescave=1997,
        boundarypot=2012,
        lowdouk=2013,
        nnepot=2024,
    ).get(k)


lookup = {
    tuple(sorted([tuple(round(x, 1) for x in r) for r in (p, q)])): date(n, p, q)
    for n, p, q, d in legs
}
for g in G[:5]:
    for i in range(0, len(g), 6):
        a = g[i : i + 6]
        y = lookup.get(tuple(sorted([tuple(a[:3]), tuple(a[3:])])))
        if y:
            years[y].append(a)
for y, pr in zip([1989, 1989, 1997, 1985, 1976, 1989, 2013, 1989], prof):
    years[y].extend([pr[i : i + 6] for i in range(0, len(pr), 6)])
for e in events:
    y, title, body, pt, src = e
    group = years[y]
    group.sort(key=lambda a: math.dist(pt, a[:3]))
    e.append(sum(group, []))
    print(y, len(group))
json.dump([H, L, G, P, prof, events], open("data", "w"), separators=(",", ":"))
