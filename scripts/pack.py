#!/usr/bin/env python3
"""Check the ACTAVA marketplace or build a reproducible Cowork plugin."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys
import tempfile
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
PLUGIN = "actava-cloud"
PACK = Path("plugins") / PLUGIN
SKILLS = {"create-agent", "run-agent", "deploy-version", "release-version", "investigate-run"}
SHELL = "skills/run-agent/scripts/run_and_verify.sh"
ICON = ".claude-plugin/icon.png"
ICON_SHA256 = "8984bf4e94c652017bbc1fcc914be591c3d2f9b2b9aa2cfa85c73161bbb44417"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_bytes(root, relative):
    path = root / relative
    require(path.resolve().is_relative_to(root.resolve()), "Path escapes checkout")
    for part in [path, *path.parents]:
        if part == root:
            break
        require(not part.is_symlink(), "Symbolic links are not package inputs")
    require(path.is_file(), f"Missing file: {relative}")
    return path.read_bytes()


def read(root, relative):
    data = read_bytes(root, relative)
    require(b"\0" not in data, f"Binary plugin input: {relative}")
    return data.decode("utf8")


def check(root=ROOT):
    """Return the reviewed version, release notes and exact installable bytes."""
    names = read(root, "scripts/plugin-files.txt").splitlines()
    require(names == sorted(set(names)), "Plugin inventory must be sorted and unique")
    for name in names:
        if name == ICON:
            continue
        require(re.fullmatch(r"(?:\.claude-plugin/plugin\.json|README\.md|skills/[\w./-]+\.(?:py|md|json|sh))", name)
                and not any(p.startswith(".") for p in name.split("/")[1:]),
                f"Invalid package path: {name}")
    # An unexpected file should be noticed even when it is ignored by Git.
    candidates = set()
    for path in (root / PACK).rglob("*"):
        relative = path.relative_to(root / PACK)
        require(not path.is_symlink(), "Symbolic links are not package inputs")
        if "__pycache__" in relative.parts or path.name == ".DS_Store" or path.is_dir():
            continue
        candidates.add(relative.as_posix())
    require(candidates == set(names), "Plugin files differ from scripts/plugin-files.txt")
    require(ICON in names, "Missing marketplace icon")
    icon = read_bytes(root, PACK / ICON)
    require(hashlib.sha256(icon).hexdigest() == ICON_SHA256, "Unrecognized marketplace icon")
    files = {name: read(root, PACK / name) for name in names if name != ICON}
    manifest = json.loads(files[".claude-plugin/plugin.json"])
    market = json.loads(read(root, ".claude-plugin/marketplace.json"))
    require(market["name"] == "actava" and len(market["plugins"]) == 1, "Expected one marketplace plugin")
    entry = market["plugins"][0]
    version = manifest["version"]
    require(re.fullmatch(r"(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)", version), "Use a release version x.y.z")
    require(market["metadata"]["version"] == entry["version"] == version, "Version mismatch")
    require(entry["name"] == manifest["name"] == PLUGIN and entry["source"] == "./plugins/actava-cloud",
            "Unexpected marketplace name or source")
    require(sorted(entry["skills"]) == sorted(f"./skills/{name}" for name in SKILLS), "Marketplace skill mismatch")
    for skill in SKILLS:
        path = "skills/" + skill + "/SKILL.md"
        content = files[path]
        header, sep, body = content.partition("\n---\n")
        require(sep and header.startswith("---\n") and re.search(rf'^name: "?{skill}"?$', header, re.M),
                f"Invalid front matter in {path}")
        require(re.search(r"^description: .{120,}$", header, re.M), f"Missing skill description in {path}")
        require(body.count(f"part of **actava-cloud {version}**") == 1 and "whoami" in body,
                f"Version or connection instructions missing in {path}")
    require(os.name == "nt" or (root / PACK / SHELL).stat().st_mode & stat.S_IXUSR,
            "run_and_verify.sh must be executable")
    history = files["README.md"].split("## Version\n", 1)[-1].strip()
    notes = re.split(r"\n(?=\d+\.\d+\.\d+ — )", history, maxsplit=1)[0].strip()
    require(notes.startswith(version + " — "), "Add this version's release notes first")
    return version, notes, {name: icon if name == ICON else files[name].encode("utf8") for name in names}


def build(output, root=ROOT):
    version, notes, files = check(root)
    require(not output.is_symlink(), "Output directory cannot be a symlink")
    output.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output) as tmp:
        folder = Path(tmp)
        archive = folder / (PLUGIN + ".plugin")
        with ZipFile(archive, "x") as bundle:
            for name, data in files.items():
                entry = ZipInfo(name)  # DOS epoch and stored entries give stable bytes across zlib versions.
                entry.create_system = 3
                entry.external_attr = (0o100755 if name == SHELL else 0o100644) << 16
                bundle.writestr(entry, data)
        with ZipFile(archive) as bundle:
            require(bundle.namelist() == list(files) and bundle.testzip() is None, "Archive verification failed")
        digest = hashlib.sha256(archive.read_bytes()).hexdigest()
        (folder / (archive.name + ".sha256")).write_bytes(f"{digest}  {archive.name}\n".encode())
        (folder / "notes.md").write_text(
            f"{notes}\n\nDownload `{archive.name}` and open it in Claude Cowork.\n\n"
            f"SHA-256 `{digest}`\n", encoding="utf8")
        for file in folder.iterdir():
            file.replace(output / file.name)
        print(f"{PLUGIN} {version} · {len(files)} files · SHA-256 {digest}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("check", "build", "version"))
    args = parser.parse_args()
    if args.action == "build":
        build(ROOT / "dist")
    else:
        version, _, files = check()
        print(version if args.action == "version" else f"{PLUGIN} {version} · {len(files)} files verified")


if __name__ == "__main__":
    try:
        main()
    except (KeyError, ValueError, OSError, TypeError) as error:
        sys.exit(f"pack: {error}")
