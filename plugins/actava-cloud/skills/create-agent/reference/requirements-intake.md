# Requirements intake — customer artifacts → build spec

> **Interim copy.** This reference moves to the platform's served build guide
> (`get_build_guide`) when it ships, and this file is then deleted. Until then it
> is the reference; keep it generic (no customer names, schemas or records).

Phase 1 of the builder is only as good as what you extract here. Customers rarely
hand you "requirements"; they hand you a **roadmap, an audit spreadsheet, a target
JSON schema, and sample forms.** Each maps to a specific design input. This is the
"requirements → agent" front-end, refined on a multi-step configuration POC.

## The four artifacts and what each becomes

| Customer gives you | You turn it into | Used by |
|---|---|---|
| **Workflow roadmap / process doc** (steps, current vs future state, a "delta" column) | The **agent decomposition** — which steps are one agent vs a chain, and where the human sits | Phase 1 design |
| **Target JSON schema / integration payload** (the shape their system ingests) | The **deterministic skill's output contract** — the exact schema code assembles & validates | Pattern 1 skill |
| **Audit / QA spreadsheet** ("what a good output must contain") | The **evaluator rubric** — a deterministic completeness gate, one row per required field | Pattern 6 metrics |
| **Sample forms / rosters** (PDFs the customer submits) | The **field-mapping table** — form field → schema path, plus the fill/HITL flow | Pattern 1 + step-5 mapping |

If any of the four is missing, name it as a dependency and get it before building — a
guessed schema or rubric is worse than none because it looks done.

## The "POC Delta" method (decompose a workflow into agent work)

When a customer describes a multi-step workflow, get them to mark, per step, the
**delta between current (manual) and desired (automated) state** — literally a "POC
Delta" column. That column *is* the build list. For each step, classify the delta:

- **No delta / their side** — e.g. "customer invokes the agent via API." No build.
- **Research-shaped** — the model gathers/synthesizes. Proven pattern; the delta is
  usually *orchestration* (auto-advance on confidence), not the research itself.
- **Artifact-shaped** — assemble an exact schema. → a deterministic skill (pattern 1).
- **Integration-shaped** — pull existing state, merge, show a diff, push back. → the
  pull-merge-diff-push write-back (SKILL.md pattern 10; `design-patterns.md` #11) + a customer API.
- **Human-judgment-shaped** — low confidence must pause for a person. → the
  continue-session HITL loop (SKILL.md pattern 9; `design-patterns.md` #12).
- **Evaluation-shaped** — "is it complete / correct?" → evaluator (deterministic gate
  + judge), rubric encoded from the audit spreadsheet.

Then rank by what unblocks the close: the human-in-the-loop backbone and the
write-back usually gate the deal more than more research depth does.

## Reading each artifact

### Workflow roadmap
Look for: the ordered steps, a current-vs-future column, and any explicit delta.
Tag each step's owner (you vs the customer) and shape (above). Steps with "no
additional work" are as important to name as the ones that need building — they
scope the deal down.

### Target JSON schema
This is the integration contract. Extract the **exact paths** the customer's system
reads, with types and enums. These become (a) the deterministic skill's output schema
and (b) the destination side of the form-mapping table. Real values in a sample
payload are gold — they tell you enum vocabulary (e.g. `channel: "PORTAL"`,
`kind: "UPDATE"`) you'd otherwise guess.

### Audit / QA spreadsheet
Each column/row that a human reviewer checks becomes a rubric assertion. Encode the
hard, checkable ones as a **deterministic completeness gate** (field present, enum
valid, no fabricated URL), and reserve the LLM judge for the semantic ones (does the
step-by-step actually match the published process). Add negative points for
fabrication and for skipped persistence — those are the teeth (pattern 6).

### Sample forms / rosters
Enumerate every fillable field. For each, resolve a **schema path** in the target
JSON, or mark it "not in source → HITL" or "constant." A provider onboarding form,
for instance, maps most demographics from the source record and leaves ownership
disclosure fields for the human. Deliverable is a mapping JSON + a filled form +
a confidence-gated review. Worked example: `schema-mapping-example.md`.

## Output of intake: a one-page build spec

Before authoring any JSON, write down: business task; per-step decomposition with
owner + shape; the deterministic skill's output schema (path list); the evaluator
rubric (assertion list); the form-mapping table; the HITL points; the write-back
target + its API; volume and credits-per-business-unit target; and the customer
dependencies you're still waiting on. That spec drives Phases 2–4.
