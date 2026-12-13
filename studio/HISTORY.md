# Implementation history

[Development plan](README.md) · [Issue tracker](ISSUES.md)

## 13 December 2026 · Studio intake

| Revision or branch | Observed change | Verification and release record |
|---|---|---|
| [68faaca](https://github.com/celerycore/the-commission-race/commit/68faaca) | v1.1.5 introduced Mandatory Break, Restless Sleep immunity and card-specific art odds. | [Pages run failed](https://github.com/celerycore/the-commission-race/actions/runs/49036304531). |
| [2cb7064](https://github.com/celerycore/the-commission-race/commit/2cb7064) | Corrected the Restless fixture and added its test file to Pages path filters. This is the audited game revision. | [Pages run succeeded](https://github.com/celerycore/the-commission-race/actions/runs/49036375773). Prior release approval is outside the evidence collected. |
| `audit/studio` · initial audit | Eight department reviews, studio instructions, plan, tracker and read-only Node audit. No edits to the game, existing tests or workflows. | 8 game modules passed syntax checks, 46/46 tests passed, 1,000 random decks validated, 72/72 preset simulations finished. [Browser results and limits](README.md#baseline). No integration or production deployment requested or performed. |

## Decision log

Celery approved the following on 13 December 2026. [Candidate edf6e46](https://github.com/celerycore/the-commission-race/commit/edf6e46) on `fix/celery-rulings` includes the clock and UI work from `747c9c3` and both engine rulings. Base `2cb7064`. No main merge or production authorization.

- **RUL-01** — Void Screen can target pending rival Tactics or Interrupts. Regular Items cannot be targeted. Random Unit removal remains available independently.
- **RUL-02** — On Hit Workshop requires damage. Flanking Courier draws only if another attack actually has a blocker after Clash Interrupt and status checks. Removal, Stunned and failed Confuse blocks do not count.
- **CLK-01** — A running decision clock continues through view changes. Only a new decision starts a new countdown.

Rules and Programming verified module syntax, 49/49 Node tests, 1,000 legal random decks and 72 completed seeded duels. `python tests/clock.py` passed repeated navigation and off-screen expiry in touch-emulated Chromium at 375 × 667 (20 seconds) and 844 × 390 (40 seconds). Physical device testing remains outstanding.

## Future entries

Append the date, issue ID, owner, base and candidate commits, scope, decisions and Celery’s approval reference where needed. Include commands, results, browser matrix and remaining risks. On integration record the merge commit. For an authorized deployment record separate release approval, target, known-good rollback revision, Actions link, smoke results and final outcome. Do not record a planned change as shipped.

## 13 December 2026 · Mobile and release candidate

[6850593](https://github.com/celerycore/the-commission-race/commit/6850593) builds on the three rulings in edf6e46. Celery confirmed SAV-01 and requested mobile fitting and release validation. No deployment approval was given.

- **SAV-01** — Programming removed the retired-ID exception. Missing IDs invalidate the whole deck on load. The next save omits invalid decks from storage. A valid control deck survived.
- **MOB-01** — UI fitted the slots, stats, resources and controls to short windows. QA measured zero excess width or height at the viewport and board level across the six baseline sizes, using duplicated Cinder Runner cards to fill slots for measurement. Card details opened by touch. Long names can truncate. A one-pixel internal height difference on a card at 390 × 844 did not obscure its stats. Physical devices remain untested.
- **REL-01** — Deployment separated validation from publishing. A push or PR only validates. After integration, a fresh manual dispatch by celerycore on main with its full commit SHA and passing checks is required to publish. Main still uses the original workflow until integration.

Local checks passed for all eight game modules, 49 Node tests, 1,000 generated decks, 72 seeded duels and both Playwright scripts. With Playwright and Chromium installed, run `python tests/clock.py` and `python tests/mobile.py` from the candidate. [GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49058575229) passed. The deployment job was skipped.
