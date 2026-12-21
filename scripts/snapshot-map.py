"""Extract only the OSM features and coordinates consumed by geo.py and build.py."""

import gzip
import sys
from pathlib import Path
import xml.etree.ElementTree as ET


def snapshot(source):
    root = ET.parse(source).getroot()
    output = ET.Element(
        "osm",
        version="0.6",
        generator="three-counties",
        attribution="https://www.openstreetmap.org/copyright",
        copyright="OpenStreetMap contributors",
        license="https://opendatacommons.org/licenses/odbl/1-0/",
    )
    ways = []
    needed = set()
    for way in root.findall("way"):
        tags = {tag.attrib["k"]: tag.attrib["v"] for tag in way.findall("tag")}
        if not tags.keys() & {"waterway", "boundary", "highway"}:
            continue
        refs = [nd.attrib["ref"] for nd in way.findall("nd")]
        needed.update(refs)
        item = ET.Element("way", id=way.attrib["id"])
        for ref in refs:
            ET.SubElement(item, "nd", ref=ref)
        for key in ("waterway", "highway", "boundary", "admin_level"):
            if key in tags:
                ET.SubElement(item, "tag", k=key, v=tags[key])
        ways.append(item)
    for node in root.findall("node"):
        if node.attrib["id"] in needed:
            ET.SubElement(
                output, "node", {key: node.attrib[key] for key in ("id", "lat", "lon")}
            )
    output.extend(ways)
    ET.indent(output)
    return ET.tostring(output, encoding="utf-8", xml_declaration=True)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: python scripts/snapshot-map.py SOURCE.osm OUTPUT.osm.gz")
    with Path(sys.argv[2]).open("xb") as out:
        out.write(gzip.compress(snapshot(sys.argv[1]), mtime=0))
