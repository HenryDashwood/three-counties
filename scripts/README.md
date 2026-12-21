# Model data

The published JSON is sufficient to run the explorer. To regenerate the seven derived files, use Python 3.14 with the packages in [requirements.txt](requirements.txt). From the project root run

```sh
python3 -m pip install -r scripts/requirements.txt
python3 scripts/prepare-data.py inputs --output dist/rebuilt
```

Omit `--output` to update `data/`. The scripts use a temporary directory for intermediate files. The hand-curated catalogues `photos.json` and `sheets.json` stay untouched. Their entries include original URLs and credits or catalogue notes.

## Inputs

The external originals are not bundled. [Input checksums](inputs.sha256) identify the snapshots tested here. Later archive revisions, map edits or local projection grids can change the result.

- `easegill.3d` and `marblestepsandleckfell.3d` are the Survex v8 compilations from the [BCA Ease Gill](https://cave-registry.org.uk/svn/NorthernEngland/NC3-ThreeCounties/EaseGill/survexdata/) and [Marble Steps and Leck Fell](https://cave-registry.org.uk/svn/NorthernEngland/NC3-ThreeCounties/MarbleStepsAndLeckFell/survexdata/) archives, revision 3993. The parser is specific to these compilations.
- `map.osm` is an [OpenStreetMap XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=-2.557,54.173,-2.453,54.238), © OpenStreetMap contributors, ODbL. The link returns current data.
- `dem.tif` is the [Copernicus GLO-30 N54 W003 tile](https://registry.opendata.aws/copernicus-dem/). See the Guide for the full elevation and survey attribution.

## Coordinates and processing

All local distances are metres. Add 367000 to x and 479000 to y for British National Grid eastings and northings (EPSG:27700). The z coordinate retains the source elevation. No local vertical datum correction is applied.

1. `dated.py` reads the binary station records and survey dates. `geo.py` projects OSM features. `build.py` groups the cave surveys, picks entrance references and resamples the terrain at 25 m spacing. The 257 × 257 height grid starts in the south-west, with x varying fastest. Geography is grouped into water, boundaries, roads and tracks, using pairs of xy endpoints.
2. `connect.py` restores repeat legs needed for the route, incorporates traces from [Patrick Warren’s plan](https://darknessbelow.co.uk/wp-content/uploads/2021/11/map.jpg) and finds a shortest path. `depths.py` estimates elevations between known points. Survey layers and profiles store pairs of xyz endpoints. Layer order matches the legend in `js/caves.js`.
3. `chronology.py` assigns modern passage groups to the milestones in [events](events). `archive.py` refines these estimates against historical sheets and separately groups dated survey legs by year. Event rows hold year, title, description, focus point, reference key and geometry. The 2021 traverse highlight is assembled at runtime from the connected route and sump traces.
4. `prepare-data.py` writes the JSON layers. The Guide describes the limitations of the reconstructions and the individual sources.
