"""Portable local skill-test input packager; owning services decide validity.

This file is stdlib-only so the exact source can ship in FDE and runtime
workflow bundles. It reads referenced workspace files, never calls a platform
API or prints package content, and emits only an immutable output path/hash.
"""

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path, PurePosixPath

MAX_SKILL_TEST_INPUT_BYTES = 32 * 1024 * 1024
MAX_SKILL_TEST_BUNDLE_FILES = 128


class InputPackagingRefused(ValueError):
    def __init__(self):
        super().__init__("skill_test_input_packaging_refused")


def _parts(value):
    if not isinstance(value, str) or not value or "\x00" in value or "\\" in value:
        raise InputPackagingRefused()
    path = PurePosixPath(value)
    if path.is_absolute() or any(p in {"", ".", ".."} for p in value.split("/")) or ":" in path.parts[0]:
        raise InputPackagingRefused()
    return path.parts


def _parent(root_fd, parts):
    fd = os.dup(root_fd)
    try:
        for part in parts[:-1]:
            child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = child
        return fd
    except BaseException:
        os.close(fd)
        raise


def _read(root_fd, value, limit):
    parts = _parts(value)
    parent = _parent(root_fd, parts)
    try:
        fd = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent)
        with os.fdopen(fd, "rb") as stream:
            import stat

            if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
                raise InputPackagingRefused()
            payload = stream.read(limit + 1)
        if len(payload) > limit:
            raise InputPackagingRefused()
        return payload
    finally:
        os.close(parent)


def package_workspace_input(manifest_path, output_path, *, workspace=None):
    """Package references under one workspace; all package/test rules stay server-owned.

    Manifest: {kind, skill_file, bundle_files?: {package_path: workspace_path},
    cases?/min_runtime_tier?/should_trigger?/should_not_trigger?}. Other supplied
    fields reach the owning validator rather than being silently discarded.
    """
    root = Path.cwd() if workspace is None else Path(workspace)
    root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        manifest = json.loads(_read(root_fd, manifest_path, MAX_SKILL_TEST_INPUT_BYTES))
        if not isinstance(manifest, dict) or {"version", "skill_md_content", "files"}.intersection(manifest):
            raise InputPackagingRefused()
        skill_path = manifest.get("skill_file")
        bundle = manifest.get("bundle_files", {})
        if (
            not isinstance(bundle, dict)
            or len(bundle) > MAX_SKILL_TEST_BUNDLE_FILES
            or any(not isinstance(key, str) for key in bundle)
        ):
            raise InputPackagingRefused()
        # No domain lint, hash prediction, role/trust selection or provider work.
        skill = _read(root_fd, skill_path, MAX_SKILL_TEST_INPUT_BYTES)
        used = len(skill)
        encoded = {}
        for name, source in bundle.items():
            raw = _read(root_fd, source, MAX_SKILL_TEST_INPUT_BYTES - used)
            used += len(raw)
            encoded[name] = base64.b64encode(raw).decode("ascii")
        body = {key: value for key, value in manifest.items() if key not in {"skill_file", "bundle_files"}}
        body.update(version=1, skill_md_content=skill.decode("utf-8"), files=encoded)
        payload = json.dumps(body, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")
        if len(payload) > MAX_SKILL_TEST_INPUT_BYTES:
            raise InputPackagingRefused()
        parts = _parts(output_path)
        parent = _parent(root_fd, parts)
        try:
            # Exclusive creation prevents a generated input from replacing the
            # skill, manifest, attachment or an input already used by a job.
            fd = os.open(parts[-1], os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600, dir_fd=parent)
            try:
                with os.fdopen(fd, "wb") as stream:
                    stream.write(payload)
                    stream.flush()
                    os.fsync(stream.fileno())
            except BaseException:
                os.unlink(parts[-1], dir_fd=parent)
                raise
        finally:
            os.close(parent)
        return {
            "input_file_path": str(PurePosixPath(output_path)),
            "input_file_sha256": hashlib.sha256(payload).hexdigest(),
            "size_bytes": len(payload),
        }
    finally:
        os.close(root_fd)


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Package referenced workspace files for canonical skill tests; prints metadata only."
    )
    parser.add_argument("manifest")
    parser.add_argument("output")
    args = parser.parse_args(argv)
    try:
        metadata = package_workspace_input(args.manifest, args.output)
    except Exception:
        print(json.dumps({"error": "skill_test_input_packaging_refused"}))
        return 1
    print(json.dumps(metadata, separators=(",", ":")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
