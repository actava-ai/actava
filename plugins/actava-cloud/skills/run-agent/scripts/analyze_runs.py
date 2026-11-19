#!/usr/bin/env python3
"""Summarize a batch of actAVA runs: outcomes, cost in credits, tools, and what tools ANSWERED.

  python3 analyze_runs.py                         # the newest batch folder
  python3 analyze_runs.py ~/.actava/runs/<batch>    # a given batch
  TOOL=some_tool_name python3 analyze_runs.py     # drill into one tool

The newest batch is the most recently changed folder under $ACTAVA_RUNS_DIR, else
~/.actava/runs, where actava_run.py writes them.

Outcomes come from _results.jsonl (one row per run) when the batch has one, so a
run that never produced an export is still counted: paused, still running,
unknown, failed to submit, or COMPLETED with a failed export. A run counts as
completed only when its export was saved.

Two things this deliberately does NOT do:
  * treat tools_counts as an item count -- one call can carry an array of items,
    so call count / item count is a meaningless ratio.
  * trust anything the agent wrote about its own success -- it reports what the
    agent believed. Ground truth is the tool's own result payload.

Cost is in credits. The billed figure (cost_ou from the session read, recorded by
actava_run.py) is used when present; otherwise an ESTIMATE from token counts and
the price table below, labelled as one.
"""
import os, sys, json, glob, re
from collections import Counter

FOCUS = os.getenv("TOOL", "")


def newest_batch():
    base = os.getenv("ACTAVA_RUNS_DIR") or os.path.join(os.path.expanduser("~"), ".actava", "runs")
    dirs = [d for d in glob.glob(os.path.join(base, "*")) if os.path.isdir(d)]
    dirs = [d for d in dirs if glob.glob(os.path.join(d, "run_*.json")) or os.path.exists(os.path.join(d, "_results.jsonl"))]
    if not dirs:
        sys.exit(f"no batch folders under {base}/ -- pass a folder, or set ACTAVA_RUNS_DIR")
    return max(dirs, key=os.path.getmtime)


OUTDIR = sys.argv[1] if len(sys.argv) > 1 else newest_batch()

# Estimate only: per-1M-token rates, converted to credits (1 credit = 0.20 of the rate unit).
PRICING = {
    "claude-sonnet-5": {"input": 3.0, "output": 15.0, "cache_read": 0.30, "cache_write": 3.75},
    "claude-haiku-4-5": {"input": 1.0, "output": 5.0, "cache_read": 0.10, "cache_write": 1.25},
    "claude-opus-4-8": {"input": 5.0, "output": 25.0, "cache_read": 0.50, "cache_write": 6.25},
    "accounts/fireworks/models/kimi-k2p6": {"input": 0.95, "output": 4.00, "cache_read": 0.16},
    "accounts/fireworks/models/deepseek-v4-pro": {"input": 1.74, "output": 3.48, "cache_read": 0.145},
}


def ou(tu, model):
    if not model:
        return None
    key = model.split(":", 1)[-1].replace(".", "-")
    p = next((v for k, v in PRICING.items() if key.startswith(k)), None)
    if not p:
        return None
    inp = int(tu.get("input_tokens", 0) or 0)
    out = int(tu.get("output_tokens", 0) or 0)
    cr = min(int(tu.get("cache_read_input_tokens", 0) or 0), inp)
    cw = min(int(tu.get("cache_creation_input_tokens", 0) or 0), inp - cr)
    fresh = max(0, inp - cr - cw)
    cost = (fresh * p["input"] + cr * p.get("cache_read", p["input"])
            + cw * p.get("cache_write", p["input"]) + out * p["output"]) / 1_000_000
    return cost / 0.20


# ---- outcomes, from _results.jsonl -------------------------------------------
rows = []
results_path = os.path.join(OUTDIR, "_results.jsonl")
if os.path.exists(results_path):
    for line in open(results_path):
        line = line.strip()
        if line:
            try:
                rows.append(json.loads(line))
            except Exception:
                print(f"  !! unreadable row in {results_path}")

files = sorted(glob.glob(os.path.join(OUTDIR, "run_*.json")))
if not files and not rows:
    sys.exit(f"no run_*.json or _results.jsonl in {OUTDIR}/")

print(f"=== {OUTDIR} ===")
if rows:
    def outcome(r):
        f = r.get("final")
        if f == "COMPLETED":
            return "completed" if r.get("export_ok") is True else "completed, export FAILED (not counted)"
        if f in ("PAUSED", "AWAITING_APPROVAL"):
            return f"paused ({f}) -- a person must decide"
        if f == "STILL_RUNNING":
            return "still running at the poll ceiling"
        if f in ("FAILED", "CANCELLED", "INTERRUPTED", "SUBMIT_FAIL"):
            return f.lower()
        return f"unknown status ({f})"
    outcomes = Counter(outcome(r) for r in rows)
    done = outcomes.get("completed", 0)
    print(f"runs       : {len(rows)}   completed (with export): {done}/{len(rows)}")
    for k, c in outcomes.most_common():
        print(f"  {c:>5}  {k}")
    waiting = [r for r in rows if r.get("final") in ("PAUSED", "AWAITING_APPROVAL", "STILL_RUNNING")]
    for r in waiting:
        print(f"         {r.get('session_id')}  {r.get('final')}  -> resume or re-attach this session; never re-run it")
else:
    print("(no _results.jsonl: outcomes below cover exported runs only)")

# ---- exports ---------------------------------------------------------------
est_ou = tin = tout = 0.0
n_exp = 0
tools = Counter()
statuses = Counter()
errors = Counter()
tool_results = Counter()
model = None

for f in files:
    try:
        exp = json.load(open(f))
    except Exception as e:
        print(f"  !! unreadable {f}: {e}")
        continue
    for r in exp.get("runs", []):
        n_exp += 1
        statuses[r.get("status")] += 1
        if r.get("error_code"):
            errors[r["error_code"]] += 1
        rj = r.get("run_json") or {}
        model = rj.get("model") or model
        tu = rj.get("token_usage") or {}
        tin += int(tu.get("input_tokens", 0) or 0)
        tout += int(tu.get("output_tokens", 0) or 0)
        o = ou(tu, rj.get("model"))
        if o:
            est_ou += o
        for k, v in (r.get("tools_counts") or {}).items():
            tools[k] += v
        if FOCUS:
            for e in r.get("events", []):
                p = e.get("payload") or {}
                if FOCUS not in str(p.get("name") or ""):
                    continue
                if "result" in p:
                    t = str(p["result"])
                    if re.search(r'"(accepted|ok|success)":\s*true', t):
                        tool_results["accepted"] += 1
                    elif re.search(r'"(error|details)":', t):
                        m = re.search(r'"(?:details|error)":\s*"([^"]{0,80})', t)
                        tool_results[f"REJECTED: {m.group(1) if m else '?'}"] += 1
                    else:
                        tool_results["other"] += 1

print(f"\nexports    : {n_exp}")
print(f"model      : {model}")
for s, c in statuses.most_common():
    print(f"  {c:>5}  {s}")
if errors:
    print("error codes:")
    for c, k in errors.most_common():
        print(f"  {k:>5}x  {c}")
print(f"\ninput tokens : {tin:,.0f}   ({tin/max(1,n_exp):,.0f}/run)")
print(f"output tokens: {tout:,.0f}   ({tout/max(1,n_exp):,.0f}/run)")
billed = [r["cost_ou"] for r in rows if isinstance(r.get("cost_ou"), (int, float))]
if billed:
    print(f"billed cost  : {sum(billed):.4f} credits   ({sum(billed)/len(billed):.4f}/run, {len(billed)} run(s))")
elif est_ou:
    print(f"cost ESTIMATE: {est_ou:.2f} credits   ({est_ou/max(1,n_exp):.4f}/run)  -- from the price table, not billed")
else:
    print("cost         : no billed cost recorded and model not in the price table")

print("\n=== tool CALLS (not items — an array arg can carry many per call) ===")
for k, v in tools.most_common(15):
    print(f"  {v:>6}  {k}")

if FOCUS:
    print(f"\n=== what '{FOCUS}' actually ANSWERED ===")
    for k, v in tool_results.most_common(10):
        print(f"  {v:>6}  {k}")
    if not tool_results:
        print("  (no result payloads matched — check the tool name)")
