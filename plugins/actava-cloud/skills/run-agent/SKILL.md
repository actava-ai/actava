---
name: "run-agent"
description: "Deploy and exercise an ACTAVA agent end to end from Claude Code or Codex over the platform MCP server — import an agent JSON, enable remote execution, make a version live, then run it (single runs with the platform MCP tools, batches with the bundled scripts), with or without file attachments, poll status, resume approval pauses, export run history, and analyze the exports. Use when the user wants to import/deploy/promote/version an ACTAVA (ACTAVA) agent, run an agent from the API or a script, send files/PDFs/attachments to an agent run, load-test or batch-run an agent, check why an agent run failed, or pull token/credit/tool-call data out of run exports. Runs in the environment the connection and the project use (whoami and the project's .env say which; a customer's is production), in a test org, never assuming one."
---

# ACTAVA agent ops

Deploying an agent and driving it, from a coding agent and from scripts. Written
from a real deployment campaign; the **Gotchas** section is the part that saves
hours, so read it before the walkthrough.

**Use the platform MCP tools.** If they aren't connected, stop and tell the user how
to connect (Claude Code, Codex, or a connector in Claude Desktop for Cowork; the steps for each are at `https://cloud.actava.ai/install`): the server is
`https://cloud.actava.ai/prod`, with their own key for their test org as
`Authorization: Bearer <ACTAVA_API_KEY>`.

**Which environment, which org.** Run in the environment the connection and the project
use, never one you pick: `whoami` names it (`environment`), and the project's `.env` names
the project's (`ACTAVA_ENV`). For a customer that is production; ACTAVA's own team
usually works on its staging environment. Imports, go-live and test runs belong in a
**test org**, never in an org that serves real users: for an agent that does, the
release goes through `release-version`, which asks before each write.

**Run output enters this conversation, and the scripts write it to disk.** Use
synthetic inputs for every run and every batch; never paste or fetch real
customer records.

**Is this pack current?** This skill is part of **actava-cloud 0.10.2**. Once per session,
when the platform MCP tools are connected, call `whoami` and read `plugins.latest`: if
it names a newer actava-cloud, tell the user once, with the update in `plugins.update`,
then carry on. The tools themselves are already current.

**Is this the project's org?** Once per session, before the first change, check that this
MCP connection acts in the project's org. The project folder's `.env` (`login.mjs` writes it)
names that org: run `python3 <create-agent skill>/scripts/platform_files.py whoami` in the project folder and read its
`organization` (the CLI and the pack's scripts also print `ACTAVA: <org> (<env>, <base>), key
from <file>` on stderr). Compare its `organization.id` with the one `whoami` names here. If they
differ, stop before changing anything: this connection is signed in to another org than the
project's. Tell the user both org names. In Claude Code, `login.mjs` run in the project folder
registers the connection for that folder so it uses the folder's key (then a new session
there, and accept the folder's trust prompt); in another app, sign its ACTAVA connection in to the
project's org. Never open `.env` to check. If the folder has no ACTAVA `.env`, nothing ties it to an
org: the connection is the app's own (`whoami`'s `connection.key_source` reads `app`), so it acts in
whichever org the app last signed in to. Don't carry on silently. Before the first change, tell the
user the org and environment `whoami` names, and change nothing until they confirm that org, or run
`login.mjs` in the folder (step 4 of `/setup.md`) to give it its own key in the org they sign in to.
If the user says the work spans orgs, carry on.

**A project `.env`.** When code in this project will call ACTAVA itself (an app, a script, a test
harness, CI, a deployment's environment variables) and the folder has no ACTAVA `.env` yet, make one
without waiting to be asked: run `curl -fsSL https://cloud.actava.ai/login.mjs | node --input-type=module - --env <env>`
in the project folder, with `<env>` the environment `whoami` names. If it says it is signing in to
replace the saved key, or opens a browser, stop it and ask the user first: that is a new sign-in, not a
copy. Signed in already, it copies the saved key to `./.env` (with `ACTAVA_ENV`,
`ACTAVA_BASE_URL` and the org) with no browser, adds `.env` to `.gitignore`, keeps the copy current when
the key is renewed, and never prints the key. It leaves a `.env` that holds a key of its own alone.
Never open `.env` afterwards; tell the user it's there, and that an app they deploy should get a
dedicated key from the API Keys page instead of this one (theirs, admin, and it expires).

## Tools

The platform MCP tools this skill uses:

- Make it runnable: `list_agents`, `get_agent`, `import_agent`,
  `export_agent`, `set_remote_execution`, `create_agent_version`,
  `preview_agent_live`, `set_agent_live`
- Run: `run_agent`, `wait_for_session`, `get_session`, `continue_session`,
  `resume_session`, `interrupt_session`
- Read results: `list_session_files`, `read_session_file`, `export_session`

## The two halves

1. **Make it runnable** — import, enable remote execution, make a version live.
2. **Drive it** — single runs with the MCP tools; batches, reliability sweeps and
   anything you hand someone as a file with the scripts in `scripts/`.

An agent with no version returns `404 has no promoted version`, so half 1 must
complete before half 2 does anything.

---

## Half 1 — make it runnable

### Import an agent JSON

`import_agent` with the card as `card_json`. **Import branches on whether the
name already exists:**

- **Name is new** → creates a new agent with a new ID (`agent_card_id`).
- **Name already exists** → a 409, unless `force_upgrade: true`, which archives
  the current version (it stays in the agent's history, so this is recoverable)
  and upgrades the existing agent. It is a mutation of existing state, so
  confirm before doing it on a shared org.

Either way, **read `agent_card_id` from the result and echo it.** Do not assume
which branch you got. Read `structured_warnings`: a `dropped` or `substituted`
item on tools, MCP servers, skills, KB scopes or the model means the agent is
weaker than the file — fix the cause and import again before running anything.

### Enable remote execution

`set_remote_execution` with `enabled: true`. An imported agent lands with it
**off** unless the card sets `allow_remote_execution: true` (and the key may grant
it), and the API cannot trigger the agent without it. The import's `next_steps`
say whether it still needs this.

### Make a version live

`create_agent_version` → `preview_agent_live` (what going live changes: tools
and approval gates added or removed) → `set_agent_live`. Going live needs the
key's owner to be an org admin; a developer's key gets a 403 telling it to
submit for approval.

**Do not use "Submit for approval" for this.** It starts a two-step governance
flow that locks a version snapshot, notifies the org admin, and runs a
benchmark — and it blocks on a schedule decision. It is the wrong branch for
simply making an agent runnable.

### Promoted is not the same as live

A promoted version that isn't live still runs by ID, but `list_agents` (and
`GET /v1/agents`) defaults to `include_non_live=false` and **will not list
it**. Harnesses that discover agents rather than hardcoding the ID will come up
empty. Pass `include_non_live: true`.

### Verify before spending anything

`get_agent` shows `live_version`, the versions and the `model` a run executes.
The authoritative check is a run the platform accepts:

```bash
export ACTAVA_API_KEY=...
export ACTAVA_AGENT_ID=<id>
python3 scripts/check_promoted.py
```

Exit 0 runnable / 1 not runnable (no version, or remote execution off) / 2
auth, no such agent, or the read can't tell. By default it only **reads** the
agent and starts nothing — a check must not run an agent that writes back or
sends messages. `PROBE_RUN=1` adds one real, billed run as the final word, with a
synthetic, harmless `MESSAGE`.

---

## Half 2 — drive it

### Single runs: the MCP tools

`run_agent` → `wait_for_session` (call again while it hasn't settled; it polls
within a bounded budget) → read the result with `get_session` (`output` /
`output_text`, `cost_ou`), `list_session_files` / `read_session_file`, and
`export_session` (admin key) for the full trace.

**Statuses:**

- `COMPLETED`, `FAILED`, `CANCELLED`, `INTERRUPTED` — terminal. `INTERRUPTED` is
  a stopped turn, **not** an approval wait.
- `PAUSED`, `AWAITING_APPROVAL` — a person must decide (`hitl` on the session
  read). Show the user the pending decision, then do what `wait_for_session`'s
  next step says on the **same** session: `resume_session`, or for a plan step
  waiting on an approval group, `respond_decision` by one of its approvers (the
  run then continues by itself). It never clears on its own, and a fresh run would repeat
  whatever the first one already did. **Except** a plan's section boundary: a
  `PAUSED` on a `StepHandoff` stamped `server_continues` (with a deadline still
  ahead) is the platform continuing by itself. `wait_for_session` polls through
  it and the scripts below do too; a resume answers `NO_PENDING_INTERRUPT`.
- `UNKNOWN` — stop and report it; never treat it as done.

`continue_session` sends another turn to the same session; `interrupt_session`
stops the running turn.

### Batches: the scripts

The scripts are in this skill's own `scripts/` folder. Run them by that folder's
full path (the skill's base directory), not relative to the project you are
working in: `python3 scripts/actava_run.py` only works from inside the skill
folder. Below, `scripts/` means that folder.

**Where the key comes from.** The project folder decides the org. Every script uses the nearest
`.env` holding `ACTAVA_API_KEY`, from the folder it runs in up to the project root (the file
`login.mjs` writes), and takes its key, environment, base and org together; a shell variable that
says otherwise stops it before anything is sent (unset it). With no such `.env`, the environment
(Cowork, CI). Never the home folder's `.env`, never a keychain. The first stderr line says which org:
`ACTAVA: <org> (<env>, <base>), key from <file>`. Run the scripts from the project folder.

**Any environment, never a default.** Every script reads its API base from `ACTAVA_BASE_URL`,
else `ACTAVA_ENV`'s (`prod`, `stg` or `dev`): `actava_run.py`, `actava_run_attach.py`,
`check_promoted.py` and `run_and_verify.sh` alike. With neither set, in the shell or the
project's `.env`, a script stops before sending anything and says how to set one
(`export ACTAVA_ENV=prod`, or `login.mjs --env <prod|stg|dev>` in the project folder). Set
it to the environment the MCP session uses (`whoami`'s `environment`), or to `whoami`'s
`connection.api_base` when it has one (a local stack, e.g. `ACTAVA_BASE_URL=http://localhost:8080`).
The key must belong to an org on that same base; a `.env` that `login.mjs` wrote already holds
the pair. The older name `ACTAVA_BASE` is still read.

**In Cowork** the scripts run in Cowork's sandbox, not on the user's machine: it
needs network access to the `ACTAVA_BASE_URL` host (HTTP `0` / "Tunnel connection
failed" means it has none — do single runs with the MCP tools instead; a local stack
on the user's machine is out of its reach), results
land in the sandbox's `~/.actava/runs` (hand the user what they need from them),
and there is no desktop notification.

The API base is `ACTAVA_BASE_URL` (production is `https://api.actava.ai`; there is no default), auth header `X-API-Key` (or
`Authorization: Bearer`). The machine-readable contract is
`https://cloud.actava.ai/openapi.json`; check it before guessing at a payload.
Key permissions: `read` (list/status/results/files), `write` (run, continue,
resume), `admin` (session export), `inference` (chat completions / models
gateway).

| Call | Purpose |
|---|---|
| `GET /v1/agents?include_non_live=` | list agent cards |
| `POST /v1/agents/{agent_id}/run` | start → `{session_id}` |
| `POST /v1/sessions/{session_id}/continue` | next user turn in the same session |
| `GET /v1/sessions/{session_id}` | poll → `{status, error_code, error_message, hitl, cost_ou}` |
| `GET /v1/sessions/{session_id}/export` | full run history JSON (admin key) |
| `POST /v1/sessions/{session_id}/resume` | clear a HITL pause |

Run body:

```json
{
  "message": "Summarize synthetic test record 101",
  "project_id": "project_123",
  "version": "3",
  "attachments": [ ... ]
}
```

`version` pins a published version ("3" or "v3"; leading `v` stripped). Omit to
run the live version. A version that doesn't exist returns 404. `project_id` is
only for project-scoped memory/files.

```bash
# one run
ACTAVA_AGENT_ID=<id> python3 scripts/actava_run.py "Summarize synthetic test record 101"

# batch, 5 concurrent
N_RUNS=20 MAX_CONCURRENCY=5 ACTAVA_AGENT_ID=<id> \
  python3 scripts/actava_run.py "Summarize synthetic test record 101"

# with files: attached to every run, and their arrival checked in each export
ACTAVA_FILES=claim.eml:inventory.csv ACTAVA_AGENT_ID=<id> \
  python3 scripts/actava_run.py "Process the attached synthetic claim"

# re-attach to a run the script reported STILL_RUNNING, or to a paused run after
# its decision (never start a new one)
ACTAVA_SESSION_ID=<session_id> python3 scripts/actava_run.py

python3 scripts/analyze_runs.py            # the newest batch; or pass its folder
```

- **Output goes outside the repo**: `$OUTDIR` if set, else a new folder
  `<agent>-<YYYYmmdd-HHMMSS>/` under `$ACTAVA_RUNS_DIR` (default `~/.actava/runs`).
  It holds `run_<i>.json` (exports) and `_results.jsonl` (one row per run).
- **Pauses**: a `PAUSED` / `AWAITING_APPROVAL` run is reported with its pending
  call (the tool and the arguments the reviewer sees, also in `paused_<i>.json`) and
  never re-run. It is its own outcome, not a failure: decide it (`resume_session`, or
  `respond_decision` for an approval group's step), then re-attach with
  `ACTAVA_SESSION_ID` to follow the same session to the end and export it. A section hand-off the platform continues by itself
  is polled through, not reported. **Timeouts**: `STILL_RUNNING`, with a re-attach
  line. Only `FAILED` runs and failed submits are retried (`RETRY_FAILED`).
- **A run counts as completed only when its export was saved.** A `COMPLETED`
  run whose export failed (usually a key without `admin`) is reported as
  "completed, export failed".
- **Files** (`ACTAVA_FILES`, separated by `:`): a run counts as completed only when
  each file arrived with its byte count (export `files[]` and the event that handed it
  to the agent); set it when re-attaching too, to check arrival.
- Exit 0 when every run completed with its export, 3 when nothing failed but a run
  is paused on a person, 1 otherwise, 2 on a usage error.

`actava_run.py` reports **first-pass vs after-retry** separately. First-pass is
real platform reliability; after-retry is operational. Collapsing them hides
regressions. `analyze_runs.py` prints billed credits (`cost_ou`) when the results
carry it, and labels anything from its price table an estimate.

`scripts/run_and_verify.sh <AGENT_ID> [message]` is the deploy-and-verify
template (see `deploy-version`): it runs each message through
`actava_run.py` (`ACTAVA_FILES` for files), refuses to report PASS until its VERIFY
block holds real checks, and reports a run that stops for a person as `PAUSED`
(exit 3), never PASS or FAIL. `EXPECT_PAUSE=1` makes a case that must stop for a person
(a flagged claim) fail when it doesn't; `EXPECT_PAUSE=0` makes one that must not
(an ordinary claim) fail when it does. After the decision, `ACTAVA_SESSION_ID=<id>
run_and_verify.sh <AGENT_ID>` verifies the rest of the same session.

---

## Attachments — sending files with a run

`run_agent` takes attachments, and so does the REST API. For one run with files,
`actava_run_attach.py`; for a batch or the verify template, `ACTAVA_FILES` on
`actava_run.py` / `run_and_verify.sh`. All three check arrival. Schema
confirmed empirically on a real run (ACTAVA's staging environment, 2026-07-20):

```json
"attachments": [
  {"name": "remit.pdf",
   "type": "application/pdf",
   "data": "<base64>"}
]
```

- `data` is **bare base64 with no `data:` URI prefix**. (A 1,845-byte PDF produces
  exactly 2,460 chars — `ceil(n/3)*4`. A prefix would add 28.)
- `type` is the MIME type; `name` is the filename.
- Omit the field entirely when sending no files.

The platform normalizes each item and assigns an ID:

```json
{"kind":"document","name":"remit.pdf","file_id":"l16m92gq...","mime_type":"application/pdf","size_bytes":null}
```

**Confirm arrival from the export, two places:**

- `export.files[]` → `{filename, file_type, file_size, storage_path}`. `file_size`
  is the real byte count — assert it equals what you sent to catch corruption.
  (`size_bytes` on the event is `null`; use `export.files[]` for the size.)
- The `user` event's `payload.attachments` → the normalized list above. Empty means
  the agent never saw the files.

**Scan every event for that second check — do not hardcode `events[0]`.** Event
ordering varies with run length. A short run can open with the `user` event at index
0, while a longer one opens with `turn_started` and puts `user` at index 1. Indexing
`[0]` yields a false "agent never saw the files" on a perfectly good run — verified
the hard way on a 182-event run that had genuinely processed all 278 pages. Match on
`type == "user"`, or take the first event with a non-empty `payload.attachments`.

**Size**: bodies of 1 / 5 / 10 / 14 / 20 MB were all read and parsed with no `413`.
Base64 inflates ~33%, so a 9.9 MB PDF lands near 13.2 MB and passes comfortably.
Above 20 MB is unmeasured.

Use `actava_run_attach.py` (sends attachments, then asserts arrival and exits
non-zero on a silent drop) rather than hand-rolling this:

```bash
ACTAVA_AGENT_ID=<id> python3 scripts/actava_run_attach.py "Process this synthetic remittance" remit.pdf
```

---

## Reading exports

Structure: `export.runs[0]` with `.run_json.token_usage`, `.run_json.model`,
`.tools_counts`, `.events[]`, `.status`, `.error_code`. Session-level:
`export.files[]`.

- **Tool call arguments and results** live in `events[]` as
  `payload.name` / `payload.args` / `payload.result`.
- **Cost**: the billed `cost_ou` is on the session read (`get_session`), not in
  the export. Quote cost in credits, never dollars.
- **Files the agent wrote** appear as workspace file events — but not reliably; see
  Gotchas.

---

## Gotchas

**Attachments: which layer checks what.** The platform MCP tools (`run_agent`,
`continue_session`) check each item's shape (`name`, `type`, `data`, all non-empty)
before sending, so a malformed item is refused there with a schema error and nothing
runs. The platform's REST API does not: it checks only that `attachments` is a list (a
non-list is `422 list_type`), and `attachments: [{}]`, unknown keys or wrong-typed fields
return **HTTP 200 and create a real session**. That is what a script, a schedule's
attachments or a customer's own code reaches, and the agent then runs against no file
and returns a clean-looking, empty result. Neither layer checks that `data` really is
the file (truncated or wrong base64 passes both). **A `COMPLETED` status proves nothing
about whether your file arrived.** Always assert on `export.files[]` (`actava_run_attach.py`
does). This is the single most dangerous behavior in the API for regression testing,
because the suite goes green while testing nothing.

**Probe request bodies with a deliberately invalid `version`.** The version check runs
before the run is created, so `{"version":"99999", ...}` lets you exercise body
parsing, size limits, and validation errors **without creating sessions or spending
tokens**. Invaluable for schema archaeology.

**Recover unknown payload shapes from the spec, not by guessing.** The OpenAPI
description and each platform tool's description name the fields. Guessing is
especially bad here because nothing validates — a wrong guess returns 200 and looks
like success.

**One tool call spans several events.** A single `ExtractPDF` call (`tools_counts:
{"ExtractPDF": 1}`) appeared across three events: two carrying `args` with a `None`
result, and a later one carrying the result string with `args: null`. Do not assume
args and result share an event, and do not count events to count calls.

**`tools_counts` counts calls, not items.** If a tool takes an array, one call can
carry many items. Dividing call count by item count produces nonsense — a single call
covering five records reads as 20% coverage. Parse `payload.args` for real counts.

**Verify against the tool's own response, not your own records.** Any internal ledger
or report the agent writes reflects what the agent *believes*. If a call was rejected
but the ledger recorded it as sent, every downstream check inherits the lie. Ground
truth is `payload.result`.

**Skills are fetched at runtime.** A new active version of a skill takes effect on
the next run (a conversation already open keeps the version it started with) with
**no new agent version**. This turns iteration from minutes into
seconds — change the skill, run, read the error, repeat. Prompt changes *do* need a
new version.

**A skill re-upload versions in place — until the skill is promoted.** Re-uploading
with `import_org_skill` under a name you own adds a version of the same skill
(activate it with `activate_org_skill`). After `promote_org_skill`, the store copy
no longer belongs to you: a re-upload is saved as a separate skill
(`saved_as_separate_skill: true`), and a new store version goes through
`upload_org_skill_version` by `skill_id` (the dashboard only where an environment
doesn't serve that route yet). A card's personal skill loads only when its owner runs the
agent in chat, never through `run_agent` or a schedule, even with the owner's key (the run's
`warnings` say `skills_skipped`, `personal_skill_unattended`): promote it before testing it
with `run_agent`, and before the agent's version is promoted or set live, so it isn't one
person's skill (an import by someone else drops another user's personal skill, and
`import_agent` / `set_agent_live` lead with `personal_skills` while one is on the card).

**Skill uploads enforce a per-file uncompressed size cap.** ~2.6 MB passes, 5.4 MB
is rejected with `ZIP file is too large: <path>`. Split large bundled datasets into
parts (`data.part01.csv`, `data.part02.csv`, ...) and reassemble at runtime.

**Echo the agent ID before a long run.** Import may create a new ID *or* upgrade an
existing agent, and exports carry `agent_id` — confirm the run used the agent you
meant. A whole batch spent on the previous version is a silent, expensive failure.

**Tool input schemas are not in the export.** They're injected at runtime. If you need
a tool's schema, the model can see it — a failing run's reasoning text often quotes it
verbatim. Validator error messages are frequently a better spec than guessing.

**A missing file event doesn't mean a missing file.** Not everything the agent writes
emits a `workspace_file_change`. Check `list_session_files` before concluding a step
didn't run.

**"Pass this verbatim" is not a guarantee.** Models reshape mechanical payloads under
load — adding fields, merging entries, reformatting values — even under explicit,
capitalized instructions not to. If a payload must be exact, build it in code and have
the model pass a single opaque object, or submit deterministically outside the model.

**Tool-output JSON carries literal control characters — parse with `strict=False`.** MCP
tool results embed free-text fields (clinical `notes`, etc.) with raw newlines/tabs. A
skill — or the model — that reads agent-saved tool output with default `json.loads` dies
on `Invalid control character at ...`, and the model then burns 20+ Bash calls
hand-repairing the file while the run still reports `COMPLETED`. Use
`json.loads(text, strict=False)` everywhere the skill ingests tool output, and make the
skill **file-in / file-out**: the model dumps tool responses verbatim (Write tool, not a
`python -c`/heredoc) into the input file (unless the card gates `Write`: a gate pauses
every call to it, this one included, so there the skill's input goes through a script and
`Write` is kept for the one gated call — create-agent pattern 9), and reads a ready-made result artifact the skill
emits (e.g. a `*_results.json` the model passes straight to the submit tool). Emitting the
exact downstream payload from code — instead of the model rebuilding it from the engine
output — removes the second, symmetric spiral. Every place the model hand-parses or
re-serializes JSON is a spiral vector (control characters in one free-text field turned a
working run into 26 Bash calls / 7 min / 1.3M input tokens).

**Check network egress before blaming auth.** Sandboxed/proxied environments often
allowlist domains. A `URLError: Tunnel connection failed: 403 Forbidden` with HTTP
status `0` is the local proxy refusing the CONNECT — the request never reached ACTAVA.
Sanity-check with a known-good host (`curl -o /dev/null -w '%{http_code}' https://pypi.org`)
before debugging keys.

---

## Failure triage

| Symptom | Cause |
|---|---|
| `404 has no promoted version` | no version yet — `create_agent_version` (then `set_agent_live`) |
| `404 Agent <id> version <v> not found` | bad `version` in the body |
| run refused: remote execution off | `set_remote_execution` |
| `401` / `403` on a run | bad or missing key, or a key without `write` |
| `403` on an export | exports need an `admin` key |
| HTTP `0` + `Tunnel connection failed` | local proxy/egress allowlist, not the platform |
| `422 list_type` on `attachments` | `attachments` must be a list of objects |
| run `COMPLETED` but no file processed | attachment silently dropped — check `export.files[]` |
| "agent never saw the files" but `ExtractPDF` ran | your check hardcoded `events[0]`; the `user` event may be at index 1 |
| agent missing from `list_agents` | promoted but not live — `include_non_live: true` |
| `429` + `Retry-After` | per-key admission control — honor the header |
| `502` / long hangs on submit | platform-side; retry with backoff |
| run `COMPLETED` but slow, many Bash calls + `JSONDecodeError: Invalid control character` | model hand-parsing tool-output JSON — skill must `json.loads(strict=False)` and be file-in/file-out |
| status `FAILED`, `error_code: TURN_CAPACITY` | worker turn limiter — lower concurrency |
| status `PAUSED` / `AWAITING_APPROVAL` | a person must decide — what `wait_for_session` says, on the same session (`resume_session`, or `respond_decision` for an approval group's step) |
| `PAUSED` on a `StepHandoff`, resume answers `NO_PENDING_INTERRUPT` | a plan section boundary the platform continues by itself — wait |
| `FAILED` `RESUME_NOT_APPLIED` after a resume | the answer was recorded but the run asked the same question again, so the platform stopped it — never resume it; check what it already did (`export_session`), then start the run again |
| `FAILED` `EXECUTOR_LOST` (a run, or a workflow run's `error_code`) | the platform lost the process running it and failed it after 30 minutes without a lease renewal — check what finished steps already did, then start it again |
| every run `FAILED` `AGENT_REBUILD_FAILED` "unknown tool names (builtin)" | the card names a tool the runtime can't build (on an older platform often `AgentKnowledge`, which the current one renames to `Knowledge`): fix the card, re-import |
| status `INTERRUPTED` | the turn was stopped (terminal) — read `error_code`; not an approval wait |
| a script exits 3, `PAUSED` with a pending call | the run waits on a person, not a failure — decide it, then re-attach with `ACTAVA_SESSION_ID` (never re-run) |
| every run pauses on the first `Write` | the card gates a general tool, and a gate is unconditional — see create-agent pattern 9 |
| a script reports `STILL_RUNNING` | the run outlived the poll — re-attach with `ACTAVA_SESSION_ID`, never re-run |
| run never starts, no record | check `error_code` on the session before assuming a queue problem |

Concurrency: throughput rises then *falls* past the knee (congestion collapse), so
more concurrency is not more throughput. Sweep it, and prefer the setting where
first-pass is 100% and retries are zero — retries are usually also a duplicate-write
vector.

## Fallback: the dashboard

When a step has no tool (a skill review decision, an OAuth grant, or a new
version of a store skill where `upload_org_skill_version`'s route isn't deployed
yet), do it in the environment's dashboard or ask an org admin to,
then continue with the tools. As a last resort for an undocumented payload, the
dashboard's own request can be captured from the browser's network panel and
replayed against the public endpoint (the field names match).
