"""Export committed Valedorn sources with their license, omitting graphics and local state."""

from pathlib import Path, PurePosixPath
import stat
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "output"
BLOCKED = {
    "voice/deployment.json", "voice/verification.json", "voice/voices.local.json",
    "ACTAVA_PLAN.md",
}


def check_entry(entry):
    path = PurePosixPath(entry.filename)
    if path.is_absolute() or ".." in path.parts or "\\" in entry.filename:
        raise ValueError("Invalid source archive path")
    if stat.S_ISLNK(entry.external_attr >> 16):
        raise ValueError(f"Unexpected symbolic link: {path}")
    if entry.is_dir():
        return
    if any(part.startswith(".env") and part != ".env.example" for part in path.parts):
        raise ValueError("Unexpected environment file in archive")
    if (str(path) in BLOCKED or str(path).startswith("tools/demo/")
            or any(part in {"output", "node_modules", "dist", ".vercel", "__pycache__"} for part in path.parts)
            or path.suffix.lower() in {".pem", ".key", ".mov", ".mp4", ".webm", ".zip", ".wav", ".mp3"}
            or ".blend" in path.name or ("public" in path.parts and str(path) != "public/mark.svg")):
        raise ValueError(f"Private or generated file in archive: {path}")


def main():
    if OUTPUT.is_symlink():
        raise ValueError("Use a local output folder")
    OUTPUT.mkdir(exist_ok=True)
    repo = ROOT.parent.parent
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=repo, text=True).strip()
    guide = f"https://github.com/actava-ai/actava/blob/{commit}/docs/first-agent.md".encode()
    with TemporaryDirectory(dir=OUTPUT) as tmp:
        raw = Path(tmp) / "tracked.zip"
        archive = Path(tmp) / "Valedorn-sources.zip"
        # Use one immutable revision so a concurrent checkout cannot mix releases.
        subprocess.run(["git", "archive", "--format=zip", f"--output={raw}",
                        f"{commit}:examples/valedorn"], check=True, cwd=repo)
        with ZipFile(raw) as source, ZipFile(archive, "x") as target:
            required = {"assets.json", "tools/demo.mjs", "README.md", "package-lock.json"}
            if not required.issubset(source.namelist()):
                raise ValueError("Incomplete source checkout")
            for entry in source.infolist():
                check_entry(entry)
                if entry.is_dir():
                    continue
                data = source.read(entry)
                if entry.filename in ("README.md", "VOICE.md"):
                    data = data.replace(b"../../docs/first-agent.md", guide)
                entry.filename = "Valedorn/" + entry.filename
                target.writestr(entry, data)
            license_file = ZipInfo("Valedorn/LICENSE")
            license_file.external_attr = (stat.S_IFREG | 0o644) << 16
            target.writestr(license_file, subprocess.check_output(["git", "show", f"{commit}:LICENSE"], cwd=repo))
        with ZipFile(archive) as bundle:
            if bundle.testzip():
                raise ValueError("Corrupt source archive")
        archive.replace(OUTPUT / archive.name)
        print(OUTPUT / archive.name)


if __name__ == "__main__":
    main()
