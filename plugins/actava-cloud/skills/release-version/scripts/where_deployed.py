#!/usr/bin/env python3
"""Is this commit running in dev, stg and prd? "Merged" is not "deployed".

A fix announced to a customer before it was live is the failure this exists for.
Each environment publishes what it runs at https://<host>/_meta/current.json (the
admin SPA also at /version.json); GitHub says whether that build contains the
commit. Nothing here writes, and the only credential is your own `gh` sign-in.

  python3 where_deployed.py <repo-or-service> <commit-sha | PR number> [--env dev,stg,prd] [--json]

  python3 where_deployed.py actava-backend 1412           # a PR: its merge commit
  python3 where_deployed.py nextgen-agent 7cf927f9 --env prd
  python3 where_deployed.py cortex-agent 7cf927f9         # one service, not the repo's four

A repo checks every service built from it (actava-backend: actava-backend and
actava-worker); name a service to check one. A PR is resolved to its merge commit;
an unmerged PR is deployed nowhere.

Per environment the answer is:
  included      the running build contains the commit (GitHub compare: ahead or identical)
  not included  it doesn't (behind or diverged)
  unknown       the environment publishes no sha for the service, or a read failed
Unknown is not proof: read the release manifest (`_meta`'s manifest_url, printed with
the unknown; else the newest releases/<env>/*.json in actava-metarepo), whose `repos`
lists the sha each repo was released at. "Contains" is git ancestry: a change squashed
or cherry-picked into the deployed branch under another sha reads "not included";
check the manifest before telling anyone it isn't there. When one of a repo's services
lags, the environment reads as that service and the line names it ("held back by");
name a single service to check just that one.

Exit 0 = included in every environment asked about. 1 = not merged, not included or
unknown somewhere. 2 = a usage error, `gh` missing or not signed in, or a GitHub
read failed.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request

ORG = "actava-ai"
HOSTS = {"dev": "dev.actava.ai", "stg": "stg.actava.ai", "prd": "app.actava.ai"}
# Each repo and the services built from it, as the environments name them.
REPO_SERVICES = {
    "actava-backend": ["actava-backend", "actava-worker"],
    "nextgen-agent": ["nextgen-backend", "cortex-agent", "voice-runtime", "agent-studio"],
    "actava-admin": ["admin"],
    "actava-router": ["actava-router"],
    "actava-evals": ["actava-evals"],
    "actava-livekit": ["actava-livekit"],
    "actava-mcp-server": ["actava-mcp-server"],
}
SERVICE_REPO = {svc: repo for repo, svcs in REPO_SERVICES.items() for svc in svcs}
INCLUDED, NOT_INCLUDED, UNKNOWN = "included", "not included", "unknown"


class Failure(Exception):
    """A read that stops the check (exit 2)."""


# ---- the decision ---------------------------------------------------------------


def verdict_for(compare_status):
    """GitHub compare <commit>...<deployed>: is the commit in the deployed build?"""
    if compare_status in ("ahead", "identical"):
        return INCLUDED
    if compare_status in ("behind", "diverged"):
        return NOT_INCLUDED
    return UNKNOWN


def overall(verdicts):
    """An environment's answer from its services': one not included is enough; then unknown."""
    if NOT_INCLUDED in verdicts:
        return NOT_INCLUDED
    if UNKNOWN in verdicts or not verdicts:
        return UNKNOWN
    return INCLUDED


def resolve_target(name):
    """(repo, services) for a repo or a service name; a name that is both is the repo."""
    name = name.split("/", 1)[1] if name.startswith(ORG + "/") else name
    if name in REPO_SERVICES:
        return name, REPO_SERVICES[name]
    if name in SERVICE_REPO:
        return SERVICE_REPO[name], [name]
    raise ValueError(
        f"unknown repo or service {name!r}: one of {', '.join(sorted(set(REPO_SERVICES) | set(SERVICE_REPO)))}")


def is_pr(ref):
    return re.fullmatch(r"#?\d{1,6}", ref) is not None


# A commit as GitHub names one: 7 to 40 hex characters. It goes into the API path
# (repos/<repo>/commits/<sha>), so anything else — a branch name, a path, a stray
# argument — is refused before it is sent.
SHA = re.compile(r"[0-9a-f]{7,40}")


def commit_ref(ref):
    """The ref as a lower-case sha, or ValueError when it isn't one."""
    sha = ref.strip().lower()
    if not SHA.fullmatch(sha):
        raise ValueError(f"{ref!r} is not a commit sha (7 to 40 hex characters) or a PR number")
    return sha


def deployed_for(env, service, meta, version):
    """What the environment says it runs for the service: {sha, at, source} or {reason}.

    The admin SPA ships on its own, so its /version.json (a full sha, its own build
    time) is what browsers get; _meta's admin entry can trail it.
    """
    if service == "admin" and isinstance(version, dict) and version.get("repo") == "actava-admin" and version.get("commit_sha"):
        return {"sha": version["commit_sha"], "at": version.get("built_at"), "source": f"https://{HOSTS[env]}/version.json"}
    if not isinstance(meta, dict):
        return {"reason": f"couldn't read https://{HOSTS[env]}/_meta/current.json"}
    entry = (meta.get("services") or {}).get(service) or {}
    sha = entry.get("commit_sha")
    if not sha:
        # The release manifest (stg and prd carry its URL) lists every repo's sha.
        manifest = meta.get("manifest_url")
        if not manifest:
            return {"reason": f"{env} publishes no {service} sha"}
        return {"reason": f"{env} publishes no {service} sha; its release manifest {manifest} lists each repo's sha", "manifest_url": manifest}
    return {"sha": sha, "at": meta.get("deployed_at"), "source": f"https://{HOSTS[env]}/_meta/current.json"}


def short_time(iso):
    """2026-10-12T14:16:53Z -> 2026-10-12 14:16Z."""
    m = re.match(r"(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})", iso or "")
    return f"{m.group(1)} {m.group(2)}Z" if m else (iso or "unknown time")


# ---- reads (gh and the environments), injectable for tests -----------------------

# The only gh commands this runs. Anything else (a merge, an API call with a method
# or a field) is refused before it starts: this script reads.
READ_ONLY_GH = (("api",), ("pr", "view"), ("auth", "status"))
# Refused in every spelling gh's flag parser accepts: on its own (-X POST), joined
# (-XPOST, -ftitle=t) and with = (--method=POST, --field=…).
WRITE_FLAGS = ("-X", "--method", "-f", "-F", "--field", "--raw-field", "--input", "--web", "-w")
# The flags this script passes, each with a value after it. Any other flag is refused,
# so a cluster of short flags (-iXPOST) can't carry a write past the list above.
VALUE_FLAGS = ("--jq", "-R", "--json")


def gh_refusal(args):
    """Why this gh command isn't a read this script makes, or None when it is one."""
    prefix = next((p for p in READ_ONLY_GH if tuple(args[: len(p)]) == p), None)
    if prefix is None:
        return "not a command this script runs"
    for a in args:
        if any(a == f or a.startswith(f) for f in WRITE_FLAGS):
            return f"{a.split('=', 1)[0]} writes, sends fields or opens a browser"
    # GraphQL takes mutations through a query string, so no flag check can make it a read.
    if prefix == ("api",) and any(a.lstrip("/").lower().startswith("graphql") for a in args[1:]):
        return "the graphql endpoint can write"
    rest, i = args[len(prefix):], 0
    while i < len(rest):
        if rest[i].startswith("-"):
            if rest[i] not in VALUE_FLAGS:
                return f"{rest[i]} is not a flag this script uses"
            i += 2
        else:
            i += 1
    return None


def gh(args, runner=subprocess.run):
    """Run a read-only gh command; return stdout. Raises Failure on a non-zero exit.

    The one way out to gh: the allow-list is checked before anything starts.
    """
    why = gh_refusal(args)
    if why:
        raise Failure(f"refused: gh {' '.join(args)} ({why})")
    done = runner(["gh", *args], capture_output=True, text=True, timeout=60)
    if done.returncode != 0:
        raise Failure((done.stderr or done.stdout).strip() or f"gh {' '.join(args)} failed")
    return done.stdout


def fetch_json(url, timeout=15):
    """The URL's JSON, or None when it can't be read."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"Accept": "application/json"}), timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except (urllib.error.URLError, OSError, ValueError):
        return None


def check_gh(which=shutil.which, run_gh=gh):
    if which("gh") is None:
        raise Failure("gh is not installed: see https://cli.github.com, then gh auth login.")
    try:
        run_gh(["auth", "status"])
    except Failure:
        raise Failure("gh is not signed in: run gh auth login (your own account; nothing else is used).")


# ---- the check -------------------------------------------------------------------


def where_deployed(target, ref, envs, run_gh=gh, fetch=fetch_json):
    """The whole answer as data: what was asked, what it resolved to, and per environment."""
    repo, services = resolve_target(target)
    full = f"{ORG}/{repo}"
    result = {"repo": full, "services": services, "ref": ref, "pr": None, "commit": None, "environments": []}
    if is_pr(ref):
        number = ref.lstrip("#")
        pr = json.loads(run_gh(["pr", "view", number, "-R", full, "--json", "state,mergeCommit,url,baseRefName"]))
        result["pr"] = {"number": int(number), "state": pr.get("state"), "url": pr.get("url"), "base": pr.get("baseRefName")}
        if pr.get("state") != "MERGED" or not (pr.get("mergeCommit") or {}).get("oid"):
            return result  # not merged: deployed nowhere
        commit = commit_ref(pr["mergeCommit"]["oid"])
    else:
        commit = commit_ref(ref)
    try:
        result["commit"] = run_gh(["api", f"repos/{full}/commits/{commit}", "--jq", ".sha"]).strip()
    except Failure as e:
        raise Failure(f"no commit {commit} in {full}: {e}")

    resolved = {}  # short deployed sha -> full, or None when it couldn't be resolved
    for env in envs:
        meta = fetch(f"https://{HOSTS[env]}/_meta/current.json")
        version = fetch(f"https://{HOSTS[env]}/version.json") if "admin" in services else None
        rows = []
        for service in services:
            d = deployed_for(env, service, meta, version)
            if d.get("sha") and not SHA.fullmatch(str(d["sha"]).lower()):
                # What an environment publishes goes into a GitHub path too: only a sha does.
                d = {"reason": f"{env} publishes {service}'s sha in a form that isn't one"}
            row = {"service": service, "verdict": UNKNOWN, "deployed_sha": d.get("sha"), "deployed_at": d.get("at"), "source": d.get("source"), "reason": d.get("reason")}
            if d.get("manifest_url"):
                row["manifest_url"] = d["manifest_url"]
            if d.get("sha"):
                short = str(d["sha"]).lower()
                if short not in resolved:
                    try:
                        resolved[short] = run_gh(["api", f"repos/{full}/commits/{short}", "--jq", ".sha"]).strip()
                    except Failure:
                        resolved[short] = None
                deployed = resolved[short]
                if deployed is None:
                    row["reason"] = f"couldn't find the deployed {short} in {full}"
                else:
                    try:
                        status = run_gh(["api", f"repos/{full}/compare/{result['commit']}...{deployed}", "--jq", ".status"]).strip()
                    except Failure as e:
                        status, row["reason"] = None, f"GitHub compare failed: {e}"
                    row["compare_status"] = status
                    row["verdict"] = verdict_for(status)
            rows.append(row)
        verdict = overall([r["verdict"] for r in rows])
        # Which services made the environment's answer: one lagging worker can hold back
        # a backend fix, and the answer says so rather than hide it in the repo's verdict.
        held = [r["service"] for r in rows if r["verdict"] == verdict] if verdict != INCLUDED and len(rows) > 1 and len({r["verdict"] for r in rows}) > 1 else []
        result["environments"].append({"env": env, "verdict": verdict, "held_back_by": held, "services": rows})
    return result


def _names(svcs, word):
    """a; a and b; a, b and c."""
    return svcs[0] if len(svcs) == 1 else f"{', '.join(svcs[:-1])} {word} {svcs[-1]}"


def describe(result):
    """One line per environment; services that agree share a line."""
    if result["pr"] and result["commit"] is None:
        pr = result["pr"]
        return [f"PR #{pr['number']} ({result['repo']}) is not merged ({pr['state']}); deployed nowhere."]
    lines = []
    many = len(result["services"]) > 1
    for e in result["environments"]:
        groups = {}
        for r in e["services"]:
            # Group by what was found; a reason that names its service groups by its shape.
            reason = (r["reason"] or "").replace(r["service"], "{svc}")
            groups.setdefault((r["verdict"], r["deployed_sha"], r["deployed_at"], reason), []).append(r["service"])
        parts = []
        for (verdict, sha, at, reason), svcs in groups.items():
            if sha:
                detail = f"running {sha[:8]}, deployed {short_time(at)}" + (f"; {reason.replace('{svc}', _names(svcs, 'or'))}" if reason else "")
            else:
                detail = reason.replace("{svc}", _names(svcs, "or")) if reason else "no sha published"
            parts.append((verdict, detail, svcs, bool(sha)))
        if len(parts) == 1:
            verdict, detail, svcs, has_sha = parts[0]
            # One answer for the repo's services: name them when they share a running sha.
            who = f"{_names(svcs, 'and')} " if many and has_sha else ""
            lines.append(f"{e['env']}: {verdict} ({who}{detail})")
        else:
            held = f", held back by {_names(e['held_back_by'], 'and')}" if e.get("held_back_by") else ""
            lines.append(f"{e['env']}: {e['verdict']}{held} — " + "; ".join(f"{_names(svcs, 'and')}: {verdict} ({detail})" for verdict, detail, svcs, _ in parts))
    return lines


def exit_code(result):
    if result["commit"] is None:
        return 1
    return 0 if result["environments"] and all(e["verdict"] == INCLUDED for e in result["environments"]) else 1


def main(argv=None, run_gh=gh, fetch=fetch_json, which=shutil.which, out=sys.stdout, err=sys.stderr):
    p = argparse.ArgumentParser(prog="where_deployed.py", description="Is this commit running in dev, stg, prd? Read-only.")
    p.add_argument("target", help="a repo (actava-backend, nextgen-agent, …) or a service (cortex-agent, admin, …)")
    p.add_argument("ref", help="a commit sha (short or full) or a PR number (#123 or 123)")
    p.add_argument("--env", default="dev,stg,prd", help="comma-separated: dev, stg, prd (default all three)")
    p.add_argument("--json", action="store_true", help="the whole answer as JSON")
    args = p.parse_args(argv)
    envs = [e.strip() for e in args.env.split(",") if e.strip()]
    bad = [e for e in envs if e not in HOSTS]
    if bad or not envs:
        print(f"unknown environment {', '.join(bad) or '(none)'}: use dev, stg, prd", file=err)
        return 2
    try:
        resolve_target(args.target)
        if not is_pr(args.ref):
            commit_ref(args.ref)
        check_gh(which, run_gh)
        result = where_deployed(args.target, args.ref, envs, run_gh=run_gh, fetch=fetch)
    except (ValueError, Failure) as e:
        print(str(e), file=err)
        return 2
    if args.json:
        print(json.dumps(result, indent=2), file=out)
    else:
        print("\n".join(describe(result)), file=out)
    return exit_code(result)


if __name__ == "__main__":
    sys.exit(main())
