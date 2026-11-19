---
name: release-version
description: The release guard for a new version of a customer's live ACTAVA agent — "merged is not deployed" — from Claude Code or Codex over the platform MCP server. Use when the user is about to make a version live or says "ship v5", "promote this to prod", "roll out the fix", "is it safe to go live", "did the fix land", "tell the customer it's fixed", or "roll back". Before set_agent_live it runs lint_agent_card, diff_agent_versions against the live version, a smoke set of a few real runs on the candidate, checked against known answers, and, unless the change is one the smoke set is enough for, benchmark_agent_version (each start on the user's yes) and benchmark_diff against the live version's benchmark (never "safe" without that evidence) and preview_agent_live; then, on the user's yes, sets the version live with a stated reason, confirms it is the live one, and watches real runs until enough have landed, comparing success with the previous version by org_health's 10-point rule. It rolls back only with the user's OK, and never says "fixed" or "live" until the live version and a real run prove it.
---

# Release: merged is not deployed

A fix is done when the customer's agent runs it and a real run shows the right
result — not when it is merged, imported or set live. This skill walks one
version from "created" to "proven", and stops at every point where a person has
to decide.

**Use the platform MCP tools on the customer org's connection.** If they aren't
connected, stop and tell the user how to connect (Claude Code, Codex, or a
connector in Claude Desktop for Cowork; the steps for each are at
`https://cloud.actava.ai/install`). A customer's live org is
`https://cloud.actava.ai/prod` and its staging org
`https://cloud.actava.ai/stg`, each with a key for that org as
`Authorization: Bearer <ACTAVA_API_KEY>`. Exporting and diffing cards and
benchmarking need a write key owned by a developer, admin or owner; making a
version live needs an org admin.

**This touches a customer's live agent.** Read metadata first, and open run
content only as far as a check needs and the customer's agreements allow.
Patient data stays in the session: never paste or send it into a release note,
a ticket or a chat. Any run this skill starts uses synthetic input.

**Is this pack current?** This skill is part of **actava-cloud 0.8.0**. Once per session,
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

## Tools

The platform MCP tools this skill uses: `get_agent`, `get_agent_version`,
`export_agent`, `lint_agent_card`, `import_agent`, `create_agent_version`,
`diff_agent_versions`, `preview_agent_live`, `evaluate_session`, `estimate_benchmark_cost`, `get_benchmark`,
`benchmark_agent_version`, `cancel_benchmark`, `benchmark_diff`, `set_agent_live`,
`activate_org_skill`, `run_agent`,
`wait_for_session`, `get_session`, `list_session_files`, `list_api_runs`,
`list_agent_schedule_runs`, `org_health`, `org_usage`.

**Every write waits for the user's yes, one call at a time:** `import_agent`,
`create_agent_version`, `benchmark_agent_version`, `cancel_benchmark`,
`set_agent_live`, `run_agent` and `evaluate_session` each change something in the customer's live org or spend its credits.
The one exception is the smoke set (step 4a): one yes names its runs and their price, and covers exactly those.
Never hand any step of this release to the `deploy-version`,
`create-agent` or `run-agent` skill: their import, go-live and run
steps write without asking, which is right on a staging POC and wrong here.

## 1. Pin what is live now

- `get_agent`: `live_version`, the versions with the dates they were saved
  (`created_at`; the key API has no go-live time), the `model`. The live version
  is the comparison base and, later, the rollback target.
- Its recent success: `org_health` with `days` covering the time that version
  has been live (up to 7) — the agent's row gives `runs` and `success_rate`. The
  `agents` list stops at 25 (`agents_omitted` counts the rest): when the agent's
  row isn't there, `org_usage` for the same window gives its `run_count` and
  `success_rate`. Fewer than 5 runs: no baseline, so the watch in step 6 can only
  check for failures, not for a drop. Say so.
- **Its skills, by version.** A card names a skill by key, and every run loads the
  version active when it starts, whichever agent version runs. `get_agent`'s
  `skills` names each with the version it loads. If this release also changes a
  skill, the `version_id` that runs now is half the rollback target (step 7):
  setting the old agent version live does not bring the old skill back (that is
  `activate_org_skill`, only on the user's yes). No tool
  lists a skill's versions, so it comes from whoever activated it (the upload's
  answer, or the activation's); if nobody kept it, say so before going on: a
  rollback could then only re-upload the old files.

## 2. The candidate is the version you mean

- **A change that arrives as a card:** `lint_agent_card` first. Read `state`, `scope`,
  `coverage_complete` and the unchecked lists. `unavailable` means no card verdict: stop and
  resolve caller or server compatibility, with no local-validation fallback.
  `refused` stops the release: fix the reported owning file refusals and lint again.
  `checked` (legacy `ok: true`) means only the reported submitted-file checks
  completed, never import or release readiness. An advisory is read out and the user
  decides; verify unchecked requirements with the existing owning preview/readiness
  tools where available. Keep the lossy-import and proof gates below.
  The card's `name` must
  be the live agent's name (`get_agent`): import matches by name, and another
  name creates a second agent. Then, on the user's yes to the import itself,
  `import_agent` with `force_upgrade: true` and `promote: true`. It archives the
  current draft and creates a version; the live version keeps running until
  step 5. Apply the lossy-import rule to its answer: a `lossy` block, or a
  `dropped` or `substituted` item in `structured_warnings` (a tool, an MCP
  server, a skill, a KB scope, the model), is a failure — stop, fix the card,
  lint it, and import again (another yes). Read the new version from its
  answer. Don't follow its `next_steps`: going live is step 5, and remote
  execution is already on for a live agent. An import takes no `release_notes`
  (the version's read `null`) and `create_agent_version` after a promoted import
  creates nothing, so for a card the reason lives in the release log you hand back
  (and the CRM timeline, below), not on the version.
- **A change in the draft:** on the user's yes, `create_agent_version` with
  `release_notes` stating the reason and what changed. Read the version number
  from the result; numbers jump.
- Either way, lint what will actually run: `export_agent` for the candidate
  version and `lint_agent_card` on that export.

## 3. What the move changes

- `diff_agent_versions` with `base_version` the live one and `head_version` the
  candidate. Every changed field must be explained by the reason for the
  release; a change nobody can explain is a stop. It compares the cards only: a
  skill's new version is in no diff (its `skills_note` says so), so name any skill
  version this release activates in the same block, and check it against step 1.
- `preview_agent_live` for the candidate: tools and approval gate added or
  removed. A gate added on a scheduled agent means its runs will refuse that
  call (nobody is there to approve it) and carry on without it.

## 4. The proof gate

Never call the version safe without evidence that it does the work: a smoke set
that passed on the candidate (4a), where that is enough, or a completed benchmark
on both sides (4b). Lint, the diff, the preview, gate readiness and a watch of
`COMPLETED` statuses are not that evidence: a worse prompt passes every one of them.

### 4a. The smoke set: a few real runs on the candidate

A handful of fixed inputs whose right answer is known, run on the candidate before
it goes live. It costs a few runs (`org_usage` gives the agent's credits per run), where a
benchmark costs about 50 scenarios, each run and graded, on each side
(`estimate_benchmark_cost` prices it).

- **The set.** 3 to 5 synthetic inputs with their expected output, kept beside the
  card in the user's repo: the agent's main case, the case this release changes, and a
  synthetic repro of each past failure the agent was fixed for. None yet: write the
  first three with the user now (synthetic only), and keep them for the next release.
- **Run it.** Ask once for the set, naming each input, the version and the price
  (runs × the agent's credits per run); that yes covers exactly those runs. Then
  `run_agent` with `version` set to the candidate, one per input, and
  `wait_for_session` each. `get_session`'s `agent_version` must be the candidate:
  otherwise it did not test the candidate. Never on an agent that writes into the
  customer's systems unless the customer agreed to a test write.
- **Check it deterministically.** Compare each run's artifact (`output`,
  `list_session_files`, the write-back's own response) with the expected output field
  by field. A `COMPLETED` status is not a pass. Where the output is prose a field
  check can't judge, `evaluate_session` grades the run on the agent's own metrics
  (billed per call; on the same yes, priced in it).
- **A miss:** run that input on the live version too (`version` the live one, another
  yes). Both miss: the case was already failing, so say so and let the user judge. Only
  the candidate misses: the release is worse; stop and show both.

**When the smoke set is enough:** every input passed, and step 3's diff changes only
the instructions or one skill, on the same model, tools, MCP servers and gates, and the
set exercises what changed. Say so in the go-live block ("smoke set 4 of 4, no
benchmark: prompt-only change"). **When the benchmark is still needed (4b):** the
model changes, a tool, MCP server or approval gate is added or removed, the prompt is
rewritten across many cases, the agent serves many kinds of input that the set can't
cover, or the user asks for it. If the user declines the benchmark there, the version
is **not verified**, smoke set or not: say that, not "safe".

### 4b. The benchmark

Benchmarking spends credits on every scenario (the agent's run and the judge's
grading of it), so each start waits for a yes, and the yes is asked with the
price: `estimate_benchmark_cost` for that version, and its `note` and any
warning in the question. Grading is most of that price; in the same question, offer
the price with `judge: "lite"` (pass it to `estimate_benchmark_cost` to see it).
Choosing a judge changes how the agent's generated rubrics grade from then on, so
both sides must be graded with the same one (`benchmark_diff` warns when they were
not) and the choice is the user's. When `fits` is false, ask in the same question
whether to start with the `max_ou` its `note` names, and pass that to
`benchmark_agent_version`; otherwise the run parks at its cap without a score.
Start one version at a time while the agent's first benchmark is still
`synthesizing`. A run spending past what the user agreed to: offer
`cancel_benchmark`, and cancel on their yes.

1. `get_benchmark` for the live version. Not `completed`: on the user's yes,
   `benchmark_agent_version` for it.
2. On the user's yes, `benchmark_agent_version` for the candidate. Poll
   `get_benchmark` until both are `completed` (or `failed`).
3. `benchmark_diff` with `base_version` the live one and `head_version` the
   candidate.

- Benchmark-clean means all three: nothing in `flipped_to_fail`, no `_warning`,
  and `unmatched.no_verdict` zero. Ungraded rows are not clean: name how many,
  and judge without them only if the user says so.
- Anything flipped to fail: show each scenario (its input, failing metrics, both
  responses) and let the user judge. A flip the release meant to cause is fine
  when it is named.
- `_warning` about different scenario sets: on the user's yes, re-run the older
  version with `rerun: true` before judging.
- Either benchmark not completed, or `benchmark_diff` returning an error: the
  benchmark proves nothing. Where 4a says the benchmark is needed, the version is
  **not verified**. The benchmark doesn't replace the smoke set: run both.

## 5. Go live, with a reason

Show the user, in one block: the reason, the diff, the preview, the smoke set's
result and the benchmark verdict (or why the smoke set was enough). Only on their yes: `set_agent_live` with the candidate. It has no
reason field, so the reason lives in the candidate's `release_notes` (a version cut
from the draft) and in the release log you hand back (always; a card's import carries
no notes). Keep `previous_live_version` from its answer: that is
the rollback target. Read its `changes`.

## 6. Prove it landed

- `get_agent`: `live_version` is the candidate. If not, it is not live, whatever
  the call answered.
- `get_agent_version` on the candidate: the tools and approval gate expected.
- A real run on the candidate: wait for the next scheduled or API run, and read
  it with `get_session` (its `agent_version` is the candidate) and check the
  artifact (`output`, `list_session_files`, the write-back's own response). Start
  one yourself only on the user's yes (`run_agent`, then `wait_for_session`),
  with synthetic input, and never on an agent that writes into the customer's
  systems unless the customer agreed to a test write.
- Watch until N runs (10 by default, at least 5) have landed on the candidate:
  `list_api_runs` rows since the go-live (their `agent_version`) and, for a
  scheduled agent, `list_agent_schedule_runs`. Success is a run whose artifact
  checks out, not a `COMPLETED` status. Don't wait inside one call: tell the
  user when to look again.
- Compare with step 1, in whole percentage points, the way `org_health` does:
  below 80% is failing; a fall of 10 points or more from a baseline of 90% or
  better is a drop. Either one makes the release worse.
- **A fix that shipped as code** (a backend, agent-runtime or dashboard change,
  not an agent version): merged is not deployed. Before "fixed" or "live", run
  `scripts/where_deployed.py` from this skill's folder for the customer's
  environment:

  ```bash
  python3 scripts/where_deployed.py actava-backend 1412 --env prd      # a repo: every service built from it
  python3 scripts/where_deployed.py cortex-agent 7cf927f9 --env prd   # one service: just that one
  ```

  It reads what each environment publishes it runs and asks GitHub, with the
  user's own `gh` sign-in, whether that build contains the commit. It reads
  only. `included` is the proof; `not included` and `unknown` are not (an
  environment that publishes no sha is unknown, never "not deployed").
  - **A repo's services can disagree.** The line says which one held the repo
    back ("held back by actava-worker"); name the service the fix lives in to
    check just that one.
  - **`unknown`, as prd mostly reads today** (its build record names no sha for
    the backend, the worker, the router or admin's `_meta` entry): read the
    release manifest. The script prints its URL when the environment publishes
    one (stg and prd do); otherwise it is the newest `releases/<env>/*.json` in
    actava-metarepo. Its `repos` gives the sha each repo was released at; compare
    the fix against it with `gh api repos/actava-ai/<repo>/compare/<fix>...<that sha> --jq .status`
    (ahead or identical: included).
  - **`not included` is git ancestry:** a change squashed or cherry-picked into
    the deployed branch under another sha reads `not included`. Check the release
    manifest before saying it isn't there.

  Then the real-run check above, on the customer's agent.

## 7. Roll back, only with the user's OK

When the candidate is worse, or a run shows the fix didn't take: show the
evidence, and on the user's yes, `set_agent_live` with `previous_live_version`,
the reason stated in the release log. **If the release also activated a new skill
version**, the rollback is not done until, on the same yes, `activate_org_skill` puts
back the `version_id` kept in step 1 (an org admin's key; the client asks first, and it
changes every agent naming the skill: say which), and its answer's
`current_version_id` must be that id. Without it the old agent version runs the new
skill. Confirm with `get_agent` that the previous version is live again. Then read what the
answer says about the draft, which the next import or version is cut from: `draft_reset: true`
means the platform reset it to the version now live. When the platform kept it (a warning says
why: someone's later edits, say), or the answer has `draft_differs_from_live` with a
`draft_note` on resetting it, show the user what the draft holds and reset it only on their yes,
as that text says: it may be work someone wants to keep. Then take a failing run of the candidate to
`investigate-run`.

## Words that wait for proof

- "Fixed", "live" and "deployed" wait until `get_agent` shows the version live
  **and** a real run on that version produced the right artifact. For a code
  fix, also until `where_deployed.py` says `included` in the customer's
  environment; `unknown` is not proven.
- Before that, say what is true: "merged", "version v5 created", "set live,
  waiting for the first run", "live, 3 of 10 runs checked".
- A message to the customer that it is fixed waits for the same proof, and names
  nothing internal.

## The CRM connector (optional)

With the actava CRM connector, and the user's yes on the exact text, log the
release on the customer's project with `project_add_timeline_entry` (the version,
the reason, the evidence it landed). Without it, the release log you hand back is
the record.

## Fallback: the dashboard

Where an environment doesn't serve the version or benchmark routes yet, the
same checks exist in the agent's page in the dashboard for an org admin. Use them
there and record what they showed; the words-that-wait rule is unchanged.

The Agent Dashboard (`/agents/directory`) has tabs for what the platform tools
can't reach, visible while the page header's "New dashboard · Beta" switch is
on, where the environment has them (dev first; staging and prod follow the
release).

- **Releases** (`?tab=releases`), after go-live: every live switch (went live,
  rolled back, taken offline; from → to; who; why), and "Worse since / Better
  since": the new version's success after the switch against the old one's
  before, on the same 10-point rule as step 6. "Waiting to ship" lists saved
  versions newer than live.

It is a second view of step 6, not a substitute for a real run on the new
version.
