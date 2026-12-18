"""Check installation using tiny, synthetic assets. No download required."""
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from tools import assets


class AssetTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.original = self.root / "original"
        self.target = self.root / "public"
        self.zip = self.root / assets.NAME
        for group in assets.GROUPS:
            folder = self.original / group
            folder.mkdir(parents=True)
            (folder / "fixture.gz").write_bytes(group.encode())
        self.meta = assets.pack(self.original, self.zip)

    def test_deterministic_and_idempotent(self):
        self.assertEqual(self.meta, assets.pack(self.original, self.root / "other.zip"))
        for _ in range(2):
            assets.install(self.zip, self.target, self.meta)
            self.assertEqual(assets.inventory(self.target), self.meta["files"])

    def test_wrong_archive_fails_before_any_install(self):
        with self.zip.open("ab") as file:
            file.write(b"changed")
        with self.assertRaisesRegex(ValueError, "checksum"):
            assets.install(self.zip, self.target, self.meta)
        self.assertFalse(self.target.exists())

    def test_modified_art_is_preserved(self):
        local = self.target / "models" / "fixture.gz"
        local.parent.mkdir(parents=True)
        local.write_bytes(b"edited")
        with self.assertRaisesRegex(ValueError, "modified"):
            assets.install(self.zip, self.target, self.meta)
        self.assertEqual(local.read_bytes(), b"edited")
        self.assertFalse((self.target / "land").exists())

    def test_extra_file_is_preserved_and_no_partial_install_is_made(self):
        local = self.target / "models" / "sketch.bin"
        local.parent.mkdir(parents=True)
        local.write_bytes(b"draft")
        with self.assertRaisesRegex(ValueError, "unexpected"):
            assets.install(self.zip, self.target, self.meta)
        self.assertEqual(local.read_bytes(), b"draft")
        self.assertFalse((self.target / "land").exists())

    def test_previously_installed_graphics_are_reused(self):
        local = self.target / "models" / "fixture.gz"
        local.parent.mkdir(parents=True)
        local.write_bytes(b"models")
        before = local.stat()
        assets.install(self.zip, self.target, self.meta)
        self.assertEqual(local.stat().st_ino, before.st_ino)
        self.assertEqual(assets.inventory(self.target), self.meta["files"])

    def test_bad_individual_file_hash_returns_before_any_install(self):
        self.meta["files"]["models/fixture.gz"] = "b" * 64
        with self.assertRaisesRegex(ValueError, "Invalid data"):
            assets.install(self.zip, self.target, self.meta)
        self.assertEqual(list(self.target.iterdir()), [])

    def test_archive_cannot_write_extra_paths(self):
        with ZipFile(self.zip, "a") as file:
            file.writestr("../unexpected", "ignored")
        self.meta["sha256"] = assets.sha256(self.zip)
        with self.assertRaisesRegex(ValueError, "contents"):
            assets.install(self.zip, self.target, self.meta)
        self.assertFalse((self.root / "unexpected").exists())

    def test_inventory_rejects_parent_paths(self):
        self.meta["files"]["land/../escape.gz"] = "a" * 64
        path = self.root / "manifest.json"
        path.write_text(json.dumps(self.meta))
        with self.assertRaisesRegex(ValueError, "metadata"):
            assets.load_manifest(path)

    def test_symlink_cannot_redirect_install(self):
        self.target.mkdir()
        (self.target / "maps").symlink_to(self.original, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "symlink"):
            assets.install(self.zip, self.target, self.meta)
