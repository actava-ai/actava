#!/usr/bin/env python3
"""Can the API run this agent? (Does it have a version, and is remote execution on?)

A draft agent returns 404 "Agent <id> has no promoted version" on POST .../run, and
an agent with remote execution off is refused. This answers both in ~1s instead of
discovering it partway through a batch.

  export ACTAVA_API_KEY=...
  export ACTAVA_AGENT_ID=...
  python3 check_promoted.py

By default it only READS the agent (GET /v1/agents/{id}: its versions, live
version and remote-execution switch) and starts nothing — a check must not run an
agent that writes back or sends messages. With the platform MCP, get_agent answers the
same.

  PROBE_RUN=1  also fire ONE real run as the final word. It is a REAL, billed
               session: the agent runs MESSAGE. Synthetic and harmless only.
  MESSAGE=...  the probe's message (default asks for "OK")

Exit 0 = runnable. 1 = not runnable (no version, or remote execution off).
2 = auth problem, no such agent, or the read can't tell (then try PROBE_RUN=1).
"""
import os, re, sys, json, urllib.parse, urllib.request, urllib.error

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


use_project_settings()
BASE = base_from_env()
KEY = os.getenv("ACTAVA_API_KEY") or ""
AGENT = os.getenv("ACTAVA_AGENT_ID", "")
PROBE = os.getenv("PROBE_RUN", "0") == "1" and os.getenv("DRY", "0") != "1"
MESSAGE = os.getenv("MESSAGE", "Health check: reply with OK and stop.")

if not KEY:
    sys.exit("Set ACTAVA_API_KEY first.")
if not AGENT:
    sys.exit("Set ACTAVA_AGENT_ID first.")


def req(method, path, body=None, timeout=30):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(BASE + path, data=data, method=method,
                               headers={"X-API-Key": KEY, "Content-Type": "application/json"})
    try:
        with api.open(r, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", "replace")
            try:
                return resp.status, json.loads(raw or "{}")
            except Exception:
                return resp.status, raw
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw
    except Exception as e:
        return 0, f"{type(e).__name__}: {e}"


if AGENT in (".", ".."):
    sys.exit(f"An agent id can't be {AGENT!r}: it would change which route is called.")
AGENT_PATH = urllib.parse.quote(AGENT, safe="")
print(f"agent : {AGENT}\nbase  : {BASE}\n")


def not_runnable(why, fixes):
    print(f"\n*** NOT RUNNABLE — {why}. ***")
    for line in fixes:
        print(f"    {line}")
    sys.exit(1)


NO_VERSION_FIX = [
    "Fix: create a version, then make it live:",
    "  platform MCP: create_agent_version, then set_agent_live (org admin or power user)",
    "  REST:     POST /v1/agents/{id}/versions, then POST /v1/agents/{id}/versions/{v}/live",
    "(Not 'Submit for approval': that starts a governance review instead.)",
]
REMOTE_FIX = [
    "Fix: allow the API to run it:",
    "  platform MCP: set_remote_execution {\"enabled\": true}",
    "  REST:     POST /v1/agents/{id}/remote-execution",
]

st, body = req("GET", f"/v1/agents/{AGENT_PATH}")
print(f"GET /v1/agents/{{id}} -> {st}")
if st in (401, 403):
    print(f"\n*** AUTH PROBLEM ({st}) — check ACTAVA_API_KEY. ***")
    sys.exit(2)
if st == 404:
    print("\n*** NO SUCH AGENT for this key's org — check ACTAVA_AGENT_ID and the environment. ***")
    sys.exit(2)
if st != 200 or not isinstance(body, dict):
    print(f"\n*** UNEXPECTED read — HTTP {st}. ***")
    sys.exit(2)

versions = body.get("versions") if isinstance(body.get("versions"), list) else None
live = body.get("live_version")
remote = body.get("allow_remote_execution")
for k in ("name", "agent_name", "live_version", "allow_remote_execution"):
    if k in body:
        print(f"    {k}: {body[k]}")
if versions is not None:
    print(f"    versions: {len(versions)}")

can_tell = versions is not None or "live_version" in body
if can_tell:
    if not live and not versions:
        not_runnable("no version yet: it is still a draft", NO_VERSION_FIX)
    if remote is False:
        not_runnable("remote execution is off", REMOTE_FIX)
    if not PROBE:
        runs = live or (versions[0].get("version") if versions and isinstance(versions[0], dict) else None)
        print(f"\n*** RUNNABLE (from the read) — an unpinned run executes {runs or 'the newest version'}. ***")
        print("    PROBE_RUN=1 fires one real run as the final word.")
        sys.exit(0)
elif not PROBE:
    print("\n*** CAN'T TELL from the read (an older platform?). PROBE_RUN=1 fires one real run to find out. ***")
    sys.exit(2)

print(f"\nPOST /v1/agents/{{id}}/run   (PROBE_RUN=1: a real, billed session)")
st, body = req("POST", f"/v1/agents/{AGENT_PATH}/run", {"message": MESSAGE})
txt = json.dumps(body) if isinstance(body, (dict, list)) else str(body)
print(f"  -> HTTP {st}")

if st in (200, 201, 202):
    sid = body.get("session_id") or body.get("id") if isinstance(body, dict) else None
    print("\n*** RUNNABLE — the platform accepted a run. ***")
    if sid:
        print(f"    session_id: {sid}  (the probe is a real run; stop it with interrupt_session if it matters)")
    sys.exit(0)

if st == 404 and "no promoted version" in txt:
    not_runnable("no version yet: it is still a draft", NO_VERSION_FIX)

if st == 403 and "remote" in txt.lower():
    not_runnable("remote execution is off", REMOTE_FIX)

if st in (401, 403):
    print(f"\n*** AUTH PROBLEM ({st}) — check ACTAVA_API_KEY. ***")
    sys.exit(2)

print(f"\n*** UNEXPECTED — not the promotion error. ***")
sys.exit(2)
