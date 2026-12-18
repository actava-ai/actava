<h1><img src="docs/actava.svg" alt="" width="44" align="absmiddle"> ACTAVA Agent Cloud</h1>

Create, test, deploy and investigate agents from the coding assistant you already use.

[Get started](#connect-your-coding-agent) · [Try it offline](#try-it-offline) · [Guides](https://cloud.actava.ai/docs) · [Tool reference](https://cloud.actava.ai/tools) · [Release notes](plugins/actava-cloud/README.md#version)

**`actava-cloud`** is an open-source plugin for Claude Code, Codex, and Claude Cowork.
It gives your assistant five workflows and a set of Python tools for running and
reviewing batches. The [hosted MCP server](https://cloud.actava.ai/docs/connect)
provides the tools that act on your organization. Installing the plugin and
connecting to the server are separate steps.

## Try it offline

**One voice agent. Twenty-two guards. Only one saw the riders.**

In [Valedorn](examples/valedorn), Ari and Taran share the Watch agent. The game
prepares a different account for each of them. When the player defeats two
raiders, the private guide knows one remains. Ari remembers seeing three leave.

![One Watch agent connects 22 guard posts across Valedorn](examples/valedorn/watch.jpg)

From a checkout with Node.js 22.13+ or 24, try the first quest.

```sh
node examples/valedorn/tools/demo.mjs
```

This prints the facts each speaker receives using the game's scene builder.
Add `--play` to choose each action. Try `ari` and `facts`, then `taran` and
`facts`. You can see why the same agent should answer differently.
No packages, API key, graphics download or credits required.

[Build the Watch](docs/first-agent.md) · [Play the full game](examples/valedorn/README.md#play-the-full-game) · [How the cast works](examples/valedorn/VOICE.md)

## Connect your coding agent

Use a test organization and synthetic inputs. Connecting an app requires an
organization admin or power user. A build can create resources, make an agent
live in that organization, and spend credits.

**Guided setup** · Paste this into your coding agent.

> Read https://cloud.actava.ai/setup.md and walk me through setup for this app.
> Use https://cloud.actava.ai/prod and stop if the instructions name a different
> environment. Check the connection with whoami. Show me the organization and
> permission level before creating anything.

**Manual setup** · Pick your client below. If you already have the
`actava-cloud` connection, keep it and skip the first command.

### Claude Code

```sh
claude mcp add --transport http --scope user actava-cloud "https://cloud.actava.ai/prod?tools=all"
claude plugin marketplace add actava-ai/actava
claude plugin install actava-cloud@actava
```

Open `/mcp` in Claude Code, select `actava-cloud`, and authenticate in your browser.

### Codex

```sh
codex mcp add actava-cloud --url https://cloud.actava.ai/prod
codex plugin marketplace add actava-ai/actava
codex plugin add actava-cloud@actava
```

Complete the browser sign-in. If it did not open, run `codex mcp login actava-cloud`.
The CLI and desktop app share the connection.

### Claude Cowork

Add `https://cloud.actava.ai/prod` as a custom connector named `actava-cloud`.
Sign in, download [actava-cloud.plugin](https://github.com/actava-ai/actava/releases/latest/download/actava-cloud.plugin),
open it in Cowork, and choose **Install**.

Other MCP clients can [connect to the server directly](https://cloud.actava.ai/docs/connect).

## Check the connection

Start a new session and ask **“Which ACTAVA organization am I connected to?
Use `whoami` and show the environment and my permission level.”**

Confirm the organization is your test organization and the environment is
`prod`. The address selects a platform environment. Your sign-in determines
the organization and permissions. Never paste a key into chat.

## Build your first agent

> Read the Valedorn example. Draft the Watch as one voice agent for the
> guards. Keep each guard's testimony separate. Show me a test where the
> player tries to tell Taran what Ari saw. Wait for approval before writing
> to ACTAVA or running a billable test.

[Follow the walkthrough](docs/first-agent.md) to compare two characters,
check what was sent to the agent, and decide whether to promote a version.

## Choose a workflow

| Ask your assistant to… | Skill |
| --- | --- |
| Turn requirements into an agent and test the first cases | [create-agent](plugins/actava-cloud/skills/create-agent/SKILL.md) |
| Run a batch, attach files, or analyze the results | [run-agent](plugins/actava-cloud/skills/run-agent/SKILL.md) |
| Deploy a revision in a test organization and verify it | [deploy-version](plugins/actava-cloud/skills/deploy-version/SKILL.md) |
| Compare versions, review the impact, and release with approval | [release-version](plugins/actava-cloud/skills/release-version/SKILL.md) |
| Trace an unexpected answer back to a tool call or artifact | [investigate-run](plugins/actava-cloud/skills/investigate-run/SKILL.md) |

You can also call a skill by name, such as `actava-cloud:investigate-run`.

## Reference

- [Updates, credentials, and troubleshooting](docs/troubleshooting.md)
- [Plugin requirements and version history](plugins/actava-cloud/README.md)
- [Local checks, packaging, and contributions](CONTRIBUTING.md)
- [Reporting a security issue](SECURITY.md)

The plugin, Valedorn, and tools in this repository are licensed under
[Apache-2.0](LICENSE). The hosted ACTAVA service runs separately.
