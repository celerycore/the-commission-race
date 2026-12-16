# Commissioner’s Race · Development plan and audit

**13 December 2026 · v1.1.5 · [2cb7064](https://github.com/celerycore/the-commission-race/tree/2cb7064d08c6e21136a4fe21298626df53b3b919)**

[Issue tracker](ISSUES.md) · [Implementation history](HISTORY.md) · [Studio instructions](../AGENTS.md) · [Reproducible audit](audit.mjs)

Midnight Elixir (#159) shipped in v1.5.27. Keep independent healing tests when adding new immunity sources. See ITEM-159.

Card requirements and Related Rules shipped in v1.5.26. Keep glossary coverage tests current as the catalog expands. See UI-158.

Eclipse Knight (#158) shipped in v1.5.25. Monitor Quickstrike matchups against Light decks before considering balance changes. See UNIT-158.

The clarified Interrupt flow is live on all three game hosts at [31369fc](https://github.com/celerycore/the-commission-race/commit/31369fc346c415a5c5fddd84e1d2efd854580744). See RUL-03 for the approved priority rules and test evidence.

**Recommendation** — Review the mobile and validation [candidate](https://github.com/celerycore/the-commission-race/tree/fix/mobile-release). Celery confirmed that decks containing unknown IDs must disappear. Celery resolved the three disputed behaviors after this audit. See the [decision log](HISTORY.md#decision-log). No gameplay change or production release is part of this audit.

## Department assignments

Each department audited the same revision in its own local Git worktree. The branch names below identify those reviews. The orchestrator consolidates their work on `audit/studio`. For new implementation work use a fresh issue branch from the agreed base, reading the studio instructions from this planning branch until integrated.

| Department and review branch | Responsibility | First deliverable and dependencies |
|---|---|---|
| Game Rules and Mechanics · `audit/rules` | Reconcile printed effects, glossary, phase timing and engine behavior | RUL-01/02 and CLK-01. Use Celery’s recorded rulings to supply examples to Programming, UI, AI and QA. |
| Card Balance · `audit/balance` | Track legality, coverage, costs and matchup performance | BAL-01. Extend the AI and QA baseline to uncovered cards and controlled Workshop setups. No tuning proposed. |
| Metarikor Lore · `audit/lore` | Track names, titles, art variants and flavor sources by stable ID | LOR-01. Cross-check character effects with Rules and Programming before copy edits. Refer undocumented canon to Celery. |
| Game Programming · `audit/programming` | Maintain engine state, persistence and action scheduling | SAV-01 with QA. Exclude lists containing unknown IDs. Coordinate any clock work with Rules and UI. |
| UI and Animation · `audit/ui` | Own touch interaction, layout and accessible feedback | MOB-01 and MOT-01 with QA. Use Programming’s event and target IDs. Check the stylesheet actually loaded by the page. |
| Quality Assurance · `audit/qa` | Own reproducible fixtures, browser checks and integration evidence | QA-01 and REL-01. Cover facilities with Rules, browser flows with UI, and full duels with AI. |
| Opponent AI · `audit/ai` | Choose legal actions and evaluate targets using engine state | AI-01 with Programming and QA. Reproduce reinforced Workshop scoring, then rerun BAL-01. |
| Deployment · `audit/deployment` | Verify release inputs, workflow coverage, authorization and rollback | REL-01/02 with QA and Celery. Prepare validation separately from publication. |

## Baseline

The game is a static ES-module application served from `dist/`. The UI coordinates engine actions and opponent turns. Card definitions and permanent catalog slots feed gameplay, saved decks and presentation. Styles and effect scripts control feedback. Pages uploads the directory directly.

- **Validation** — All eight game modules passed syntax checks. All 46 tests across six files passed on Node 24.22.3. The Pages job runs five. The [last push run at the audited revision](https://github.com/celerycore/the-commission-race/actions/runs/49036375773) succeeded.
- **Content** — 114 catalog entries include 107 collectibles (48 Units, 49 Tactics, 10 Items) and seven tokens. All 12 named Units have artwork. All 54 distinct art paths referenced by 44 catalog entries resolved. File presence establishes neither visual approval nor character canon.
- **Balance and AI** — All nine presets and 1,000 seeded random decks passed deck validation. Presets cover 79 of 107 collectibles. A default-Workshop simulation finished all 36 distinct preset pairs in both starting orders, averaging 20.7 turns. The starter won 37 of 72 games with zero draws. One seed per pair is a progress check. It cannot establish matchup balance.
- **Mobile** — Chromium 156 touch emulation passed setup, keep hand, mana boost, deployment of Cinder Runner and opening its details at all six sizes below. No page-wide horizontal overflow appeared in setup, opening hand or initial deployment. The viewer stayed left and the rival right. Smaller screens still showed internal overflow. Physical devices, iOS Safari, fully occupied boards and extended touch play remain unverified.

| Viewport in CSS pixels | Runner stats width available / scroll width | Details button width × height |
|---|---:|---:|
| 320 × 568 | 20 / 49 | 14 × 19 |
| 375 × 667 | 35 / 52 | 16 × 19 |
| 390 × 844 | 59 / 57 | 17 × 19 |
| 667 × 375 | 26 / 40 | 14 × 19 |
| 844 × 390 | 29 / 40 | 18 × 20 |
| 1280 × 800 | 89 / 87 | 28 × 28 |

## Work sequence

1. **Parallel now** — Programming and QA verify unknown-ID rejection in disposable data. UI reproduces small-screen overflow and motion. Deployment drafts a validation-only check. Lore maps character dependencies. AI records the healing case. Balance defines additional fixtures. Rules verifies the approved examples.
2. **After rulings** — Record each decision with its source and scope in the history. QA writes examples for both sides of each interaction. Programming owns shared engine edits, UI owns presentation, and AI consumes the same legal targets. Serialize changes touching the same file or canonical interaction.
3. **Before integration** — Run the checks below on each issue branch and again on a combined candidate. Record failures and stop integration until resolved. Verify changed UI on narrow portrait and short landscape screens with both motion settings. Confirm orientation, Workshop positions, tap accuracy, pass-and-play privacy, and save/reload behavior.
4. **Before production** — Review the candidate diff, test evidence, intended host and known-good rollback revision with Celery. Record explicit approval for the exact candidate before a release-triggering merge, push or manual dispatch. After any authorized release, record the run URL and smoke-test outcome. A rollback is also a production action.

## Repeat the audit

Run from the repository root on the planning branch or a candidate that includes its audit script.

```sh
for f in dist/*.mjs studio/audit.mjs; do node --check "$f" || exit 1; done
node --test tests/*.test.mjs
node studio/audit.mjs --details
```

The script prints omitted IDs, per-duel seeds, starting side, winner and turn counts. It fails on illegal decks, a rejected rival action or a 1,200-step limit. It never writes game state to disk.

For touch checks serve `dist/` locally with `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`. Use a clean browser profile and the viewport matrix above. For the same opening, set `Math.random = () => 0.999999` in that test page only before starting. Choose Cinerosa Rush, solo, first turn yours, keep the hand and gain one mana. Deploy Cinder Runner and tap its info button. Compare `.field-stats` offset and scroll widths and check the actual tap target of `.field-entry .card-info-button`. Repeat with full boards before closing MOB-01.
