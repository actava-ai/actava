#!/usr/bin/env python3
"""Move files platform-mcp can't carry: a skill bundle, a knowledge document, a run's files.

platform-mcp runs on Vercel, which refuses a request or a response over 4.5 MB, so a file
over about 3 MB can't go through the MCP tools. This script sends it straight to the
platform's public API with your key, using nothing but the Python standard library. It
does the file verbs of the `actava-cloud` CLI, for anyone without the CLI, which is not
published yet. (The CLI is not on npm, and any npm package named "actava-cloud" is not
ours: never install it.)

  Settings: the project's .env (the nearest one holding ACTAVA_API_KEY, from here up to the
  project root; login.mjs writes it), else the environment: ACTAVA_API_KEY, ACTAVA_ENV
  (prod | stg | dev | local; no default: unset, the script stops), ACTAVA_BASE_URL. A shell variable that contradicts the
  project's .env stops it, sending nothing. One stderr line says which org it acts in.

  python3 platform_files.py whoami

  python3 platform_files.py skill-upload <folder | bundle.zip | SKILL.md>
  python3 platform_files.py skill-version <skill_id> <folder | bundle.zip | SKILL.md> [--yes]
  python3 platform_files.py kb-upload <file> [--agent <agent_id>]
  python3 platform_files.py files <session_id> --out <dir>
  python3 platform_files.py file <session_id> <path> --out <file>

skill-upload / skill-version: a folder must have SKILL.md at its top. It is zipped here
with the folder at the zip's root (the layout the platform asks for); hidden files,
__pycache__ and *.pyc are left out, and a file starting with #! is made executable.
skill-version without --yes shows the skill and the file and sends nothing: a version
that goes live replaces the skill for every agent that names it. Read the answer as for
import_org_skill: `in_review` waits for an org admin (approval makes it current); otherwise activate_org_skill the
version_id unless auto_activated is true.

whoami: which org, environment and base this folder's key acts in, as the platform says
(organization id and name), beside the org login.mjs recorded. Compare it with the MCP
connection's whoami before changing anything: a different org means the connection is
signed in to another org than this project's.

files / file: a run's workspace files, binary too, each at its own path. A file the
platform won't serve, or whose path would land outside the folder, is listed as
skipped; then the exit code is 1.

Deletes are not here: removing a skill or a document is the dashboard's, or the CLI's.

THE FILES MUST BE SYNTHETIC: never upload or download real customer records.

Prints the platform's answer as JSON on stdout, progress on stderr. Exit 0 on success,
1 when the platform refused or something was skipped, 2 on a usage error (nothing sent).
"""
import base64
import io
import json
import mimetypes
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid
import zipfile

# ---- which org: the project folder decides -------------------------------------------
# Same rules as the actava-cloud CLI (src/dotenv.ts in platform-mcp), keep them in step, but for
# one: these scripts have no default environment (NO_ENV below).
# The nearest .env holding ACTAVA_API_KEY, from the folder this runs in up to the project root
# (the folder with .git), never the home folder's own: its key, environment, base and org are used
# together, and a shell variable that says otherwise stops the script. No such .env: the
# shell's key, else the key login.mjs saved for every folder (~/.actava/credentials.env). Never a keychain.
os.umask(0o077)  # Run data and downloads are private to the current user.
SETTINGS = ("ACTAVA_API_KEY", "ACTAVA_ENV", "ACTAVA_BASE_URL", "ACTAVA_KEY_ORG_ID", "ACTAVA_ORG_NAME", "ACTAVA_ORG_ID")
BASES = {"local": "http://localhost:8080", "dev": "https://api.dev.actava.ai", "stg": "https://api.stg.actava.ai", "prod": "https://api.actava.ai"}
# No default environment. Customers build in a test org on production; ACTAVA's own team also has
# stg and dev. Which one is the project's to say, never the script's to guess.
NO_ENV = (
    "No ACTAVA environment is set: ACTAVA_ENV is unset and the project's .env doesn't name one,"
    " so nothing was sent. Say which environment the project uses: export ACTAVA_ENV=prod (or stg,"
    " dev), or sign in once with login.mjs (curl -fsSL https://cloud.actava.ai/login.mjs | node --input-type=module -), which saves it for"
    " every folder. whoami names the environment the MCP connection uses.\n"
)


def read_env_file(path):
    """NAME=value lines of a .env file, read as Node's parseEnv reads them (the CLI's reader): a
    quoted value up to its closing quote, otherwise up to the first #."""
    values = {}
    try:
        with open(path, encoding="utf-8") as f:
            lines = f.read().splitlines()
    except (OSError, UnicodeDecodeError):
        return values
    for line in lines:
        m = re.match(r"^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$", line)
        if not m:
            continue
        v = m.group(2).strip()
        end = v.find(v[0], 1) if v and v[0] in "\"'`" else -1
        values[m.group(1)] = v[1:end] if end > 0 else v.split("#", 1)[0].strip()
    return values


def project_env(cwd=None):
    """(path, values) of the nearest .env holding ACTAVA_API_KEY, up to the project root; else (None, None)."""
    d = os.path.abspath(cwd or os.getcwd())
    home = os.path.abspath(os.path.expanduser("~"))
    while d != home:
        path = os.path.join(d, ".env")
        if os.path.isfile(path):
            values = read_env_file(path)
            if values.get("ACTAVA_API_KEY", "").strip():
                return path, values
        if os.path.exists(os.path.join(d, ".git")):
            break
        up = os.path.dirname(d)
        if up == d:
            break
        d = up
    return None, None


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """An API key belongs only to the selected API origin."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


api = urllib.request.build_opener(NoRedirect())


def base_from_env():
    """Validate the destination before reading attachments or sending a key."""
    base = os.getenv("ACTAVA_BASE_URL") or os.getenv("ACTAVA_BASE") or ""
    if base:
        try:
            parsed = urllib.parse.urlsplit(base)
            host = parsed.hostname
            port = parsed.port  # raises for malformed and out-of-range ports
            local = host in ("localhost", "127.0.0.1", "::1")
            if (not host or parsed.username is not None or port == 0 or
                    not (parsed.scheme == "https" or parsed.scheme == "http" and local) or
                    any(c in base for c in "?#\\") or re.search(r"[\x00-\x20\x7f]", base)):
                raise ValueError()
        except ValueError:
            sys.stderr.write("ACTAVA_BASE_URL must be an HTTPS URL without credentials, query or fragment. "
                             "Plain HTTP is allowed only on loopback. Nothing was sent.\n")
            sys.exit(2)
        return base.rstrip("/")
    env = (os.getenv("ACTAVA_ENV") or "").strip()
    if not env:
        sys.stderr.write(NO_ENV)
        sys.exit(2)
    if env not in BASES:
        sys.stderr.write("ACTAVA_ENV must be local, dev, stg or prod\n")
        sys.exit(2)
    return BASES[env]


def use_project_settings():
    """Puts the project's settings in the environment (or keeps the environment's), and says on
    stderr which org, environment and base, and where the key came from. Exits 2, sending
    nothing, when the shell contradicts the project's .env."""
    path, found = project_env()
    saved = False
    if not path and not (os.environ.get("ACTAVA_API_KEY") or "").strip():
        # No project .env and no key in the shell: the key login.mjs saved for every folder
        # ($ACTAVA_HOME/credentials.env, else ~/.actava/credentials.env), so one sign-in covers every project.
        sp = os.path.join(os.environ.get("ACTAVA_HOME") or os.path.join(os.path.expanduser("~"), ".actava"), "credentials.env")
        sv = read_env_file(sp) if os.path.isfile(sp) else {}
        if sv.get("ACTAVA_API_KEY", "").strip():
            path, found, saved = sp, sv, True
    where = "key from the environment"
    if path:
        values = {n: found[n].strip() for n in SETTINGS if found.get(n, "").strip()}
        # The project's .env names no environment (login.mjs always writes one): the shell's
        # ACTAVA_ENV may say it. Never a default: base_from_env stops when nothing does.
        if "ACTAVA_ENV" not in values and (os.environ.get("ACTAVA_ENV") or "").strip():
            values["ACTAVA_ENV"] = os.environ["ACTAVA_ENV"].strip()
        if "ACTAVA_BASE_URL" not in values and values.get("ACTAVA_ENV") in BASES:
            values["ACTAVA_BASE_URL"] = BASES[values["ACTAVA_ENV"]]
        shown = os.path.relpath(path)
        for n in SETTINGS:
            shell = (os.environ.get(n) or "").strip()
            mine = values.get(n, "")
            if shell and (shell.rstrip("/") != mine.rstrip("/") if n == "ACTAVA_BASE_URL" else shell != mine):
                sys.stderr.write(
                    f"{shown} holds this project's ACTAVA settings, and the shell sets {n} to something else"
                    f" (another org's or another environment's, perhaps). Nothing was sent. Unset it (unset {n})"
                    " to use the project's, or run this outside the project.\n")
                sys.exit(2)
        legacy = (os.environ.get("ACTAVA_BASE") or "").strip().rstrip("/")
        if legacy and legacy != values.get("ACTAVA_BASE_URL", "").rstrip("/"):
            sys.stderr.write(
                f"{shown} holds this project's ACTAVA settings, and the shell sets ACTAVA_BASE (the older name"
                " for ACTAVA_BASE_URL) to another base. Nothing was sent. Unset it (unset ACTAVA_BASE) to use"
                " the project's, or run this outside the project.\n")
            sys.exit(2)
        os.environ.pop("ACTAVA_BASE", None)
        os.environ.update(values)
        where = "your saved key" if saved else f"key from {shown}"
    if os.environ.get("ACTAVA_API_KEY") and os.environ.get("ACTAVA_SETTINGS_SHOWN") != "1":
        org = (os.environ.get("ACTAVA_ORG_NAME") or "").strip() or "org name not recorded (run whoami)"
        origin = urllib.parse.urlsplit(base_from_env())
        sys.stderr.write(f"ACTAVA: {org} ({(os.environ.get('ACTAVA_ENV') or '').strip() or 'ACTAVA_BASE_URL'}, {origin.scheme}://{origin.netloc}), {where}\n")
MAX_SKILL_FILES = 200
SAFE_NAME = re.compile(r"[^A-Za-z0-9._-]+")
# Control characters and the invisible formatting ones (bidi overrides, zero-width).
BAD_PATH = re.compile("[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]")


def log(msg):
    print(msg, file=sys.stderr)


def die(msg, code=2):
    log(msg)
    sys.exit(code)


def out(obj):
    print(json.dumps(obj, indent=2, ensure_ascii=False))


# ---- the platform ------------------------------------------------------------
def base_url():
    return base_from_env()


def api_key():
    key = (os.environ.get("ACTAVA_API_KEY") or "").strip()
    if not key:
        die("no ACTAVA key: sign in from the project folder with the MCP server's /login.mjs (step 4 of its /setup.md), or set ACTAVA_API_KEY")
    return key


class PlatformError(Exception):
    def __init__(self, status, detail):
        # Keep structured detail for known recovery paths. Never echo a response body.
        super().__init__(f"HTTP {status}" if status else "Connection failed")
        self.status = status
        self.detail = detail


def request(method, path, query=None, body=None, content_type=None, raw=False, timeout=120):
    # An id of "." or ".." would change which route the URL reaches: refuse before sending.
    if any(seg in (".", "..") for seg in path.split("/")):
        die('an id can\'t be "." or "..": it would change which route is called. Nothing was sent.')
    url = base_url() + path + ("?" + urllib.parse.urlencode(query) if query else "")
    headers = {"X-API-Key": api_key(), "Accept": "application/json", "User-Agent": "actava-cloud-files"}
    data = None
    if body is not None:
        if content_type:
            data = body
            headers["Content-Type"] = content_type
        else:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with api.open(req, timeout=timeout) as resp:
            payload = resp.read()
            if raw:
                return payload, resp.headers.get("Content-Type")
            return json.loads(payload.decode() or "null")
    except urllib.error.HTTPError as e:
        text = e.read(8192).decode(errors="replace")
        e.close()
        try:
            parsed = json.loads(text)
            detail = parsed.get("detail", parsed) if isinstance(parsed, dict) else parsed
        except ValueError:
            detail = text[:500]
        raise PlatformError(e.code, detail if isinstance(detail, str) else json.dumps(detail)) from None
    except (urllib.error.URLError, OSError, ValueError) as e:
        raise PlatformError(0, type(e).__name__) from None


def quote(seg):
    return urllib.parse.quote(seg, safe="")


# ---- skills ------------------------------------------------------------------
def bundle_folder(name):
    stem = SAFE_NAME.sub("-", re.sub(r"\.zip$", "", name, flags=re.I))
    stem = re.sub(r"^[.-]+|-+$", "", stem)
    return stem or "skill"


def zip_folder(root):
    """(filename, bytes) for a skill folder: the folder at the zip's root, SKILL.md first."""
    folder = bundle_folder(os.path.basename(os.path.abspath(root)))
    files = []
    links = []
    for dirpath, dirnames, filenames in os.walk(root):
        links += [os.path.relpath(os.path.join(dirpath, d), root).replace(os.sep, "/") for d in dirnames if os.path.islink(os.path.join(dirpath, d))]
        dirnames[:] = sorted(d for d in dirnames if not d.startswith(".") and d != "__pycache__" and not os.path.islink(os.path.join(dirpath, d)))
        for name in sorted(filenames):
            if name.startswith(".") or name.endswith(".pyc"):
                continue
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            # A link (creds -> ~/.aws/credentials) is never followed into an upload.
            if os.path.islink(full):
                links.append(rel)
                continue
            if BAD_PATH.search(rel):
                die(f"{rel!r} has a control or invisible character in its name; rename it. Nothing was sent.")
            files.append((rel, full))
    if links:
        log(f"  left out {len(links)} symbolic link(s), never followed into an upload: {', '.join(links)}")
    if not any(rel == "SKILL.md" for rel, _ in files):
        die(f"{root}: no SKILL.md at the folder's top. Nothing was sent.")
    if len(files) > MAX_SKILL_FILES:
        die(f"{len(files)} files is more than {MAX_SKILL_FILES}: is this the skill's folder? Nothing was sent.")
    files.sort(key=lambda f: (f[0] != "SKILL.md", f[0]))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for rel, full in files:
            with open(full, "rb") as fh:
                data = fh.read()
            info = zipfile.ZipInfo(f"{folder}/{rel}", date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3  # Unix, so the mode below is read
            info.external_attr = ((0o100755 if data[:2] == b"#!" else 0o100644) & 0xFFFF) << 16
            z.writestr(info, data)
    log(f"  zipped {len(files)} file(s) from {os.path.basename(os.path.abspath(root))}/ as {folder}.zip: "
        + ", ".join(f"{folder}/{rel}" for rel, _ in files))
    return f"{folder}.zip", buf.getvalue()


def skill_file(path):
    if os.path.isdir(path):
        return zip_folder(path)
    if not os.path.isfile(path):
        die(f"{path}: no such file or folder")
    name = os.path.basename(path)
    if not name.lower().endswith((".md", ".zip")):
        die(f"{name}: a skill is a SKILL.md, a .zip bundle or a folder with a SKILL.md")
    with open(path, "rb") as fh:
        return name, fh.read()


def skill_body(name, data):
    return {"filename": name, "content_base64": base64.b64encode(data).decode()}


def skill_next(result):
    if not isinstance(result, dict):
        return
    if result.get("status") == "in_review":
        log(f"  in review (decision {result.get('decision_id')}): an org admin decides it in the dashboard; approving it makes it current (activate_org_skill refuses it until then)")
    elif not result.get("auto_activated"):
        log(f"  not live yet: activate_org_skill {{\"skill_id\": \"{result.get('skill_id')}\", \"version_id\": \"{result.get('version_id')}\"}}")
    if result.get("saved_as_separate_skill"):
        log("  saved_as_separate_skill: the name is held elsewhere (often: already promoted). Don't wire this new key by accident.")


def cmd_skill_upload(args):
    if len(args) != 1:
        die("usage: platform_files.py skill-upload <folder | bundle.zip | SKILL.md>")
    name, data = skill_file(args[0])
    log(f"  upload {name} {len(data)} B to your My skills")
    result = request("POST", "/v1/external/organization/skills/import", body=skill_body(name, data))
    out(result)
    skill_next(result)


def cmd_skill_version(args):
    yes = "--yes" in args
    rest = [a for a in args if a != "--yes"]
    if len(rest) != 2:
        die("usage: platform_files.py skill-version <skill_id> <folder | bundle.zip | SKILL.md> [--yes]")
    skill_id, path = rest
    name, data = skill_file(path)
    if not yes:
        listed = request("GET", "/v1/external/organization/skills")
        items = listed.get("items", []) if isinstance(listed, dict) else []
        skill = next((s for s in items if isinstance(s, dict) and s.get("id") == skill_id), {"id": skill_id, "note": "not in the org's skill list"})
        out({"skill": skill, "file": name, "size_bytes": len(data)})
        log("not uploaded: a version that goes live replaces this skill for every agent that names it, and no route lists "
            f"the version to go back to. Re-run with --yes to upload {name} as {skill_id}'s next version.")
        sys.exit(2)
    log(f"  upload {name} {len(data)} B as the next version of {skill_id}")
    result = request("POST", f"/v1/external/organization/skills/{quote(skill_id)}/versions", body=skill_body(name, data))
    out(result)
    skill_next(result)


# ---- knowledge base ----------------------------------------------------------
def cmd_kb_upload(args):
    agent = None
    rest = []
    it = iter(args)
    for a in it:
        if a == "--agent":
            agent = next(it, None) or die("--agent expects an agent id")
        else:
            rest.append(a)
    if len(rest) != 1:
        die("usage: platform_files.py kb-upload <file> [--agent <agent_id>]")
    path = rest[0]
    if not os.path.isfile(path):
        die(f"{path}: no such file")
    name = os.path.basename(path)
    with open(path, "rb") as fh:
        data = fh.read()
    boundary = uuid.uuid4().hex
    ctype = mimetypes.guess_type(name)[0] or "application/octet-stream"
    safe = name.replace('"', "_").replace("\r", "_").replace("\n", "_")
    parts = [f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{safe}"\r\nContent-Type: {ctype}\r\n\r\n'.encode(), data, b"\r\n"]
    if agent:
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="agent_id"\r\n\r\n{agent}\r\n'.encode())
    parts.append(f"--{boundary}--\r\n".encode())
    log(f"  upload {name} {len(data)} B to {'agent ' + agent if agent else 'the organization'}'s knowledge base")
    try:
        result = request("POST", "/v1/external/knowledge-base/files", body=b"".join(parts), content_type=f"multipart/form-data; boundary={boundary}")
    except PlatformError as e:
        # An organization that keeps its documents in Files has no knowledge base: not a failed
        # upload to retry. The document goes into a folder the agent uses instead.
        if e.status == 409 and "kb_retired_use_folders" in str(e.detail):
            die("409 kb_retired_use_folders: this organization keeps its documents in Files, not the Knowledge Base. "
                "Nothing was added. Put the document in a folder in Files and let the agent use that folder "
                "(MCP: upload_folder_file, then set_agent_folders; or the app: Files, then the agent's Builder).", 1)
        raise
    out(result)
    if agent and isinstance(result, dict) and result.get("scope") == "organization":
        log("WARNING: agent_id was sent but the platform filed the document org-wide: every agent with kb_scopes "
            "\"organization\" reads it. Remove it in the dashboard if that is not what you meant.")
        sys.exit(1)
    log("  indexing is asynchronous: get_knowledge_file follows ingestion_status to \"ready\"")


# ---- a run's files -----------------------------------------------------------
def flag_value(args, name):
    if name not in args:
        return None, args
    i = args.index(name)
    if i + 1 >= len(args) or args[i + 1].startswith("--"):
        die(f"{name} expects a value")
    return args[i + 1], args[:i] + args[i + 2:]


def read_file(sid, path):
    return request("GET", f"/v1/sessions/{quote(sid)}/files/content", query={"path": path}, raw=True)


def cmd_files(args):
    dest, rest = flag_value(args, "--out")
    if len(rest) != 1 or not dest:
        die("usage: platform_files.py files <session_id> --out <dir>")
    sid = rest[0]
    listing = request("GET", f"/v1/sessions/{quote(sid)}/files")
    if not isinstance(listing, dict):
        die(f"the platform's file listing was not an object: {type(listing).__name__}", 1)
    root = os.path.realpath(dest)
    max_bytes = listing.get("max_bytes") if isinstance(listing.get("max_bytes"), int) else None
    saved, skipped = [], []
    for f in listing.get("files") if isinstance(listing.get("files"), list) else []:
        path = f.get("path") if isinstance(f, dict) else None
        target = os.path.realpath(os.path.join(root, path)) if isinstance(path, str) and path and not os.path.isabs(path) else None
        if not target or not target.startswith(root + os.sep):
            skipped.append({"path": path, "reason": "its path would land outside the folder"})
            continue
        size = f.get("size_bytes")
        if max_bytes is not None and isinstance(size, int) and size > max_bytes:
            skipped.append({"path": path, "reason": f"{size} bytes, over the {max_bytes} bytes the platform serves per file"})
            continue
        try:
            data, _ = read_file(sid, path)
        except PlatformError as e:
            skipped.append({"path": path, "reason": str(e)})
            continue
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "wb") as fh:
            fh.write(data)
        saved.append({"path": path, "size_bytes": len(data)})
        log(f"  {path} {len(data)} B")
    unaddressable = listing.get("unaddressable_count") or 0
    report = {"session_id": sid, "saved_to": root, "saved": saved, "skipped": skipped}
    if unaddressable:
        report["unaddressable_count"] = unaddressable
    if listing.get("unavailable_reason"):
        report["unavailable_reason"] = listing["unavailable_reason"]
    out(report)
    if skipped or unaddressable or listing.get("unavailable_reason"):
        log(f"  incomplete: {len(skipped)} skipped")
        sys.exit(1)


def cmd_file(args):
    dest, rest = flag_value(args, "--out")
    if len(rest) != 2 or not dest:
        die("usage: platform_files.py file <session_id> <path> --out <file>")
    sid, path = rest
    data, ctype = read_file(sid, path)
    with open(dest, "wb") as fh:
        fh.write(data)
    log(f"  {path} {len(data)} B -> {dest}")
    out({"session_id": sid, "path": path, "saved_to": dest, "size_bytes": len(data), "content_type": ctype})


def cmd_whoami(args):
    if args:
        die("usage: platform_files.py whoami")
    path, _ = project_env()
    me = request("GET", "/v1/external/organization/whoami")
    org = me.get("organization") if isinstance(me, dict) else None
    recorded = {k: os.environ[n] for k, n in (("id", "ACTAVA_KEY_ORG_ID"), ("name", "ACTAVA_ORG_NAME")) if os.environ.get(n)}
    out({
        "environment": (os.environ.get("ACTAVA_ENV") or "").strip() or None,
        "api_base": base_url(),
        "key_from": os.path.relpath(path) if path else "environment",
        "organization": {"id": org.get("id"), "name": org.get("name")} if isinstance(org, dict) else None,
        "recorded_organization": recorded or None,
    })
    if recorded.get("id") and isinstance(org, dict) and org.get("id") and recorded["id"] != org.get("id"):
        log("warning: the key acts in another org than the one recorded beside it: run login.mjs again in this folder.")
        sys.exit(1)


COMMANDS = {
    "whoami": cmd_whoami,
    "skill-upload": cmd_skill_upload,
    "skill-version": cmd_skill_version,
    "kb-upload": cmd_kb_upload,
    "files": cmd_files,
    "file": cmd_file,
}


def main(argv):
    if not argv or argv[0] in ("-h", "--help", "help") or argv[0] not in COMMANDS:
        print(__doc__, file=sys.stderr)
        sys.exit(0 if argv and argv[0] in ("-h", "--help", "help") else 2)
    use_project_settings()  # which org: the project's .env, else the environment
    api_key()  # before reading anything: without a key there is nothing to do
    base_url()
    try:
        COMMANDS[argv[0]](argv[1:])
    except PlatformError as e:
        hint = {
            0: "Check the API origin, network and response format.",
            401: "Sign in again and check the selected environment.",
            403: "Check the key's permissions and organization with whoami.",
            404: "Check the resource and organization.",
            429: "Wait before retrying. Check for a previous write first.",
        }.get(e.status, "Check the command and the target resource before retrying.")
        if 300 <= e.status < 400:
            hint = "Redirect refused. Use the direct API origin."
        log(f"Request failed ({e}). {hint}")
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1:])
