import json

from dated import ent, legs, stations
import numpy as np
from PIL import Image
from geo import grid_to_wgs84, ways

X, Y = np.meshgrid(np.arange(-3200, 3201, 25), np.arange(-3200, 3201, 25))
lon, lat = grid_to_wgs84.transform(367000 + X, 479000 + Y)
dem = np.array(Image.open("dem.tif"))
u = (lon + 3) * 2400
v = (55 - lat) * 3600


def interp(d, u, v):
    x = u.astype(int)
    y = v.astype(int)
    a = u - x
    b = v - y
    return (1 - a) * ((1 - b) * d[y, x] + b * d[y + 1, x]) + a * (
        (1 - b) * d[y, x + 1] + b * d[y + 1, x + 1]
    )


h = interp(dem, u, v)
lines = [[], [], [], []]
for a, b in ways:
    types = []
    if "waterway" in a and a["waterway"] in ["river", "stream", "canal"]:
        types.append(0)
    if a.get("admin_level") in ["5", "6"]:
        types.append(1)
    if "highway" in a:
        types.append(
            3 if a["highway"] in ["footway", "path", "bridleway", "track"] else 2
        )
    for i in types:
        for p, q in zip(b, b[1:]):
            if max(map(abs, p + q)) > 3200:
                continue
            lines[i] += p + q
names = "lancasterhole:Lancaster Hole,topsink:Top Sink,countypot:County Pot,pippikinpot:Pippikin Pot,lostjohns:Lost Johns’ Cave,nottsii:Notts II,nottspot:Notts Pot,ireby:Ireby Fell Cavern,largepot:Large Pot,riftpot:Rift Pot,leckbeckhead:Leck Beck Head,linkpot:Link Pot,gavelpot:Gavel Pot,deathsheadhole:Death’s Head Hole,cowpot:Cow Pot,wretchedrabbit:Wretched Rabbit,poolsink:Pool Sink,mistral:Mistral,bigmeanie:Big Meanie,shortdrop:Short Drop Cave,allmarblesteps:Marble Steps Pot,bullpotofthewitches:Bull Pot of the Witches,boundarypot:Boundary Pot,rumblinghole:Rumbling Hole,witchesii:Shuttleworth Pot,lowdouk:Low Douk".split(
    ","
)
pins = []
for pair in names:
    k, label = pair.split(":")
    key = {
        "lostjohns": "lostjohns.entrancetag",
        "pippikinpot": "pippikinpot.pip.001",
        "ireby": "ireby.entrance",
        "nottsii": "nottsii.entrance",
        "allmarblesteps": "allmarblesteps.stepspotentrance",
    }.get(k) or next(s for s in ent if s.startswith(k + "."))
    p = stations[key]
    pins.append([label, *map(round, p)])
    print(label, pins[-1][1:], round(h[round(p[1] / 25) + 128, round(p[0] / 25) + 128]))
groups = [[] for i in range(5)]
for k, p, q, d in legs:
    k = k.split(".")[0]
    if d:
        continue
    g = 4
    if (
        k
        in "epc71 lancasterhole topsink countypot wretchedrabbit poolsink tridentseries theborehole uppermaindrain depotpassages cowpot maracaibo magicroundabout middlemaindrain mancunianway gypsumcavern woodhouseway manchesterbypass spiralstaircase maindownstreamsump wilftaylorssump rockyhorrorshow".split()
    ):
        g = 0
    if (
        k
        in "pippikinpot linkpot mistral byegeorge witchesii witchescave svengland peterson pipsink".split()
    ):
        g = 1
    if (
        k
        in "lostjohns nottsii nottspot deathsheadhole bigmeanie gavelpot shortdrop coalhole cockaminecave".split()
    ):
        g = 2
    if k in "ireby largepot riftpot".split():
        g = 3
    groups[g] += list(map(lambda x: round(x, 1), p + q))
print([len(g) // 6 for g in groups])
json.dump(
    [h.round(1).flatten().tolist(), lines, groups, pins],
    open("data", "w"),
    separators=(",", ":"),
)
