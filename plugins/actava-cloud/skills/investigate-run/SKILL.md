---
name: investigate-run
description: "Investigate an ACTAVA run that failed or produced an unexpected result. Start with diagnose_run for an API run or diagnose_session for a scheduled or chat run. Trace tool calls and capture evidence for a reproducible report."
---

# Investigate: one run, to the step that failed

The goal is the exact step that went wrong, proved from the trace, and a note an
engineer can act on without asking a question back. Ground truth is what each
tool returned, never the run's status and never what the agent wrote about
itself.

**Use the platform MCP tools on the connection to the org the run happened in.** If
they aren't connected, stop and tell the user how to connect (Claude Code, Codex, or a
connector in Claude Desktop for Cowork; the steps for each are at
`https://cloud.actava.ai/install`). A customer's orgs, the ones serving real users
and their test orgs alike, are on `https://cloud.actava.ai/prod`; ACTAVA's own team
also reads runs on its other environments. Read the run in the environment the
connection uses (`whoami` names it), with a key for that org as
`Authorization: Bearer <ACTAVA_API_KEY>`. `export_session` needs an admin key, and
`diff_agent_versions` a write key owned by a developer, a power user or an org admin.
A key made with a level (Read only or Full access) reads another run's status only:
when `get_session` answers `_view: "status_only"`, it is the session's status and names
no turn, so report it as that and say which turn it belongs to is unverified; follow the
tool's note. A Full access key reads its own run's files (`read_session_file`) and its
own ended run's compact result (`export_session`); the rest of a run's output and trace
is read signed in to the ACTAVA app.

**This reads a customer's real run.** Read metadata first; open output text,
files and tool results only as far as the question needs, and only where the
user confirms the customer's agreements allow it. Patient data stays in the
session: never paste or send it into the note, a ticket or a chat. Describe a
value by its shape ("a 10-character member id", "an empty array"), never by the
value. A reproduction you run uses synthetic input.

**Is this pack current?** This skill is part of **actava-cloud 0.11.0**. Once per session,
when the platform MCP tools are connected, call `whoami` and read `plugins.latest`: if
it names a newer actava-cloud, tell the user once, with the update in `plugins.update`,
then carry on. The tools themselves are already current.

**Is this the project's org?** Once per session, before the first change, check that this
MCP connection acts in the project's org. The project folder's `.env` (`login.mjs` writes it)
names that org: run the pack's `platform_files.py whoami` (with python3, in the project folder) and read its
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

The platform MCP tools this skill uses: `get_session`, `get_api_run`,
`diagnose_run`, `diagnose_session`, `export_session`, `list_session_files`,
`read_session_file`, `list_session_children`, `get_agent`, `get_agent_version`,
`diff_agent_versions`, `list_api_runs`, `list_agent_schedules`,
`list_agent_schedule_runs`, `org_health`, `list_knowledge_files`,
`get_knowledge_file`.

If a tool says its environment doesn't serve it yet, follow what that answer
says instead, and write in the note what wasn't available on <env> (for a
diagnosis: "platform diagnosis: not available on <env>").

## 1. Pin the run

- From a session id: `get_session` — `status`, `agent_version`, `error_code`,
  `error_message`, `output` and `output_error`, `cost_ou`, `hitl`, and
  `events_summary` with `events_omitted` (above 0: older events were cut).
- From a submit id: `get_api_run` gives the session, the trigger and the ledger
  timeline (submitted, dispatched, ended). It also carries
  `completed_without_output`: `{reason}` when the platform marked the run as
  `COMPLETED` without doing its work, quoted in the note as the platform's
  mark, its code as given. The codes are data, not a closed list: today
  `output_error`, `no_result`, `no_output` and `tool_calls_all_failed`
  (every one of at least three tool calls in the last turn failed, so step 2
  starts at those results), and a new code may appear. Null
  is not proof the run did its work (the platform can't mark a file that never
  arrived, a result over 64 KB, items counted from the ledger, or a turn whose
  tool calls failed while one succeeded or fewer than three were made): step 3
  settles that.
- A `list_api_runs` row's `error_message_withheld` means its error text was
  held back, never that there was no error: read the text in `get_session`
  (`error_message`), whatever the marker's reason says, and describe it in the
  note by its shape, never by its value.
- An orchestrator: `list_session_children`; the failure is often in a child.
- `PAUSED` or `AWAITING_APPROVAL` is a person's decision pending, not a failure.
  `INTERRUPTED` is a stopped turn: say who stopped it if the trace shows it.

**Then the platform's diagnosis, before the trace.** For an API-started run
(it has a `submit_id`: the `list_api_runs` row, or `get_api_run`), call
`diagnose_run` first. It is the platform's deterministic "why it failed" and
carries no content, so quote it in the note as it reads: its `category`, its
`cause` (`code` and `title`), its `ownership`, and each `evidence` reference
("event tool_result at step 8, fetch_record"; "lifecycle dispatch"). Then read
the trace (steps 2 and 3) for what the diagnosis can't see: what a tool
returned, a step that should have run and didn't, the artifact. Where the trace
disagrees with the diagnosis, the trace wins, and the note says so.

- `category: "completed"` means the run reached COMPLETED, not that it did its
  work: a silent failure is settled by step 3, never by the diagnosis.
- `fix.calls` are suggestions, not steps to take. A call with `needs_yes: true`
  changes the run (a `POST` to `/resume` or `/continue`): name it in the note as
  the fix, with the tool that makes it and that it needs the user's yes. This
  skill never makes it: the user does.

**A run the API didn't start** (a scheduled or chat run, a pipeline's, a
benchmark turn) has no `submit_id`: call `diagnose_session` on its session id
instead, first, the same way. It gives the same `category`, `cause`,
`ownership`, `evidence` and `fix`, and `trigger` says what started the run
(`schedule`, `chat`, `pipeline`, `api`, `agent`, `benchmark` or `unknown`).
Quote it as `diagnose_run`'s is quoted, with the `trigger`; `{"kind": "run"}`
evidence is the run's own record, its status and error code.

- It diagnoses the session's latest run only (`run_id`, of `run_count`). When
  the run in question isn't that one, say so in the note and let the trace
  answer.
- A `trigger` of `unknown` stays unknown in the note: never guess what started
  the run.
- Its `fix.calls` are suggestions too, read the same way: a call with
  `needs_yes: true` is named in the note with the tool that makes it and that
  it needs the user's yes. This skill never makes it: the user does.

## 2. Read the trace, call by call

`export_session` with `summary: false` (admin key), where the environment serves it.
It is not available on production: there, read the trace from `get_session`
(`events_summary`, with `events_omitted`) and the files from `list_session_files`.

- **Pair each tool call with its result by `tool_call_id`.** One call can span
  several events (arguments in one, the result in a later one), so never assume
  they share an event and never count events to count calls.
- Build a short table: step, tool, `tool_call_id`, ok or error, what the result
  said (its shape, not its values).
- Look for, in order:
  - a tool result carrying an error inside a `COMPLETED` run;
  - a step that should have run and didn't (a skill script, a gate, the
    write-back), counted against what the card says it does;
  - an `info` event with `mcp_warning`: the run went without an MCP server's
    tools;
  - loops (the same call repeated), retries after `429`, and where the turn
    spent its time;
  - `output_error` (`OUTPUT_MISSING` with zero attempts means it answered in
    prose instead of submitting);
  - for an agent that answers from its knowledge base (a `Knowledge` tool on
    the card) and answered "not found" or wrong: what each `Knowledge` result
    held, and whether it says files were not searchable (`files_not_ready`).
    Then `list_knowledge_files` for each scope the card searches (`kb_scopes`:
    the agent's own with its `agent_id`, the organization's), and
    `get_knowledge_file` on any file not `ready`: its `ingestion_status` and
    `ingestion_error`, and what that answer says to do. A file that was not
    `ready` when the run searched means the run read an incomplete knowledge
    base: the verdict is the knowledge base, not the agent's prompt. A run
    diagnosed "completed" can't show this; only these reads do. If these reads
    answer `kb_retired_use_folders` (or `get_agent` with `include_knowledge`
    says `knowledge_unavailable_reason` `organization_uses_files`), the
    organization keeps its documents in Files (`knowledge_store: folders` in
    `get_agent_card_format`): the platform ignored the card's `kb_scopes` and
    `Knowledge` tool, so the run had no knowledge base to search. That answer is
    settled, not an outage: don't call them again. The verdict is the card: the
    documents belong in a folder the agent uses (`get_agent_folders` shows what
    it has).

## 3. Check the artifact

Decide what the run should have produced — a file, a record written to the
customer's system, an `output` object — then check that exact thing:

- a file: `list_session_files` (present, non-zero size); `read_session_file`
  only when its content is the question, and only where content is allowed;
- a write-back: the receiving system's own response in the tool result (its
  count, its id, its error), not the agent's summary of it;
- a structured result: `output` against the card's `output_schema`.

"Expected N, got M" is the core of the note.

## 4. Compare the version

`get_agent` gives `live_version`. If the run's `agent_version` is not the live
one (or is `"draft"`):

- `diff_agent_versions` with `base_version` the run's version and
  `head_version` the live one: the failure may already be fixed, or introduced
  by the change;
- `get_agent_version` on the run's version: its tools and approval gate.

If it is the live version, find when it went live: a failure that starts at a
release points at the release. The key API has no go-live time (`get_agent`'s
`versions` carry only the date each was saved and whether it is live), so take
it from the dashboard's Releases tab (see the fallback) or the user. Otherwise
write "saved on <date>" in the note, never "went live", and mark it (not
verified).

## 5. Look for siblings

One run or a pattern?

- `org_health` for the agent's success in the window against the one before;
- `list_api_runs` around the run's time (same agent, same `error_code`);
- for a run that said COMPLETED and did nothing, `list_api_runs` with
  `completed_without_output: true` around its time first (a window of at most
  31 days), grouped by agent and reason: the siblings the platform marks;
- `list_agent_schedules` and `list_agent_schedule_runs` with `status: "FAILED"`
  for a scheduled agent.

State it as "N of M runs since <time>", with the first time it appeared and
whether other agents or orgs show the same signature.

## 6. The verdict

- **Fix in the agent:** the failure is this agent's own and its card, prompt,
  skill or data explain it — a tool it doesn't have, a gate entry that names
  nothing, a schema the model can't fill, a skill script error, a prompt that
  lets it answer in prose. The fix is a new version or skill version; ship it
  with `release-version`.
- **Needs the platform:** the same signature across agents or orgs, a platform
  error code (`TURN_CAPACITY`, a 5xx, an engine error with no tool fault behind
  it), a tool status that disagrees with its result, events or files missing
  from the record, an MCP server the platform could not reach while the server
  is up. The platform's fix is ACTAVA's to ship: the note says what is needed, and
  when a fix exists, names it and the environments it is included in, only as ACTAVA
  says it ("included in production"); ACTAVA's team checks that. Never "fixed" for an environment nobody has
  checked; there it is unknown.
- When the evidence points at the customer's own system (their server refusing
  the call, their data), say that, with the response that shows it.
- When the trace can't settle it, say which read is missing.

## 7. Write the note

Fill `reference/repro-note.md`. It must stand alone: session ids (the failing run
and one passing sibling for contrast), the environment and org id, the agent id,
the run's version and the live one, the exact failing step (step, tool,
`tool_call_id`), expected against got, how often, what was ruled out, the
verdict and the ask. No patient data, no customer free text, no keys.

Hand it to the user to post. This skill posts nothing.

## Fallback: the dashboard

Where the environment serves no export, an org admin can read the run in the
dashboard's API Runs page (a power user can too, for a run their own key submitted): its trace, and its "why it failed" diagnosis, which
`diagnose_run` reads on the key (`diagnose_session` for a run the API didn't
start).

The Agent Dashboard (`/agents/directory`) has tabs for what the platform tools
can't reach, visible while the page header's "New dashboard · Beta" switch is
on, where the environment has them.

- **Health** (`?tab=health`): "Why runs failed" groups the org's failed runs by
  cause across agents, ids folded, which settles step 5 (one run or a pattern)
  at a glance.
- **Releases** (`?tab=releases`): every live switch with who and why, so you can
  see which version was live when the run failed.

Quote what any of these shows in the note and say where it came from.
