# Agent design patterns — provenance from real POCs (as of 2026-07)

> **Interim copy.** This reference moves to the platform's served build guide
> (`get_build_guide`) when it ships, and this file is then deleted. Until then it
> is the reference; keep it generic (no customer names, schemas or records).

Each pattern below earned its place by killing a real failure mode in a real
customer deployment. When requirements arrive, walk this list top to bottom.

## 1. Deterministic skill for artifact assembly (write-back, research and document-intake POCs)

The model produces *data*; a versioned Python platform skill produces the
*artifact*. In a write-back POC the receiving system rejected payloads the model
had mapped itself — fixed by a deterministic policy-engine skill that emits the
receiver's exact payload schema. In a research POC about 1 in 7 assembled
artifacts came out corrupted until assembly and validation moved into a skill.
Never have the model hand-write or incrementally `Edit` a large final file.

## 2. Orchestrator + scoped subagents with hard budgets (research POC)

Per-entity sharding, bounded verification (1 check per claim, non-recursive), a
cap on representative samples (3–5), a per-entity run budget, and incremental
checkpointing of the artifact. Result: the heaviest entities went from runs
killed at the time limit to runs that finish in minutes, every time.

## 3. Keyed, replaceable output units (research POC)

Outputs are keyed units (for example entity × transaction × region). A reviewer
can reject and re-research one unit without touching approved ones. Design every
multi-unit output this way.

## 4. Exactly-once write-back (care-coordination POC)

L1 idempotency ledger claiming on *acceptance* (parse the response body, not
the send), L2 deterministic end-of-turn submitter hook. Reconcile against the
receiver's accepted-count, never the agent's own ledger — a rejected call the
ledger recorded as sent poisons every downstream check. Batch write-backs to the
size the receiver accepts per call.

## 5. Honest uncertainty (research and care-coordination POCs)

"Link not found" + capped confidence instead of invented URLs. Missing data is
a logged gap ("requires assessment", "unable to verify — a person should
confirm"), never an assumed negative. Tool failure → log and continue, don't
abort the batch.

## 6. Rubrics from the customer's audit criteria (research and care-coordination POCs)

Build the evaluator from the customer's own audit spreadsheet. Penalize
fabrication (-2), use of a forbidden endpoint (-1) and skipped persistence (-2).
Negative points are the teeth.

## 7. Tier and cost discipline (all)

- lite → report/format agents; regular → default; heavy → orchestrator/research.
- Measure credits per business unit (per patient, per record, per entity), never per
  step; per-step numbers swing and hide the real cost.
- Run a model bake-off on matched inputs before committing heavy-tier
  economics. Cheaper isn't automatically viable: a mid-tier model crashed on
  the heaviest inputs in one POC, and an open-weight model came in several
  times cheaper on another, pending review.
- Find the concurrency knee; more concurrency is not more throughput.

## 8. Multi-run state (care-coordination POCs)

Population > one run → persistent state (Drive folder or workspace):
master state file, per-unit log, aggregates, human-readable summary. Batches
of 5-8, shrink on dense data, update state after each unit — not end of batch.
Idempotent re-runs: no duplicates on any file.

## 9. Access & compliance gates (document-intake POC, customer-managed orgs)

Before any PHI touches third-party infrastructure (hosting, databases): a BAA
check. Read-only MCP connectors first; write-back is a separate, later grant.
Customer-managed orgs have quirks (an admin unable to toggle Remote Execution, a
header the org rejects with a 400) — test permissions early in customer-managed
orgs.

## 10. File-input agents (document-intake POC)

REST attachments verified byte-intact to 278 pages / 9.9 MB. But attachments
are NOT validated at the API boundary — malformed ones drop silently and the
run still COMPLETEs. Any file-input agent's test plan must assert on
`export.files[]`, not on run status. Use ExtractPDF-style structured
extraction; OCR via vision models for scanned pages.

## 11. Pull–merge–diff–push write-back (configuration POC)

When the agent updates a record in the customer's system (not just emits a file),
never blind-write. Four steps: **pull** the existing config, **merge** the agent's
findings into the customer's exact record shape (see `schema-mapping-example.md`
for a synthetic delivery subset), render an **existing-vs-proposed diff screen**
for a human to approve, then **push**. The diff screen is the trust surface — Ops
approves a change they can see, field by field, not a black-box overwrite. Combine
with pattern 4 (exactly-once, claim on the receiver's accepted-count) for the push
itself. Depends on the customer exposing both a read and a **write** endpoint; the
write side is often the last thing they build, so name it as a dependency early.

## 12. Continue-session HITL loop (configuration POC)

The human-in-the-loop backbone reused across every step that can stall. When the
agent's confidence on a decision (an entity match, a mapped field, a merged record)
is below threshold, it **pauses the run**, posts a message to the customer's channel
(Slack, enabled in Manage Connectors), and waits. The Ops person clicks the message,
lands in the paused run's context, supplies the missing input, and the run **resumes
via the `continue session` API** (persisted session id + org API key). Built-in HITL
is strict approve/deny; a *reply-and-resume* loop is the last-mile build — persist the
session id, carry it behind the Slack message, resume on click. Pair with pattern 3
(keyed replaceable units) so a human resolves one unit without disturbing approved
ones, and with **confidence-gated auto-advance**: when confidence is high the agent
chains to the next step automatically; only low confidence goes to a human. That gate
is what turns a pile of single-step agents into an end-to-end workflow.

## 13. Long builds in plan sections (long-document research POC)

A build that researched, decided, drafted and reviewed in one turn was cut off
partway through research, more than once, at the environment's per-turn budget,
and every cut run was lost. Splitting the plan into sections, one stage each,
fixed it: each section is its own turn with its own budget. A section that can't
be split sets `turn_budget` on the card. Research shards run in the orchestrator's
own context rather than in parallel subagents where subagent calls aren't cached:
parallel subagents spent more than a whole build in a quarter of an hour.

## 14. A separate judge, judged for its own noise (long-document research POC)

A long document scored against the customer's rubric is judged by its own agent:
handed the finished bundle, it scores each criterion with page and sentence
evidence, proposes rulings for the customer, and never edits the output. Judging
the same bundle five times showed which scores to trust: the release gate (any
blocking defect) and most criteria came out the same each time, while one
criterion swung a whole point on about the same flagged items, because the rubric
drew no line between its two levels. Report a criterion like that as a range and
ask the customer to draw the line. Defect counts varied threefold between
judgings, so never compare them run to run. For outputs a reader acts on, add a
**stability check**: the same input run three to five times, a comparator
counting agreement per judgment, and each difference traced to the rule the
method leaves open.
