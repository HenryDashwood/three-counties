"""Regression checks for the revision 3993 survey snapshot."""

import json
from pathlib import Path
from math import isfinite

root = Path(__file__).resolve().parents[1]


def layer(name):
    return json.loads((root / "data" / (name + ".json")).read_text())


def segments(values, stride=6):
    assert len(values) % stride == 0 and all(map(isfinite, values))


assert len(layer("terrain")) == 257**2
assert len(layer("geography")) == 4
for group in layer("geography"):
    segments(group, 4)
surveys = layer("surveys")
assert [len(g) // 6 for g in surveys] == [
    6706,
    2747,
    3988,
    2676,
    3466,
    794,
    1740,
    36,
    45,
]
for group in surveys + layer("profiles"):
    segments(group)
assert all(len(row) == 4 for row in layer("entrances"))
for name, count in [("history", 39), ("records", 35)]:
    events = layer(name)
    years = [row[0] for row in events]
    assert len(years) == count and years == sorted(set(years))
    for event in events:
        segments(event[5])
assert sum(len(row[5]) // 6 for row in layer("records")) == 10926
assert len(layer("photos")) == len(layer("sheets")) == 42
assert all(len(row[7]) == 3 for row in layer("photos"))
print("Model checks passed")
