#!/usr/bin/env bash
# Starter template: run a promoted actAVA agent BY ID, verify the REAL output, notify.
#
# Adapt three things for your agent:
#   1. AGENT id (arg 1)      2. the MESSAGES     3. the VERIFY block (marked TODO below)
#
# Runner: actava_run.py, next to this file. Key: ACTAVA_API_KEY (the environment, or ./.env);
# the export step needs an `admin` key. Messages must be synthetic -- never a real
# customer record. Exports go outside the repo: $OUTDIR if set, else a folder under
# $ACTAVA_RUNS_DIR (default ~/.actava/runs). NOTIFY=0 turns the desktop notification off.
#
# Files: ACTAVA_FILES="claim.eml:inventory.csv" attaches them to every run; a run whose
#   files did not all arrive (name and byte count in the export) is a FAIL.
# A human-gated agent: a run that stops on an approval is PAUSED -- its own outcome,
#   never PASS and never FAIL. The pending call (tool + arguments: what the reviewer
#   sees) is printed and saved as msg<i>/paused_<i>.json. EXPECT_PAUSE says what the
#   case is testing:
#     EXPECT_PAUSE=1  the run must stop for a person (e.g. a claim over the limit);
#                     one that never pauses is a FAIL -- the gate did not hold.
#     EXPECT_PAUSE=0  the run must not stop (e.g. a claim under the limit); a pause is
#                     a FAIL -- the gate is wider than the requirement.
#     unset           a pause is reported PAUSED.
#   To verify the rest of a paused run: decide it (resume_session in the platform MCP, or
#   respond_decision for an approval group's step), then re-attach, which polls the
#   SAME session to the end and runs the VERIFY block on its export:
#     ACTAVA_SESSION_ID=<session_id> ./run_and_verify.sh <AGENT_ID>
# Exit: 0 every run PASS; 3 nothing failed but a run is PAUSED (decide, re-attach);
#   1 a FAIL or a VERIFY block not written yet; 2 a usage error.
set -uo pipefail                       # NOT -e: one failed item must not abort the batch
HERE="$(cd "$(dirname "$0")" && pwd)"
# Which org: the project's .env (the nearest one holding ACTAVA_API_KEY, up to the project root),
# else the environment; a shell variable that contradicts it stops here. actava_run.py resolves it
# (one stderr line names the org) and hands the settings back as exports, so the batch and every
# run in it use the same ones. Nothing in .env is executed.
SETTINGS_EXPORTS="$(python3 "$HERE/actava_run.py" --resolve-env)" || exit 2
eval "$SETTINGS_EXPORTS"
export ACTAVA_SETTINGS_SHOWN=1
if [ -z "${ACTAVA_API_KEY:-}" ]; then
  echo "Set ACTAVA_API_KEY first." >&2; exit 2
fi

AGENT="${1:?usage: ./run_and_verify.sh <AGENT_ID> [message]}"
MESSAGES=("${2:-Process the standard synthetic test input}")
EXPECT_PAUSE="${EXPECT_PAUSE:-}"
case "$EXPECT_PAUSE" in ""|0|1) ;; *) echo "EXPECT_PAUSE must be 1, 0 or unset." >&2; exit 2;; esac
if [ -n "${ACTAVA_SESSION_ID:-}" ]; then
  MESSAGES=("(re-attach ${ACTAVA_SESSION_ID})")   # re-attach: one session, no new run
fi
RUNS_BASE="${ACTAVA_RUNS_DIR:-$HOME/.actava/runs}"
OUT="${OUTDIR:-$RUNS_BASE/verify-$(printf '%s' "$AGENT" | tr -c 'A-Za-z0-9_-' '-')-$(date +%Y%m%d-%H%M%S)-$$}"   # $$: two runs in one second stay apart
mkdir -p "$OUT"

notify() {                             # desktop notification (macOS); no-op elsewhere
  [ "${NOTIFY:-1}" = "0" ] && return 0
  command -v terminal-notifier >/dev/null 2>&1 && terminal-notifier -title "actAVA verify" -message "$1" && return
  command -v osascript >/dev/null 2>&1 && osascript -e "display notification \"$1\" with title \"actAVA verify\"" 2>/dev/null || true
}

i=0
for m in "${MESSAGES[@]}"; do
  # One run per message, each into its own folder. actava_run.py polls to a terminal
  # status, stops on a pause (a person must decide; it never starts a second run;
  # it writes paused_0.json), and exports the run history as run_0.json. With
  # ACTAVA_FILES it attaches the files and checks they arrived.
  ACTAVA_AGENT_ID="$AGENT" OUTDIR="$OUT/msg$i" N_RUNS=1 python3 "$HERE/actava_run.py" "$m"
  rc=$?
  if [ "$rc" -eq 2 ]; then echo "   ! usage error (see above)"; exit 2; fi
  [ "$rc" -ne 0 ] && [ "$rc" -ne 3 ] && echo "   ! run did not complete with an export: $m — continuing"
  i=$((i+1))
done

echo; echo "############ VERIFY (deterministic checks on the REAL output) ############"
shopt -s nullglob; exports=("$OUT"/msg*/run_*.json); pauses=("$OUT"/msg*/paused_*.json)
missing=$(( ${#MESSAGES[@]} - ${#exports[@]} - ${#pauses[@]} ))

pass=0; fail=0; todo=0; paused=0
for f in ${pauses[@]+"${pauses[@]}"}; do   # this form: bash 3.2 (macOS) calls an empty array unbound under set -u
  # A pause: show what the reviewer is asked to decide, and hold it to EXPECT_PAUSE.
  python3 - "$f" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
for a in d.get("pending") or [{}]:
    print(f"      pending {a.get('name')}: {json.dumps(a.get('args'))[:300]}")
print(f"      session {d.get('session_id')}")
PY
  if [ "$EXPECT_PAUSE" = "0" ]; then
    printf "  %-44s %s\n" "${f#"$OUT"/}" "FAIL (paused; EXPECT_PAUSE=0)"; fail=$((fail+1))
  else
    label="PAUSED"; [ "$EXPECT_PAUSE" = "1" ] && label="PAUSED (expected)"
    printf "  %-44s %s\n" "${f#"$OUT"/}" "$label"; paused=$((paused+1))
  fi
done
if [ ${#exports[@]} -eq 0 ] && [ ${#pauses[@]} -eq 0 ]; then
  echo "  no run exports in $OUT/ — no run completed with an export. Check the agent ID and the"
  echo "  key (exports need admin)."
  notify "verify: no runs exported"; exit 1
fi

for f in ${exports[@]+"${exports[@]}"}; do
  # ---------------------------------------------------------------------------
  # TODO: replace the body below with REAL checks on the exported output —
  # schema/validation, expected record counts, "did the skill run in-agent",
  # zero-Edit, etc. A COMPLETED status is NOT verification, so until you implement
  # this the template refuses to report PASS (it prints TODO and exits non-zero).
  # ---------------------------------------------------------------------------
  if [ "$EXPECT_PAUSE" = "1" ] && [ -z "${ACTAVA_SESSION_ID:-}" ]; then
    # This case had to stop for a person and finished without stopping.
    printf "  %-44s %s\n" "${f#"$OUT"/}" "FAIL (never paused; EXPECT_PAUSE=1)"; fail=$((fail+1)); continue
  fi
  ok="$(python3 - "$f" <<'PY'
import json, os, sys
d = json.load(open(sys.argv[1])); run = d["runs"][0]
status = run.get("status")

# Files sent with ACTAVA_FILES that did not arrive: the agent ran without them.
res = os.path.join(os.path.dirname(sys.argv[1]), "_results.jsonl")
rows = [json.loads(l) for l in open(res) if l.strip()] if os.path.exists(res) else []
lost = [p for r in rows for p in (r.get("attachment_problems") or [])]
if lost:
    print("FAIL (files did not arrive: " + "; ".join(lost)[:200] + ")"); sys.exit(0)

VERIFY_IMPLEMENTED = False              # <-- set True once you write real checks below
if not VERIFY_IMPLEMENTED:
    print("TODO"); sys.exit(0)

ok = (status == "COMPLETED")            # <-- AND your real assertions, e.g.:
# ok = ok and validate_output(run)      #     schema / counts / skill-ran / zero-edits
print("PASS" if ok else "FAIL")
PY
)"
  case "$ok" in
    PASS) pass=$((pass+1));;
    TODO) todo=$((todo+1));;
    *)    fail=$((fail+1));;
  esac
  printf "  %-44s %s\n" "${f#"$OUT"/}" "$ok"
done
if [ "$missing" -gt 0 ]; then
  echo "  $missing run(s) produced no export — counted as FAIL (see the run output above)"
  fail=$((fail+missing))
fi

echo
if [ "$todo" -gt 0 ]; then
  echo "== $todo/${#exports[@]} NOT VERIFIED (verification not implemented — this is NOT a pass)."
  echo "   Implement the VERIFY block, then re-run. Exports in $OUT/ =="
  notify "verify: $todo not verified — implement checks"; exit 1
fi
echo "== $pass PASS / $fail FAIL / $paused PAUSED — exports in $OUT/ =="
notify "$pass pass / $fail fail / $paused paused"
[ "$fail" -gt 0 ] && exit 1
if [ "$paused" -gt 0 ]; then
  echo "   PAUSED is not a pass: the run waits on a person. Decide it (resume_session, or"
  echo "   respond_decision for an approval group's step), then verify the rest of it with"
  echo "   ACTAVA_SESSION_ID=<session_id> $0 $AGENT"
  exit 3
fi
exit 0
