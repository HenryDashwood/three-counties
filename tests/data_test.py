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
grids = json.loads((root / "images" / "elevations.json").read_text())
assert set(grids) == {"atlantic", "britain", "north", "dales"}
for name, grid in grids.items():
    assert len(grid["metres"]) == grid["width"] * grid["height"]
    assert min(grid["metres"]) >= 0 and 500 < max(grid["metres"]) < 5000
    assert (root / "images" / (name + ".webp")).is_file()
    depth = grid["span"] * (grid["height"] - 1) / (grid["width"] - 1)
    assert grid["west"] < 367000 < grid["west"] + grid["span"]
    assert grid["north"] - depth < 479000 < grid["north"]
print("Model checks passed")
