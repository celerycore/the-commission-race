# Studio issue tracker

[Development plan](README.md) · [Implementation history](HISTORY.md)

Baseline [2cb7064](https://github.com/celerycore/the-commission-race/tree/2cb7064d08c6e21136a4fe21298626df53b3b919) · 13 December 2026 · 12 initial items, plus LOR-02 below. This file is the shared tracker. IDs stay stable as status changes. P1 concerns player data, mobile access or release readiness. P2 covers targeted correctness and testing. P3 covers research and documentation. Priorities are recommendations for Celery.

## Celery’s decisions · 13 December 2026

| ID · priority · status | Owner | Original observation and ruling | Required evidence to close |
|---|---|---|---|
| RUL-01 · P2 · Tested on candidate | Rules | Deploy Sasha Navarro and attach Breakwater. The baseline allowed Void Screen to cancel this ordinary Item and Breakwater goes to discard. The card and glossary say pending Tactic or Interrupt. **Ordinary Items are ineligible for cancellation.** See `dist/cards.mjs:115–118,362–363`, `dist/glossary.mjs:13`, `dist/game.mjs:630–633`. | Record the ruling. Verify ordinary Item, Interrupt Item and Tactic targets in engine, UI and rival selection. Reconcile wording only as approved. |
| RUL-02 · P2 · Tested on candidate | Rules | Flanking Courier hits the Workshop while Cinder Runner has an assigned Sentry blocker. It draws one with a successful block and zero if Sentry is Stunned. Failed attempts are removed before the trigger. **Only an actual block on another lane after Clash Interrupt counts. Removed or failed blocks do not count.** See `dist/cards.mjs:62–64`, `dist/game.mjs:1430–1432,1461–1462`, `tests/prototypes.test.mjs:259–275`. | Log the ruling and cover normal, absent, Stunned and failed Confuse blocks plus Ward preventing damage. |
| CLK-01 · P2 · Tested on candidate | Programming + Rules | Choose a 20-second clock, then Duel menu → Card Gallery → Duel. At 375 × 667 the display went from 18s to 20s. **The decision clock continues across views without resetting.** See `dist/ui.mjs:1184–1186,1517–1519`. | Log the policy and verify Gallery, Deck Lab, repeated navigation and expiry for both timed options. |

## Celery’s Interrupt timing decision · 15 December 2026

| ID · priority · status | Owner | Ruling | Test evidence |
|---|---|---|---|
| RUL-03 · P2 · Live 31369fc | Rules + Programming + QA | An opening pass at End Deploy, Pre-Block or End Turn advances play immediately. The non-active player leads at those windows. At Clash, the attacker may pass the lead to the defender. A Tactic, Item or card with Interrupt played during either Deployment phase opens a response window before it resolves. | [PR #5](https://github.com/celerycore/the-commission-race/pull/5) covers passing, auto-passing, legal counters, simultaneous damage, saved duels and the mobile Unit Response. All 238 Node tests and 24 Chromium scripts passed locally and in GitHub validation. All three public hosts match the approved release. |

## Ready for investigation or validation

| ID · priority · status | Owner | Evidence | Next step and acceptance criteria |
|---|---|---|---|
| SAV-01 · P1 · Verified on candidate | Programming + QA | Celery confirmed that any unknown card ID invalidates the entire list, including the retired riona-brawler ID. | Hidden on load and excluded on the next save. The browser regression verifies both unknown cases and keeps a valid deck. |
| MOB-01 · P1 · Live b7880e5 | UI + QA | Fixed portrait tracks and 5:7 slot frames in [72610aa](https://github.com/celerycore/the-commission-race/commit/72610aa). | Seven Chromium viewports passed. Confirm on physical phones with browser chrome and extended play. |
| REL-01 · P1 · Tested on candidate | Deployment + QA | All pushes and pull requests validate game modules, Node tests and browser scripts on the candidate workflow. | Approval for deployment is separate. After integration, Celery must manually dispatch on main with its full SHA. Do not rely on this gate until the workflow is on main. |
| MOT-01 · P2 · Reproduced | UI + QA | Under reduced motion at 375 × 667, hit/clash and Fireball CSS still allow `battle-burst`, `battle-fire-glow` and `battle-fireball`. Specific selectors override the later rule. `dist/styles.css:1607–1614,1638–1653,1733–1740`. | Check computed animations including pseudo-elements. Preserve static feedback, readable effects and normal motion when requested. |
| AI-01 · P2 · Reproduced | Opponent AI + QA | Empty boards, Water attuned, two mana, only Tidal Mend in hand. Rival casts at 17/20 and passes at 21/24. Scoring uses 20 while healing uses maximum HP. `dist/rival.mjs:68–70`, `dist/game.mjs:152,902`. | Compare utility at 20–24 maximum HP, including full health. Review the scoring change with Celery, preserve legal targets and repeat seeded duels. |
| QA-01 · P2 · Open | QA + Rules | No direct tests for `facilityOptions` or `useFacility`. Six active facilities and one automatic barrier are defined in `dist/game.mjs:101–141`. | Verify eligibility, timing, targets, resource caps, once-per-match limits, automatic barrier and invalid configurations. Escalate unspecified behavior. |
| LOR-01 · P2 · Tested on candidate | Lore + Programming | Celery confirmed ★ identifies a Named character, including across variants and future non-Unit cards. | Explicit identities replace title parsing. Test a future variant against its character and separate card ID before adding it. See [history](HISTORY.md). |
| BAL-01 · P3 · Baseline captured | Balance + AI | Presets omit 28 collectibles, including Mandatory Break, Petrification and Velmira. See [audit script](audit.mjs) and `dist/cards.mjs:390–450`. | Extend the sample with reproducible legal decks covering the omissions, multiple seeds, mirrored starts and fixed Workshop configurations. Report draws, stalls, turns and uncertainty. No rate changes without approval. |
| REL-02 · P3 · Open | Deployment + UI | `dist/index.html:14` loads `styles.css` containing copies of `battlefield.css` and `battle-effects.css`. Editing only the standalone copies has no effect. Line 35 points to a separate fallback host. | Check bundled stylesheet parity and version tags in release validation. Confirm the intended fallback destination with Celery before changing links. |

## Maintenance

The owner supplies reproduction steps, dependency changes, test results and the candidate revision. The orchestrator updates status and links the history entry. Move an item to **Verified** only after QA checks its acceptance criteria. Track integration and deployment separately. A decision clears only the question it addresses.

## Unit identity follow-up

**LOR-02 · Lore · Awaiting further canon** — [32 of 55 Units](UNIT-ROSTER.md) have confirmed icons in candidate c3e5ce3. Leave the other 23 blank per Celery. Only add assignments supported by canon. Check badge order in the Gallery and details view.

**UI-01 · Drag to deploy · Live b7880e5** — Touch and mouse deployment and Workshop targeting passed in Chromium. Verify diagonal gestures and horizontal hand scrolling on a physical phone.

## UNIT-158 · Live · be1307b

Eclipse Knight is a Human Dark Knight, 2 mana, 2/2, requiring Dark attunement. Quickstrike applies on attack and defense. Light Immunity excludes allied effects too. Blind immunity works independently. Celery approved implementation and release.

## UI-158 · Live · f41b150

Seven restricted cards display mandatory attunement. All 158 card dialogs link to expandable glossary definitions. No gameplay rules changed.

## ITEM-159 · Live · 9476b28

Midnight Elixir requires Dark attunement and a legal Unit target. The damage mode heals even after target loss, prevention or newly acquired Dark Immunity. Cancellation stops both effects. Other choices grant temporary Quickstrike or Exhaust.
