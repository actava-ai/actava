# Connection and update guide

The MCP connection provides tools. The plugin gives your assistant instructions
for using them. Test each independently in a new session.

| Symptom | What to check |
| --- | --- |
| No `whoami` tool | Check for an enabled `actava-cloud` connection at `https://cloud.actava.ai/prod`. Finish browser sign-in and start a new session. |
| Wrong environment or organization | Stop before writing. Compare `whoami` with the account and organization you intended to use. Reconnect in the right account. |
| A skill is missing | Confirm the `actava` marketplace and `actava-cloud` plugin are installed and enabled. Restart the app or session. |
| A tool is missing | Ask the assistant to use `find_more_tools` with the exact tool name. The default list is a subset. Follow the returned `run_with` field for an unlisted tool. A disabled or unavailable tool stays unavailable. |
| Sign-in expires or returns 401 | Reauthenticate the connection. For Codex run `codex mcp login actava-cloud`. In Claude Code use `/mcp`. Check `whoami` before retrying. |
| An action returns 403 | Check the key's permissions and the organization's access to the feature. An admin can confirm what's available. |
| A run appears to hang | Look up the session ID. Keep waiting if it is in progress, or review the pending decision if paused. Check whether a timed-out request took effect before repeating it. |
| The scripts report conflicting settings | Compare the environment and organization in the project and shell. Remove stale settings at their source. Never print a key to diagnose this. |

[Connection instructions for each client](https://cloud.actava.ai/docs/connect)

## Local scripts

A client OAuth session and a shell are separate. The bundled Python scripts
look for a key in the nearest project `.env` up to the repository root, then
in the shell, then in the saved ACTAVA sign-in at `~/.actava/credentials.env`.
A contradictory shell setting stops the request. Supply an explicit environment
with your key. The hosted production API uses `ACTAVA_ENV=prod`.

Check the account without submitting a run.

```sh
python3 plugins/actava-cloud/skills/create-agent/scripts/platform_files.py whoami
```

The sign-in helper described in [the setup guide](https://cloud.actava.ai/setup.md)
can save credentials for every folder and copy them to a project. Use
`--no-project` when you do not want a project copy. Run local scripts only
in workspaces you trust. Store exports outside the checkout, under
`~/.actava/runs` by default or the directory you set in `ACTAVA_RUNS_DIR`.

## Update

- **Claude Code** — Run `claude plugin marketplace update actava` and then `claude plugin update actava-cloud@actava`.
- **Codex** — Run `codex plugin marketplace upgrade actava`.
- **Cowork** — Download the latest [release](https://github.com/actava-ai/actava/releases/latest) and install the new `actava-cloud.plugin` over the previous copy.

Restart the client. Compare the installed version with the [release notes](../plugins/actava-cloud/README.md#version).
The marketplace and Cowork file can update at different times.

## Disconnect

Remove the MCP connection from your client and revoke its key on your ACTAVA
API Keys page. Remove local copies of that key, including project copies.
Uninstalling the plugin alone leaves the connection intact.

[Report a problem](../CONTRIBUTING.md) · [Security and data handling](../SECURITY.md)
