# Intake audit

The discovery step that comes before a pattern workbook. `scaffold.js` assumes the flow is
already chosen. The intake audit finds the flows, ranks them, and drafts the first half of
the manifest while doing it.

Status: **provisional**. The question bank is drafted from the process walkthrough agenda,
the manifest sections, and the glue checklists in the pattern library. No engagement has
run it end to end. The trade modules are the least tested part. Correct the bank after
every real intake and record what changed.

## Run it

```bash
# See the modules
node fde-hub/tools/intake.js --list

# Generate a workbook: the eight core modules plus the optional ones you name
node fde-hub/tools/intake.js --modules merger,scheduling,estimating --areas 2 --out intake-workbook.md

# Check the bank: every question has a why, a dig line, and a real manifest section
node fde-hub/tools/intake.js --check
```

Write the workbook somewhere outside this repository. A filled workbook holds a real
client's details, and this repository is public.

## What a module contains

| Part | Purpose |
| --- | --- |
| `evidence` | Real artifacts to request before the meeting. These build the pre-read request. |
| `ask` | The question, in plain language the client would use. |
| `why` | What the answer decides. A question with no decision behind it gets cut. |
| `dig` | The follow-up for a general answer. This is how the audit reaches depth. |
| `record_in` | The manifest field the answer belongs in. A finished intake is a drafted manifest. |
| `done_when` | The exit condition for the module, stated as evidence in hand. |

Eight modules are core and run at every client: the ask, people and authority, language,
systems, records, the last real item, constraints, and readiness. Optional modules cover a
situation (two operations combining) or a business area (crew scheduling, estimating,
books).

## The principles it holds you to

- **Last real item.** Each area is walked through one actual item with timestamps. A
  described process leaves out the steps that cost the most.
- **Operators as well as owners.** Owners describe the process as designed. Operators show
  the process as run.
- **Records over recall.** Volume, time, and cost come from an export or a clock.
- **Absence is recorded out loud.** A missing artifact, an unowned record, or an unmade
  decision goes into the findings as a gap.
- **Classify honestly.** Every opportunity is labeled as a decision, a prompt, a built-in
  feature, an existing product, ordinary automation, or an agent job. Most are cheaper
  than an agent job, and saying so is the value of the audit.
- **Survival from the first hour.** The future owner, account ownership, and weekend
  monitoring are intake questions.

## Adapting it

Add a module to `intake.bank.json` for a new situation or business area. Keep each
question tied to a decision and a manifest field. `--check` rejects a question with no
`why`, no `dig`, or a `record_in` that names no manifest section, and a module with no
`done_when`.

The sizing worksheet at the end of the workbook uses provisional hour rules. Record actual
hours after each audit and correct the rules in `tools/intake.js`.
