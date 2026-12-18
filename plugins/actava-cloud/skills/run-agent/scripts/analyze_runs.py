#!/usr/bin/env python3
"""Summarize ACTAVA batches offline without printing messages or tool payloads.

Use the newest batch under ACTAVA_RUNS_DIR (default ~/.actava/runs), or pass
a directory. Set TOOL to a name or substring to classify tool results.
A completed session needs an export for review. Call counts are not item
counts. A tool's own result takes precedence over the agent's narration.
"""
import argparse
import json
import math
import os
from collections import Counter
from pathlib import Path

# Estimate only: per-1M-token rates, converted to credits (1 credit = 0.20 of the rate unit).
PRICING = {
    "claude-sonnet-5": {"input": 3.0, "output": 15.0, "cache_read": 0.30, "cache_write": 3.75},
    "claude-haiku-4-5": {"input": 1.0, "output": 5.0, "cache_read": 0.10, "cache_write": 1.25},
    "claude-opus-4-8": {"input": 5.0, "output": 25.0, "cache_read": 0.50, "cache_write": 6.25},
    "accounts/fireworks/models/kimi-k2p6": {"input": 0.95, "output": 4.00, "cache_read": 0.16},
    "accounts/fireworks/models/deepseek-v4-pro": {"input": 1.74, "output": 3.48, "cache_read": 0.145},
}


def newest_batch():
    base = Path(os.getenv("ACTAVA_RUNS_DIR") or Path.home() / ".actava" / "runs")
    batches = (
        folder for folder in base.glob("*")
        if folder.is_dir() and ((folder / "_results.jsonl").is_file() or any(folder.glob("run_*.json")))
    )
    return max(batches, key=lambda p: p.stat().st_mtime_ns, default=None)


def objects(value):
    if isinstance(value, list):
        yield from (x for x in value if isinstance(x, dict))


def mapping(value):
    return value if isinstance(value, dict) else {}


def count(value):
    if isinstance(value, str) and value.isascii() and value.isdigit() and len(value) < 20:
        value = int(value)
    return value if type(value) is int and 0 <= value < 2**63 else 0


def label(value):
    if not isinstance(value, str):
        return "unknown"
    return "".join(c for c in value[:120] if c.isprintable()) or "unknown"


def estimate(usage, model):
    key = model.split(":", 1)[-1].replace(".", "-")
    rates = next((v for k, v in PRICING.items() if key.startswith(k)), None)
    if not rates or not usage:
        return None
    inp = count(usage.get("input_tokens"))
    out = count(usage.get("output_tokens"))
    read = min(count(usage.get("cache_read_input_tokens")), inp)
    write = min(count(usage.get("cache_creation_input_tokens")), inp - read)
    fresh = inp - read - write
    cost = (fresh * rates["input"] + read * rates.get("cache_read", rates["input"])
            + write * rates.get("cache_write", rates["input"]) + out * rates["output"])
    return cost / 1_000_000 / 0.20


def verdict(value, depth=0):
    """Classify explicit booleans and MCP text envelopes. Never infer from prose."""
    if depth > 3:
        return "other"
    if isinstance(value, str):
        try:
            value = json.loads(value)
        except (ValueError, RecursionError):
            return "other"
    if not isinstance(value, dict):
        return "other"
    flags = [value.get(key) for key in ("accepted", "ok", "success")]
    if value.get("isError") is True or value.get("error") or any(v is False for v in flags):
        return "rejected"
    if any(v is True for v in flags):
        return "accepted"
    nested = [verdict(item.get("text"), depth + 1)
              for item in objects(value.get("content")) if item.get("type") == "text"]
    if "structuredContent" in value:
        nested.append(verdict(value["structuredContent"], depth + 1))
    if "rejected" in nested:
        return "rejected"
    return "accepted" if "accepted" in nested else "other"


def read_rows(path):
    if not path.exists():
        return
    with path.open("rb") as source:
        for number, line in enumerate(source, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
                if not isinstance(row, dict) or not isinstance(row.get("final"), str):
                    raise ValueError()
            except (ValueError, RecursionError):
                print(f"  !! unreadable row {number} in {path.name}")
                continue
            yield row


def outcome(row):
    status = row["final"]
    if status == "COMPLETED":
        return "completed" if row.get("export_ok") is True else "completed, export FAILED (not counted)"
    if status in ("PAUSED", "AWAITING_APPROVAL"):
        return f"paused ({status}) -- a person must decide"
    if status == "STILL_RUNNING":
        return "still running at the poll ceiling"
    if status in ("FAILED", "CANCELLED", "INTERRUPTED", "SUBMIT_FAIL", "SCRIPT_ERROR"):
        return status.lower()
    return f"unknown status ({label(status)})"


def exported_runs(files):
    for file in files:
        try:
            with file.open("rb") as stream:
                runs = mapping(json.load(stream)).get("runs")
            if not isinstance(runs, list):
                raise ValueError()
        except (OSError, ValueError, RecursionError):
            print(f"  !! unreadable export {label(file.name)}")
            continue
        for run in runs:
            if isinstance(run, dict):
                yield run
            else:
                print(f"  !! unreadable run in {label(file.name)}")


def summarize(folder, focus):
    rows = list(read_rows(folder / "_results.jsonl"))
    files = sorted(folder.glob("run_*.json"))
    if not rows and not files:
        raise SystemExit(f"no run_*.json or readable _results.jsonl in {folder}/")
    print(f"=== {folder} ===")
    if rows:
        outcomes = Counter(map(outcome, rows))
        print(f"runs       : {len(rows)}   completed (with export): {outcomes['completed']}/{len(rows)}")
        for name, total in outcomes.most_common():
            print(f"  {total:>5}  {name}")
        for row in rows:
            if row["final"] in ("PAUSED", "AWAITING_APPROVAL", "STILL_RUNNING"):
                print(f"  {label(row.get('session_id'))}  {row['final']}  -> resume or re-attach this session; never re-run it")
    else:
        print("(no readable _results.jsonl: outcomes cover exported runs only)")

    models, statuses, errors = Counter(), Counter(), Counter()
    tools, results = Counter(), Counter()
    estimates = []
    tin = tout = n_exp = 0
    for run in exported_runs(files):
        n_exp += 1
        statuses[label(run.get("status"))] += 1
        if run.get("error_code"):
            errors[label(run["error_code"])] += 1
        info = mapping(run.get("run_json"))
        model = label(info.get("model"))
        models[model] += 1
        usage = mapping(info.get("token_usage"))
        tin += count(usage.get("input_tokens"))
        tout += count(usage.get("output_tokens"))
        cost = estimate(usage, model)
        if cost is not None:
            estimates.append(cost)
        for name, calls in mapping(run.get("tools_counts")).items():
            tools[label(name)] += count(calls)
        if focus:
            for event in objects(run.get("events")):
                payload = mapping(event.get("payload"))
                if focus in label(payload.get("name")) and "result" in payload:
                    results[verdict(payload["result"])] += 1

    print(f"\nexports    : {n_exp}")
    print("model      : " + (", ".join(sorted(models)) or "unknown"))
    for name, total in statuses.most_common():
        print(f"  {total:>5}  {name}")
    if errors:
        print("error codes:")
        for name, total in errors.most_common():
            print(f"  {total:>5}x  {name}")
    print(f"\ninput tokens : {tin:,}   ({tin/max(1,n_exp):,.0f}/run)")
    print(f"output tokens: {tout:,}   ({tout/max(1,n_exp):,.0f}/run)")
    billed = [cost for row in rows for cost in [row.get("cost_ou")]
              if type(cost) in (int, float) and 0 <= cost < 2**63 and math.isfinite(cost)]
    if billed:
        print(f"billed cost  : {sum(billed):.4f} credits   ({len(billed)}/{len(rows)} runs recorded)")
        if len(billed) < len(rows):
            print("               partial cost only, missing runs excluded")
    elif estimates:
        print(f"cost ESTIMATE: {sum(estimates):.2f} credits   ({len(estimates)}/{n_exp} exports priced, not billed)")
    else:
        print("cost         : no billed cost or usable estimate")

    print("\n=== tool CALLS (one call may include multiple items) ===")
    for name, total in tools.most_common(15):
        print(f"  {total:>6}  {name}")
    if focus:
        print(f"\n=== results for '{label(focus)}' ===")
        for name, total in results.most_common():
            print(f"  {total:>6}  {name}")
        if not results:
            print("  (no result payloads matched, check the tool name)")
    if files and not n_exp and not rows:
        raise SystemExit("no readable runs")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", nargs="?", type=Path)
    args = parser.parse_args()
    try:
        folder = args.folder or newest_batch()
        if folder is None:
            parser.error("no batch folders found. Pass a folder or set ACTAVA_RUNS_DIR")
        summarize(folder, os.getenv("TOOL", ""))
    except OSError as error:
        parser.error(error.strerror)


if __name__ == "__main__":
    main()
