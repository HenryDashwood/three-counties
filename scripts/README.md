# Model data

The published JSON is sufficient to run the explorer. To regenerate the seven derived files, use Python 3.14 with the packages in [requirements.txt](requirements.txt). From the project root run

```sh
python3 -m pip install -r scripts/requirements.txt
python3 scripts/download-inputs.py
python3 scripts/prepare-data.py inputs --output dist/rebuilt
```

Omit `--output` to update `data/`. The scripts use a temporary directory for intermediate files. The hand-curated catalogues `photos.json` and `sheets.json` stay untouched. Their entries include original URLs and credits or catalogue notes.

## Inputs

The [downloader](download-inputs.py) uses the Python standard library and defaults to the ignored `inputs/` directory. Pass a directory as its only argument to use another location. It checks SHA-256 against [the manifest](inputs.sha256) before installing each file. Run it again after an interrupted download. Verified files are reused, and mismatched local files are left alone. Move them aside or choose a fresh directory before retrying. If a remote checksum changes, investigate the upstream version before updating the manifest.

The inputs and dependency versions are pinned. The model uses the original seven-parameter OSGB36 transformation in both directions so installing an optional OSTN15 grid does not move the terrain relative to the published surveys. Compare rebuilt layers with the checked-in JSON before publishing.

- `easegill.3d` and `marblestepsandleckfell.3d` are the Survex v8 compilations from the [BCA Ease Gill](https://cave-registry.org.uk/svn/NorthernEngland/!svn/bc/3993/NC3-ThreeCounties/EaseGill/survexdata/easegill.3d) and [Marble Steps and Leck Fell](https://cave-registry.org.uk/svn/NorthernEngland/!svn/bc/3993/NC3-ThreeCounties/MarbleStepsAndLeckFell/survexdata/marblestepsandleckfell.3d) archives, revision 3993. The parser is specific to these compilations.
- `map.osm` is unpacked from [map.osm.gz](map.osm.gz), a filtered snapshot of the [OpenStreetMap XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=-2.557,54.173,-2.453,54.238), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The API link returns current data. The snapshot retains the nodes and way tags needed for mapping, excluding contributor metadata. The original full extract is also accepted if already present. To reproduce the filtered snapshot from the original XML, run `python3 scripts/snapshot-map.py original.osm filtered.osm.gz`. The manifest checks the uncompressed XML.
- `dem.tif` is the [Copernicus GLO-30 N54 W003 tile](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N54_00_W003_00_DEM/Copernicus_DSM_COG_10_N54_00_W003_00_DEM.tif). See the Guide for the full elevation and survey attribution.

## Coordinates and processing

All local distances are metres. Add 367000 to x and 479000 to y for British National Grid eastings and northings (EPSG:27700). The z coordinate retains the source elevation. No local vertical datum correction is applied.

1. `dated.py` reads the binary station records and survey dates. `geo.py` projects OSM features. `build.py` groups the cave surveys, picks entrance references and resamples the terrain at 25 m spacing. The 257 × 257 height grid starts in the south-west, with x varying fastest. Geography is grouped into water, boundaries, roads and tracks, using pairs of xy endpoints.
2. `connect.py` restores repeat legs needed for the route, incorporates traces from [Patrick Warren’s plan](https://darknessbelow.co.uk/wp-content/uploads/2021/11/map.jpg) and finds a shortest path. `depths.py` estimates elevations between known points. Survey layers and profiles store pairs of xyz endpoints. Layer order matches the legend in `js/caves.js`.
3. `chronology.py` assigns modern passage groups to the milestones in [events](events). `archive.py` refines these estimates against historical sheets and separately groups dated survey legs by year. Event rows hold year, title, description, focus point, reference key and geometry. The 2021 traverse highlight is assembled at runtime from the connected route and sump traces.
4. `prepare-data.py` writes the JSON layers. The Guide describes the limitations of the reconstructions and the individual sources.

## Wider terrain

The four relief textures and their elevation grids in `images/` are committed assets. The same 3D scene blends the high-resolution cave terrain into progressively coarser meshes for the Dales, northern England, Britain and the surrounding coastlines. All distances use metres with no vertical exaggeration. At long distances the camera turns north and the orange marker identifies the model origin.

To recreate these assets run `python scripts/locator.py` with the same Python environment. It downloads [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) into `inputs/terrain-tiles/`, resamples onto the British National Grid and shades the slopes. See the in-app Guide for attribution. The map tiles are live sources and may change over time. The offline exporter embeds both the meshes’ height samples and the textures.
