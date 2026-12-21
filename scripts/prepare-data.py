"""Rebuild the seven derived layers using isolated scratch files."""

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

scripts = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "inputs", type=Path, help="Folder containing both .3d files, map.osm and dem.tif"
)
parser.add_argument("--output", type=Path, default=scripts.parent / "data")
args = parser.parse_args()
inputs = ["easegill.3d", "marblestepsandleckfell.3d", "map.osm", "dem.tif"]
stages = [
    ("build", "olddata"),
    ("connect", "data2"),
    ("depths", "depthdata"),
    ("chronology", "histdata"),
    ("archive", "final"),
]
layers = [
    "terrain",
    "geography",
    "surveys",
    "entrances",
    "profiles",
    "history",
    "records",
]
with tempfile.TemporaryDirectory() as folder:
    tmp = Path(folder)
    for name in inputs:
        shutil.copyfile(args.inputs / name, tmp / name)
    shutil.copyfile(scripts / "events", tmp / "events")
    for script, output in stages:
        subprocess.run(
            [sys.executable, "-B", scripts / (script + ".py")], cwd=tmp, check=True
        )
        (tmp / "data").rename(tmp / output)
    result = json.loads((tmp / "final").read_text())
args.output.mkdir(exist_ok=True, parents=True)


def compact(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":"))


def format_layer(name, data):
    # Keep individual legs and terrain rows visible in Git diffs.
    if name == "entrances":
        return json.dumps(data, ensure_ascii=False, indent=2)

    def rows(values, stride):
        return (
            "[\n"
            + ",\n".join(
                compact(values[i : i + stride])[1:-1]
                for i in range(0, len(values), stride)
            )
            + "\n]"
        )

    if name == "terrain":
        return rows(data, 257)
    if name in ("records", "history"):
        parts = [
            compact(event[:5])[:-1] + "," + rows(event[5], 6) + "]" for event in data
        ]
    else:
        parts = [rows(layer, 4 if name == "geography" else 6) for layer in data]
    return "[\n" + ",\n".join(parts) + "\n]"


for name, data in zip(layers, result, strict=True):
    (args.output / (name + ".json")).write_text(format_layer(name, data) + "\n")
