# Repro note template

Fill every field. Write "unknown — <the read that's missing>" rather than leave
one out. Describe values by their shape, never by their content: no patient
names, dates of birth, member or record numbers, clinical text or customer free
text, and no keys or tokens. Session and agent ids are fine.

```
<agent name> · <failure signature, e.g. "ENGINE_PRODUCED_NO_OUTPUT" or "COMPLETED, no file"> · since <time, UTC>

Where:      <env: prod | stg | dev> · org <org id>
Agent:      <agent id> · ran <run's agent_version> · live is <live_version>
            (went live <time, from the Releases tab or the user> | saved on <date> (not verified))
Runs:       failing <session id> · passing sibling <session id> (same agent, same window)
Frequency:  <N> of <M> runs since <time>; first seen <time>; other agents or orgs: <none | which>

Diagnosis:  <category> · <cause code>: <cause title> · evidence <each reference, e.g. "event tool_result step 8 (fetch_record)"> (diagnose_run)
            | the same, with "trigger <trigger>" (diagnose_session: a run with no submit_id)
            | not available on <env> (the tool said its environment doesn't serve it)

Failing step:
  step <n> of <total> · tool <name> · tool_call_id <id>
  called with: <the arguments' shape, e.g. "an array of 20 objects with id and status">
  returned:    <the result's shape and the error, e.g. "HTTP 422, body dropped" or "ok, 0 records">

Expected:   <what should exist, e.g. "20 records written, a report file over 0 bytes">
Got:        <what exists, e.g. "10 written, no file; run status COMPLETED">

Ruled out:  <what was checked and is fine, e.g. "same version as last week's passing runs; MCP server reachable">
Version:    <the diff between the run's version and the live one, if they differ; else "same version">

Verdict:    fix in the agent | needs the platform | the customer's system | unknown
Fix:        <PR or commit, if one exists> · dev <included | not included (ancestry; see the release manifest) | unknown> · stg <…> · prd <…> (where_deployed.py)
Why:        <one or two lines, from the trace>
Ask:        <the one thing the reader should do, and by when it matters>
```

Keep it to this length. A reader who needs the full trace opens the session.
