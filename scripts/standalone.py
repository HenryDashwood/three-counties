"""Export the static site to one HTML file. Requires esbuild on PATH."""

import base64
import json
import re
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1] if len(sys.argv) > 1 else "dist/Three Counties.html")
if target.resolve() == root / "index.html":
    sys.exit("Choose a different output file to preserve the site entry point.")
html = (root / "index.html").read_text()
bundle = subprocess.check_output(
    [
        "esbuild",
        "js/main.js",
        "--bundle",
        "--format=esm",
        "--minify",
        "--legal-comments=inline",
    ],
    cwd=root,
    text=True,
)
data = {
    p.stem: json.loads(p.read_text()) for p in sorted((root / "data").glob("*.json"))
}
data["elevations"] = json.loads((root/"images/elevations.json").read_text())
payload = json.dumps(data, separators=(",", ":")).replace("<", r"\u003c")
html = re.sub(
    r'<link rel="stylesheet" href="(css/[^"]+)"\s*/?>',
    lambda match: "<style>" + (root / match[1]).read_text() + "</style>",
    html,
)
html = re.sub(
    r'src="(images/[a-z]+\.webp)"',
    lambda m: (
        'src="data:image/webp;base64,'
        + base64.b64encode((root / m[1]).read_bytes()).decode("ascii")
        + '"'
    ),
    html,
)
entry = '<script type="module" src="js/main.js"></script>'
if entry not in html:
    sys.exit("Cannot locate module entry point")
html = html.replace(
    entry,
    f'<script type="application/json" id="offline-data">{payload}</script><script type="module">{bundle}</script>',
)
target.parent.mkdir(exist_ok=True, parents=True)
target.write_text(html)
print(target)
