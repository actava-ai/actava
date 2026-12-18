# Security and private reports

Please report potential security problems privately to [eng@actava.ai](mailto:eng@actava.ai)
with “ACTAVA security report” in the subject. If private vulnerability reporting
is available on this repository, you can also use the Security tab. Avoid
public issues, pull requests and screenshots for sensitive findings.

Include the affected client and plugin version, a minimal reproduction using
synthetic data and the potential impact. Omit API keys, signed URLs, transcripts,
organization and session identifiers, recordings and customer information.
If a credential was exposed, revoke it in ACTAVA, remove local copies and
replace it before continuing. Deleting a post or file alone cannot revoke a key.

## Local trust boundaries

- Use the latest release. Verify the checksum of a downloaded plugin before installing it.
- Connect to the intended ACTAVA environment and check `whoami` before a write.
  Use a test organization and a key with the smallest permission set for the task.
- Run Python tools only in trusted directories. They can read project `.env`
  settings or a saved sign-in. Verify the API origin before using a custom base URL.
- Treat prompts, attachments, tool responses and run exports as private data.
  Review commands and changes suggested by an agent, especially actions that
  publish a version or interact with external systems.
- Valedorn uses written conversations by default. Review [voice and data handling](examples/valedorn/VOICE.md#voice-and-data)
  before enabling microphone input or public voice calls.

For connection and permission problems without a security impact, see
[troubleshooting](docs/troubleshooting.md).
