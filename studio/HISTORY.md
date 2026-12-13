# Implementation history

[Development plan](README.md) · [Issue tracker](ISSUES.md)

## 13 December 2026 · Studio intake

| Revision or branch | Observed change | Verification and release record |
|---|---|---|
| [68faaca](https://github.com/celerycore/the-commission-race/commit/68faaca) | v1.1.5 introduced Mandatory Break, Restless Sleep immunity and card-specific art odds. | [Pages run failed](https://github.com/celerycore/the-commission-race/actions/runs/49036304531). |
| [2cb7064](https://github.com/celerycore/the-commission-race/commit/2cb7064) | Corrected the Restless fixture and added its test file to Pages path filters. This is the audited game revision. | [Pages run succeeded](https://github.com/celerycore/the-commission-race/actions/runs/49036375773). Prior release approval is outside the evidence collected. |
| `audit/studio` · initial audit | Eight department reviews, studio instructions, plan, tracker and read-only Node audit. No edits to the game, existing tests or workflows. | 8 game modules passed syntax checks, 46/46 tests passed, 1,000 random decks validated, 72/72 preset simulations finished. [Browser results and limits](README.md#baseline). No integration or production deployment requested or performed. |

## Decision log

RUL-01, RUL-02 and CLK-01 are pending. No new mechanics, character canon, balance values or release have been approved in this intake. Preserve current behavior while questions are open.

## Future entries

Append the date, issue ID, owner, base and candidate commits, scope, decisions and Celery’s approval reference where needed. Include commands, results, browser matrix and remaining risks. On integration record the merge commit. For an authorized deployment record separate release approval, target, known-good rollback revision, Actions link, smoke results and final outcome. Do not record a planned change as shipped.
