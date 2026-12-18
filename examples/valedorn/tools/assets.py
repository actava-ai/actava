"""Pack or install Valedorn's original graphics. Python 3.10+, standard library only."""

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import BadZipFile, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
MANIFEST = ROOT / "assets.json"
OUTPUT = ROOT / "output"
NAME = "valedorn-assets-v1.zip"
GROUPS = ("land", "maps", "models")
RESOURCE = re.compile(r"(?:land|maps|models)/[A-Za-z0-9_-][\w.-]*\.(?:gz|png|jpg|bin)", re.ASCII)


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_manifest(path=MANIFEST):
    manifest = json.loads(path.read_text(encoding="utf8"))
    assets = manifest["files"]
    if manifest["archive"] != NAME or not re.fullmatch("[a-f0-9]{64}", manifest["sha256"]):
        raise ValueError("Invalid archive metadata")
    if not assets or not isinstance(assets, dict):
        raise ValueError("Missing asset inventory")
    for key, identity in assets.items():
        if not RESOURCE.fullmatch(key) or not re.fullmatch("[a-f0-9]{64}", identity):
            raise ValueError("Invalid asset metadata")
    if {key.split("/")[0] for key in assets} != set(GROUPS):
        raise ValueError("Incomplete inventory")
    return manifest


def reject_symlinks(root):
    if root.is_symlink() or any((root / group).is_symlink() for group in GROUPS):
        raise ValueError("Refusing to follow a symlink in the graphics directory")


def inventory(root, *, allow_missing=False):
    reject_symlinks(root)
    result = {}
    for group in GROUPS:
        directory = root / group
        if allow_missing and not directory.exists():
            continue
        for path in sorted(directory.iterdir()):
            if path.name == ".DS_Store":
                continue
            name = path.relative_to(root).as_posix()
            if path.is_symlink() or not path.is_file() or not RESOURCE.fullmatch(name):
                raise ValueError(f"Unexpected asset {name}")
            result[name] = sha256(path)
    return result


def pack(root, archive):
    files = inventory(root)
    # Fixed timestamps, modes and order. Most resources are already compressed.
    with ZipFile(archive, "x") as bundle:
        for name in files:
            entry = ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, (root / name).read_bytes())
    return {"archive": NAME, "sha256": sha256(archive), "files": files}


def install(archive, root, manifest):
    if sha256(archive) != manifest["sha256"]:
        raise ValueError("Archive checksum mismatch. Use the graphics release for this checkout.")
    files = manifest["files"]
    installed = inventory(root, allow_missing=True)
    for name, digest in installed.items():
        if name not in files:
            raise ValueError(f"Move unexpected public/{name} aside before installing")
        if files[name] != digest:
            raise ValueError(f"Move modified public/{name} aside before installing")
    root.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=root) as stage, ZipFile(archive) as bundle:
        if sorted(bundle.namelist()) != sorted(files):
            raise ValueError("Archive contents do not match assets.json")
        # Never extract arbitrary ZIP paths. Stage every validated file before
        # touching an installation and leave any local artwork edits intact.
        pending = []
        for name, digest in files.items():
            if name in installed:
                continue
            target = root / name
            draft = Path(stage) / name
            draft.parent.mkdir(exist_ok=True)
            draft.write_bytes(bundle.read(name))
            if sha256(draft) != digest:
                raise ValueError(f"Invalid data for {name}")
            pending.append((draft, target))
        for draft, target in pending:
            target.parent.mkdir(exist_ok=True)
            # Exclusive creation protects a file added after the preflight.
            target.hardlink_to(draft)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("check", help="validate the inventory without downloading graphics")
    commands.add_parser("verify", help="compare installed graphics with assets.json")
    commands.add_parser("install", help="verify and install a release ZIP").add_argument("archive", type=Path)
    build = commands.add_parser("pack", help="build a reproducible ZIP in output/")
    build.add_argument("--update", action="store_true", help="update assets.json after intentional art changes")
    args = parser.parse_args()
    if args.action == "pack":
        if OUTPUT.is_symlink():
            raise ValueError("Use a local output folder")
        OUTPUT.mkdir(exist_ok=True)
        with TemporaryDirectory(dir=OUTPUT) as stage:
            archive = Path(stage) / NAME
            metadata = pack(PUBLIC, archive)
            candidate = Path(stage) / "assets.json"
            candidate.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf8")
            load_manifest(candidate)
            if args.update:
                candidate.replace(MANIFEST)
            elif metadata != load_manifest():
                raise ValueError("Local graphics differ from assets.json")
            archive.replace(OUTPUT / NAME)
            checksum = f"{metadata['sha256']}  {NAME}\n"
            stamp = Path(tmp) / (NAME + ".sha256")
            stamp.write_text(checksum, encoding="ascii")
            stamp.replace(OUTPUT / stamp.name)
            print(checksum, end="")
        return
    metadata = load_manifest()
    if args.action == "install":
        install(args.archive, PUBLIC, metadata)
    if args.action != "check":
        actual = inventory(PUBLIC)
        if actual != metadata["files"]:
            changed = [k for k in set(actual) | set(metadata["files"]) if actual.get(k) != metadata["files"].get(k)]
            raise ValueError("Missing, changed or extra files: " + ", ".join(sorted(changed)[:5]))
    print(f"{len(metadata['files'])} assets checked ({args.action}).")


if __name__ == "__main__":
    try:
        main()
    except (BadZipFile, OSError, ValueError, KeyError, TypeError) as exc:
        sys.exit(f"Graphics error: {exc}. See README.md for installation instructions.")
