# Worked example — form → target schema mapping (synthetic)

> **Interim copy.** This reference moves to the platform's served build guide
> (`get_build_guide`) when it ships, and this file is then deleted. Until then it
> is the reference; keep it generic (no customer names, schemas or records).

Concrete instance of the intake pattern "sample form → field-mapping table." The
form, the schema, the field names and every value below are **invented**; what
carries over to a real project is the method and the rules at the end. Use this
as the shape to reproduce for any form-mapping agent, and keep real customer
records and schemas out of skills and repos.

## The target schema (a fictional `onboarding-record-v1`)

The customer's ingest object is usually a large nested record. The paths a form
actually needs are a small, stable subset:

| Path | Example value | What it is |
|---|---|---|
| `provider.givenName` | `"Jane"` | provider given name |
| `provider.familyName` | `"Example"` | provider family name |
| `provider.npi` | `"<10-digit NPI>"` | individual NPI |
| `provider.birthDate` | `"<YYYY-MM-DD>"` | date of birth |
| `provider.licenses[0].number` | `"<license number>"` | state license number |
| `provider.licenses[0].state` | `"XX"` | license state |
| `group.name` | `"Example Medical Group LLC"` | billing group |
| `group.taxId` | `"<tax ID>"` | group tax ID |
| `location.address.street1` | `"123 Main St"` | practice street |
| `location.address.cityStateZip` | `"Springfield, XX 00000"` | practice city/state/zip |
| `location.contact.email` | `"jane@example.com"` | practice contact |

## The delivery subset (what a write-back needs)

For a config write-back, the record also carries the contract for *how* a
submission is delivered. Whatever the customer's names for these are, mirror
them exactly:

| Path | Example | Notes |
|---|---|---|
| `delivery.kind` | `"NEW"` | the kind of request, e.g. NEW / UPDATE / END |
| `delivery.channel` | `"EMAIL"` | how it is sent, e.g. EMAIL / PORTAL / API |
| `delivery.destination` | `"<address or endpoint>"` | where it is sent |
| `delivery.targetId` | `101` | the configuration entry being written |
| `delivery.region` | `"XX"` | keying, when the process differs by region |

Note the enum vocabulary you only learn from a real payload: a value such as
`UPDATE` in the schema may be what the customer's staff call by another name
entirely — encode the alias, don't invent a label.

## The mapping table (form field → path)

For a provider onboarding PDF, the mapping the agent emits:

```json
{
  "form": "provider-onboarding-form.pdf",
  "mappings": [
    {"field": "Provider First Name", "path": "provider.givenName", "confidence": 0.98},
    {"field": "Provider Last Name",  "path": "provider.familyName", "confidence": 0.98},
    {"field": "NPI",                  "path": "provider.npi",        "confidence": 0.97},
    {"field": "License #",           "path": "provider.licenses[0].number", "confidence": 0.95},
    {"field": "Group / Practice Name","path": "group.name",          "confidence": 0.94},
    {"field": "Federal Tax ID",      "path": "group.taxId",         "confidence": 0.96},
    {"field": "Practice Address",    "path": "location.address.street1", "confidence": 0.9},
    {"field": "Disclosure of Ownership — owner name", "path": null, "reason": "not in source record", "action": "HITL"}
  ]
}
```

## Rules the mapping agent follows

- **Model proposes the mapping; code fills the form.** The LLM decides field→path;
  a deterministic skill reads the path out of the record and writes the PDF, so a
  hallucinated value can't reach the form (pattern 1).
- **Every field resolves to exactly one of:** a schema path, a constant, or
  `HITL` (not in source). Never leave a field silently blank.
- **Confidence per field**; below threshold → the whole form pauses for review via
  the continue-session loop (SKILL.md pattern 9; `design-patterns.md` #12), not a silent best guess.
- **Ownership / attestation / signature fields are HITL by default** — they are legal
  assertions, not data lookups.
- Ask the customer for a **sample roster + a sample filled mapping-output** so you can
  assert your mapping against ground truth rather than eyeballing it. Keep those
  samples out of skills and repos; test against synthetic copies.
