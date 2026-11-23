# ACTAVA cloud — build, run and release agents

The builder's skill pack for ACTAVA, for everyone building systems on the ACTAVA
agent cloud: take an agent from raw requirements to a running, verified agent,
drive it at scale, cut and release new versions, and find out why a run went wrong.
It runs from **Claude Code, Codex or Cowork**, driving the platform through the
**ACTAVA cloud MCP server** (`actava-cloud`) — no browser for the main path. The
pack, the MCP server and the CLI share the name.

Invoke a skill by name as `actava-cloud:<skill>` (for example
`actava-cloud:create-agent`), or just describe the work and it triggers itself.

## What's inside

### Build

Three skills that hand off to each other along the build lifecycle:

| Skill | When it runs | What it does |
|---|---|---|
| **create-agent** | Starting a new agent | Requirements intake (roadmap, audit sheet, target schema, forms → build spec via the "POC Delta" method), design from proven patterns, author the export JSON, wire MCP servers and skills (upload, activate, promote), import, go live in your test org, smoke-test the first 2–3 cases. |
| **run-agent** | Running an agent beyond 3 cases | Single runs with the platform MCP tools; batches with the bundled scripts: run / poll / export, attachments, export analysis, and the full gotcha list. |
| **deploy-version** | Cutting any new version | Deploy-and-verify checklist: skill-first updates, import and go-live, and a run-and-verify script that checks real output deterministically and notifies on completion. |

`create-agent` carries deep-dive references: the requirements-intake method, a
worked form→schema mapping (synthetic) and all 12 design patterns with provenance.
The agent-card format itself is served by the MCP server (`get_agent_card_format`),
so it is current without a plugin update.

### Release and investigate

Two skills for agents already live. They change nothing unless the user says yes:

| Skill | When it runs | What it does |
|---|---|---|
| **investigate-run** | One run failed, or "succeeded" wrongly | Reads the run and its trace, pairs every tool call with its result, checks the artifact, compares the run's version with the live one, finds siblings, and writes a repro note for engineering with a verdict: fix in the agent, or needs the platform. |
| **release-version** | Making a new version live, or a code fix landing | The release guard: lint, card diff and benchmark diff against the live version, preview, go live with a reason, then prove it on real runs and compare success with the previous version. Rolls back only with the user's OK; never says "fixed" before it's proven. |

`investigate-run` carries its repro-note template (`reference/repro-note.md`).

## Using it

Just describe the work in plain language — the skills trigger themselves:

- "Build a new ACTAVA agent from these requirements"
- "Run this agent over the API and export the results"
- "Cut a new version of the agent and verify it"
- "Why did this run fail?" · "Ship v5 to prod" · "Did the fix land?"

## Requirements

### Build

- **The ACTAVA cloud MCP server, connected to your test org**: `https://cloud.actava.ai/prod`
  with your key as `Authorization: Bearer <ACTAVA_API_KEY>` (setup per client —
  Claude Code, Codex, Claude Desktop and Cowork — at
  `https://cloud.actava.ai/install`). The skills build in the environment the
  connection and the project use (`whoami` and the project's `.env` say which); for a
  customer that is production.
- **To install:** Claude Code and Codex from the `actava` marketplace
  (`claude plugin marketplace add actava-ai/actava`, then `actava-cloud@actava`); Cowork
  from the `.plugin` file on the latest GitHub release,
  `https://github.com/actava-ai/actava/releases/latest/download/actava-cloud.plugin`
  (open it in Cowork and click Install; a newer file over it is the update). In
  Cowork the batch scripts run in its sandbox, which needs network access to the
  API (`api.actava.ai`).
- **A test org (or project) of your own, where you are an org admin, and an
  `admin`-tier key you own.** Registering MCP servers, activating and promoting skills,
  going live and exporting sessions all need it. Never an org that serves real users:
  the build skills write without asking at each step. Without org admin, each of those
  steps is a hand-off to an org admin, and the skills name it where it happens.
- `ACTAVA_API_KEY` and the environment for the batch scripts: the project's `.env`
  (`login.mjs --env prod` writes both) or `ACTAVA_ENV=prod` in the shell. They assume no
  environment, and stop and say so when none is set. They write run output to
  `$ACTAVA_RUNS_DIR` (default `~/.actava/runs`), never the working directory.
- **Synthetic data only.** Run output enters the coding agent's conversation and
  the scripts' output folder. Never paste or fetch real customer records.

A few steps stay in the dashboard: deciding a skill review and OAuth
connector grants — and a new version of a skill already in the org store, until
`upload_org_skill_version`'s route reaches the environment.

### Release and investigate

- **A connection to the org the live agent runs in**, at
  `https://cloud.actava.ai/prod`, with a key for that org: a key reads its own org
  only. `export_session` needs an admin key, diffing and benchmarking a write key,
  and making a version live an org admin.
- **Real data, handled as such.** These skills read live runs. They read metadata
  first, open run content only where the agreements allow it, and keep patient
  data out of every note and ticket. Any run they start uses synthetic input.

## Conventions baked in

- **Cost is always stated in credits** — never dollars.
- **Model researches, code emits** — exact-schema artifacts are built by a
  deterministic skill, never hand-written by the model.
- **Verify the artifact, not "COMPLETED"** — every check is on the real output.
- **Read-only until the user says yes** (release and investigate) — and "fixed" or
  "live" only once the live version and a real run prove it.

## Version

0.10.2 — a project gets its `.env` without re-running setup. When code in a folder will call ACTAVA
itself and the folder has no ACTAVA `.env`, every skill runs `login.mjs` there, which now copies the saved
key into `./.env` by default (no browser; `--no-project` skips it; a key of the folder's own is kept).

0.10.1 — Agent Workspace is now **Agent Workflows**. The create-agent skill uses the new name.
The tool names (`create_workspace`, `run_workspace`, …) and their
`workspace_id` / `workspace_run_id` fields keep their names.

0.10.0 — one sign-in for every folder. The bundled scripts (`actava_run.py`, `actava_run_attach.py`,
`check_promoted.py`, `platform_files.py`) use the key `login.mjs` saves in `~/.actava/credentials.env`
when the project has no `.env` of its own and the shell has no key, so a person signs in once and
every project works. A project's `.env` still wins, and `login.mjs --project` copies the saved key
into one for code that needs it as a file.

0.9.1 — create-agent's knowledge-base note (and run-agent's troubleshooting row) is corrected: a card that names the dashboard's
toggle names `AgentKnowledge` / `OrganizationKnowledge` is renamed by the current platform to
`Knowledge` plus `kb_scopes`, with a `renamed` warning; only an older platform keeps them, and
then every run fails `AGENT_REBUILD_FAILED`. Use `Knowledge` with `kb_scopes` either way.

0.9.0 — the skills build where your connection and project point, in a test org. They no
longer make staging the build target: create-agent, run-agent, deploy-version,
investigate-run and release-version work in the environment `whoami` and the project's `.env`
name (production, `https://cloud.actava.ai/prod`, for customers), in a test org of your own,
never an org that serves real users, and every rule about not changing a live agent without
your yes stays. The bundled scripts (`actava_run.py`, `actava_run_attach.py`,
`check_promoted.py`, `platform_files.py`, and `run_and_verify.sh` through `actava_run.py`)
assume no environment: with neither `ACTAVA_ENV` nor `ACTAVA_BASE_URL` set, in the shell or the
project's `.env`, they stop before sending anything and say how to set one
(`export ACTAVA_ENV=prod`, or `login.mjs --env prod`). release-version keeps its release guard
and no longer checks deployments with a script of ACTAVA's own; when a tool says its
environment doesn't serve something yet, follow what it says.

0.8.0 — the first release of `actava-cloud`, the same name as the product, the MCP server
and the CLI, published on its own marketplace, `actava` (`actava-ai/actava`). Five skills,
named to the Agent Skills convention (a verb and its object; the client shows them as
`actava-cloud:<skill>`): `create-agent`, `run-agent`, `deploy-version`, `release-version`
and `investigate-run`. Install with `claude plugin marketplace add actava-ai/actava` and
`claude plugin install actava-cloud@actava` (Codex: `codex plugin marketplace add
actava-ai/actava` and `codex plugin add actava-cloud@actava`; Cowork: the
`actava-cloud.plugin` file from the latest release). These skills shipped earlier, under
other names, in a pack ACTAVA used internally; `whoami` tells an install of that pack what
moved where, once.
