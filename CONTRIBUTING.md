# Contributing to ACTAVA Agent Cloud

Start with a local change and a test that shows the behavior. The plugin and
Valedorn's agent tests work without an ACTAVA account. Use synthetic data for
bug reports, screenshots and regression tests.

## Find the right file

| Change | Start here | Check |
| --- | --- | --- |
| Skill behavior | [Skills](plugins/actava-cloud/skills) | The skill describes when to use it, how to verify it and when to stop. |
| Local scripts | [Run tools](plugins/actava-cloud/skills/run-agent/scripts) and [upload tools](plugins/actava-cloud/skills/create-agent/scripts) | Test a successful request and a failure with a local provider. |
| Installation or guides | [README](README.md) and [guides](docs) | Check the commands and relative links on a fresh checkout. |
| Valedorn | [Game source and walkthrough](examples/valedorn) | Keep the offline walkthrough and tests independent of paid calls and graphics. |
| Packaging | [Build script](scripts/pack.py) | Review every new path in [the inventory](scripts/plugin-files.txt). |

## Check the plugin

Run these commands at the repository root. Use Python 3.10 or later and Bash.
No third-party Python modules are required. The request tests use a temporary
loopback server and a temporary home directory.

```sh
python3 scripts/pack.py check
python3 -m unittest discover -s tests -v
python3 scripts/pack.py build
```

The build writes `dist/actava-cloud.plugin`, a checksum and release notes. To
verify a download on macOS use `shasum -a 256 -c actava-cloud.plugin.sha256`
in the download folder. On Linux use `sha256sum -c actava-cloud.plugin.sha256`.

## Check Valedorn

Use Node.js 22.13+ or 24. These commands work without installing npm packages.

```sh
cd examples/valedorn
npm run demo
npm run test:agents
python3 tools/assets.py check
python3 -m unittest discover -s tests
```

For the game dependencies, use Node.js 22.22 or later (24 recommended).
Run `npm ci` and then `npm test` to check the source without the graphics bundle.
For gameplay or renderer changes, [install the graphics](examples/valedorn/README.md#play-the-full-game)
and run `npm run test:game` and `npm run build` in that directory. Include the browser,
GPU and graphics preset for visual issues. Avoid attaching recordings with
private audio or data.

## Submit a change

Open a pull request against `develop`. Include the user-visible effect, a
minimal reproduction and the checks you ran. Keep unrelated edits separate.
For changes to skill behavior, show a short before-and-after prompt and an
expected result. Mention any live check you could not run.

Maintainers synchronize the plugin, marketplace, root guides and release files
with the hosted service. Coordinate changes to these files before the next
sync. Valedorn is maintained directly under `examples/valedorn` and remains
independent of the plugin package. Only maintainers should bump the plugin
version. A release needs matching metadata, five skill headers and a version
entry in the [plugin history](plugins/actava-cloud/README.md#version).

For sensitive findings, use the [private reporting instructions](SECURITY.md).
