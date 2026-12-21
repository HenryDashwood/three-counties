"""Check the input cache and integrity rules without internet access."""

import hashlib
import io
import runpy
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

scripts = Path(__file__).resolve().parents[1] / "scripts"
fetch = runpy.run_path(str(scripts / "download-inputs.py"))["fetch"]


class InputTests(unittest.TestCase):
    def test_map_snapshot(self):
        expected = next(
            row.split()[0]
            for row in (scripts / "inputs.sha256").read_text().splitlines()
            if row.endswith("map.osm")
        )
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "map.osm"
            fetch(target, None, expected)
            self.assertIn(b"<way ", target.read_bytes())

    def test_cache_and_integrity(self):
        expected = hashlib.sha256(b"good").hexdigest()
        with (
            tempfile.TemporaryDirectory() as directory,
            patch("urllib.request.OpenerDirector.open") as download,
        ):
            target = Path(directory) / "test.3d"
            download.return_value = io.BytesIO(b"bad")
            with self.assertRaisesRegex(ValueError, "SHA-256"):
                fetch(target, "https://example.invalid/", expected)
            self.assertFalse(target.exists())
            download.return_value = io.BytesIO(b"good")
            fetch(target, "https://example.invalid/", expected)
            fetch(target, "https://example.invalid/", expected)
            target.write_bytes(b"local")
            with self.assertRaisesRegex(ValueError, "differs"):
                fetch(target, "https://example.invalid/", expected)
            self.assertEqual(target.read_bytes(), b"local")
            self.assertEqual(download.call_count, 2)


if __name__ == "__main__":
    unittest.main()
