"""Check release inputs and documentation without an account or live API."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile
import unittest
from zipfile import ZipFile

from scripts import pack


class PackageTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for folder in [pack.PACK, ".claude-plugin", "scripts"]:
            shutil.copytree(pack.ROOT / folder, self.root / folder)

    def test_identical_archives_and_executable_modes(self):
        version, notes, files = pack.check(self.root)
        self.assertTrue(notes.startswith(version + " — "))
        outputs = [self.root / "first", self.root / "second"]
        for folder in outputs:
            pack.build(folder, self.root)
        first, second = [folder / "actava-cloud.plugin" for folder in outputs]
        self.assertEqual(first.read_bytes(), second.read_bytes())
        digest = hashlib.sha256(first.read_bytes()).hexdigest()
        self.assertEqual((outputs[0] / "actava-cloud.plugin.sha256").read_text(),
                         digest + "  actava-cloud.plugin\n")
        with ZipFile(first) as archive:
            self.assertEqual(archive.namelist(), sorted(files))
            for entry in archive.infolist():
                self.assertEqual(entry.date_time, (1980, 1, 1, 0, 0, 0))
                mode = stat.S_IMODE(entry.external_attr >> 16)
                self.assertEqual(mode, 0o755 if entry.filename == pack.SHELL else 0o644)
                self.assertEqual(archive.read(entry.filename), files[entry.filename])

    def test_only_the_reviewed_icon_can_be_bundled(self):
        icon = self.root / pack.PACK / pack.ICON
        icon.write_bytes(icon.read_bytes() + b"extra")
        with self.assertRaisesRegex(ValueError, "marketplace icon"):
            pack.check(self.root)

    def test_unknown_file_fails_closed(self):
        (self.root / pack.PACK / ".env").touch()
        with self.assertRaisesRegex(ValueError, "inventory|plugin-files"):
            pack.check(self.root)

    def test_symlink_rejected_before_reading(self):
        path = self.root / pack.PACK / "README.md"
        path.unlink()
        path.symlink_to(self.root / "missing")
        with self.assertRaisesRegex(ValueError, "Symbolic links"):
            pack.check(self.root)

    def test_mismatched_versions_are_rejected(self):
        manifest = self.root / ".claude-plugin/marketplace.json"
        market = json.loads(manifest.read_text())
        market["metadata"]["version"] = "0.0.0"
        manifest.write_text(json.dumps(market))
        with self.assertRaisesRegex(ValueError, "Version mismatch"):
            pack.check(self.root)


class GuideTest(unittest.TestCase):
    def test_local_links_and_anchors(self):
        root = pack.ROOT
        # The plugin-only export runs this same suite before the game is overlaid.
        partial = os.getenv("ACTAVA_PLUGIN_ONLY_TEST") == "1"
        game = root / "examples/valedorn"
        if not partial:
            self.assertEqual([p.name for p in game.parent.iterdir() if not p.name.startswith(".")], ["valedorn"])
        docs = [*root.glob("*.md"), *root.glob("docs/*.md"), root / pack.PACK / "README.md"]
        if not partial:
            docs.extend(game.glob("*.md"))
        for page in docs:
            content = page.read_text(encoding="utf8")
            for link in re.findall(r'\]\(([^)\s]+)\)|<img [^>]*src="([^"]+)"', content):
                href = link[0] or link[1]
                if href.startswith(("https://", "http://", "mailto:")):
                    continue
                filename, _, anchor = href.partition("#")
                path = (page.parent / filename).resolve() if filename else page
                with self.subTest(page=page.name, link=href):
                    self.assertTrue(path.is_relative_to(root))
                    if partial and path.is_relative_to(game):
                        continue
                    # Local builds on a maintainer's machine can hide broken checkout links.
                    self.assertFalse({"output", "dist", "node_modules"} & set(path.relative_to(root).parts))
                    self.assertTrue(path.exists())
                    if anchor:
                        titles = re.findall(r"^#+ (.+)$", path.read_text(encoding="utf8"), re.M)
                        slugs = [re.sub(r"[^\w -]", "", t.lower()).replace(" ", "-") for t in titles]
                        self.assertIn(anchor, slugs)

    def test_standalone_script_settings_stay_in_sync(self):
        scripts = pack.ROOT / pack.PACK / "skills"
        settings = set()
        for path in scripts.glob("*/scripts/*.py"):
            source = path.read_text(encoding="utf8")
            if "def use_project_settings()" in source:
                settings.add(source[source.index("SETTINGS = "):source.index("def use_project_settings()")])
        self.assertEqual(len(settings), 1)
