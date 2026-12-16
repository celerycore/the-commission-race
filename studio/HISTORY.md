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

## 13 December 2026 · LOR-01

Celery confirmed that ★ marks the identity of a Named character. Variants may share an identity across card types. [Candidate e16463f](https://github.com/celerycore/the-commission-race/commit/e16463f) builds on 6850593. No new characters or playable variants were added. Existing card IDs, copy limits and Unit requirements remain in effect.

The [card definitions](https://github.com/celerycore/the-commission-race/blob/e16463f/dist/cards.mjs) assign explicit character IDs. The star hint uses short labels based on existing names. Sister Celestine and Number Five retain their complete identifying phrases. References in another card’s title or art do not confer a star.

| Character | Current card ID | Character ID |
|---|---|---|
| Aelune | `aelune` | `aelune` |
| Sasha | `sasha-navarro` | `sasha` |
| Elu | `elu-guild-assistant` | `elu` |
| Velmira | `velmira-vaelthorne` | `velmira` |
| Shiori | `shiori-pictomancer` | `shiori` |
| Riki | `riki` | `riki` |
| Edelweiss | `edelweiss` | `edelweiss` |
| Number Five | `number-five` | `number-five` |
| Riona | `riona` | `riona` |
| Sister Celestine | `celestine` | `celestine` |
| Gart | `gart` | `gart` |
| Evelyne | `evelyne` | `evelyne` |

Local verification passed for 51 Node tests, three Playwright scripts, 72 seeded duels and 1,000 generated decks. The star test checks Gart in Gallery and a modal, including touch, keyboard dismissal and hover. Physical devices remain unverified. No production approval or deployment.

[GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49058951487) passed.

## 13 December 2026 · Unit icons

[Candidate 0c0ae3d](https://github.com/celerycore/the-commission-race/commit/0c0ae3d) builds on e16463f. Celery specified Human then Homunculus for Gart, Elf then Construct for each Barrier Elf and Elu, Demon for Velmira, and Human for Edelweiss, Riona, Sister Celestine, Evelyne, Shiori, Riki and Sasha. Existing explicit subtypes identify another 18 entries. See the [full roster](UNIT-ROSTER.md).

Eight scalable badges follow Celery’s reference. Icons are for display and search. Subtypes, effects, affinities and Named identities are unchanged. Local validation passed 52 Node tests, 72 seeded games, 1,000 random decks and the three browser scripts. Mobile Chromium verified Gart’s labeled icon pair. No production deployment.

[GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49061853422) passed. Deployment was skipped.

## 13 December 2026 · Theocracy Initiate

Celery specified the following for Gallery #089, implemented in [candidate c3e5ce3](https://github.com/celerycore/the-commission-race/commit/c3e5ce3). Sister Celestine’s Recycle token is a Human Light Token Unit – Cleric with 2 ATK and 1 HP. On Deploy restores 1 HP to its controller’s Workshop. The existing catalog ID is unchanged. Searching for Sister Celestine includes the token and her details link to it directly. Local tests passed for both deployment phases, a full board and mobile Gallery navigation. No deployment.

[GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49063030015) passed.

## 13 December 2026 · Production release

Celery approved publishing all completed changes. Main advanced from rollback reference 2cb7064 to c3e5ce3. [Validation](https://github.com/celerycore/the-commission-race/actions/runs/49063268399) and [Pages release](https://github.com/celerycore/the-commission-race/actions/runs/49063267368) succeeded. The live card, rules, glossary, UI and stylesheet responses matched the release byte for byte over verified HTTPS. Mobile Chromium confirmed the Gallery, icons, star and Celestine’s 2/1 Initiate link with certificate checking disabled for the isolated browser after a local trust error. This supersedes earlier candidate statuses. Unassigned Unit identities remain blank.

## Mobile portrait layout · MOB-01

Celery requested portrait slots and stable panels. [Candidate 7434a08](https://github.com/celerycore/the-commission-race/commit/7434a08) is based on 2b14458. Both sides retain two columns and three rows, with 5:7 frames. Phone portrait mode uses stable viewport heights and fixed panel tracks so prompts and card selection cannot move the board. [360 × 679 test capture](portrait-360.png).

57 Node tests passed locally. Chromium checked opening, Attunement and Deployment panel geometry, card proportions, full-slot layout fixtures and details taps at 320 × 568, 360 × 679, 375 × 667, 390 × 844, 667 × 375, 844 × 390 and 1280 × 800. Physical devices remain untested. No deployment authorized for this revision.

[GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49085770305) passed.

## Mobile hand and preview placement

[72610aa](https://github.com/celerycore/the-commission-race/commit/72610aa) extends the portrait candidate. Celery requested the hand directly below the battlefield and the preview immediately below the hand. The action panel sits to the right of the preview. Shuffle was removed. Keep hand and Replace selected retain the opening mulligan. [Updated 360 × 679 capture](hand-preview.png). Local checks passed at seven viewport sizes with no measured overflow. No deployment.

[GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49086517779) passed.

## Drag to deploy

[Candidate b7880e5](https://github.com/celerycore/the-commission-race/commit/b7880e5) includes the fixed portrait layout and revised hand placement. Drag a playable Unit upward onto the highlighted friendly field or drop a targeted card directly on an eligible target. A play needing extra choices uses the existing selection dialog. Drops outside valid zones cancel. Tapping cards remains available. No game rules or costs changed.

[Mobile drag preview](drag.png). Local checks passed for 57 Node tests and touch and mouse drags in Chromium. Cinder Runner deployed on the friendly side only, and Wind Arrow dealt one damage to the opposing Workshop. Physical-device testing is outstanding. No release authorized.

[GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49087344880) passed.

## Production release · b7880e5

Celery approved updating main and publishing the mobile layout and drag controls. Main advanced from 2b14458 to b7880e5. [Release validation and deployment](https://github.com/celerycore/the-commission-race/actions/runs/49087826132) passed. Live CSS and UI JavaScript matched the release over verified HTTPS. Isolated Chromium with browser certificate checks disabled passed touch and mouse tests for valid and rejected Unit and Workshop drops. Physical phones remain untested.

## 2026-12-14 — UI update

Celery authorized syncing main 092d68d to public ChatGPT Sites version 69 and Vercel dpl_A8yZkMPV67MXE8Zweoip6T3xyJzD. The Vercel deployment uses static output to skip an unavailable npm build. Published https://celery.moe/changelog.html#commission-race-ui-update via dpl_CgjBsv6vtop78n61gnHLwaRehGws.

184 tests passed. All 17 top-level files matched on each host over HTTPS. Mobile Chromium at 390 × 844 selected Alchemist Trio on both and found the changelog via search. Browser checks ignored local certificate errors. HTTPS file comparisons used normal certificate validation.

## 2026-12-15 — Clarified Interrupt timing

Celery approved RUL-03. The non-active player’s opening pass now advances play at Deployment Interrupt, Pre-Block Interrupt and Post-Attack Interrupt. Clash starts with the attacker and gives the defender a chance to lead if the attacker passes. A Tactic, Item or card with Interrupt played in either Deployment phase opens one response window, including when the original card is an Interrupt Unit. If the opponent responds, the active player may counter once. The queue resolves newest first. [Implementation in PR #5](https://github.com/celerycore/the-commission-race/pull/5).

The candidate updated Duel Rules and the Glossary and reconciled older Grand Commission saves with an empty window after a pass. All 238 Node tests and 24 Chromium scripts passed locally. The mobile browser check canceled Sister Celestine before her On Deploy effect resolved. The studio audit completed all 110 seeded duels and validated 1,000 random decks. Production publication requires separate approval.

[GitHub validation](https://github.com/celerycore/the-commission-race/actions/runs/49480491093) passed. The validated tree is identical to the files merged into `main` at [31369fc](https://github.com/celerycore/the-commission-race/commit/31369fc346c415a5c5fddd84e1d2efd854580744).

## 2026-12-15 — Interrupt ruling release

Celery approved production deployment of [31369fc](https://github.com/celerycore/the-commission-race/commit/31369fc346c415a5c5fddd84e1d2efd854580744). GitHub Pages passed validation and publication in [run 49486242490](https://github.com/celerycore/the-commission-race/actions/runs/49486242490). ChatGPT Sites published version 70 as `appgdep_6b20eb1750688191972d11a182a5472d`. Vercel assigned the production alias to `dpl_nbxE73q4Gra6Si9TKrwWLJw28QuF`.

The root page and all 131 static files matched the approved Git tree byte for byte over certificate-verified HTTPS on GitHub Pages, ChatGPT Sites and Vercel. The preceding releases were GitHub Pages `4a7d24c`, ChatGPT Sites version 69 and Vercel `dpl_A8yZkMPV67MXE8Zweoip6T3xyJzD`.

## Eclipse Knight · v1.5.25 · be1307b

[Main release](https://github.com/celerycore/the-commission-race/actions/runs/49663042443) passed 252 Node tests and 24 Chromium scripts. Gallery checked at 360 and 1280 pixels. The 1024 × 1536 WebP adapts the supplied portrait because the original file was unavailable. Combat preview and resolution account for early casualties, simultaneous Quickstrike and surviving blockers. GitHub Pages, ChatGPT version 71 and Vercel dpl_519fZqkU9qSW4eQAymUWFVmXRSAB each matched the homepage and all 134 dist files over HTTPS.

## Card requirements · v1.5.26 · f41b150

[Release checks](https://github.com/celerycore/the-commission-race/actions/runs/49670566594) passed 261 Node tests and 24 browser scripts, including all card dialogs at 360px. GitHub Pages, ChatGPT version 72 and Vercel dpl_Gsi37XM23PDQ2UE9jUqq3xdWZEtE each matched the homepage and 134 dist files.

## Midnight Elixir · v1.5.27 · 9476b28

[Release checks](https://github.com/celerycore/the-commission-race/actions/runs/49692437988) passed 270 Node tests and 25 browser scripts. All three choices tested on mobile and desktop. GitHub Pages, ChatGPT version 73 and Vercel dpl_D33i9zPPESTjX51jgt9PNqLSRXcq each matched the homepage and 135 dist files.
