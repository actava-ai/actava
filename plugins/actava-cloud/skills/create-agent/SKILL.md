---
name: create-agent
description: "Create an ACTAVA agent from a brief, map its inputs, connect skills and MCP tools, validate the card, and check a first run in a test organization."
---

# ACTAVA agent builder

Turns customer requirements into a running, smoke-tested agent in a test org, in
the environment the session is connected to (see "Which environment").
Five phases: **confirm the org → design → author JSON → wire & import → make it
runnable & smoke-test**. Larger test harnesses are NOT this skill's job — see
Handoff at the end.

**Use the platform MCP tools.** If they aren't connected, stop and tell the user how
to connect (Claude Code, Codex, or a connector in Claude Desktop for Cowork; the steps for each are at `https://cloud.actava.ai/install`): the server is
`https://cloud.actava.ai/prod`, with their own key for their test org as
`Authorization: Bearer <ACTAVA_API_KEY>`.

**Which environment.** Build in the environment the connection and the project use;
never switch it yourself. `whoami` names it (`environment`), and the project folder's
`.env` names the project's (`ACTAVA_ENV`, which `login.mjs` writes). For a customer that
is production (`/prod`); ACTAVA's own team usually builds on its staging environment.
`whoami`'s `connection.api_base`, when present, is the base the calls really go to (a
local stack such as `http://localhost:8080`, or a preview API), and the agents and
sessions exist only there. Use that base for anything outside the tools: the CLI and
the scripts below (see "The `actava-cloud` CLI"), and any REST example. The scripts
assume no environment: with neither `ACTAVA_ENV` nor `ACTAVA_BASE_URL` set, in the shell
or the project's `.env`, they stop and say how to set one.

**Run output enters this conversation.** Use synthetic inputs; never paste or
fetch real customer records (no real names, member or provider ids, dates of
birth, phone numbers or emails). Data in a test org is synthetic too until the
user confirms otherwise.

**The key.** Build in a **test org** (or project) of your own, in the environment the
session uses, where you are an org admin or a power user, with an `admin`-tier key you
own. Never an org that serves real users: this skill imports, activates skills and goes
live without asking at each step, which is right only where no real user is served. To
change an agent that serves real users, use `release-version`. Several steps need a key
whose owner is an org admin or a power user, whatever the key tier: registering MCP
servers, turning catalog skills on, `set_agent_live`, every Agent Workflows tool
(Phase 5) and connector settings. Five steps stay in the dashboard for every key (403
`HUMAN_UI_REQUIRED`, where the environment refuses them): `set_connector_token`,
`set_connector_credentials`, `probe_mcp_url`, `test_mcp_adapter` and `set_mcp_adapter_secret`
(setting or rotating one secret after creation); name each as a person's. Secrets given at
creation are not among them: `register_mcp_server` stores an MCP server's token (3a), and
`create_mcp_adapter` takes an adapter's `secrets` in the same call. Promoting a skill to the org store, a
store skill's new versions and webhooks need an org admin. Where the key's owner lacks the role a step
needs, stop at that step and name the hand-off to someone who has it.

**The `actava-cloud` CLI.** Where this skill names a `actava-cloud …` command, check first that `actava-cloud`
runs here (`command -v actava-cloud`); never assume it is installed. `whoami`'s `plugins.cli` says
where it comes from and how to point it at this session's environment. It is not on npm:
never install a package called `actava-cloud` (any package of that name is not ours). Without it:

- File verbs: this skill's `scripts/platform_files.py` does them with Python's standard library
  and the project's key (its `.env`, else `ACTAVA_API_KEY` in the environment; `whoami` says which org): `skill-upload <folder|zip>`, `skill-version <skill_id>
  <folder|zip> [--yes]`, `kb-upload <file> [--agent <id>]`, `files <session_id> --out <dir>`,
  `file <session_id> <path> --out <file>`. Its base is `ACTAVA_BASE_URL` when set (what `login.mjs`
  saves; a local stack: `whoami`'s `connection.api_base`), else `ACTAVA_ENV`'s.
- A run with files attached: the `actava_run_attach.py` script in run-agent
  (`ACTAVA_BASE_URL` the same way).
- `actava-cloud card-format`: `get_agent_card_format` or `actava://docs/agent-card`. `actava-cloud run
  --repeat`: `run_agent` that many times.
- Deletes a key may make are tools (`delete_agent`, `delete_agent_schedule`, `delete_webhook`,
  `delete_mcp_server` and the rest the tool list marks destructive): name what goes (its name and id),
  call one only on the user's yes in this conversation, and pass on what it answers (a refusal says why
  and where a person does it). Anything else (`actava-cloud kb rm` among them): no stand-in. Tell the
  user what to remove, by id, and that it needs the `actava-cloud` CLI, not published yet (or an org
  admin in the dashboard); never call the REST route yourself to do it.

**Is this pack current?** This skill is part of **actava-cloud 0.11.0**. Once per session,
when the platform MCP tools are connected, call `whoami` and read `plugins.latest`: if
it names a newer actava-cloud, tell the user once, with the update in `plugins.update`,
then carry on. The tools themselves are already current.

**Is this the project's org?** Once per session, before the first change, check that this
MCP connection acts in the project's org. The project folder's `.env` (`login.mjs` writes it)
names that org: run `python3 scripts/platform_files.py whoami` in the project folder and read its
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

- Discover: `whoami`, `list_agents`, `get_agent`, `list_models`, `list_mcp_servers`,
  `list_mcp_server_tools`, `list_connectors`, `list_skills`, `list_skill_catalog`
- Data sources: `probe_mcp_url`, `register_mcp_server`, `preview_mcp_adapter`,
  `create_mcp_adapter`; connectors: `update_connector`, `set_connector_token`,
  `set_connector_credentials`
- Skills: `import_org_skill`, `list_org_skill_reviews`, `activate_org_skill`,
  `promote_org_skill`, `upload_org_skill_version` (a store skill's next version),
  `enable_skill` (catalog skills only)
- Knowledge base: `upload_knowledge_file`, `get_knowledge_file`, `list_knowledge_files`;
  a voice agent's own: `attach_voice_agent_knowledge`, `get_voice_agent_knowledge`,
  `remove_voice_agent_knowledge`
- Agent card: `get_agent_card_format` (the format: read it first), `lint_agent_card`
- Agent: `import_agent`, `export_agent`, `diff_agent_versions`, `set_remote_execution`,
  `set_connector_identity`, `create_agent_version`, `preview_agent_live`, `set_agent_live`
- Folders: `list_folders`, `create_folder`, `upload_folder_file`, `list_folder_files`,
  `read_folder_file`, `get_agent_folders`, `set_agent_folders`
- Several agents (Agent Workflows; the tool names still say workspace): `create_workspace`, `get_workspace`, `set_workspace_steps`,
  `set_workspace_remote_execution`, `run_workspace`, `get_workspace_run`,
  `export_workspace` / `import_workspace`
- Voice agents: `get_voice_agent_format` (the format: read it first), `export_voice_agent`,
  `import_voice_agent`, `create_voice_agent_version`, `set_voice_agent_live`,
  `run_voice_scripted_test`, `start_voice_simulated_call` / `get_voice_simulated_call`,
  `start_voice_web_call` / `stop_voice_test_session` (a live call an app's users join;
  `start_voice_test_session` is the test call)
- Evaluation metrics: `list_metric_library`, `get_agent_metrics`, `add_agent_metrics`,
  `remove_agent_metrics`, `set_metrics_auto_run`
- Runs: `run_agent`, `wait_for_session`, `get_session`, `resume_session`,
  `list_session_files`, `read_session_file`, `export_session`, `diagnose_session`

## Phase 0 — Confirm the org (always first)

Call `whoami`: the org it names (`organization`), the key's tier (`key.permission`) and,
when present, `connection.api_base` (the environment the calls really reach; see "Which
environment"). Say them to the user. Then call `list_agents` (with `include_non_live:
true`) and check the agents are the org you expect. **Every import and write below lands in the key's org.** If they
look like anything else — an org that serves real users, a customer's org, a shared
org you didn't mean — STOP and tell the user.

## Phase 1 — Design the agent from requirements

**Start with intake.** Customers hand you a roadmap, an audit spreadsheet, a target
JSON schema, and sample forms — not "requirements." Turn each into a design input
before you design anything: roadmap → agent decomposition; target schema → the
deterministic skill's output contract; audit sheet → evaluator rubric; sample forms →
field-mapping table. Use the **"POC Delta" method** to decompose a multi-step
customer workflow into build items and classify each (research- / artifact- /
integration- / human-judgment- / evaluation-shaped). Full method:
`reference/requirements-intake.md`. Worked schema/form mapping:
`reference/schema-mapping-example.md`.

**Then discover what the org has**, and use names exactly as the tools return
them — never from memory: `list_models` (what each tier runs today, and the ids
`advanced_model` takes), `list_mcp_servers` + `list_mcp_server_tools` (server
keys and tool names), `list_skills` / `list_skill_catalog`, `list_connectors`.

**What the agent's shell can do:** read `get_agent_card_format` part `runtime` before writing
instructions that use the shell for network or files: Bash reaches only an allowlist of hosts
(use `WebFetch` for web pages) and writes only the working folder and `$TMPDIR`. It also says
what a skill's scripts can't see (what WebFetch fetched) and the shell's known quirks: design
the deterministic skill around them from the start, not after a failed smoke test.

**Builtin tool names** (`ResendSendEmail`, `GoogleCalendarCreateEvent`,
`Knowledge`, `AskUserQuestion` …): `get_agent_card_format` with `part: "tools"`
lists the ones the environment builds, exactly as spelled, with the connector
each runs on. `lint_agent_card` reports static builtin-name facts from the owning
server; it does not establish live org, connector or MCP availability.
Where the environment doesn't list them yet, `import_agent`
with `promote: false` and read the dropped items in `structured_warnings` (each
probe archives a version, so probe once with every candidate, not one at a time);
an agent built in the dashboard that uses the tool shows it in `export_agent`. A builtin that runs on a connector (Slack,
Google, Resend, GitHub …) is dropped while the org's connector isn't usable:
`list_connectors` says how each is set up (`setup`): `set_connector_token` sets
Slack's, `set_connector_credentials` Resend's and Twilio's, and `update_connector`
switches GitHub, Google Workspace and Microsoft 365 on. Each needs an org admin's or a
power user's key and the user's yes. Where the platform has it, `set_connector_token`
and `set_connector_credentials` refuse every key with 403 `HUMAN_UI_REQUIRED` and a `link`
to the Connectors page: hand it to an org admin or a power user. Without one, name it as a
hand-off instead of substituting another tool.

The one-page build spec that intake produces: business task, data sources,
required output artifact and its exact schema, write-back target (if any),
volume/cost expectations, and HITL points. Then apply the house patterns —
these come from real POCs and each one killed a real failure mode
(`reference/design-patterns.md` has the full list with provenance):

1. **Model researches, code emits.** Any exact-schema artifact (payload,
   report, config file) is assembled/validated by a deterministic Python
   **platform skill**, never hand-written by the model. This killed both top
   failure modes across POCs (schema rejections in a write-back POC, ~1-in-7
   corrupted artifacts in a research POC).
2. **Orchestrator + scoped subagents with hard budgets** for research-shaped
   work: shard per entity, bound verification (1 check per claim), cap
   representative sampling, checkpoint the artifact incrementally.
3. **Keyed, independently replaceable output units** (e.g. objects keyed
   entity × transaction × region) so HITL can re-run one unit without touching
   approved ones.
4. **Exactly-once write-back**: idempotency ledger that claims on *acceptance*
   (parse the response body), and reconcile against the receiver's counts —
   never against the agent's own ledger.
5. **Honest uncertainty**: "not found" + capped confidence beats invention;
   flag-and-continue on tool failure; missing data is a logged gap, never an
   assumed negative.
6. **Rubric metrics from the customer's own audit criteria**, with negative
   points for fabrication and for skipping persistence. Each judgement costs far
   more than the run it judges. With `auto_run` on, the environment may already
   have judged the run (trigger `auto_run`). When that judgement graded every
   metric, a newer platform answers `evaluate_session` from it (`reused: true`,
   unbilled); a sampled one is judged afresh, billed. An older platform
   judges and bills again, so read `get_session_evaluations` first there.
   `rejudge: true` only when a fresh judgement is worth paying for.
   Set an agent's metrics with `add_agent_metrics` (builtin names, `"all"` for
   the whole library, or your `custom` rubrics; `list_metric_library` shows the
   library) and read them back with `get_agent_metrics`: no new version. Where a
   tool says its environment doesn't serve it yet, the card's `metrics` block is
   the way. Switch `set_metrics_auto_run` on only once the user agrees to the credits it
   spends on every completed run.
7. **Tier by role**: `lite` for report/format agents, `regular` default,
   `heavy` for orchestrator/research agents. Measure credits per business unit
   (per patient / per record), not per step. Consider an OSS-model bake-off
   before committing to heavy-tier economics.
8. **State that survives runs** (Drive folder or workspace files) with batch
   sizes sized to context (5-8 units, shrink on dense data), when the
   population exceeds one run.
9. **Continue-session HITL loop** for any step that can stall: low confidence
   pauses the run and posts to the customer's channel (Slack, through the org's
   connector); Ops supplies input, and the run resumes via the `continue
   session` API. Pair with **confidence-gated auto-advance** — high
   confidence chains to the next step, only low confidence goes to a human.
   That gate is what turns single-step agents into an end-to-end workflow.
   **In a run nobody is watching** (started by `run_agent` or a workflow) the
   approval gate on the tool that acts (`approval_required_tools`: the send, the
   write) and a plan todo with an approval group stop for a person. **A scheduled
   run is different:** nobody can approve, so it refuses the gated call
   (`card_approval_unattended`), the agent gets a tool error and carries on, and the
   run can end `COMPLETED` without the action.
   A section's `require_handoff_approval` holds too, but only on a current backend
   (an older one drops it on import); `AskUserQuestion` never does
   (`ask_user_unavailable_unattended`). `get_agent_card_format` part `stops` says
   what holds on the environment. Put the gate on the action itself.
   **A tool gate is per tool and unconditional:** every call to a gated tool pauses.
   Gate `Write` (or `Edit`, `Bash`) and every run stops on its first file, a skill's
   input file or a scratch note included, and `Edit`, `AppendToFile` and `Bash` can
   still write the same file ungated (`lint_agent_card` warns). For a **conditional
   approval** ("approve only claims over $10,000"), either gate one single-purpose
   tool that does only the action (an MCP tool, `server.tool`), or let the skill's code
   decide (it computes the total and the flag) and keep the gated tool for that one
   call, made only in the flagged case, with every other file written by the skill's
   code. **The gated call's arguments are the reviewer's screen:** the approver sees the
   tool name and its raw arguments, nothing else. So the call
   carries what they decide on (the record id, the total, why it was flagged), not a
   bare token or file path; test it by reading the pending request in a smoke test.
   **A reject ends them differently.** A tool gate answers the agent with a tool
   error and the run carries on (it ends however the agent ends it), so the prompt
   must say what to do with a refused call: e.g. move the item to `held` with the
   reason, or it falls out of the result. A rejected plan todo gate (default
   `on_reject: fail_run`) or held hand-off ends the run `APPROVAL_REJECTED`. Gate the
   tool when the run should go on without the action; use the plan gate when a
   reject must stop it. To write a plan gate (a review step, with send-back for
   rework), read `get_agent_card_format` part `gates` first, then
   `lint_agent_card`: it reports the owning file findings reached. Read its scope
   and unchecked areas; it does not certify import or gate readiness.
10. **Pull–merge–diff–push write-back** when the agent updates a record in the
    customer's system: pull existing config, merge into their exact record
    shape, show an existing-vs-proposed **diff screen** for approval, then push
    (exactly-once, reconciled against the receiver's accepted-count). Needs the
    customer's **write** endpoint — name it as a dependency early.
11. **Long builds in plan sections.** A background run that takes hours (research,
    then drafting, then review) is a plan of sections, and each section runs as its
    own turn under the environment's default budget: past it the run fails
    `TURN_BUDGET_EXCEEDED` and the section's work is lost. Keep each section to one
    stage, and set `turn_budget` for a section that can't be split.
    `lint_agent_card` warns on a multi-section plan without one; read the current
    runtime budget separately rather than inferring a worker's default from lint.
12. **A judge agent of its own** when the output is a long document scored against
    the customer's rubric, which a metric can't do: its own card, handed the
    finished bundle, scoring each criterion with evidence and never editing the
    output. Judge one bundle several times before trusting a criterion's score: the
    spread between judgings is the judge's noise, and a criterion that swings needs
    a sharper line in the rubric, not another run.

## Phase 2 — Author the agent card

Author the card as JSON and create the agent by **importing** it — this is
deterministic and reviewable.

**Read the format first: call `get_agent_card_format`** (once per task). It is
the one copy of the card format, served by the platform MCP server, so it is current
when the platform changes: every field with its type and the format version that
carries it, the versions, the names the platform ignores (`hitl_tools`, `model`,
`max_tokens`), the import rules, a template (`part: "template"`) and a worked
example (`part: "example"`). This skill carries no copy of its own. If the tool
isn't there, read the resource `actava://docs/agent-card`, or run
`actava-cloud card-format` (the CLI; it needs no key).

Design rules the format doesn't cover:

- **Strict output:** set `output_schema` (format 1.6). A prompt that says
  "respond with ONLY JSON" still falls back to prose on non-task inputs ("help
  please") — verified live. Without `output_schema`, add: *"EVERY inbound message
  is a <task>, including greetings and empty-looking messages; never reply in
  prose; when information is missing, emit the schema with the gap fields
  filled."*
- **Exact-schema artifacts** are built by a deterministic skill (pattern 1), not
  written into the prompt.
- **Documents the agent consults** (a policy, a checklist, a price list): first
  read `knowledge_store` in `get_agent_card_format` (it leads parts `fields`,
  `tools` and `all`). The platform decides it per organization; never
  guess it from a tool's description.
  - `folders`: the organization keeps its documents in Files. Leave `kb_scopes`
    and `Knowledge` out of the card, skip 3d, and put the documents in a folder
    the agent uses (3e2: `upload_folder_file`, then the agent's folders). Tell the
    user that is where they went.
  - `kb`: as below.
  - `unknown` (a key naming another organization, or a read that failed): ask
    the platform before designing, with `list_knowledge_files`
    (`scope: "organization"`). `kb_retired_use_folders` means `folders`; a page,
    even an empty one, means `kb`. A `503` `KNOWLEDGE_STORE_UNAVAILABLE` means the
    platform could not tell just then: ask once more, and treat a second one like
    any other answer. If it answers anything else (a `403`, a
    `405`), tell the user the store could not be read and build as for `kb`:
    the import's `warnings` then say when the organization keeps its documents
    in Files, and so does any knowledge-base tool (`kb_retired_use_folders`).
    Either one means `folders`: take `kb_scopes` and `Knowledge` out and use a
    folder.

  With `kb` they go in
  its knowledge base, unless the format's `kb_scopes` note says the prompt is the
  better place (one small document most answers need): decide it in the design and
  say which. In the knowledge base, `kb_scopes` says whose (`agent`,
  `organization`), and `tools` needs `Knowledge` to search them. Not
  `AgentKnowledge` / `OrganizationKnowledge`, the dashboard's toggle names: the
  current platform renames them to `Knowledge` plus `kb_scopes` with a `renamed`
  warning, but an older one keeps them and every run then fails
  `AGENT_REBUILD_FAILED`. The documents go up in 3d.
- **A rule that must hold every time** ("never give a coverage decision", "never quote
  a price") is a request in the prompt and a guarantee only in something deterministic.
  Read `get_agent_card_format` for each before you pick: `safety_rules` (a message
  matching a pattern gets a fixed opening to its reply), `turn_gates` (a conversation
  agent's replies are checked before they are sent: part `gates`), an `output_schema`
  enum that has no value for the forbidden answer, or the skill's code. Name in the
  design which rule each requirement uses; the prompt still states it.
- **`lint_agent_card` before every import**: read `state`, `scope`, `coverage_complete` and the
  unchecked lists. `unavailable` means no card verdict: stop and resolve caller or
  server compatibility, with no local-validation fallback. `refused` stops the
  import: fix the reported owning file refusals and lint again. `checked` (legacy
  `ok: true`) means only the reported submitted-file checks completed, never import
  or release readiness. Read the advisory findings too; verify unchecked requirements
  with the existing owning preview/readiness tools where available. Lint does not
  replace the real import's warnings, configuration readback or smoke-test guards.
  On an organization that keeps its documents in Files (`knowledge_store: folders`),
  a card naming `kb_scopes` or a Knowledge tool gets one warning added by platform-mcp
  (`code: mcp_knowledge_ignored_files_org`, `source: platform-mcp`): they are ignored
  there, so take them out and give the agent a Files folder. The platform's own
  "add `kb_scopes`" / "add `Knowledge`" advice is left out of `warnings` there (it
  stays in `lint_validation.issues`, named in the warning's `supersedes`): never add
  `kb_scopes` to a card for a Files organization.
- **Import matches by name.** On a shared org, confirm before upgrading an agent
  that exists (`force_upgrade`).
- Referenced MCP servers and skills missing from the org are **stripped with a
  warning, not an error** — that's why Phase 3 wires dependencies BEFORE the
  import, and why the lossy-import rule below treats such a warning as a failure.

## Phase 3 — Wire dependencies, then import

Order matters: **MCP server → platform skill → agent import → knowledge base**,
so the import never strips anything, and an agent's own documents have the agent
id they belong to. The last step is for an organization whose `knowledge_store`
is `kb` (Phase 2); with `folders` the documents go into the agent's folder in 3e2
instead.

### 3a. MCP server (only if the agent needs tools no attached server has)

`probe_mcp_url` first (reachable? needs auth?; where the platform has it a key gets
403 `HUMAN_UI_REQUIRED` with a `link` instead, so skip it and let
`register_mcp_server`'s discovery report reachability), then `register_mcp_server` — one
call creates it, stores the token encrypted and discovers its tools. The server
key you give it goes in the JSON's `mcp_servers` and as the `key.tool` prefix in
`tools`. Then `list_mcp_server_tools` and **note the tool count**; you'll check
the agent sees the same tools in 3f. For a REST API with no MCP server,
`preview_mcp_adapter` then `create_mcp_adapter` host one for it. Leave
per-request token overrides off unless the customer is a multi-tenant B2B
partner minting per-call tokens.

### 3b. Platform skill — attach and activate (only if the design calls for deterministic code)

**Canonical skill tests (only when requested).** Editing a skill does not itself
request a battery run. Stage the reviewed skill and attachments locally, then use
`scripts/skill_test_input.py <manifest.json> <new-input.json>` from their workspace.
The manifest references `skill_file` and optional `bundle_files` (package path to
workspace path), plus the requested trigger examples or battery cases. The helper
prints only the output path, raw SHA-256 and size. It packages bytes; the platform
remains the authority for input validation, package hashes and test eligibility.
Do not read the generated payload into the model or paste its bytes into a tool.

For an authorized platform workspace, call `start_skill_trigger_test` or
`start_skill_battery_test` with that pinned file reference and a retained
`request_key`; external callers also identify their own source session. Local
external files use the existing authenticated input-metadata/file-upload flow
served by the platform. Follow the tool's environment and recovery guidance;
keep the exact request key and pin after an uncertain response. Poll
`get_skill_test`; queued or completed alone is not a passing test verdict.
Review the report and exact tested content before saving or promoting anything.
The helper is generated from the shared platform source; its adjacent source
manifest records the commit and digest. Plugin updates require a new release.

Package it as a `.zip` whose **root contains a folder** with `SKILL.md`
(frontmatter: `name`, `description`). The skill's key comes from the
frontmatter `name`, not the folder (`name: PA Readiness Packet` →
`my--<you>--pa-readiness-packet`): wire the `key` the upload returns. Per-file uncompressed size is capped
(~2.6 MB passes, 5.4 MB was rejected): split big datasets into parts and
reassemble at runtime. **Before 3c**, because an import drops a skill that
isn't active. In this order:

1. `import_org_skill` with the skill's files as text: `files` (`[{"path": "SKILL.md",
   "content_text": "…"}, {"path": "scripts/x.py", …}]`, paths relative to the skill's
   folder) and a `filename` ending in `.zip`; platform-mcp builds the zip. **Never write out
   base64 yourself** (`content_base64`): a model copying a zip's base64 corrupts it. Read
   `skill_id`, `key`, `version_id`, `status`, `warnings`, `dropped_files`,
   `saved_as_separate_skill`. A bundle over about 3 MB, or one with large binary files,
   goes up with `actava-cloud skills upload <folder or zip>`, straight to the platform (up to
   30 MB), which prints the same answer.
2. If `saved_as_separate_skill: true`, STOP and say why: the name is held
   elsewhere — usually the skill was already promoted (use "Skill iteration"
   below). Don't wire the new key by accident.
3. If `status: in_review` (for an org admin, only a high-risk skill): STOP and
   hand off. Tell the user the `decision_id` and the risk bands, and ask them to
   review it in the dashboard; continue once `list_skills` shows it active.
   Never test while the version is in review.
4. `activate_org_skill` with **this upload's** `version_id`, unless the upload
   came back `status: active` with `auto_activated: true`. Confirm the returned
   `current_version_id` equals the `version_id` you uploaded; otherwise runs
   execute the previous version.
5. Put the upload's `key` in the card's `agent.skills`, then go to 3c. Until it is
   promoted (step 6) it is your personal skill: it loads only when you run the agent in
   chat. `run_agent` never loads it, even with your key (its `warnings` say
   `skills_skipped`, `personal_skill_unattended`).
   (`enable_skill` is for **catalog** skills only; it does nothing for one you uploaded.)
   **A turn gate's checker skill is promoted now, before 3c** (step 6 below): a
   personal checker leaves the gates unverified, an import `turn_gates` item of
   severity `error`, and the agent stays a draft.
6. **Before the first `run_agent`** (Phase 4's smoke tests included), the first
   `import_agent` with `promote: true` (3c) and any `set_agent_live`:
   `promote_org_skill`, once per skill (admin key; it is destructive, so the client
   asks first). `run_agent`, schedules and other people's runs never load a personal
   skill. Keep it personal only while you try the draft in chat yourself, importing
   with `promote: false`: re-uploads stay cheap ("Skill iteration" below). Afterwards only an org admin can change the
   skill, it outlives you, and an import by someone else keeps it. The key does not
   change, so the card needs no edit.

**Where a skill's files are at run time.** The platform unpacks the skill into the run's
working folder, under `skills/<key>/` (the key the upload returned; a `skills/<name>/`
link may point at it too). So SKILL.md names its scripts by that relative path, as in
`python3 skills/<key>/scripts/build.py`, or by the placeholder for the skill's folder that
the upload's `warnings` name. Never write a host's absolute path into SKILL.md or the
prompt: it differs per run, and on some stacks a model's call on it fails where the
relative path works. The relative path is also the one that holds across turns: the
placeholder expands to this turn's absolute path, and so may the path LoadSkill shows, so
an agent that runs a script after an approval pause or in a later turn needs the rule in
its prompt too (`get_agent_card_format` part `runtime` has it). A run's `Glob` over
`skills/` shows what was unpacked.

**Skill iteration.** Skills are fetched at runtime: a new active version takes
effect on the next run (a conversation already open keeps the version it started with),
with no new agent version — iterate here in seconds.

- *Draft (personal, not yet promoted):* re-upload with `import_org_skill` under
  the same name; it adds a version of the same skill (same `skill_id`). Then
  steps 3–4. The card already names the key, so your next chat run uses the newly
  active version (`run_agent` doesn't load a personal skill: promote it to test that way).
- *After promote (store skill):* `upload_org_skill_version` with the skill's
  `skill_id` (from `list_skills` — its id, not its key) and the new files (`files`, as
  in step 1), never
  `import_org_skill`, which can't reach a store skill. The key's owner must be an
  org admin, and the client asks first: a version that goes live replaces the
  skill for every agent that names it. The skill keeps its key, so the card needs
  no edit; then steps 3–4 with the new `version_id`. Keep each upload's
  `version_id`: no tool lists a skill's versions, so going back is
  `activate_org_skill` with the previous one (or re-upload the old file). It is
  not idempotent: if a call times out, check `list_org_skill_reviews` and ask the
  user to look at the skill's versions in the dashboard before sending it again.
  The files go through platform-mcp, so keep them under about 3 MB; a bigger skill
  is `actava-cloud skills version <skill_id> <folder or zip> --yes`, straight to the platform. If the tool says the environment does
  not serve that route yet (it needs a platform release), upload the version in
  the dashboard instead ("Fallback" below).

### 3c. Import the agent

`import_agent` with the card as `card_json`. Pass `force_upgrade: true` only
after confirming you mean to upgrade an existing agent; never implicitly. Read
`agent_card_id` (**echo it** — an import may have created a new agent OR
upgraded an existing one; never assume which), `version`, `structured_warnings`
and `next_steps`. If the result leads with `personal_skills`, the card names a skill
that is still yours alone: do its `next_steps` (`promote_org_skill`) before the agent
goes live — the key stays the same, so no re-import is needed.

**The lossy-import rule.** A `dropped` or `substituted` warning on `tools`,
`mcp_servers`, `skills`, `kb_scopes` or the model means the agent is weaker than
the card. `import_agent` says so first: its result leads with a `lossy` block,
`ready_to_run` is `false`, and `next_steps` start with the fixes. It is a
**failure**: never report the agent as done, and never retry the same call. Fix the cause
(register the server, activate and promote the skill, pick a model from
`list_models`), then import again with `force_upgrade: true`.

### 3d. Knowledge base (only if the design has documents the agent consults, and `knowledge_store` is `kb`)

Skip this step when `get_agent_card_format` says `knowledge_store: folders`: the
knowledge-base tools answer `kb_retired_use_folders` there and nothing is
uploaded. Put the documents in a folder the agent uses (3e2) and tell the user.
If any knowledge-base tool answers `kb_retired_use_folders` anyway (an upload,
the `get_knowledge_file` poll below, `list_knowledge_files`), the organization
keeps its documents in Files: never send the same call again, stop this step,
take `kb_scopes` and `Knowledge` out of the card, and do the same.

For a document already in your authorized platform workspace, prefer the
pinned file-reference mode described by `upload_knowledge_file`, so the bytes
stay outside model context. Keep the pin; if the file changed, review it again.
Follow the tool's current source/environment refusal without a raw-content
fallback. Local external uploads can still use the direct CLI below.

`upload_knowledge_file` once per document: with `agent_id` (the import's
`agent_card_id`) for one agent's own, without it for the organization's. Send a
text document as `content_text`, anything else base64 (`content_base64`); a file
over about 3 MB goes up with `actava-cloud kb upload <file> --agent <id>` from a terminal.
Then `get_knowledge_file` until `ingestion_status` is `ready`: a run before then
doesn't find it. Keep each `file_id`.

**If it ends `failed`, STOP and tell the user** the file and its `ingestion_error`.
Do not work around it: don't paste the document into the prompt, put it in a
skill, or drop `Knowledge` and `kb_scopes` from the card. That changes the design,
and it is the user's call. The code is often the environment, not the file:
`provider_auth_failed` is an API key the platform's ingest was refused with,
`parser_quota_exceeded` the parse service's credit, `vector_store_unavailable` the
index. `parser_error` can be either: the tool's warning says how to tell. Re-uploading the
same bytes fails the same way until the cause is fixed.
The one exception is `kb_retired_use_folders` (as an `ingestion_error` or as a
tool's answer): the organization moved to Files, so the document goes into a
folder the agent uses, as this step's first paragraph says.
`list_knowledge_files` shows what a scope holds, and the same file again answers
with the one already there (`deduplicated: true`) on a current environment;
elsewhere a repeat is a second copy. Removing a document is
`actava-cloud kb rm`, not a tool: without `--yes` it previews; show that to the user and
re-run with `--yes` only once they say so. Without the CLI, give the user the
`file_id` to remove (see "The `actava-cloud` CLI"). If the answer leads with a warning that `agent_id` was
not applied, the document is org-wide: stop and say so.

### 3e. Whose accounts the tools act as (only if the agent has Google, Slack or Microsoft tools)

`set_connector_identity`: `person` (the account of whoever the run executes as),
or `organization` (the org's own connection, which waits for an org admin's or a power
user's approval unless your key's owner is one of them). It lands on the draft, like any card
change, so it reaches runs with the next live version. Where the environment
doesn't serve it yet, it is a dashboard step: name it in the
hand-off.

### 3e2. Folders and the run-start briefing (only if the agent should keep files between runs)

Read `get_agent_card_format` with `part: runtime` first: it says what each setting does, in words
to explain to the user. Then ask them the two choices that are theirs, and never choose for them:

1. **Where it works.** Its own folder, kept between runs, **one per person who runs it** (what it
   learns from one person isn't shared with anyone else); or an **existing folder every run
   shares**, whoever starts it; or **starting empty** every run. Who shares the folder follows
   from this choice; there is no separate setting.
2. **What else it can use.** Other folders, each as **Can read** or **Can edit**. `list_folders`
   shows the ones you can give it and what you may give. A folder the user wants that doesn't
   exist yet you can make (`create_folder`) and fill (`upload_folder_file`); sharing it with other
   people (`add_folder_member`, `set_folder_general_access`) is their call: ask first. With no home, API and scheduled runs still
   get them; Conversations runs don't.

The briefing (each run starts with summaries of its last runs and what changed in its folder) is
on by default. Leave it on unless the user wants each run to start fresh; if the tool says this
environment can't turn it off yet, tell them. Don't write "keep a run log" into the prompt: the
briefing already gives the agent its earlier runs. "Save useful notes and results in your folder"
stays.

Set them in the same flow: `create_agent` with `folders`, or the card's `folders` block for
`import_agent` (its own folder or starting empty, plus folders by name), or `set_agent_folders`
for an existing shared folder or an agent that exists (send the `revision` from
`get_agent_folders`). Read the answer's `folders` (or `warnings`): its `import_warnings` name a
folder that couldn't be found by name, and `applied: false` comes with a `next_step` saying what
fixes it. A name the org doesn't have (or has twice) is the user's choice, not a retry: ask which
folder to use, then attach it by `folder_id`. A refusal's `refused_field` says which entry. Folder
settings belong to the agent, not to a version: they reach every run at once, so on a live agent
tell the user which runs change and get their yes first. After a test run, check what it wrote where the user
will look for it: `list_folder_files` and `read_folder_file` on the folder, not only the agent's reply. For its own folder per person, remote
execution must be off when the folders are saved (an import does that order itself); turn it on in
Phase 4 with `personal_folder_choice: keep`.

### 3f. Post-import checks

- `structured_warnings` empty of `dropped` / `substituted` items (3c).
- `get_agent`: `model` matches the design; the tools are all there and the MCP
  tool count matches `list_mcp_server_tools`; `kb_scopes` and `Knowledge` are
  there if 3d ran; `skills` names the key the upload returned (with the version it
  loads) and `mcp_servers` the servers.
- `export_agent`: `plan_and_tasks` and `turn_gates` are as designed. A plan section's `require_handoff_approval` survives an import only on a
  current backend, which also names any plan key it dropped (a
  `plan_and_tasks` item in the lossy block); the stop belongs on the action anyway
  (pattern 9).
- Import upgrades can advance the version by more than one; read the number from
  the result, don't assume it.
- If 3e2 ran: `get_agent_folders` shows the home, scope, briefing and attached folders as
  designed.

## Phase 4 — Make it runnable, then smoke-test (first 2-3 cases)

### Make it runnable

1. `set_remote_execution` with `enabled: true` — an imported agent lands with it
   off unless the card sets `allow_remote_execution: true` (and the key may grant
   it), and `run_agent` fails without it. The import's `next_steps` say which.
2. `preview_agent_live` (what going live changes) → `set_agent_live`, with the
   version the import answered. An import with `promote: true` already cut that
   version; `create_agent_version` is only for changes made in the draft afterwards
   (right after a promoted import it creates nothing: `created: false`). Going live needs the key's owner to be an org admin or a
   power user; a developer's key gets a 403 telling it to submit for approval — stop and
   hand off rather than starting that governance flow.

### Smoke-test (2-3 cases, then stop)

For each case: `run_agent` with a **synthetic** input → `wait_for_session`
(call again until it settles). If it settles on `AWAITING_APPROVAL` or `PAUSED`,
show the user the pending decision, then do what `wait_for_session`'s next step
says on the **same** session — `resume_session`, or for a plan step waiting on
an approval group, `respond_decision` by one of its approvers — never start a
fresh run. `INTERRUPTED` is a stop, not a pause. A plan's
section boundary also reads `PAUSED` (a `StepHandoff`) for up to a minute while
the platform continues it by itself: `wait_for_session` and `get_session` say so,
nobody acts on it, and a resume answers `NO_PENDING_INTERRUPT`. Just wait. Then
read the result: `get_session` (`output` / `output_text`), the files
(`list_session_files` / `read_session_file`), and the tool activity
(`export_session`, admin key).

1. **Case 1 — happy path**: one realistic synthetic input. Verify the *actual
   output artifact* against the design schema — not just that the run
   completed. `COMPLETED` proves nothing; ground truth is the output.
2. **Case 2 — edge/missing-data**: input with a gap. Verify the agent logs a
   data gap / "not found" instead of fabricating.
3. **Case 3 — tool path** (if the agent has MCP tools or a skill): verify the
   tool/skill actually ran (tool calls in the export), and that the
   deterministic skill — not the model — produced any exact-schema artifact.

A run's output files over a few MB (a rendered PDF, a bundle) don't fit through
`read_session_file`: `actava-cloud files <session_id> --out <dir>` downloads the whole
workspace, binary included.

For each case, record: input, expected, observed, verdict, and what it cost
(`wait_for_session`'s `cost_ou`; a null one says why in `cost_note`). If a case fails on
a **skill** bug, fix it and follow "Skill iteration" (no new agent version). If
it fails on a **prompt** bug, use the prompt-fix loop.

### Stability check (only if the same input must reach the same judgments)

When a reader acts on what the agent decides (a scope, a ranking, a recommendation),
run one realistic input several times before handoff: `actava-cloud run <agent_id> "<message>"
--repeat 3 --wait` (or `run_agent` that many times). Compare the decisions, not the
wording: list each judgment the output must make and count the runs that agree on it.
For each one that differs, find the rule the method leaves open. That is a question
for the customer, so don't patch the prompt with a guess. Report the agreement per
judgment and the cost per run. Each run costs as much as a real one, so agree the
number of runs with the user first.

### Prompt-fix loop

1. `export_agent` first — the platform's copy, so settings changed by tools
   (approval gate, remote execution) survive your edit. After a rollback, unless
   `set_agent_live` answered `draft_reset: true`, export the live version (`version` =
   `get_agent`'s `live_version`): the draft may still hold the rolled-back card or
   someone's later edits.
2. Edit the card; import it with `import_agent`, `force_upgrade: true` and
   `promote: true`; read `structured_warnings` (including any warning that the file
   removes a safety rule or gate) and apply the lossy-import rule. If the answer has
   `inherited_from_draft`, explain each field it names before going live.
3. `preview_agent_live` → `set_agent_live` with the version the import answered, then
   re-run. No `create_agent_version`: the promoted import already made the version.

Read each version number from the answer, never compute it: a promoted upgrade
usually moves v1 to v2, and other paths can skip numbers.

## Phase 5 — Several agents: an Agent Workflow (only if the design chains agents)

Build and smoke-test each agent first (Phases 2–4), each live. Agents that hand
each other files outside a workflow (a builder's bundle to a judge, several
bundles to a comparator) do it through the CLI: `actava-cloud files <session_id> --out
<dir>` from one run, then `actava-cloud run <agent_id> "…" --file <path>` for each file
to the next (without the CLI: `scripts/platform_files.py files <session_id> --out <dir>`, then
run-agent's `actava_run_attach.py`). A run can't yet name another session's file.
For a workflow (its tools and ids are still named `workspace`):

1. `create_workspace` with the steps in run order, each `{agent_id}`, or
   `{agent_id, version: "live"}` to pin the version live now (a pin doesn't follow
   a later go-live: `set_workspace_steps` again, echoing every step's `step_key`
   from `get_workspace`). Steps run in order and share one session; there is no
   routing description.
2. `set_workspace_remote_execution` `enabled: true` (admin key), then
   `get_workspace`: `ready_to_run` true and `next_steps` empty.
3. Smoke-test with `run_workspace` (`rows: [{"input": "..."}]`, and
   `version: "live"`: an org admin's or a power user's run otherwise executes unpinned
   steps' DRAFTS) and follow it with `get_workspace_run` alone. Between steps the
   workflow continues the shared session's `StepHandoff` by itself. A newer
   platform says so (`RUNNING`, `hitl.continued_by: "workspace"`); an older one
   reads `PAUSED`. Either way, don't `resume_session` it.
   Only when the run reads `awaiting_input` or `paused` does a step need you: read
   its session. **Judge the result, never the run's `completed`**: its
   `output_error` and `steps` (which version each step ran), and
   `get_workspace_run_results`' `output`. Where the environment predates them,
   read the last step's session, and check each step's files
   reached the next.
4. To move the whole build to another org or environment: `export_workspace`,
   then `preview_workspace_import` and `import_workspace` there. The preflight is advisory:
   the import decides on what it finds when it runs, so report what the import's answer
   says it did, not the preview. The bundle leaves out what to redo after it:
   - upload the custom skills and point each card at its new key;
   - upload the knowledge files (`knowledge_store` `kb`), or put them in the folders the agents use (`folders`);
   - set the workflow's instructions;
   - switch remote execution on;
   - set the agents live;
   - pin the steps `live`.

Voice, data-source and fan-out steps and new review gates are the dashboard's
(Fallback). A text step's run condition is set here, with `create_workspace` or
`set_workspace_steps`; their descriptions say how a replace keeps or clears one.

## A voice agent (only if the design has one)

A voice agent is built from its export. Write it from `get_voice_agent_format` (or from
`export_voice_agent` of a voice agent already built), never from an old file found on disk:
the format's rules and its tool and model lists are the ones to follow. Then
`import_voice_agent`, read its `warnings`, and `create_voice_agent_version`.
**Documents the voice agent answers from** go in its own knowledge base, never in the
prompt: the format's `knowledge_base` note says how (`attach_voice_agent_knowledge`, or the
export file's top-level `knowledge_base`) and what each environment serves; follow it. Before `set_voice_agent_live`, test the draft with
`run_voice_scripted_test` (`config_mode: "draft"`): write 3-5 caller turns per case
(the happy path, a caller who goes off script, a request the agent must decline) and
judge the transcript and the tool calls, not `termination_reason` alone. After going
live, run the same cases with `config_mode: "published"`: `voice_agent_version` says
what answered. What only audio shows (speech recognition, interruptions, background
noise) needs `start_voice_simulated_call` and `get_voice_simulated_call`: one call at
a time per environment, minutes each, and a 404 where the environment has no audio
runner (a local stack). Synthetic callers only.

## Handoff — anything bigger than 3 cases

Stop testing case by case and switch skills:

- **`run-agent`** — drive the agent at scale: batch runs and export
  analysis with its scripts, attachments, and the full gotcha list (silent
  attachment drops, `events[0]` traps, `include_non_live`, 429/turn-capacity
  triage, concurrency knee).
- **`deploy-version`** — the deploy-and-verify checklist for every
  subsequent version: skill-first updates, import and go-live, and a
  run-and-verify script that checks real output deterministically and
  notifies on completion.
- **A customer system that calls the agent itself** (it starts runs, receives
  webhooks or answers a person's review from its own code): read
  `actava://docs/integrate` (the run loop, a run waiting on a person, webhook
  signatures, a minimal client) and hand the customer's engineers its text. Not
  a link: the docs site and `openapi.json` sit behind an actava.ai sign-in.

Before you hand off, check each skill the agent uses is promoted (step 6 of 3b: it
should have been before the first promoted import). Give the
user the agent ID, version number, and the three smoke-test verdicts when you hand
off.

## Fallback: the dashboard

A few steps are not tools, on purpose or for now. Do them in the dashboard of
the environment you build on (or ask an org admin or a power user to), then continue with the tools:

- **Deciding a skill review** (approve / reject / dismiss) — a person's call;
  the key's owner would otherwise be recorded as the reviewer.
- **A new version of a skill already in the org store, only where
  `upload_org_skill_version` says the environment does not serve that route
  yet** — the Skills Store → the skill → *Upload new version* (an org admin).
  Then `activate_org_skill` with the new `version_id`.
- **OAuth connectors** — completing an OAuth grant. Google and Microsoft tools
  act as the person who runs the agent (their own grant; `run_agent` `act_as`
  starts a run as a member).
- **Org connectors other than Slack and the Google switch** — Resend (the
  platform's email tool), GitHub, Twilio, Gamma: an org admin or a power user configures them.
  Until then their tools are dropped on import; say so,
  don't substitute a tool that acts as someone else.
- **Whose connectors a run uses** and **an Agent Workflow**, only where the
  environment doesn't serve `set_connector_identity` or `create_workspace`
  yet: both answer 404 or 405 there.
- **A workflow step that isn't a plain text agent**: a voice or data-source
  step, fan-out, a new review gate.

Do not use "Submit for approval" to make an agent runnable; it starts a
governance flow that blocks on a schedule decision. `set_agent_live` with an
org admin's or a power user's key is the path.

## Failure triage (creation-time)

| Symptom | Cause |
|---|---|
| Import "succeeded" but `structured_warnings` lists `dropped` / `substituted` items | a referenced MCP server, skill or model isn't available to the org — wire it (3a/3b), re-import with `force_upgrade` |
| 409 on import | name exists — `force_upgrade` archives the current version; rename if you wanted a fresh agent |
| 403 on import | name collides with a platform agent (managed in code) — rename |
| 400 on import | `export_format_version` unsupported, or `exported_at` missing |
| `saved_as_separate_skill: true` | the skill name is held elsewhere (usually: already promoted) — don't wire that key; see "Skill iteration" |
| skill `status: in_review` | a high-risk skill — an org admin reviews it in the dashboard |
| runs still use the old skill | the activated version isn't the one you uploaded — `activate_org_skill` with this upload's `version_id` |
| someone else's import of the card dropped the skill | it's still your personal skill — `promote_org_skill` (the key stays the same), then they import again |
| `set_agent_live` 403 "submit for approval" | the key's owner is neither an org admin nor a power user — hand off |
| `404 has no promoted version` from a run | no version yet — `create_agent_version` |
| `get_knowledge_file` ends `failed` (`provider_auth_failed`, `parser_error`, …) | ingest was refused; often the environment, sometimes the document (its warning says which). Stop and report the code (3d); keep the document in the knowledge base, never move it into the prompt. Only `kb_retired_use_folders` is different: the organization keeps its documents in Files, so it goes in a folder the agent uses (3e2) |
| every run `FAILED` `AGENT_REBUILD_FAILED` "unknown tool names (builtin)" | the card names a tool the runtime can't build, though the import kept it — on an older platform usually `AgentKnowledge` / `OrganizationKnowledge` (the current one renames them): use `Knowledge` with `kb_scopes` |
| import drops a tool: "connector (…) is not configured for this organization" | the org's connector for it — `set_connector_token` (Slack), `set_connector_credentials` (Resend, Twilio), `update_connector` (GitHub, Google, Microsoft), each with an org admin's or a power user's key (where the platform has it the first two answer 403 `HUMAN_UI_REQUIRED`: an org admin or a power user sets them on the Connectors page the `link` names); else one of them (Fallback) |
| `resume_session` → `NO_PENDING_INTERRUPT` on a `StepHandoff` pause | a section boundary the platform continues by itself — wait, don't resume |
| every run pauses on the first `Write` (a skill's input file, a scratch file), not on the case that needs a person | the gate is on a general tool, and a gate is unconditional — gate a single-purpose tool, or let the skill's code decide and make the one gated call only for the flagged case (pattern 9) |
| the approver can't tell what they are approving (a token, a file path) | the gated call's arguments are the reviewer's whole screen — put the record, the amount and the reason in them (pattern 9) |
| `AskUserQuestion` → `ask_user_unavailable_unattended` | an API-started run can't ask; gate the action instead (pattern 9) |
| a Google or Microsoft tool → `google_not_connected` / `google_connection_expired` (or a `GoogleReauth` pause on an older backend) | the runner has no grant; in a run nobody watches it can't be granted — connect the account, or run as a member who has (`act_as`) |
| `PAUSED` on a `StepHandoff` with `require_handoff_approval` | a section held for a person: `resume_session` approve runs the next section, reject ends the run `APPROVAL_REJECTED` |
| a rejected tool-gate call ends `COMPLETED`, and the item is in no list of the result | a tool-gate reject is a tool error the agent continues past (pattern 9): say in the prompt where a refused item goes, or gate with a plan todo if a reject must stop the run |
| `FAILED` `RESUME_NOT_APPLIED` after answering a question or a re-auth | the run asked the same thing again instead of applying the answer, and was stopped — check what it already did (`export_session`), then start a new run |
| a run (or a workflow run's `error_code`) `FAILED` `EXECUTOR_LOST` | the platform lost the process running it and failed it; nothing more happens on its own — check what finished steps already did, then start it again |
| import `turn_gates` item, severity `error`, "could not be verified" | a checker skill is still personal — `promote_org_skill` it, re-import with `force_upgrade` |
| run refused: remote execution off | `set_remote_execution` |
| Agent runs but artifact is malformed | exact-schema assembly is in the prompt, not a deterministic skill — move it (pattern 1) |
| Model isn't the one you designed for | `get_agent`'s `model` says what runs — set `advanced_model` from `list_models`, re-import |
| Form field came back blank / a value looks invented | a mapping field resolved to neither a path nor a constant nor HITL — enforce exactly-one (see `reference/schema-mapping-example.md`); mapping is model-proposed but **code-filled** |
