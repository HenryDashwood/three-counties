"""Fetch the exact external inputs for the Three Counties model."""

import argparse
import gzip
import hashlib
import shutil
import sys
import tempfile
from contextlib import closing
from pathlib import Path
from urllib.request import Request, urlopen

SCRIPTS = Path(__file__).resolve().parent
ARCHIVE = (
    "https://cave-registry.org.uk/svn/NorthernEngland/!svn/bc/3993/NC3-ThreeCounties"
)
TILE = "Copernicus_DSM_COG_10_N54_00_W003_00_DEM"
SOURCES = {
    "easegill.3d": f"{ARCHIVE}/EaseGill/survexdata/easegill.3d",
    "marblestepsandleckfell.3d": f"{ARCHIVE}/MarbleStepsAndLeckFell/survexdata/marblestepsandleckfell.3d",
    "dem.tif": f"https://copernicus-dem-30m.s3.amazonaws.com/{TILE}/{TILE}.tif",
    "map.osm": None,
}
# Earlier checkouts used the full API response instead of the reduced snapshot.
ORIGINAL_OSM = "7430c412e5a0690dde5d03bc6fa51cebd265c7da4264504e4efddf9fb441e527"


def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def open_source(url):
    if url is None:
        return gzip.open(SCRIPTS / "map.osm.gz", "rb")
    request = Request(
        url,
        headers={
            "User-Agent": "ThreeCounties/1.0 (+https://github.com/HenryDashwood/three-counties)"
        },
    )
    return urlopen(request, timeout=90)


def fetch(target, url, expected):
    if target.exists():
        actual = digest(target)
        if actual == expected or (target.name == "map.osm" and actual == ORIGINAL_OSM):
            print(f"Verified existing {target}")
            return
        raise ValueError(
            f"{target} differs from the published input. Move it aside or choose another directory."
        )
    print(f"{'Downloading' if url else 'Unpacking'} {target}", flush=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        staged = Path(temp) / target.name
        with closing(open_source(url)) as source, staged.open("wb") as output:
            shutil.copyfileobj(source, output)
        actual = digest(staged)
        if actual != expected:
            raise ValueError(
                f"{target.name}: expected SHA-256 {expected}, received {actual}. Discarded."
            )
        staged.replace(target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", nargs="?", type=Path, default=Path("inputs"))
    args = parser.parse_args()
    checksums = {
        name: sha
        for sha, name in (
            line.split()
            for line in (SCRIPTS / "inputs.sha256").read_text().splitlines()
        )
    }
    args.directory.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        try:
            fetch(args.directory / name, url, checksums[name])
        except (OSError, ValueError, EOFError) as error:
            sys.exit(f"{name}: {error}")
    print(f"All four inputs verified in {args.directory}")


if __name__ == "__main__":
    main()
