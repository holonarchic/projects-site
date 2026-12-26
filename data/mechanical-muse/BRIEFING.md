# Mechanical Muse — Briefing

_Generated 2026-12-12T13:03:24Z · standard 1.2 · do not edit; rebuild with `alignment.py brief`._

## Overview

**Status:** active · **Profile:** service · **Traits:** persistent-data, entity-lifecycle

A standalone engine for writing long fiction with language models, built around a manuscript rather than a chat. You shape a style once (training), reuse it across works, then read and grow a story in a web-novel reader (inference). Built to SPEC v1.0; runs locally against DeepSeek.

**Quick links:** Tracker: [MUSE](https://holonarchic.atlassian.net/jira/software/projects/MUSE/boards/2)

**Audit:** ✅ 12 · ⏳ 5

### Ops

| Command | Run |
|---|---|
| install | `npm install` |
| test | `npm test` |
| typecheck | `npm run typecheck` |
| serve | `npm run muse -- serve` |
| help | `npm run muse -- help` |

### Services

| | Service | Kind | Purpose | Health | Links | Secrets |
|---|---|---|---|---|---|---|
| 🟢 | **jira** | tracker | Specs and implementation history | stable: 5 of 5 checks ok (All Systems Operational, 32 ms) | [console](https://holonarchic.atlassian.net/jira/software/projects/MUSE/boards/2) |  |
| 🟢 | **github** | source-control | Repository | stable: 5 of 5 checks ok (All Systems Operational, 53 ms) | [console](https://github.com/holonarchic/mechanical-muse) |  |
| 🟢 | **deepseek** | ai | Model API for every agent: scene-setter, writer, evaluator | stable: 5 of 5 checks ok (HTTP 401, 590 ms) |  | `env:DEEPSEEK_API_KEY (repo .env)` |

## Model

- **containers** — current (drawn at 0c5a379)
- **context** — current (drawn at 0c5a379)
- **data-model** — current (drawn at 0c5a379)
- **sequence-automatic-training** — current (drawn at 0c5a379)
- **sequence-reader-continue** — current (drawn at 0c5a379)
- **sequence-steered-training** — current (drawn at 0c5a379)
- **state-round** — current (drawn at 0c5a379)

_Open briefing.html for the canvas._

## Track

### Roadmap

- **[Pre-release](https://holonarchic.atlassian.net/projects/MUSE/versions/10000)** (no date) ██████░░░░░░░░░░░░░░ 8/25 — MUSE-3, MUSE-4, MUSE-5, MUSE-6, MUSE-7

### Epics

| Epic | Status | Milestone | Progress |
|---|---|---|---|
| [MUSE-3 Stage 1: steered training trial](https://holonarchic.atlassian.net/browse/MUSE-3) | in progress | Pre-release | ██░░░░░░░░░░ 2/10 |
| [MUSE-4 Stage 2: automatic training](https://holonarchic.atlassian.net/browse/MUSE-4) | in progress | Pre-release | ██████████░░ 4/5 |
| [MUSE-5 Stage 3: reader](https://holonarchic.atlassian.net/browse/MUSE-5) | in progress | Pre-release | ███░░░░░░░░░ 1/4 |
| [MUSE-6 Stage 4: library management](https://holonarchic.atlassian.net/browse/MUSE-6) | in progress | Pre-release | ██████░░░░░░ 1/2 |
| [MUSE-7 GOAL test: pilot and test runs](https://holonarchic.atlassian.net/browse/MUSE-7) | to do | Pre-release | ░░░░░░░░░░░░ 0/4 |
| [MUSE-1 Prototype and judge tests (v0.1–v0.2)](https://holonarchic.atlassian.net/browse/MUSE-1) | done |  | ████████████ 8/8 |
| [MUSE-2 Engine overhaul to SPEC v1.0](https://holonarchic.atlassian.net/browse/MUSE-2) | done |  | ████████████ 2/2 |
| [MUSE-8 Project alignment](https://holonarchic.atlassian.net/browse/MUSE-8) | done |  | ████████████ 4/4 |

## Plan

### Resume

**In progress**
- _none_

**Next up**
- [MUSE-21](https://holonarchic.atlassian.net/browse/MUSE-21) Approve the stage 1 plan, confirm DeepSeek prices and set the $2 budget
- [MUSE-22](https://holonarchic.atlassian.net/browse/MUSE-22) Set up the library for stage 1 (free)
- [MUSE-23](https://holonarchic.atlassian.net/browse/MUSE-23) Step 1: scene-setter writes practice and held-back prompts
- [MUSE-24](https://holonarchic.atlassian.net/browse/MUSE-24) Step 2: five steered training rounds
- [MUSE-25](https://holonarchic.atlassian.net/browse/MUSE-25) Make sure some items carry examples or excerpts before the four-way test

**Done in the last 14 days**
- 2026-12-11 [MUSE-47](https://holonarchic.atlassian.net/browse/MUSE-47) Create the Mechanical Muse (MUSE) Jira project and backfill it
- 2026-12-11 [MUSE-46](https://holonarchic.atlassian.net/browse/MUSE-46) Point the repo at its new home, holonarchic/mechanical-muse
- 2026-12-11 [MUSE-45](https://holonarchic.atlassian.net/browse/MUSE-45) Draw the required diagrams from the code
- 2026-12-11 [MUSE-44](https://holonarchic.atlassian.net/browse/MUSE-44) Adopt the Project Alignment Standard: manifest, diagram placeholders, README links
- 2026-12-11 [MUSE-38](https://holonarchic.atlassian.net/browse/MUSE-38) Library page: create, edit, copy and archive profiles, references and works
- 2026-12-11 [MUSE-34](https://holonarchic.atlassian.net/browse/MUSE-34) Reader: Continue, Retry, Keep, Revise, Edit, story state, forks, write a chapter
- 2026-12-11 [MUSE-32](https://holonarchic.atlassian.net/browse/MUSE-32) Recompare: judge a finished round again with the current comparer
- 2026-12-11 [MUSE-31](https://holonarchic.atlassian.net/browse/MUSE-31) Stop judges' answer formats from suggesting the verdict
- 2026-12-11 [MUSE-30](https://holonarchic.atlassian.net/browse/MUSE-30) Resume a round that a limit or stop left open
- 2026-12-11 [MUSE-29](https://holonarchic.atlassian.net/browse/MUSE-29) Evaluator trains alone: term check, glossary, held-back check, pruning

**Recent commits**
- `062eb4a` 2026-12-12 Move the alignment manifest to standard 1.2
- `73412e3` 2026-12-12 Move the diagrams to D2 sources (Project Alignment Standard 1.1)
- `0c5a379` 2026-12-11 Link the Mechanical Muse (MUSE) Jira project on holonarchic.atlassian.net
- `41abbf9` 2026-12-11 Point the GitHub service at the repository's new home, holonarchic/mechanical-muse
- `1e87607` 2026-12-11 Draw the alignment diagrams from the code
- `b190c9f` 2026-12-10 Add recompare to judge a finished round again with the current comparer
- `1dfb625` 2026-12-10 Adopt the Project Alignment Standard: manifest, diagram placeholders, README links
- `5b66ea7` 2026-12-09 Stop judges' answer formats from suggesting the verdict

### Decisions

- 2026-12-12 — Plan in docs/PLAN-stage-1.md: ~55 calls, est. $0.29–0.57, budget cap $2 ([MUSE-3](https://holonarchic.atlassian.net/browse/MUSE-3))
- 2026-12-12 — Steered training is built first (SPEC.md §13) ([MUSE-3](https://holonarchic.atlassian.net/browse/MUSE-3))
- 2026-12-12 — Every paid step needs the user's approval ([MUSE-3](https://holonarchic.atlassian.net/browse/MUSE-3))
- 2026-12-12 — Rules are judged by effect, with a glossary; faults must recur; edits are small (SPEC.md §13) ([MUSE-4](https://holonarchic.atlassian.net/browse/MUSE-4))
- 2026-12-12 — Judges' answer formats must not suggest the verdict ([MUSE-4](https://holonarchic.atlassian.net/browse/MUSE-4))
- 2026-12-12 — Nothing blocks reading; serious contradictions are flagged, not auto-fixed ([MUSE-5](https://holonarchic.atlassian.net/browse/MUSE-5))
- 2026-12-12 — No rolling summary; story state is replaced, not appended (SPEC.md §7) ([MUSE-5](https://holonarchic.atlassian.net/browse/MUSE-5))
- 2026-12-12 — Few extras: no trigger odds, recursion or toggles (SPEC.md §13) ([MUSE-6](https://holonarchic.atlassian.net/browse/MUSE-6))
- 2026-12-12 — Chapter 1 is the benchmark; training uses chapters 2–5 only ([MUSE-7](https://holonarchic.atlassian.net/browse/MUSE-7))
- 2026-12-12 — Starting profiles are recorded and frozen per test ([MUSE-7](https://holonarchic.atlassian.net/browse/MUSE-7))
- 2026-12-12 — Depends on stages 1 and 2, and "write a chapter" from stage 3 ([MUSE-7](https://holonarchic.atlassian.net/browse/MUSE-7))
- 2026-12-11 — dsh prototype retired; git tag dsh-prototype keeps it (SPEC v0.1, SPEC v0.2) ([MUSE-1](https://holonarchic.atlassian.net/browse/MUSE-1))
- 2026-12-11 — Flash failed judge test 2 (69%, needed 80%), so the user judges the final test (SPEC.md §13) ([MUSE-1](https://holonarchic.atlassian.net/browse/MUSE-1))
- 2026-12-11 — See SPEC.md §13 (the design reasoning table). Key ones: training and inference are separate; profiles inherit freely; reference hidden from the writer by default; a fixed context model. ([MUSE-2](https://holonarchic.atlassian.net/browse/MUSE-2))
- 2026-12-11 — Remaining hand edits found 2026-12-11: the outline, a reference after adding, and scene order (see MUSE-39) ([MUSE-6](https://holonarchic.atlassian.net/browse/MUSE-6))
- 2026-12-11 — The DeepSeek API key stays a hand edit in .env: it is a secret, never shown by the app (decided by the user, 2026-12-11) ([MUSE-6](https://holonarchic.atlassian.net/browse/MUSE-6))
- 2026-12-11 — Source of truth runs Jira (specs) → code → diagrams; minimise layers ([MUSE-8](https://holonarchic.atlassian.net/browse/MUSE-8))
- 2026-12-11 — Deployment diagram exempt: runs only on 127.0.0.1 ([MUSE-8](https://holonarchic.atlassian.net/browse/MUSE-8))
- 2026-12-11 — One Jira project per repo: Mechanical Muse (MUSE) ([MUSE-8](https://holonarchic.atlassian.net/browse/MUSE-8))
- 2026-12-11 — passed 2026-12-08. A coherent 987-word scene that hit all four planned beats, on the old prototype. Source: GOAL.md stages table and docs/HANDOFF-2026-12-08.md. ([MUSE-14](https://holonarchic.atlassian.net/browse/MUSE-14))
- 2026-12-11 — one guide change kept; cut short in round 2. The guide described the one scene, not the author: from a quiet train scene it learned "a little flat", and nothing about humor or banter. The evaluator also contradicted itself between retries. This led to testing guide changes on a different passage, and to SPEC v1.0's "faults must recur; edits are small". Source: docs/HANDOFF-2026-12-08.md. ([MUSE-15](https://holonarchic.atlassian.net/browse/MUSE-15))
- 2026-12-11 — test 1 passed (real vs plain Flash 15/16; real vs real 9/16), but it was too easy. Test 2 failed the first bar: real vs imitation 11/16 (69%, needed 80%); real vs real 12/16. Order decided 5 of 8 imitation pairs, and the fakes shared 9–26 word runs with the book. Not proof Flash cannot judge, but the user judges the final GOAL test instead (SPEC.md §13). 48 calls per test. Source: docs/HANDOFF-2026-12-08.md. ([MUSE-16](https://holonarchic.atlassian.net/browse/MUSE-16))
- 2026-12-08 — Superseded by SPEC v1.0 on 2026-12-08 ([MUSE-1](https://holonarchic.atlassian.net/browse/MUSE-1))

### Open threads

- **spike** open spike: Can rules alone carry a style?
- **spike** open spike: How often does the evaluator agree with the user's stage 1 verdicts?
