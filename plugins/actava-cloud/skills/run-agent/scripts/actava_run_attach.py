#!/usr/bin/env python3
"""Run an actAVA agent WITH file attachments, and verify the files actually arrived.

The stock skill script (actava_run.py) only sends {"message", "version"} and cannot
attach files. The public API *does* support attachments -- schema confirmed empirically
against stg on 2026-07-20:

    POST /v1/agents/{agent_id}/run
    {
      "message": "...",
      "version": "2",                      # optional
      "attachments": [
        {"name": "file.pdf",
         "type": "application/pdf",
         "data": "<base64, NO data: URI prefix>"}
      ]
    }

The platform normalizes each item into:
    {"kind":"document","name":...,"file_id":...,"mime_type":...,"size_bytes":null}
and surfaces it on the export as export.files[] with a real file_size.

  export ACTAVA_API_KEY=...       # the export needs an `admin` key
  export ACTAVA_AGENT_ID=...
  python3 actava_run_attach.py "Process this synthetic remittance" file1.pdf [file2.pdf ...]

  # re-attach to a run that was still going at the poll ceiling (no new run):
  ACTAVA_SESSION_ID=<session_id> python3 actava_run_attach.py "-" file1.pdf [file2.pdf ...]

THE FILES MUST BE SYNTHETIC. They and the run output land on disk and in the
coding agent's conversation; never send real customer documents.

Env:
  ACTAVA_API_KEY      the key
  ACTAVA_AGENT_ID   the agent to run (not needed when re-attaching)
  ACTAVA_SESSION_ID re-attach: poll this session instead of submitting; the files
                    are then only read for their sizes, to verify arrival
  ACTAVA_BASE_URL   API base (else ACTAVA_ENV's: prod, stg or dev, no default; ACTAVA_BASE is still read)
  VERSION           pin an agent version (default: promoted/current)
  POLL_SECS         poll interval (default 5)
  RUN_TIMEOUT_SECS  poll ceiling (default 3600 -- large PDFs are slow)
  OUTDIR            where to write the export. Default: a folder
                    <agent>-<YYYYmmdd-HHMMSS> under $ACTAVA_RUNS_DIR, else
                    ~/.actava/runs -- never inside the repo.

Statuses: COMPLETED / FAILED / CANCELLED / INTERRUPTED are terminal (INTERRUPTED is
a stopped turn, not an approval pause). PAUSED / AWAITING_APPROVAL wait on a person:
the script reports the pending decision, verifies what arrived so far and exits 1;
decide, then resume the SAME session (resume_session in the platform MCP; a plan step
waiting on an approval group is decided with respond_decision instead). UNKNOWN or an
unrecognised status is reported and exits 1. At the poll ceiling the script starts
no new run: it prints the session id to re-attach with, and exits 1.

Exit 0 only when the run COMPLETED and every file arrived intact; 1 otherwise;
2 on a usage error.

WHY THE VERIFY STEP IS NOT OPTIONAL
-----------------------------------
The attachment item schema is NOT validated at the API boundary. Sending
attachments=[{}] returns HTTP 200 and creates a session. Unknown keys and wrong
types pass straight through. So a malformed attachment does not fail at submit --
the agent just runs against no file and returns a clean-looking, empty result.
A COMPLETED status proves nothing. This script asserts arrival from the export
and exits non-zero if a file is missing or its byte count does not round-trip.
"""
import os, re, sys, json, time, base64, mimetypes, urllib.parse, urllib.request, urllib.error


def usage(msg):
    print(msg, file=sys.stderr)
    sys.exit(2)


def env_number(name, default, minimum=0.0):
    """A numeric setting, or a usage error that names it — never a traceback."""
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        value = float(raw)
    except ValueError:
        usage(f"{name} must be a number, not {raw!r}.")
    if value < minimum:
        usage(f"{name} must be at least {minimum}, not {raw}.")
    return value


def q(value):
    """An id as one URL path segment: a '/', '?' or space in it can't change the route."""
    if str(value) in (".", ".."):
        usage(f"An id can't be {value!r}: it would change which route is called.")
    return urllib.parse.quote(str(value), safe="")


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
ATTACH = os.getenv("ACTAVA_SESSION_ID", "")
VERSION = os.getenv("VERSION", "")
POLL = env_number("POLL_SECS", 5.0)
RUN_TIMEOUT = env_number("RUN_TIMEOUT_SECS", 3600.0, minimum=0.01)
TERMINAL = ("COMPLETED", "FAILED", "CANCELLED", "INTERRUPTED")
PAUSED = ("PAUSED", "AWAITING_APPROVAL")
IN_FLIGHT = ("PENDING", "RUNNING")


def server_continues(sess):
    """A plan-section hand-off the platform continues by itself: PAUSED on one StepHandoff
    whose args carry server_continues and a deadline still ahead. Nobody acts on it. Past
    the deadline (or with none) a person drives it again. Same rule as actava_run.py."""
    if str(sess.get("status") or "").upper() not in PAUSED:
        return False
    hitl = sess.get("hitl") or {}
    reqs = hitl.get("action_requests")
    if isinstance(reqs, list) and reqs:
        if len(reqs) != 1 or not isinstance(reqs[0], dict):
            return False
        name, args = reqs[0].get("name"), reqs[0].get("args")
    else:
        name, args = hitl.get("tool_name"), hitl.get("tool_args")
    if name != "StepHandoff" or not isinstance(args, dict) or args.get("server_continues") is not True:
        return False
    deadline = args.get("server_continues_deadline_ms")
    return isinstance(deadline, (int, float)) and not isinstance(deadline, bool) and deadline > time.time() * 1000


if not KEY:
    usage("Set ACTAVA_API_KEY first.")
if not ATTACH and not AGENT:
    usage("Set ACTAVA_AGENT_ID first (or ACTAVA_SESSION_ID to re-attach to a run).")
if len(sys.argv) < 2:
    usage('Usage: python3 actava_run_attach.py "message" [file ...]')

MESSAGE = sys.argv[1]
PATHS = sys.argv[2:]


def default_outdir(label):
    base = os.getenv("ACTAVA_RUNS_DIR") or os.path.join(os.path.expanduser("~"), ".actava", "runs")
    label = re.sub(r"[^A-Za-z0-9_-]+", "-", label).strip("-") or "run"
    # A random suffix keeps two runs started in the same second apart.
    return os.path.join(base, f"{label}-{time.strftime('%Y%m%d-%H%M%S')}-{os.urandom(3).hex()}")


OUTDIR = os.getenv("OUTDIR") or default_outdir(AGENT or ATTACH)


def req(method, path, body=None, timeout=300):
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
        raw = e.read().decode("utf-8", "replace")[:600]
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"error": raw}
    except Exception as e:
        return 0, {"error": f"{type(e).__name__}: {e}"}


# ---- build attachments -------------------------------------------------
attachments, expected = [], {}
# The platform and the export name a file by its basename, so two files that share
# one can't be told apart on arrival: refuse before anything is sent.
_names = [os.path.basename(p) for p in PATHS]
_dupes = sorted({n for n in _names if _names.count(n) > 1})
if _dupes:
    usage(f"Two attachments have the same name ({', '.join(_dupes)}): the export couldn't tell "
          f"them apart. Rename one and run again.")
for p in PATHS:
    if not os.path.isfile(p):
        usage(f"No such file: {p}")
    raw = open(p, "rb").read()
    name = os.path.basename(p)
    mime = mimetypes.guess_type(name)[0] or "application/octet-stream"
    attachments.append({"name": name, "type": mime,
                        "data": base64.b64encode(raw).decode()})
    expected[name] = len(raw)
    print(f"  attach {name:<40} {len(raw):>12,} B -> {len(raw)*4//3:>12,} B base64  ({mime})")

body = {"message": MESSAGE}
if VERSION:
    body["version"] = VERSION
if attachments:
    body["attachments"] = attachments

payload_mb = len(json.dumps(body)) / 1024 / 1024
if ATTACH:
    print(f"\nre-attach session={ATTACH}  files to verify={len(attachments)}  (no new run)")
else:
    print(f"\nagent={AGENT}  payload={payload_mb:.1f} MB  files={len(attachments)}")
    if payload_mb > 20:
        print("  !! payload >20 MB -- above the largest size empirically confirmed to pass ingress")

# ---- submit ------------------------------------------------------------
if ATTACH:
    sid = ATTACH
else:
    st, resp = req("POST", f"/v1/agents/{q(AGENT)}/run", body)
    if st not in (200, 201, 202) or not isinstance(resp, dict) or not resp.get("session_id"):
        print(f"SUBMIT FAILED  http={st}", file=sys.stderr)
        sys.exit(1)
    sid = resp["session_id"]
print(f"session_id : {sid}")

# ---- poll --------------------------------------------------------------
# Stops on a terminal status, a pause (a person must decide) or a status this
# script doesn't know. Never re-submits: a second session would repeat the work.
deadline = time.time() + RUN_TIMEOUT
status, sess = "STILL_RUNNING", {}
while time.time() < deadline:
    time.sleep(POLL)
    st, got = req("GET", f"/v1/sessions/{q(sid)}")
    if st == 0 or st == 429 or st >= 500 or not isinstance(got, dict):
        continue
    if st != 200:
        status, sess = "UNKNOWN", got
        break
    sess = got
    status = str(sess.get("status") or "UNKNOWN").upper()
    if server_continues(sess):
        print(f"  .. {status} (a hand-off the platform continues by itself)")
        continue
    print(f"  .. {status}")
    if status in TERMINAL or status in PAUSED or status not in IN_FLIGHT:
        break
else:
    status = "STILL_RUNNING"

print(f"\nstatus     : {status}")
if status == "STILL_RUNNING":
    print("  still running at the poll ceiling -- no new run was started. Re-attach with:")
    print(f"    ACTAVA_SESSION_ID={sid} python3 {sys.argv[0]} - {' '.join(PATHS)}")
    sys.exit(1)
if status in PAUSED:
    print(f"  a person must decide: {json.dumps(sess.get('hitl'))[:300]}")
    print("  decide, then resume the SAME session (resume_session in the platform MCP, or")
    print("  POST /v1/sessions/{id}/resume; a plan step waiting on an approval group is")
    print("  decided with respond_decision instead). Verifying what arrived so far:")
elif status not in TERMINAL:
    print("  unrecognised status -- reported, not treated as done.")

# ---- export ------------------------------------------------------------
st, exp = req("GET", f"/v1/sessions/{q(sid)}/export", timeout=600)
if st != 200 or not isinstance(exp, dict):
    print(f"EXPORT FAILED http={st} (the export needs an `admin` key) -- arrival not verified", file=sys.stderr)
    sys.exit(1)
os.makedirs(OUTDIR, exist_ok=True)
safe_sid = re.sub(r"[^A-Za-z0-9_-]", "_", str(sid))
out = os.path.join(OUTDIR, f"export_{safe_sid}.json")
with open(out, "w") as f:
    json.dump(exp, f)
print(f"export     : {out}")

run = (exp.get("runs") or [{}])[0] or {}
tu = (run.get("run_json") or {}).get("token_usage") or {}
print(f"model      : {(run.get('run_json') or {}).get('model')}")
print(f"tokens     : in={tu.get('input_tokens')} out={tu.get('output_tokens')} "
      f"cache_read={tu.get('cache_read_input_tokens')}")
print(f"tools      : {run.get('tools_counts')}")

# ---- VERIFY ATTACHMENT ARRIVAL (the whole point) -----------------------
got = {f.get("filename"): f.get("file_size") for f in (exp.get("files") or [])}
events = run.get("events") or []

# Scan ALL events for the attachment record -- do NOT hardcode events[0].
# Event ordering varies by run: a short run may open with the `user` event, while a
# longer one opens with `turn_started` and puts `user` at index 1. Indexing [0]
# produces a false "agent never saw the files" on perfectly good runs.
ev_att, ev_idx = None, None
for i, x in enumerate(events):
    a = (x.get("payload") or {}).get("attachments")
    if a:
        ev_att, ev_idx = a, i
        break

print("\nattachment verification")
print(f"  export.files[]               : {got or '(none)'}")
print(f"  events[{ev_idx}].payload.attachments : "
      f"{[a.get('name') for a in ev_att] if ev_att else '(none)'}"
      if ev_idx is not None else
      "  events[*].payload.attachments : (none found in any event)")

problems = []
for name, size in expected.items():
    if name not in got:
        problems.append(f"{name}: MISSING from export.files[] -- silently dropped")
    elif got[name] != size:
        problems.append(f"{name}: size {got[name]} != sent {size} -- corrupted in transit")
if expected and not ev_att:
    problems.append("no event carried a payload.attachments -- agent never saw the files")
else:
    seen = {a.get("name") for a in (ev_att or [])}
    for name in expected:
        if name not in seen:
            problems.append(f"{name}: in export.files[] but absent from the user event's "
                            f"attachments -- stored but not handed to the agent")

if problems:
    print("\n*** ATTACHMENT VERIFICATION FAILED ***")
    for p in problems:
        print(f"    {p}")
    sys.exit(1)

if expected:
    print(f"\n*** OK -- {len(expected)} file(s) arrived intact, byte counts round-tripped. ***")
sys.exit(0 if status == "COMPLETED" else 1)
