# ACTAVA agent cloud skills

`actava-cloud` is the skill pack for building on the ACTAVA agent cloud from Claude Code,
Codex or Claude Cowork. It teaches your coding agent to take an agent from requirements to a
running, verified agent, run it at scale, release new versions safely, and find out why a run
went wrong. The skills drive ACTAVA through the ACTAVA agent cloud MCP server, so the main path
needs no browser.

Documentation: https://cloud.actava.ai/docs

## What's inside

| Skill | When it runs |
| --- | --- |
| `actava-cloud:create-agent` | Starting a new agent: requirements intake, design, the agent card, its MCP servers and skills, import, go-live and the first smoke tests |
| `actava-cloud:run-agent` | Running an agent beyond a few cases: single runs with the tools, batches with the bundled scripts, attachments, export analysis |
| `actava-cloud:deploy-version` | Cutting any new version: the deploy-and-verify checklist |
| `actava-cloud:release-version` | Making a new version live: lint, diff and benchmark against the live version, go live with a reason, prove it on real runs |
| `actava-cloud:investigate-run` | One run failed, or "succeeded" wrongly: the run read end to end, a repro note and a verdict |

Describe the work in plain language ("build a new ACTAVA agent from these requirements",
"why did this run fail?") and the right skill starts itself.

## Set up

The quickest way: ask your coding agent to follow https://cloud.actava.ai/setup.md. It connects
the MCP server, signs you in through your browser and installs this pack.

By hand, connect the MCP server first: `https://cloud.actava.ai/prod`, under the name
`actava-cloud` (each client's steps are at https://cloud.actava.ai/docs/connect). Then install
the pack.

**Claude Code**

```bash
claude plugin marketplace add actava-ai/actava
claude plugin install actava-cloud@actava
```

**Codex** (the CLI and the app share it)

```bash
codex plugin marketplace add actava-ai/actava
codex plugin add actava-cloud@actava
```

**Claude Desktop (Cowork)**: download
[actava-cloud.plugin](https://github.com/actava-ai/actava/releases/latest/download/actava-cloud.plugin)
from the latest release, open it in Cowork and click **Install**.

## Update

Each skill checks once per session whether a newer pack is out, and says so.

- Claude Code: `claude plugin marketplace update actava && claude plugin update actava-cloud@actava`, then restart Claude Code.
- Codex: `codex plugin marketplace upgrade actava`, then restart Codex.
- Cowork: install the newest `actava-cloud.plugin` over the old one.

## This repository

- `.claude-plugin/marketplace.json`: the `actava` marketplace, listing the one plugin.
- `plugins/actava-cloud/`: the pack. Its README lists what each skill needs and the release
  notes for every version.
- `.github/workflows/release.yml`: publishes `actava-cloud.plugin` to a release for each new version.

The tree is written from ACTAVA's own source, one commit per published version, so a pull
request here would be overwritten by the next release: please open an issue instead.

## License

Apache-2.0. See [LICENSE](LICENSE).
