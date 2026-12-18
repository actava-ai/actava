# ACTAVA Agent Cloud plugin

Use `actava-cloud` with Claude Code, Codex or Claude Cowork. The plugin
supplies five skills, reference material and local scripts. The hosted MCP
server supplies the tools available to your organization.

[Connect a client](https://cloud.actava.ai/docs/connect) · [Documentation](https://cloud.actava.ai/docs) · [Tool reference](https://cloud.actava.ai/tools) · [Version history](#version)

## Start here

1. Add `https://cloud.actava.ai/prod` as the `actava-cloud` MCP connection.
   Complete browser sign-in and install the plugin for your client.
2. Start a new session. Ask “Use whoami to show the organization,
   environment and permissions on this connection.”
3. Choose a test organization and synthetic inputs. Ask your assistant to
   outline the planned changes and tests before it writes or spends credits.

## Skills

Describe the task or name a skill explicitly, such as `actava-cloud:investigate-run`.

| Skill | What to ask for |
| --- | --- |
| **create-agent** | Turn requirements into a card, connect tools and check the first result. |
| **run-agent** | Start and monitor runs, attach files, handle approval pauses and analyze exports. |
| **deploy-version** | Deploy a revision in a test organization and verify the resulting behavior. |
| **release-version** | Compare versions, review benchmarks and verify a rollout after approval. |
| **investigate-run** | Trace an unexpected answer, check the actual artifact and document a reproducible case. |

The server provides current formats and tool schemas. If a tool is absent from
the initial list, use `find_more_tools`. The tool's availability still depends
on your organization and permissions.

## Local scripts

The scripts use Python 3.10+ and the standard library. The verification template
also needs Bash. From the installed plugin folder, inspect a batch offline.

```sh
python3 skills/run-agent/scripts/analyze_runs.py --help
python3 skills/run-agent/scripts/analyze_runs.py
```

The second command uses the newest batch in `~/.actava/runs` or `ACTAVA_RUNS_DIR`.
Pass a directory to select another batch. Set `TOOL` to inspect matching tool
outcomes. A completed run with a failed export still needs review.

Network scripts resolve a project key, a shell key or the saved ACTAVA sign-in,
in that order. Set the environment explicitly. Verify the target in a trusted
project with `python3 skills/create-agent/scripts/platform_files.py whoami`.
Keep keys, transcripts, run exports and pending approval data private. Resume
a paused session by ID to avoid starting a second run.

## Version

0.11.0 — The batch analyzer now reads structured tool results, reports partial
billing and tolerates damaged rows. Authenticated scripts refuse redirects.
The verification template no longer handles a plaintext key in shell output.
Use HTTPS for custom API hosts. Loopback development still supports HTTP.

0.10.9 — investigate-run reads a status-only view (a key made with a level) as the session's status,
which names no turn, so it says which turn it belongs to is unverified; and a Full access key reads its
own run's files and its own ended run's compact result. create-agent reports what a workflow import did, from the import's
answer: its preflight is advisory.

0.10.8 — the deletes a key may make are tools now: removing an agent, a schedule, a webhook (and
rotating its secret), an MCP server without a stored credential, or an adapter's tool, archiving or
restoring an adapter, re-importing its OpenAPI. create-agent names what goes and calls one only on the
user's yes. Dropping a connector's credential stays a person's: its tool answers the Connectors page and
sends nothing. investigate-run knows a key made with a level reads another run's status only.

0.10.7 — the skills know the power user role. A power user's key goes live, runs Agent
Workflows, changes connector settings, registers MCP servers and turns catalog skills on, as an org
admin's does, so create-agent no longer stops at those steps to hand them to an org admin. A
connector's token and credentials, probing an MCP address, testing an adapter and setting or
rotating an adapter secret later stay in the dashboard, whatever the key; secrets given when an MCP
server or adapter is created are set by a key. Switching an existing skill takes an org admin, or a power user for
a skill they turned on. Promoting a skill to the org store, a store skill's new versions and
webhooks still need an org admin, and the skills still name that hand-off. run-agent, deploy-version, release-version and investigate-run say
the same.

0.10.6 — create-agent asks where the organization keeps its documents before it designs for them.
It reads `knowledge_store` in `get_agent_card_format`: with `kb` it uses the knowledge base as
before; with `folders` (an organization that keeps its documents in Files) it leaves `kb_scopes`
and `Knowledge` out of the card, skips the knowledge-base step and puts the documents in a folder
the agent uses. A knowledge-base tool that answers `kb_retired_use_folders` means the same.
When the store reads `unknown` it asks the platform (`list_knowledge_files`) instead of assuming
either, and asks once more when the platform could not tell (`KNOWLEDGE_STORE_UNAVAILABLE`).
A refused knowledge-base call is never sent again: any knowledge-base tool's
`kb_retired_use_folders`, the status poll included, ends the knowledge-base step. investigate-run
reads that answer, and `get_agent`'s `organization_uses_files`, as the verdict for a `Knowledge`
agent that found nothing, and `platform_files.py kb-upload` says it plainly.

0.10.5 — create-agent makes and fills a folder the user wants that doesn't exist yet
(`create_folder`, `upload_folder_file`), asks before sharing it with other people, and after a test
run checks what the agent wrote in the folder (`list_folder_files`, `read_folder_file`), not only
its reply.

0.10.4 — an agent's folders and run-start briefing, in the same flow as building it. create-agent
asks where the agent works (its own folder, one per person who runs it; an existing folder every
run shares; or starting empty) and which other folders it can read or edit, then sets them with `create_agent`'s
`folders`, the card's `folders` block or `set_agent_folders`, and checks they applied. The briefing
stays on unless the user wants each run to start fresh, and prompts no longer ask for a run log.
deploy-version says folder settings are not part of a version: they change every run at once.

0.10.3 — the plugin is listed as **ACTAVA Agent Cloud** (its `displayName`), the name the MCP server
already gives itself, instead of a name made from its id ("Actava cloud"). No skill changed.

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
