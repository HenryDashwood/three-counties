import xml.etree.ElementTree as ET

from pyproj import Transformer


def tr(a, b):
    return Transformer.from_crs(a, b, always_xy=True).transform


t = tr(4326, 27700)
root = ET.parse("map.osm")
nodes = {}
ways = []
for n in root.findall("node"):
    x, y = t(float(n.get("lon")), float(n.get("lat")))
    p = round(x - 367000), round(y - 479000)
    nodes[n.get("id")] = p

for w in root.findall("way"):
    tags = {i.get("k"): i.get("v") for i in w.findall("tag")}
    ps = [nodes[i.get("ref")] for i in w.findall("nd")]
    if "waterway" in tags or "highway" in tags or "boundary" in tags:
        ways.append((tags, ps))
