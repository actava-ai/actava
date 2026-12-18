---
name: deploy-version
description: "Deploy a new ACTAVA agent revision in a test organization. Check its dependencies and verify the version with a real run and expected output."
---

# Deploy + verify a new ACTAVA agent version

Standing procedure. When a new version of an ACTAVA agent is created, do ALL of the
following, in order. A version is **not done at "promoted"** — it is done when a script
has run it end to end and verified the real output. Use the `run-agent` skill for
the exact mechanics; this skill is the checklist that must always be followed.

**Use the platform MCP tools.** If they aren't connected, stop and tell the user how to
connect (Claude Code, Codex, or a connector in Claude Desktop for Cowork; the steps for each are at `https://cloud.actava.ai/install`): the server is
`https://cloud.actava.ai/prod`, with their own key for their test org as
`Authorization: Bearer <ACTAVA_API_KEY>`.

**Where this runs.** In the environment the connection and the project use (`whoami`'s
`environment`; the project's `.env` names the project's), never one you pick: for a
customer that is production, and ACTAVA's own team usually works on its staging
environment. In a **test org**: this checklist imports, activates and goes live without
asking at each step, so it never runs in an org that serves real users. A new version of
an agent that does goes through `release-version`, which asks before each write.

**Run output enters this conversation, and the verify script writes it to disk.** Use
synthetic inputs; never paste or fetch real customer records.

**Is this pack current?** This skill is part of **actava-cloud 0.11.0**. Once per session,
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

The platform MCP tools this skill uses: `import_org_skill`, `list_org_skill_reviews`,
`activate_org_skill`, `promote_org_skill`, `upload_org_skill_version`, `list_skills`, `export_agent`,
`import_agent`, `get_agent`, `diff_agent_versions`, `set_remote_execution`, `create_agent_version`,
`preview_agent_live`, `set_agent_live`, `run_agent`, `wait_for_session`,
`resume_session`, `export_session`, `submit_agent_for_approval`,
`withdraw_agent_submission`, `decide_agent_submission`, `get_agent_folders`, `set_agent_folders`.

## 1. If the agent uses a skill, update the skill FIRST

If the agent calls a skill (deterministic assembly/validation/rendering, etc.), give
that skill its new version before touching the agent. The skill must be active and in
the org store **before** the import, or the import drops it.

- **The skill is still a personal draft:** `import_org_skill` with the `.zip`
  (a folder with `SKILL.md` at its root, base64-encoded) under the same name — it adds a
  version of the same skill. If `status: in_review`, stop: an org admin reviews it in
  the dashboard; approving it makes this version current (`activate_org_skill` refuses a
  version still in review). Otherwise, or once approved, `activate_org_skill` with **this
  upload's** `version_id` and confirm the returned `current_version_id` matches. Before the import that
  promotes a version, or `set_agent_live`: `promote_org_skill` (the client asks first),
  once per skill (a result that leads with `personal_skills` says the same). The key
  does not change, so the card needs no edit.
- **The skill is already in the org store:** `upload_org_skill_version` with its
  `skill_id` (from `list_skills`) and the `.zip` — an org admin's key; the key and the
  card stay as they are. Read `status` as for an upload (`in_review` → stop for the
  review), then `activate_org_skill` with the new `version_id` unless it came back
  `auto_activated: true`. The client asks first (a live version changes every agent
  naming the skill). Keep the previous `version_id`: no tool lists versions, and it is
  what `activate_org_skill` needs to go back. Not idempotent: after a timeout, check
  `list_org_skill_reviews` and ask the user to look in the dashboard before sending
  again. Where the tool says the environment does not serve that route yet, use the
  dashboard ("Fallback" below).
- A new active skill version takes effect on the next run (a conversation already open
  keeps the version it started with) — no new agent version is needed for a skill-only
  change. Iterate there in seconds.
- **The agent version doesn't hold the skill version.** A card names a skill by key, and
  every run, of any agent version, loads the version active when it starts.
  `diff_agent_versions` can't see a skill change (its `skills_note` says so), and no read
  says which skill version a past run used. So write down, before you
  activate a new one, each skill's previous `version_id`: rolling back a release that
  changed a skill is `set_agent_live` with the previous agent version **and**
  `activate_org_skill` with that `version_id`. One without the other runs the new skill
  under the old prompt (or the reverse).

## 2. Import + make the agent live

- If the agent already exists, `export_agent` first and edit that copy, so settings
  changed by tools survive. Then `import_agent` with `force_upgrade: true` — it archives
  the current version (kept in its history); on a shared org, confirm first. A new name
  creates a new agent instead.
- **Read `agent_card_id` from the result** and echo it — never assume whether the import
  created or upgraded.
- **Apply the lossy-import rule:** a `dropped` or `substituted` item in
  `structured_warnings` (tools, MCP servers, skills, KB scopes, the model) is a failure.
  Fix it and import again before going further. Also read any warning that the file
  removes a safety rule or gate.
- `get_agent`: confirm the `model`, the tools, `kb_scopes`, the `skills` (the keys the
  card names, with the version each loads) and `mcp_servers`. `export_agent`: confirm the
  plan and `turn_gates`.
- `set_remote_execution` with `enabled: true` unless the import's `next_steps` say it is
  already on (an imported agent lands with it off unless the card sets
  `allow_remote_execution: true`; the API can't trigger the agent without it).
- `preview_agent_live` → `set_agent_live` (needs a key owner who is an org admin or a power user) with the version
  the import answered: an import with `promote: true` already cut it, so
  `create_agent_version` is only for changes made in the draft after the import (right
  after a promoted import it creates nothing: `created: false`). This is the direct
  release workflow for an org admin or a power user; submission is a separate governance
  workflow.
- Read the version number from the results, never compute it (a promoted upgrade usually
  moves v1 to v2; other paths can skip numbers).
- **Folders are not part of the version.** The agent's home folder, attached folders and
  briefing apply to every run at once, and `set_agent_live` neither carries nor undoes them. If
  the card has a `folders` block (format 1.14), the import applies it to the agent right away,
  live runs included, so on a live agent get the user's yes before importing it. Read the import's
  `folders` answer: `import_warnings` name a folder it couldn't find by name, and `applied: false`
  gives the `set_agent_folders` call to make. If the new version expects different folders,
  `get_agent_folders`, then `set_agent_folders` with its `revision` right when the version goes
  live, after the user's yes: it changes the live runs too. The briefing stays on unless the user
  asked for each run to start fresh.

### When the organization requires submission review

Use the shared submission workflow when the user requests admin review. Import
an unfinished candidate with `promote: false` and remote execution off, finish
its readiness requirements, then `submit_agent_for_approval`. Read the returned
`submission_id` and locked `agent_version`; submission computes the value packet
and snapshots the version itself, and does not publish it. An org admin or a power user reviews
that submission in ACTAVA and authorizes the exact decision before
`decide_agent_submission`; approving atomically publishes the locked version.
Use `withdraw_agent_submission` only to withdraw the submitter's open request
(or as an org admin or a power user). These tools do not answer a run's approval.

The routes are new and not yet deployed everywhere. A 404 is not permission to
publish directly; use the approved review workflow in Fallback below. A timeout
or an unconfirmed action means inspect the submission before retrying, never
submit/publish again blindly. The installed plugin and the environment's shared
catalog must both include these tools before this workflow is available.

## 3. Run + verify with a script that NOTIFIES when done

Use the run-and-verify template that ships with the **`run-agent`** skill
(`run_and_verify.sh` in that skill's scripts folder). This skill needs that one
installed next to it; the plugin installs both. Hand the user the exact command to
run, e.g.

```bash
ACTAVA_API_KEY=... bash <run-agent skill folder>/scripts/run_and_verify.sh <AGENT_ID> "<synthetic message>"
```

It:

- Runs the agent **by ID** end to end against `ACTAVA_BASE_URL`, else `ACTAVA_ENV`'s base
  (no default: with neither set, in the shell or the project's `.env`, it stops and says how
  to set one; a local stack's base works too: see `run-agent` → "Any environment") through
  the bundled `actava_run.py` (name lookup is unreliable — large orgs paginate the agent list).
- **Sends files** with `ACTAVA_FILES` (paths separated by `:`): every run gets them, and
  a run whose files did not all arrive (name and byte count in the export) is a FAIL.
- **Reports an approval pause as `PAUSED`** (exit 3) — never PASS and never FAIL — with
  the pending call: the tool and the arguments the reviewer is shown (also saved as
  `paused_<i>.json`). Check that screen too: a reviewer who sees only a token or a file
  path can't decide (create-agent pattern 9). For a human-gated agent, run each
  case with what it must do: `EXPECT_PAUSE=1` for a case that must stop for a person (a
  pass-through is then a FAIL: the gate didn't hold), `EXPECT_PAUSE=0` for one that must
  not (a pause is then a FAIL: the gate is wider than the requirement). Then decide the
  pending call (`resume_session`, or `respond_decision` for an approval group's step) and
  verify the rest of the same session — the decision path's output — with
  `ACTAVA_SESSION_ID=<session_id> bash …/run_and_verify.sh <AGENT_ID>`. It never starts a
  second run; a run that outlives the poll is reported `STILL_RUNNING` with the same
  re-attach command.
- **Verifies the real output deterministically** — once you implement its VERIFY block:
  schema/validation checks on the actual report/artifact, record counts, "did the skill
  run in-agent," zero-Edit checks, etc. A `COMPLETED` status proves nothing on its own;
  ground truth is the exported output.
- **Notifies when done** with a desktop notification (`terminal-notifier` / `osascript`
  on macOS; `NOTIFY=0` turns it off), so the user can walk away during a multi-minute run.
- Uses `set -uo pipefail` (not `-e`) and per-item continue-on-failure so one bad item
  doesn't abort a batch.
- Writes exports outside the repo (`$OUTDIR`, else `$ACTAVA_RUNS_DIR`, else `~/.actava/runs`).
  In Cowork that folder is in Cowork's sandbox, which needs network access to the
  `ACTAVA_BASE_URL` host; see `run-agent` → "In Cowork".
  Exports need an `admin` key; a run whose export failed counts as a failure.

**The template deliberately reports `NOT VERIFIED` (and exits non-zero) until you
implement the verification block** — a `COMPLETED` status is never a pass. Fill in real
assertions on the export: schema/validation, expected record counts, whether the
deterministic skill actually ran in-agent, zero `Edit` calls, etc.

For one or two quick runs from the conversation instead, use `run_agent` →
`wait_for_session` (→ if it pauses, what its next step says, on the same session) →
`export_session`, and apply the same checks.

## Rules of thumb

- Deterministic logic (assembling/validating/rendering a file) belongs in a versioned
  Python **skill** the agent runs at runtime — the model produces data, code produces the
  artifact. Never have the model hand-write or incrementally `Edit` a large final file.
- `export_session` needs an `admin` key, and the operate skills treat production as not
  serving it. Where the tool says its environment doesn't serve it, the script's exports
  fail the same way: verify from `get_session`'s `events_summary` and `list_session_files`
  instead, and say the script couldn't check it.
  Do reliability and cost verification, and this script, in your test org, on synthetic data.
- Moving a verified agent from the test org to the org that serves real users is a manual
  step until that flow is verified over MCP: in that org, re-register its MCP servers and
  upload its skills, then import it and make it live with `release-version`, which asks
  before each write and proves the version on real runs.
- Correct earlier claims explicitly when a run's export contradicts them; measure cost
  (credits) and reliability from the runs, don't assert them.

## Fallback: the dashboard

These are done in the environment's dashboard (by an org admin where needed); then continue
with the tools:

- **Deciding a skill review** (approve / reject / dismiss).
- **Agent submission review where the new submission tools are not deployed.**
  Submit from the agent's approval workflow and have an org admin or a power user review the
  locked version there. Do not bypass required review with a direct live change.
- **A new version of a skill already in the org store**, only where
  `upload_org_skill_version` says the environment does not serve that route yet — the
  Skills Store → the skill → *Upload new version*.
- **OAuth connector grants.**
