import xml.etree.ElementTree as ET

from pyproj import Transformer


# The published model used the seven-parameter OSGB36 transformation.
# Automatic CRS selection can instead pick an installed OSTN15 grid.
grid_to_wgs84 = Transformer.from_pipeline(
    "proj=pipeline "
    "step inv proj=tmerc lat_0=49 lon_0=-2 k=0.9996012717 "
    "x_0=400000 y_0=-100000 ellps=airy "
    "step proj=push v_3 "
    "step proj=cart ellps=airy "
    "step proj=helmert x=446.448 y=-125.157 z=542.06 "
    "rx=0.15 ry=0.247 rz=0.842 s=-20.489 convention=position_vector "
    "step inv proj=cart ellps=WGS84 "
    "step proj=pop v_3 "
    "step proj=unitconvert xy_in=rad xy_out=deg"
)
root = ET.parse("map.osm")
nodes = {}
ways = []
for n in root.findall("node"):
    x, y = grid_to_wgs84.transform(
        float(n.get("lon")), float(n.get("lat")), direction="INVERSE"
    )
    p = round(x - 367000), round(y - 479000)
    nodes[n.get("id")] = p

for w in root.findall("way"):
    tags = {i.get("k"): i.get("v") for i in w.findall("tag")}
    ps = [nodes[i.get("ref")] for i in w.findall("nd")]
    if "waterway" in tags or "highway" in tags or "boundary" in tags:
        ways.append((tags, ps))
