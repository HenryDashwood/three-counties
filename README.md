# Three Counties cave explorer

[Explore the caves in 3D](https://henrydashwood.github.io/three-counties/)

Follow the passages from Top Sink to Large Pot beneath Cumbria, Lancashire and North Yorkshire. The model keeps horizontal and vertical distances at the same scale.

[![Oblique view of the cave surveys and county boundaries](images/preview.png)](https://henrydashwood.github.io/three-counties/)

Zoom out continuously from the passages through the Yorkshire Dales to [all of Britain](https://henrydashwood.github.io/three-counties/#location). The view turns north as you pull back. Select the orange Three Counties marker to return to the caves.

Drag to rotate, Shift-drag to pan and scroll to zoom. Select a passage to compare its surveyed elevation with the terrain above it. Open **Layers** to change terrain opacity or toggle county boundaries.

**History** shows exploration milestones and dated survey records separately. **Photos** links photographs to nearby survey locations. **Survey sheets** opens historical maps.

## Running locally

Serve the repository root with `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000/). GitHub Pages serves the same files from the root of `main` without a build step. Use HTTP for the modular site so the browser can load ES modules and JSON.

## Project layout

- `index.html` contains the interface, Guide, credits and share metadata. Keep `share.png` at the root to preserve the public preview URL.
- `css/` separates layout, map annotations, panels, responsive rules and menus.
- `js/main.js` loads the application. `app.js` schedules rendering, `scene.js` owns the shared camera state and `camera.js` handles projection, zoom and panning.
- `js/terrain.js`, `caves.js` and `labels.js` draw the model. The remaining modules handle input, menus, history, photographs and surveys.
- `data/` contains nine independently fetched JSON files. See [source notes and rebuild instructions](scripts/README.md).
- `vendor/` contains Three.js 0.160.0 and its MIT licence.

## Rebuild the model from a fresh clone

With Python 3.14, run these commands from the repository root. On Windows use `.venv\Scripts\Activate.ps1` for activation.

```sh
python3.14 -m venv .venv
. .venv/bin/activate
python -m pip install -r scripts/requirements.txt
python scripts/download-inputs.py
python scripts/prepare-data.py inputs
python tests/data_test.py
git diff --exit-code -- data/
```

The downloader fetches about 31 MB of surveys and terrain, extracts the pinned OpenStreetMap snapshot and verifies all four inputs. The rebuild regenerates seven layers. The two curated photo and survey-sheet catalogues are already in the clone. See the [input documentation](scripts/README.md) for sources and troubleshooting.

## Offline export

Install the optional bundler with `npm install --no-save --no-package-lock esbuild@0.25.12`. From the repository root run

```sh
PATH="$PWD/node_modules/.bin:$PATH" python3 scripts/standalone.py
```

Open `dist/Three Counties.html` directly in a WebGL-capable browser. The model, renderer and interface are embedded. Photographs and survey previews still require internet access.

## Tests

[Rebuild and test](https://github.com/HenryDashwood/three-counties/actions/workflows/rebuild.yml) runs on every push and can also be started manually. It downloads fresh inputs, rebuilds the seven generated layers in an empty data directory alongside the two curated catalogues, and compares the results byte for byte with the committed files. Chrome tests exercise both the website and the standalone export. The workflow runs independently of GitHub Pages deployment.

Run `python3 tests/data_test.py` for the model checks and `python3 tests/inputs_test.py` for the offline download tests. For the browser tests install Chrome and `python3 -m pip install playwright`, then run `python3 tests/browser.py`. It starts a temporary local server. Pass a Pages URL ending in a slash or a complete offline file URI to test that version. The tests skip remote imagery.

## Sources and limitations

The in-app **Guide** lists survey sources, credits, licences and modelling assumptions. The model draws on the [BCA Cave Registry](https://cave-registry.org.uk/svn/NorthernEngland/NC3-ThreeCounties/), [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL.

Some connections and depths are reconstructed. Historical extents, photo positions and surface heights are approximate. This visualisation is for exploration and education only. Do not use it for underground navigation or dive planning.
