#!/usr/bin/env python3
"""Run an actAVA agent via the REST API: submit -> poll -> export. The batch path.

For a single run, prefer the platform MCP tools (run_agent -> wait_for_session ->
export_session): they handle pauses and re-attaching for you. Use this script
for batches, reliability sweeps and anything you want to hand someone as a file.

  export ACTAVA_API_KEY=...          # the export needs an `admin` key
  export ACTAVA_AGENT_ID=...

  python3 actava_run.py "Summarize synthetic test record 101"        # one run
  N_RUNS=20 MAX_CONCURRENCY=5 \
    python3 actava_run.py "Summarize synthetic test record 101"      # batch
  ACTAVA_SESSION_ID=<session_id> python3 actava_run.py               # re-attach to a run
  ACTAVA_FILES=claim.eml:inventory.csv \
    python3 actava_run.py "Process the attached synthetic claim"     # with files

INPUTS MUST BE SYNTHETIC. Run output is written to disk here and read back into
the coding agent's conversation; never send real customer records.

Env:
  ACTAVA_API_KEY     the key. `write` runs; `admin` exports.
  ACTAVA_AGENT_ID  the agent to run (not needed when re-attaching)
  ACTAVA_SESSION_ID  re-attach: poll this existing session instead of starting a
                   run, then export it. Use it for a run reported STILL_RUNNING.
  ACTAVA_FILES     files to attach to every run, separated by ":" (as in PATH).
                   Each goes as {name, type, data: base64}; a run then counts as
                   completed only when every file arrived intact (its name and byte
                   count in the export's files[], and in the event that handed the
                   files to the agent). Set it when re-attaching too, to verify arrival.
  ACTAVA_BASE_URL  API base (else ACTAVA_ENV's: prod, stg or dev, no default; ACTAVA_BASE is still read)
  N_RUNS           runs to fire (default 1)
  MAX_CONCURRENCY  simultaneous in flight (default 5)
  OUTDIR           export directory. Default: a folder <agent>-<YYYYmmdd-HHMMSS>
                   under $ACTAVA_RUNS_DIR, else ~/.actava/runs -- never inside the repo,
                   because exports hold run output.
  SUBMIT_RETRIES   retries on 429/502 at submit (default 5). Every attempt for one
                   run carries the same Idempotency-Key, so a submit the platform
                   accepted but answered with a 504 or a timeout is not started twice.
  RETRY_FAILED     re-run a FAILED run (or a failed submit) once (default 1). A
                   FAILED run may already have done part of its work: for an agent
                   with side effects (a write-back, a message sent), set RETRY_FAILED=0.
  RETRY_DELAY_SECS wait before that re-run (default 5)
  RUN_TIMEOUT_SECS per-run poll ceiling (default 1200)
  POLL_SECS        poll interval (default 5)
  VERSION          pin an agent version (default: promoted)

Writes OUTDIR/run_<i>.json (full export) and OUTDIR/_results.jsonl (one row per run).
A run that pauses writes OUTDIR/paused_<i>.json instead: its session id, status and
the pending action(s) -- the tool and the arguments the reviewer is shown.
When a FAILED run is re-run, its export is kept as OUTDIR/first_<i>.json and its
error_code as first_error_code, so the first-pass failure stays explained.

Statuses, as the platform reports them:
  COMPLETED, FAILED, CANCELLED, INTERRUPTED   terminal. INTERRUPTED is a stopped
                     turn, NOT an approval pause.
  PAUSED, AWAITING_APPROVAL   a person must decide. The run waits; this script
                     reports the pending decision and stops polling. PAUSED is its
                     own outcome, not a failure (exit 3, below). Decide, then
                     resume the SAME session (resume_session in the platform MCP, or
                     POST /v1/sessions/{id}/resume; a plan step waiting on an
                     approval group is decided with respond_decision instead), then
                     re-attach with ACTAVA_SESSION_ID to follow it to the end and
                     export it. Never start a fresh run.
  UNKNOWN, or anything else   reported as is, never counted as done.
  STILL_RUNNING      (this script's) the poll ceiling passed while the run was
                     still going. No new run is started: re-attach with
                     ACTAVA_SESSION_ID.

Only FAILED runs and failed submits are re-run (RETRY_FAILED). A paused,
still-running, stopped or unknown run is never re-run: a second session would
repeat whatever the first one already did (a write-back, a message sent).

A run counts as completed only when its export was saved. A COMPLETED run whose
export failed (usually a key without `admin`) is reported as "completed, export
failed", never as completed, and is not re-run.

Reports FIRST-PASS and AFTER-RETRY separately on purpose: first-pass is true
platform reliability, after-retry is operational. Merging them hides regressions.

Exit 0 when every run completed with its export (and its files, with ACTAVA_FILES);
3 when nothing failed but at least one run is paused on a person (the rest
completed); 1 otherwise; 2 on a usage error.
"""
import os, re, sys, json, time, uuid, base64, mimetypes, threading, subprocess, email.utils, urllib.parse, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed


def usage(msg):
    print(msg, file=sys.stderr)
    sys.exit(2)


def env_number(name, default, cast=int, minimum=0):
    """A numeric setting, or a usage error that names it — never a traceback."""
    raw = os.getenv(name, "").strip()
    if not raw:
        return default
    try:
        value = cast(raw)
    except ValueError:
        usage(f"{name} must be a number, not {raw!r}.")
    if value < minimum:
        usage(f"{name} must be at least {minimum}, not {raw}.")
    return value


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


if sys.argv[1:2] == ["--resolve-env"]:
    usage("Credential export was removed. Run the script directly to use project settings.")
use_project_settings()
BASE = base_from_env()
KEY = os.getenv("ACTAVA_API_KEY") or ""
AGENT = os.getenv("ACTAVA_AGENT_ID", "")
ATTACH = os.getenv("ACTAVA_SESSION_ID", "")
N_RUNS = 1 if ATTACH else env_number("N_RUNS", 1, minimum=1)
MC = env_number("MAX_CONCURRENCY", 5, minimum=1)
SUBMIT_RETRIES = env_number("SUBMIT_RETRIES", 5)
RETRY_FAILED = os.getenv("RETRY_FAILED", "1") == "1"
RETRY_DELAY = env_number("RETRY_DELAY_SECS", 5.0, cast=float)
RUN_TIMEOUT = env_number("RUN_TIMEOUT_SECS", 1200.0, cast=float, minimum=0.01)
POLL = env_number("POLL_SECS", 5.0, cast=float)
VERSION = os.getenv("VERSION", "")
FILES = [p for p in os.getenv("ACTAVA_FILES", "").split(os.pathsep) if p.strip()]


def q(value):
    """An id as one URL path segment: a '/', '?' or space in it can't change the route."""
    if str(value) in (".", ".."):
        usage(f"An id can't be {value!r}: it would change which route is called.")
    return urllib.parse.quote(str(value), safe="")

TERMINAL = ("COMPLETED", "FAILED", "CANCELLED", "INTERRUPTED")
PAUSED = ("PAUSED", "AWAITING_APPROVAL")
IN_FLIGHT = ("PENDING", "RUNNING")


def server_continues(sess):
    """A plan-section hand-off the platform continues by itself: PAUSED on one StepHandoff
    whose args carry server_continues and a deadline still ahead. Nobody acts on it, and a
    resume answers NO_PENDING_INTERRUPT. Past the deadline (or with none) a person drives it
    again. The same rule as actava-cloud's serverContinuedHandoff."""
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
RETRYABLE = ("FAILED", "SUBMIT_FAIL")


MESSAGE = " ".join(sys.argv[1:]).strip()
if not KEY:
    usage("Set ACTAVA_API_KEY first.")
if not ATTACH and not AGENT:
    usage("Set ACTAVA_AGENT_ID first (or ACTAVA_SESSION_ID to re-attach to a run).")
if not ATTACH and not MESSAGE:
    usage('Usage: python3 actava_run.py "your agent message"')


def build_attachments(paths):
    """The run body's attachments and each file's byte count, or a usage error."""
    names = [os.path.basename(p) for p in paths]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        usage(f"Two files in ACTAVA_FILES have the same name ({', '.join(dupes)}): the export "
              f"couldn't tell them apart. Rename one and run again.")
    items, sizes = [], {}
    for p in paths:
        if not os.path.isfile(p):
            usage(f"ACTAVA_FILES: no such file: {p}")
        with open(p, "rb") as f:
            raw = f.read()
        name = os.path.basename(p)
        items.append({"name": name, "type": mimetypes.guess_type(name)[0] or "application/octet-stream",
                      "data": base64.b64encode(raw).decode()})
        sizes[name] = len(raw)
    return items, sizes


ATTACHMENTS, EXPECTED_FILES = build_attachments(FILES)


def attachment_problems(exp):
    """What did not arrive, from the export: [] when every file did. Scans every event
    for the one that handed the files to the agent (never events[0])."""
    got = {f.get("filename"): f.get("file_size") for f in (exp.get("files") or []) if isinstance(f, dict)}
    seen = set()
    for run in exp.get("runs") or []:
        for ev in (run or {}).get("events") or []:
            for a in ((ev or {}).get("payload") or {}).get("attachments") or []:
                if isinstance(a, dict):
                    seen.add(a.get("name"))
    problems = []
    for name, size in EXPECTED_FILES.items():
        if name not in got:
            problems.append(f"{name}: missing from export.files[] (silently dropped)")
        elif got[name] != size:
            problems.append(f"{name}: {got[name]} bytes arrived, {size} sent")
        elif name not in seen:
            problems.append(f"{name}: stored but in no event's attachments (the agent never saw it)")
    return problems


def pending_actions(hitl):
    """The paused call(s) as [{name, args}]: what the reviewer is shown."""
    hitl = hitl if isinstance(hitl, dict) else {}
    reqs = hitl.get("action_requests")
    if isinstance(reqs, list) and reqs:
        return [{"name": r.get("name"), "args": r.get("args")} for r in reqs if isinstance(r, dict)]
    name = hitl.get("tool_name") or hitl.get("tool")
    return [{"name": name, "args": hitl.get("tool_args")}] if name else []


BATCH = uuid.uuid4().hex[:12]              # makes each run's Idempotency-Key, and the folder, unique


def default_outdir(label):
    base = os.getenv("ACTAVA_RUNS_DIR") or os.path.join(os.path.expanduser("~"), ".actava", "runs")
    label = re.sub(r"[^A-Za-z0-9_-]+", "-", label).strip("-") or "run"
    # The batch id keeps two batches started in the same second apart.
    return os.path.join(base, f"{label}-{time.strftime('%Y%m%d-%H%M%S')}-{BATCH[:6]}")


def warn_if_in_a_repo(path):
    """Exports hold run output: say so loudly when they would land in a git checkout."""
    try:
        inside = subprocess.run(["git", "-C", path, "rev-parse", "--is-inside-work-tree"],
                                capture_output=True, text=True, timeout=10).stdout.strip() == "true"
    except (OSError, subprocess.SubprocessError):
        return
    if inside:
        print(f"WARNING: the output folder {path} is inside a git repository. Exports hold run "
              f"output — keep them out of commits, or set ACTAVA_RUNS_DIR to a folder outside it.",
              file=sys.stderr)


OUTDIR = os.path.abspath(os.getenv("OUTDIR") or default_outdir(AGENT or ATTACH))
os.makedirs(OUTDIR, exist_ok=True)
warn_if_in_a_repo(OUTDIR)
RESULTS = os.path.join(OUTDIR, "_results.jsonl")
_lock = threading.Lock()
_live = {"n": 0, "max": 0}




def req(method, path, body=None, timeout=90, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(BASE + path, data=data, method=method,
                               headers={"X-API-Key": KEY, "Content-Type": "application/json", **(headers or {})})
    try:
        with api.open(r, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", "replace")
            try:
                return resp.status, json.loads(raw or "{}"), {}
            except Exception:
                return resp.status, raw, {}
    except urllib.error.HTTPError as e:
        e.close()
        return e.code, {"error": f"HTTP {e.code}"}, dict(e.headers or {})
    except Exception as e:
        return 0, {"error": f"{type(e).__name__}: {e}"}, {}


def retry_after(hdrs, fallback=5.0):
    """Retry-After in seconds, given as seconds or as an HTTP date; capped at 2 minutes."""
    raw = str(hdrs.get("Retry-After") or hdrs.get("retry-after") or "").strip()
    try:
        return min(max(float(raw), 0.0), 120.0)
    except ValueError:
        pass
    try:
        return min(max(email.utils.parsedate_to_datetime(raw).timestamp() - time.time(), 0.0), 120.0)
    except (TypeError, ValueError, IndexError, OverflowError):
        return fallback


def submit(key):
    """POST the run, honoring Retry-After on 429. Returns (session_id, http, throttled).

    Every attempt sends the same Idempotency-Key: when the platform accepted a submit
    but the answer was lost (a 504, a client timeout), the retry gets the original
    session_id back instead of starting a second run.
    """
    body = {"message": MESSAGE}
    if VERSION:
        body["version"] = VERSION
    if ATTACHMENTS:
        body["attachments"] = ATTACHMENTS
    throttled = 0
    for attempt in range(SUBMIT_RETRIES + 1):
        st, resp, hdrs = req("POST", f"/v1/agents/{q(AGENT)}/run", body, headers={"Idempotency-Key": key})
        if st in (200, 201, 202) and isinstance(resp, dict) and resp.get("session_id"):
            return resp["session_id"], st, throttled
        if st == 429:
            throttled += 1
            wait = retry_after(hdrs)
        elif st in (0, 502, 503, 504):
            wait = min(2 ** attempt, 30)
        else:
            return None, st, throttled          # 404/401/etc — don't retry
        if attempt < SUBMIT_RETRIES:
            time.sleep(wait)
    return None, st, throttled


def poll(sid):
    """Poll until terminal, paused or unrecognised. Returns (status, last session read)."""
    deadline = time.time() + RUN_TIMEOUT
    last = {}
    while time.time() < deadline:
        time.sleep(POLL)
        st, resp, _ = req("GET", f"/v1/sessions/{q(sid)}")
        if st == 0 or st == 429 or st >= 500 or not isinstance(resp, dict):
            continue                            # transient: keep polling the same session
        if st != 200:
            return "UNKNOWN", {"error": resp.get("error"), "http": st}
        last = resp
        status = str(resp.get("status") or "UNKNOWN").upper()
        if server_continues(resp):
            continue                            # a hand-off the platform continues by itself
        if status in TERMINAL or status in PAUSED:
            return status, resp
        if status not in IN_FLIGHT:
            return status, resp                 # UNKNOWN or new: stop and report it
    return "STILL_RUNNING", last


def attempt(idx, key):
    if ATTACH:
        sid, http, throttled = ATTACH, None, 0
    else:
        sid, http, throttled = submit(key)
        if not sid:
            return {"idx": idx, "session_id": None, "submit_http": http,
                    "final": "SUBMIT_FAIL", "throttled": throttled}
    with _lock:
        _live["n"] += 1
        _live["max"] = max(_live["max"], _live["n"])
    try:
        status, sess = poll(sid)
    finally:
        with _lock:
            _live["n"] -= 1
    sess = sess or {}
    row = {"idx": idx, "session_id": sid, "submit_http": http, "final": status,
           "throttled": throttled, "error_code": sess.get("error_code"),
           "error_message": str(sess.get("error_message") or sess.get("error") or "")[:200]}
    if sess.get("cost_ou") is not None:
        row["cost_ou"] = sess.get("cost_ou")
    if status in PAUSED:
        row["hitl"] = sess.get("hitl")
        row["pending"] = pending_actions(sess.get("hitl"))
        with open(os.path.join(OUTDIR, f"paused_{idx}.json"), "w") as f:
            json.dump({"session_id": sid, "status": status, "pending": row["pending"],
                       "hitl": sess.get("hitl"), "cost_ou": sess.get("cost_ou")}, f)
    # Export FAILED runs too — that's where the error taxonomy lives.
    if status in ("COMPLETED", "FAILED"):
        st, exp, _ = req("GET", f"/v1/sessions/{q(sid)}/export", timeout=180)
        row["export_ok"] = st == 200 and isinstance(exp, dict)
        if row["export_ok"]:
            with open(os.path.join(OUTDIR, f"run_{idx}.json"), "w") as f:
                json.dump(exp, f)
            if EXPECTED_FILES:
                row["attachment_problems"] = attachment_problems(exp)
                row["attachments_ok"] = not row["attachment_problems"]
            try:
                rj = (exp.get("runs") or [{}])[0].get("run_json") or {}
                tu = rj.get("token_usage") or {}
                row["in_tok"] = tu.get("input_tokens")
                row["out_tok"] = tu.get("output_tokens")
                row["model"] = rj.get("model")
            except Exception:
                pass
        else:
            row["export_http"] = st
    return row


def one(idx):
    key = f"actava-run-{BATCH}-{idx}"
    r = attempt(idx, key)
    r["first_final"] = r["final"]
    if RETRY_FAILED and r["final"] in RETRYABLE and not ATTACH:
        # A failed SUBMIT may still have been accepted: the same key returns that run
        # rather than starting another. A FAILED run is re-run deliberately, so it
        # gets a key of its own.
        retry_key = key if r["final"] == "SUBMIT_FAIL" else f"{key}-retry"
        # Keep the first attempt's export: it is where its error lives.
        first = os.path.join(OUTDIR, f"run_{idx}.json")
        if os.path.exists(first):
            os.replace(first, os.path.join(OUTDIR, f"first_{idx}.json"))
        time.sleep(RETRY_DELAY)
        r2 = attempt(idx, retry_key)
        r2["first_final"] = r["first_final"]
        r2["first_session_id"] = r.get("session_id")
        r2["first_error_code"] = r.get("error_code") or (f"http={r.get('submit_http')}" if r["final"] == "SUBMIT_FAIL" else None)
        r2["first_error_message"] = r.get("error_message")
        r2["retried"] = True
        return r2
    r["retried"] = False
    return r


def completed(r, key="final"):
    return r.get(key) == "COMPLETED" and r.get("export_ok") is True and r.get("attachments_ok") is not False


what = f"session={ATTACH} (re-attach)" if ATTACH else f"agent={AGENT}  runs={N_RUNS}  concurrency={MC}"
if FILES:
    what += f"  files={len(FILES)} ({sum(EXPECTED_FILES.values()):,} B)"
print(f"{what}  outdir={OUTDIR}/")
t0 = time.time()
rows = []
def safe_one(idx):
    """One run, and never the batch's end: a bug or a full disk becomes this run's row."""
    try:
        return one(idx)
    except Exception as e:  # noqa: BLE001 — reported in the row and the summary
        return {"idx": idx, "session_id": None, "final": "SCRIPT_ERROR", "first_final": "SCRIPT_ERROR",
                "retried": False, "error_message": f"{type(e).__name__}: {e}"[:200]}


with ThreadPoolExecutor(max_workers=MC) as ex:
    futs = {ex.submit(safe_one, i): i for i in range(N_RUNS)}
    for f in as_completed(futs):
        r = f.result()
        rows.append(r)
        with open(RESULTS, "a") as fh:
            fh.write(json.dumps(r) + "\n")
        print(f"  [{len(rows):>4}/{N_RUNS}] {r['final']:<17} {r.get('session_id') or ''} "
              f"{r.get('error_code') or ''}")

wall = time.time() - t0
n = len(rows)
# First-pass: a run that was not re-run is its own first attempt.
first = sum(1 for r in rows if not r.get("retried") and completed(r))
final = sum(1 for r in rows if completed(r))
export_failed = [r for r in rows if r.get("final") == "COMPLETED" and r.get("export_ok") is not True]
paused = [r for r in rows if r.get("final") in PAUSED]
still = [r for r in rows if r.get("final") == "STILL_RUNNING"]
unknown = [r for r in rows if r.get("final") not in TERMINAL + PAUSED + ("STILL_RUNNING", "SUBMIT_FAIL", "SCRIPT_ERROR")]
script_errors = [r for r in rows if r.get("final") == "SCRIPT_ERROR"]
billed = [r["cost_ou"] for r in rows if isinstance(r.get("cost_ou"), (int, float))]

print("\n" + "=" * 56)
print(f"wall-clock   : {wall:.0f}s")
print(f"FIRST-PASS   : {first}/{n} ({100*first/max(1,n):.1f}%)   <- platform reliability")
print(f"AFTER RETRY  : {final}/{n} ({100*final/max(1,n):.1f}%)   <- operational")
print(f"MAX in flight: {_live['max']}")
print(f"throttled    : {sum(r.get('throttled', 0) for r in rows)} (429s)")
if billed:
    print(f"billed cost  : {sum(billed):.4f} credits over {len(billed)} run(s)  ({sum(billed)/len(billed):.4f}/run)")
if export_failed:
    print(f"\ncompleted, export FAILED: {len(export_failed)}  (NOT counted as completed; "
          f"exports need an `admin` key)")
    for r in export_failed:
        print(f"   {r['session_id']}  export http={r.get('export_http')}")
lost_files = [r for r in rows if r.get("attachments_ok") is False]
if lost_files:
    print(f"\nFILES NOT ARRIVED: {len(lost_files)}  (NOT counted as completed: the agent ran without them)")
    for r in lost_files:
        print(f"   {r['session_id']}  " + "; ".join(r.get("attachment_problems") or []))
if script_errors:
    print(f"\nSCRIPT ERROR (this script, not the platform): {len(script_errors)}")
    for r in script_errors:
        print(f"   run {r['idx']}: {r.get('error_message')}")
if paused:
    print(f"\nPAUSED — a person must decide (not a failure): {len(paused)}")
    for r in paused:
        acts = r.get("pending") or []
        shown = "; ".join(f"{a.get('name')} {json.dumps(a.get('args'))[:160]}" for a in acts) or json.dumps(r.get("hitl"))[:200]
        print(f"   {r['session_id']}  {r['final']}  pending: {shown}")
    print("   The pending call's arguments are what the reviewer sees (paused_<i>.json).")
    print("   Decide, then resume the SAME session: resume_session (platform MCP) or "
          "POST /v1/sessions/{id}/resume; a plan step waiting on an approval group "
          "is decided with respond_decision instead. Do not start a new run.")
    print("   Then follow it to the end and export it:")
    for r in paused:
        print(f"   ACTAVA_SESSION_ID={r['session_id']} python3 {sys.argv[0]}    # after the decision")
if still:
    print(f"\nSTILL RUNNING at the poll ceiling: {len(still)}  (no new run was started)")
    for r in still:
        print(f"   ACTAVA_SESSION_ID={r['session_id']} python3 {sys.argv[0]}    # re-attach")
if unknown:
    print(f"\nUNKNOWN / unrecognised status: {len(unknown)}  (not counted as done)")
    for r in unknown:
        print(f"   {r.get('session_id')}  {r.get('final')}  {r.get('error_message') or ''}")
codes = {}
for r in rows:
    if r.get("final") in ("FAILED", "CANCELLED", "INTERRUPTED", "SUBMIT_FAIL"):
        k = (r.get("final"), r.get("error_code") or (f"http={r.get('submit_http')}" if r.get("final") == "SUBMIT_FAIL" else None))
        codes[k] = codes.get(k, 0) + 1
if codes:
    print("\nfailures:")
    for (st, code), c in sorted(codes.items(), key=lambda x: -x[1]):
        print(f"   {c:>4}x  {st}  error_code={code}")
first_codes = {}
for r in rows:
    if r.get("retried"):
        k = (r.get("first_final"), r.get("first_error_code"))
        first_codes[k] = first_codes.get(k, 0) + 1
if first_codes:
    print("\nfirst-pass failures that were re-run (exports kept as first_<i>.json):")
    for (st, code), c in sorted(first_codes.items(), key=lambda x: -x[1]):
        print(f"   {c:>4}x  {st}  error_code={code}")
print(f"\nexports + _results.jsonl in {OUTDIR}/")
not_done = [r for r in rows if not completed(r) and r.get("final") not in PAUSED]
if final == n and n > 0:
    sys.exit(0)
sys.exit(3 if paused and not not_done else 1)
