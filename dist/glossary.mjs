import { DECK_SIZE, ELEMENTS, FIELD_LIMIT, MANA_BOOST, MAX_COPIES, MAX_MANA, MAX_MANA_BOOSTS, START_HP } from "./cards.mjs?v=alpha1";

const affinities = new Intl.ListFormat("en", { type: "conjunction" }).format(ELEMENTS);

const mechanics = [
  ["Untargetable","Neither player can target this Unit with card effects. Random effects, field effects and combat still apply."],
  ["Unanswerable","No player can respond to this deployment. Resolve the queue immediately, newest first."],
  ["Pierce","When combat damage defeats the blocker, excess damage after prevention hits the rival Workshop."], ["Continuous","Applies while attached. The newest continuous effect wins on its layer. Earlier ones resume when it leaves."],
  ["Persistent","⚓ This Unit can block attackers with Haste. All other blocking restrictions still apply."],
  ["Haste","⏩ Removes New. Only Units with Haste or Persistent can block this Unit. Existing blocks remain."],["Slow","🐌 Blocks only Slow attackers. Deals damage late. Quickstrike restores normal timing."],["Stasis","⏸️ Cannot attack, block or activate abilities except to remove Stasis. Replaces Haste or Slow."],["Mocking","🃏 Must block if able. Ignores 🚫 Cannot Block."],["Transformed","🪵 Reverts on leaving the field or at expiry."],["Glitchy","After each of its controller’s pre-combat Deployments, this Unit rolls once before Interrupts. Either player can be affected. Common results boost ATK, draw, reveal or recycle cards. Higher tiers can force Drops, recover cards, reset Apotheosis or Delete random cards or Units on one or both sides. Later turns, fuller hands and fields, lower Life and smaller Decks raise severity. Check the battle log for the exact result."],
  ["Remove a status", "Clear one eligible status from the Unit. Protected statuses stay in place. If no status qualifies, the other effects still resolve."],
  ["Recover from discard", "Move the indicated card from discard to hand. For the most recent card, take the last matching card added to discard."],
  ["Look at cards", "Inspect the indicated cards privately. Take only what the effect allows and follow its instructions for the remaining cards. Looking does not trigger Fatigue."],
  ["Face down", "These cards use no Unit slots. You can inspect and deploy them for free this turn. Deployment restrictions still apply. Remove any left face down at turn end."],
  ["Attach", "The card stays with the chosen Unit. Its ongoing bonuses end when it detaches."],
  ["Choose one", "Select one of the listed effects when playing the card. Only that choice resolves."],
  ["Random", "The game selects from the eligible cards or targets. You do not choose the result."],
  ["Independent healing", "Midnight Elixir needs a legal Unit target when played. Its first mode still heals your Workshop if damage is prevented or the target becomes invalid. Canceling the Item stops the heal."],
  ["Required Attunement", "You must be attuned to the listed element before deploying this card. Paying extra mana cannot bypass this requirement."],
  ["Defeat", "A Unit is Defeated when it reaches zero HP, is Sacrificed or is Defeated by an effect. Units on either field count, including tokens. Remove, Delete and returning to hand do not count."],
  ["Damage", "Damage lowers HP after prevention and Ward. A Unit with zero HP is Defeated."],
  ["ATK bonus", "Add the listed amount to the Unit’s ATK for the stated duration. Blind fixes ATK at zero."],
  ["Can’t be Blinded", "Blind cannot be applied to this Unit, regardless of the source’s element."],
  ["Quickstrike", "In blocked lanes, Quickstrike Units deal damage first, simultaneously. Surviving Units without Quickstrike then strike. Each Unit strikes once. No extra Interrupt window opens."],
  ["Light Immunity", "This Unit ignores damage and effects from Light sources, including allied effects. Light cards cannot target it. It may still block and be blocked."],
  ["Elementless", "An Elementless card costs its printed mana without any attunement. Elementless is not an affinity."],
  ["Fragile", "🍷 When this Unit becomes the target of a card or effect, sacrifice it. Frozen and Petrified Units cannot be sacrificed. Combat and untargeted effects do not trigger Fragile."],
  ["Anti-Air", "This Unit can block Aerial Units, provided it is otherwise eligible to block."],
  ["Aerial", "An attacking Aerial Unit can be blocked only by an eligible Unit with Aerial or Anti-Air."],
  ["Affinity", `A card’s element. The affinities are ${affinities}, and a deck can mix them.`],
  ["ATK", "Attack power. This is how much damage a Unit deals when it attacks or blocks."],
  ["Attack", "Commit ready Units to combat on your turn. The Units you declare become Exhausted unless they have Restless."],
  ["Attune", "Choose an element for your Workshop during Attunement. Each missing optional element increases the card’s Mana cost by 1. A missing required element locks the card until you attune to it. Some effects let you attune to an additional element."],
  ["Auto", "An Auto effect triggers once on its controller’s turn, after Attune and before Deployment. If the turn skips Attune, it triggers before Deployment."],
  ["Block", "Assign a ready Unit to an attacking Unit. Each blocker covers one attacker. If the assigned blocker leaves play or its block fails, the lane opens."],
  ["Cancel", "Chihiro can cancel a pending Tactic, Item or Interrupt targeting a Unit or Workshop. Void Screen can cancel a pending rival Tactic or any pending rival card with Interrupt. An Item without Interrupt is ineligible. Discard the canceled card. Any costs already paid stay spent."],
  ["Can’t block", "The Unit cannot block for the rest of the turn. It can still attack if otherwise eligible."],
  ["Enchant", "An attached Tactic grants its stated effect while its bearer remains on the field. When the bearer leaves, the Tactic goes to its owner’s discard."],
  ["Clash Interrupt", "Once blocks are locked, the attacker may lead or pass to the defender. Either player may answer the other’s lead once, even after passing. Two passes close the empty window. Units entering now cannot block. After the queue resolves, check statuses and resolve Quickstrike before normal combat damage."],
  ["Combat Damage", "Unless Quickstrike applies, a blocked attacker and its blocker deal their ATK to each other simultaneously. An unblocked attacker hits the defending Workshop."],
  ["Combat Lane", "A numbered pairing between an attacker and its blocker. Matching lane labels show which Units will fight each other."],
  ["Copy Limit", `You can include up to ${MAX_COPIES} copies of the same card in a deck. Unique cards are limited to one copy.`],
  ["Deck", `The cards you bring to the duel become your draw pile. A standard deck contains exactly ${DECK_SIZE} cards. Grand Commission decks hold 21–33.`],
  ["Delete", "Take a card out of the current duel. It stays out of play for the rest of that duel."],
  ["Deploy", "Commit a card from your hand by paying its cost and choosing any required targets. During an Interrupt window, queue the Interrupt. Some effects can also deploy Units or tokens directly onto the field."],
  ["Deployment", "The pre-combat phase when you deploy Units, Tactics, and Items. Lock Deployment to open the Deployment Interrupt window."],
  ["Deployment Interrupt", "At End Deploy, the non-active player may queue an Interrupt. If they do, the active player may answer once. An opening pass goes straight to attacks."],
  ["Drop", "Move the indicated card to its owner’s discard pile. If you drop a card at random, the game chooses one from your hand. An empty hand loses nothing."],
  ["Discard", "The pile for dropped cards, resolved Tactics, canceled cards, removed or defeated Units, and attachments whose bearer left the field. Grave Recall can return a Unit from your discard to your hand."],
  ["Draw", "Move the top card of your deck into your hand. You draw one at the start of your turn. The starting player skips their first draw."],
  ["Exhausted", "Attacking exhausts a Unit unless it has Restless. An Exhausted Unit waits until its controller’s next turn to ready and take part in combat again."],
  ["Fatigue", "Drawing from an empty deck deals damage to your Workshop. The damage starts at 1 and increases by 1 with each failed draw."],
  ["Field", `The area where deployed Units stay. Each Workshop has room for up to ${FIELD_LIMIT} Units.`],
  ["Frozen", "A Frozen Unit cannot attack, block, or be sacrificed. It thaws at the beginning of the freezing player’s next turn. Reapplying Freeze resets the duration. Fire damage or Burn is prevented and thaws the Unit early unless thawing is locked. Freeze clears Confuse, Stunned, Blind, Burn and Soaked, and can coexist with Sleep or Petrify."],
  ["Heal", "Restore lost HP on a Unit or Workshop, up to its current maximum HP."],
  ["HP", "Hit points. Damage lowers HP and normally persists between turns. A Unit is defeated at zero HP."],
  ["Interrupt", "A supertype that lets you queue a Unit, Tactic, or Item in an Interrupt window as well as deploy it during either Deployment phase. Each player may queue one card per window and pays its mana when queuing it."],
  ["Interrupt Window", "At End Deploy, Pre-Block and End Turn, only the non-active player may lead. An opening pass advances play immediately. In Clash, the attacker goes first and may pass the lead to the defender. In each window, the other player may answer a lead once. Resolve the newest card first."],
  ["Item", "An equipment or consumable card. Equipment attaches to an allied Unit and goes to discard if that Unit leaves the field. A Potion applies its effect once and then goes to discard."],
  ["Item Response", "Playing any Item during either Deployment phase opens one window before it resolves. The opponent may queue one Interrupt. If they do, the active player may counter once. An Item needs Interrupt to be a legal target for Void Screen."],
  ["Mana", `Your base capacity increases by 1 each turn up to 8. Add up to four permanent bonuses for a total of at most ${MAX_MANA}; your mana refills to that capacity. Unspent mana is available during your rival’s turn.`],
  ["Usable Mana", "Spend this mana first. It never increases Workshop capacity. Unspent mana expires when its Deployment ends or its Interrupt window closes. A response window pauses Deployment mana until the original card resolves. Mana actions during an Interrupt let you keep priority for a regular Interrupt."],
  ["On Delete from hand", "Triggers when this card is Deleted directly from your hand. Deploying it, dropping it, or Deleting it from the field does not trigger this effect."],
  ["Mana Boost", `An Attune option that permanently raises your capacity by ${MANA_BOOST} and adds that much spendable mana immediately. Each player can use this option ${MAX_MANA_BOOSTS} times per duel, up to the ${MAX_MANA} Mana cap.`],
  ["Mulligan", "Once before the duel, choose any of your five opening cards to replace. Draw the replacements, then put the selected cards on the bottom of your deck."],
  ["New Unit", "A newly deployed Unit can block while ready. It normally waits until your next turn to attack. A Unit with Rush can attack sooner if deployed before combat."],
  ["On Deploy", "An effect that happens as soon as the Unit enters the field."],
  ["On Hit", "An effect that triggers when this Unit deals at least 1 combat damage to a Unit or Workshop after Ward, including while blocking."],
  ["On Hit Workshop", "An On Hit effect that triggers only when the Unit deals damage to the opposing Workshop with an attack."],
  ["Pass", "An opening pass at End Deploy, Pre-Block or End Turn immediately advances play. In Clash, the attacker’s opening pass gives the defender priority. Passing with a card pending resolves the queue, newest first. The game passes automatically if you have no legal Interrupt or mana action."],
  ["Post-Attack Deployment", "The second Deployment phase, only if you declared an attacker. Skipping goes directly to the final Interrupt. Use your remaining mana to deploy Units, Tactics, and Items."],
  ["Post-Attack Interrupt", "At End Turn, the non-active player may queue an Interrupt. If they do, the active player may answer once. An opening pass ends the turn immediately."],
  ["Pre-Block Interrupt", "After attackers are declared, the defender may queue an Interrupt or pass straight to blocker assignment. If the defender queues an Interrupt, the attacker may answer once. A ready Unit entering now can block. If no attackers remain, go straight to Post-Attack Deployment."],
  ["Potion", "An Item that applies its listed effect and then goes to discard. A Potion with Interrupt can also be queued in an Interrupt window."],
  ["Priority", "The player with priority may act or pass. On your turn, your opponent goes first at End Deploy, Pre-Block, End Turn and in response windows. You go first in Clash. Only in Clash can an opening pass let the other player lead. Mana actions keep priority."],
  ["Queue", "Commit an Interrupt and pay its mana. The lead Interrupt waits for the rival’s answer or pass."],
  ["Ready", "Your Units ready at the start of your turn. Ready Units can block and can attack once eligible."],
  ["Recycle", "During either of your Deployment phases, pay the listed Recycle cost. Drop that card to Draw a card. The cost is the same regardless of attunement. Recycle resolves immediately."],
  ["Remove", "Move a Unit from the field to its owner’s discard. Its attached Items also go to discard. A removed token leaves play."],
  ["Resolve", "Carry out each legal card’s effect, newest first. In a response window, resolve the counter, then the response, then the original card if still legal. Resume the same Deployment phase. Units enter the field, attachments stay on their bearers, and one-time Tactics and Potions go to discard after taking effect."],
  ["Regenerate", "At the end of each turn, heal all damage on this Unit if it is still on the field. A Unit that leaves the field before then cannot regenerate."],
  ["Restless", "Restless is an Effect, not an elemental Status. A Unit with Restless can’t become Exhausted or be affected by Sleep. It stays ready when it attacks and can block on your rival’s turn if eligible."],
  ["Return to Hand", "Move a Unit off the field and into its owner’s hand. Redeploying it restores its printed HP. A returned Token leaves play."],
  ["Rush", "A ready Unit with Rush can attack on the turn it deploys if it enters before attackers are declared."],
  ["Sacrifice", "Defeat one of your own Units to carry out an effect. Its When Defeated effects still trigger."],
  ["Named card", "The ★ identifies the character a card represents. Tap or hover over the star to see the name. Different versions of a character share that identity."],
  ["Star Unit", "A Unit marked with a ★ beside its name. A Light Star Unit has both the ★ and the Light affinity."],
  ["Blind", "The Unit’s ATK is fixed at 0 through the end of the turn. It can attack, block or be sacrificed, but its attacks cannot trigger On Hit."],
  ["Burn", "The Unit takes 1 non-combat Fire damage at the end of its controller’s turn, then rolls to recover if it survives. The recovery odds are the same as for Sleep. Non-combat Water damage is prevented and extinguishes Burn. Applying Soaked also extinguishes Burn. Applying Burn to a Frozen Unit consumes the Burn and triggers On Thaw. If thawing is locked, the Unit stays Frozen and no On Thaw effect triggers. Burn cannot stack or refresh."],
  ["Confuse", "After Clash Interrupts, a confused Unit rolls a D6 for its attack or block. A 4–6 succeeds. A 1–3 uses up the attempt. Confuse expires at the end of the Unit controller’s next turn and cannot refresh."],
  ["Petrify", "A Petrified Unit still occupies its slot. It cannot attack, block or be sacrificed. Prevent all Lightning damage and reduce each other hit by 1 before Ward. Petrify does not expire. Applying Soaked cures it, and Shatter can Delete it."],
  ["Sleep", "Restless Units are immune to Sleep. A Sleeping Unit cannot attack or block and can be sacrificed. At the end of its controller’s turns, the D6 results needed to wake are 6, 5–6, 4–6 and 3–6. It wakes automatically on the fifth turn. Reapplying Sleep restarts recovery. Lightning damage is prevented and wakes the Unit. Soaked also wakes it."],
  ["Soaked", "Each application adds one counter. At turn end, remove one if the Unit attacked or blocked. Soaked cannot affect Frozen Units. Soaked prevents Burn, Sleep and Petrify. On a Burning or Petrified Unit it removes that status without adding a counter."],
  ["Stunned", "The next attack or block attempt fails and clears Stunned. If unused, Stunned expires at the end of the Unit controller’s next turn. Reapplying it refreshes the duration. A Stunned Unit can be sacrificed."],
  ["Status immunity", "Ribbon prevents new applications of Blind, Burn, Confuse, Frozen, Petrify, Sleep, Soaked and Stunned. Existing statuses continue normally. Exhaustion, damage and other card effects still apply."],
  ["Subtype", "A descriptor such as Slime on a Unit, Potion on an Item, or Evocation on a Tactic. It appears beside the card type."],
  ["Supertype", "An additional classification shown before the card type, such as Token, Interrupt, or Unique."],
  ["Tactic", "A one-time effect card that goes to discard after resolving. Deploy it during either Deployment phase. If it has Interrupt, you can also queue it in an Interrupt window."],
  ["Tactic Response", "Playing any Tactic during either Deployment phase opens one window before it resolves. The opponent may queue one Interrupt. If they do, the active player may counter once. An opening pass lets the Tactic resolve immediately."],
  ["Target", "What a card’s effect is aimed at. A pending card that loses its target before it resolves goes to discard."],
  ["Token", "A supertype for Units created by a card effect. A Token occupies a field slot and disappears when it leaves the field. Tokens can’t be added to decks."],
  ["Unblockable", "A Unit that cannot be assigned a blocker while this effect lasts. If an effect makes it unblockable after blocks are locked, its assigned block is canceled."],
  ["Unblocked", "An attacker with an open combat lane. Its combat damage goes directly to the defending Workshop."],
  ["Unique", "A supertype that limits this card to one copy per deck."],
  ["Unit", "A card that stays on the field after Deployment. Its ATK and HP govern how it fights and how much damage it can take."],
  ["Unit Response", "Unless it is Unanswerable, playing a Unit with Interrupt during either Deployment phase opens one window before it enters the field. The opponent may queue one Interrupt. If they do, the active player may counter once. Queuing the Unit in an existing window opens no extra window."],
  ["Unpreventable damage", "This damage bypasses Ward, Petrify, Emergency Barrier and Workshop protection without using them up. You can still cancel a pending Tactic before it resolves."],
  ["Ward", "A temporary shield for a Unit or Workshop. Ward 2 absorbs up to 2 incoming damage in total. Any leftover Ward expires at turn end. Unpreventable damage bypasses Ward."],
  ["On Thaw", "An effect that triggers when this Unit stops being Frozen. Choose any required target when prompted."],
  ["On Leave", "Triggers when the Unit leaves the field for any reason, including defeat, sacrifice, Remove, Delete, or returning to hand."],
  ["When Defeated", "An effect that triggers when a Unit is defeated by damage or an effect such as sacrifice."],
  ["Workshop", `Your side starts with 20–24 HP according to its Workshop configuration. Reduce the rival Workshop to zero to win. Simultaneous Workshop defeats are a draw.`],
];


const definitions = new Map(mechanics);
const links = [
  ["Look at cards", /look at the top/i], ["Status immunity", /cannot gain new statuses/i],
  ["Choose one", /choose one/i], ["Random", /\brandom\b/i],
  ["HP", /\+\d+ HP/i], ["Deck", /\bdeck\b/i],
  ["Quickstrike", /\bquickstrike\b/i], ["Light Immunity", /light immunity/i],
  ["Can’t be Blinded", /can[’']t be blinded/i], ["On Deploy", /on deploy/i],
  ["On Hit Workshop", /on hit workshop/i], ["On Hit", /on hit\b(?! workshop)/i],
  ["On Leave", /on leave/i], ["On Thaw", /on thaw/i], ["When Defeated", /when defeated/i],
  ["On Delete from hand", /on delete from hand/i], ["Stunned", /\bstun(?:ned)?\b/i],
  ["Frozen", /\b(?:freeze|frozen|freezes)\b/i], ["Soaked", /\bsoak(?:ed)?\b/i],
  ["Petrify", /\bpetrif(?:y|ied)\b/i], ["Blind", /\bblind(?:ed)?\b/i],
  ["Confuse", /\bconfuse(?:d)?\b/i], ["Burn", /\bburn(?:ed)?\b/i],
  ["Sleep", /\b(?:sleep|asleep)\b/i], ["Exhausted", /\bexhaust(?:ed)?\b/i],
  ["Unblockable", /can[’']t be blocked|unblockable/i], ["Can’t block", /can[’']t block/i],
  ["Status immunity", /immunity to all statuses/i], ["Unpreventable damage", /unpreventable damage/i],
  ["Cancel", /cancel a pending/i], ["Remove", /remove (?:the target|a random rival unit)/i],
  ["Remove a status", /remove 1 random status/i],
  ["Recover from discard", /return .*discard to your hand/i],
  ["Return to Hand", /return .*owners?.*\bhands?\b/i], ["Attune", /\battun(?:e|ed|ement)\b/i],
  ["Defeat", /\bdefeat(?:ed)?\b/i], ["Drop", /\bdrops?\b/i], ["Token", /\btokens?\b/i],
  ["Draw", /\bdraws?\b/i], ["Heal", /\bheals?\b/i], ["ATK bonus", /\+\d+ ATK/i],
  ...["Fragile","Anti-Air","Aerial","Rush","Persistent","Restless","Regenerate","Enchant","Auto",
    "Ward","Star Unit","Delete","Unique","Sacrifice","Recycle",
    "Usable Mana","Potion","Damage","Discard","Target","Workshop"].map(term =>
      [term, new RegExp("\\b" + term + "\\b", "i")]),
];

export function relatedMechanics(card) {
  const terms = new Set();
  if (card.requiresAttunement) terms.add("Required Attunement");
  if (card.untargetable) terms.add("Untargetable");
  if (card.unanswerable) terms.add("Unanswerable");
  if (card.pierce || card.grantsPierce) terms.add("Pierce");
  if (card.continuousTime) terms.add("Continuous");
  if (card.modes?.some(mode => mode.effect.independentHeal)) {
    terms.add("Independent healing");
    terms.add("Restless");
  }
  if (card.requiresDefeat) terms.add("Defeat");
  const effect = card.effect ?? card.enter;
  if (effect?.kind === "damage") terms.add("Damage");
  if (effect?.kind === "tokens" || card.onRecycle?.kind === "tokens") terms.add("Token");
  if (effect?.target && effect.target !== "none") terms.add("Target");
  if (effect?.kind === "attach") terms.add("Attach");
  if (effect?.kind === "gambit") terms.add("Face down");
  if (card.element === "Elementless") terms.add("Elementless");
  if (card.interrupt) terms.add("Interrupt");
  if (card.unique) terms.add("Unique");
  if (card.token) terms.add("Token");
  if (card.named) terms.add("Named card");
  for (const [term, pattern] of links) {
    if (pattern.test(card.rule + " " + (card.subtype ?? ""))) terms.add(term);
  }
  if (terms.has("Draw")) terms.add("Fatigue");
  terms.add(card.type);
  if (card.type === "Unit") terms.add("Combat Damage");
  return [...terms].map(term => [term, definitions.get(term)]);
}

export { mechanics };
