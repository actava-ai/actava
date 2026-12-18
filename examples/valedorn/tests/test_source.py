import stat
import unittest
from zipfile import ZipInfo

from tools.source import check_entry


class SourceTest(unittest.TestCase):
    def test_source_inventory_keeps_generators_and_the_demo(self):
        for name in ["tools/demo.mjs", ".env.example", "public/mark.svg", "blender/horse.py",
                     "src/world/atlas.json", "assets.json", "voice/cards.mjs"]:
            check_entry(ZipInfo(name))

    def test_archive_rejects_local_settings_captures_and_art(self):
        for name in ["voice/voices.local.json", "voice/verification.json", "voice/deployment.json",
                     ".env.production", "voice/.env", "tools/demo/movie.mjs", ".vercel/project.json",
                     "blender/Horse.blend1", "public/maps/sky.jpg", "public/land/file.gz",
                     "output/render.txt", "assets.zip", "../local"]:
            with self.subTest(name=name), self.assertRaises(ValueError):
                check_entry(ZipInfo(name))

    def test_archive_rejects_symlinks(self):
        link = ZipInfo("src/untrusted.js")
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        with self.assertRaisesRegex(ValueError, "symbolic link"):
            check_entry(link)
