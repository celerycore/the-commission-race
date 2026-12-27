// Stable order also assigns permanent gallery slots, starting at 161.
export const additions=[]
const action=(kind,target="none")=>({kind,target,amount:0})
function add(id,name,cost,type,rule,kind,target,traits={}){
 const [category,subtype]=type.split(":"),unit=category.includes("/")
 const [attack,hp]=category.split("/").map(Number)
 const d={id,name,cost,element,type:unit?"Unit":category.replace("Interrupt ",""),subtype,interrupt:category.startsWith("Interrupt"),rule,...traits}
 if(unit) Object.assign(d,{attack,hp,identities:traits.identities??[["Mage","Mage / Archer","Miner","Chronomancer","Warrior"].includes(subtype)?"Human":subtype]})
 if(Array.isArray(kind)){
 d.modes=kind.map(([label,k,t])=>({id:k,label,effect:action(k,t)}))
 d.rule+=" Choose one. "+kind.map(([l])=>l+".").join(" ")+(d.type==="Item"?" Then Drop this Item.":"")
 }else if(kind)d[unit?"enter":"effect"]=action(kind,target)
 additions.push(d)
 return d
}
let element="Dark"
const req={requiresAttunement:true},unique={unique:true},art=id=>({art:"./art/"+id+".webp"})
add("stray","Stray of the Abyss",2,"2/1:Beastkin","On Deploy, check the top 3 cards. Add one to your hand. Take unpreventable damage equal to its Cost. Put the rest into your Discard.","stray",null,{...req,flavor:"Card designed by Karyl @AIGamdev"})
add("weasel","Thieving Weasel",1,"3/1:Beast","Requires a card in your Discard. On Deploy, return one at random to hand. If it is a Unit, sacrifice this Unit and put the retrieved card back into your Discard.","weasel",null,{flavor:"Card designed by RowdyWeasel @AIGamdev"})
element="Earth"
add("racoon","Disruptive Racoon",3,"2/3:Beast","Persistent. On Deploy, transform target Unit into a 0/3 Vending Machine that cannot attack or block until your next turn. Then you may Hide an allied Unit for one turn cycle.","machine","anyUnit",{persistent:true,alternateArt:{chance:0.5,path:"./art/racoon-alternate.webp"},flavor:"Definitely not those orange pandas again!? · GoldenPando @AIGamdev"})
element="Elementless"
add("prank","Pranking Marionette",1,"4/4:Construct","On Deploy, gain Stasis. Deal 2 damage to your rival’s Workshop unless your rival pays 2 Mana. Pay 3 during Deployment to remove Stasis. Deploy for 5 instead to remove Stasis and gain Restless, Anti-Air and 🃏 Mocking.",[["Normal • 1 Mana","sleepDoll","enemyWorkshop"],["Awakened • 5 Mana","wakeDoll","enemyWorkshop"]],null,{flavor:"Card designed by D.S."})
add("apotheosis","Apotheosis, the Resident Process",3,"1/3:Construct","On Deploy, gain Glitchy. After each of your pre-combat Deployments roll a random effect before Interrupts. If this card would be Deleted, including from hand or Discard, shuffle it into your Deck instead.","glitch",null,{...unique,...art("apotheosis"),flavor:"Inspired by tetra, creator of Apotheosis Engine."})
element="Dark"
const hour="Interrupt Item:Timepiece", haste=["Give a Unit ⏩ Haste this turn","haste","anyUnit"],slow=["Give a Unit 🐌 Slow this turn","slow","anyUnit"]
add("fractured","Fractured Hourglass",1,hour,"",[["Target Workshop’s controller drops a card","dropChoice","player"],["Give a Unit +2 ATK and −1 HP this turn","trade","anyUnit"],["Give a Unit 🐌 Slow","lastingSlow","anyUnit"]])
add("swamp","Swamp Walker",2,"2/4:Undead","On Deploy, become Exhausted and gain 🐌 Slow.","swamp",null,req)
element="Elementless"
add("sprinter","Clockwork Sprinter",1,"1/1:Construct","On Deploy, gain ⏩ Haste. On Hit, gain ⏸️ Stasis. During Deployment pay 1 Mana to remove Stasis.","sprinter")
element="Fire"
add("blazing","Blazing Hourglass",1,hour,"",[["Target Unit cannot block this turn","noBlock","anyUnit"],["Give a Unit +2 ATK this turn","plus2","anyUnit"],haste])
element="Water"
add("sprite","Ripple Sprite",1,"1/1:Spirit","On Deploy, you may remove a Time Magic Condition from target Unit.","clear","optionalTime")
add("jelly","Hourglass Jellyfish",2,"1/3:Beast","On Hit Unit, that Unit gains 🐌 Slow.")
add("chrono","Chronotide Apprentice",2,"2/2:Mage","On Deploy,",[["Give another ally Haste this turn","haste","allyUnit"],["Give a rival Unit Slow this turn","slow","enemyUnit"],["Deploy if no Units","alone","empty"]])
add("siren","Undertow Siren",2,"2/2:Siren","While in play, Soaked Units gain Slow. A subsequent Time Magic change overrides this effect.")
add("still","Keeper of the Still Waters",3,"2/3:Spirit","On Deploy, give target Slow rival Unit Stasis if able.","still","slowed",req)
add("shizuku","Mizuse Shizuku, Archer of the Tides",4,"3/4:Mage / Archer","On Deploy, you may transfer a Time Magic Condition to another Unit. Once per turn during Deployment pay 1 Mana to reverse a Soaked Unit’s Slow or Haste.","transfer","transfer",{...unique,...req,...art("shizuku")})
add("current","Reversing Current",2,"Interrupt Tactic","Exchange two Units’ Time Magic Conditions. At least one must have a Condition.","exchange","exchange")
add("flowing","Flowing Hourglass",1,hour,"",[["Remove a Time Magic Condition","clear","time"],slow,haste])
for(const [id,name,cost,text,k,t,i] of [
 ["aqua-arrow","Aqua Arrow",1,"Deal 1 damage to target Unit. Apply Soaked. If already Soaked, also apply Slow this turn.","aqua","anyUnit"],
 ["ripple-shot","Ripple Shot",3,"Deal 1 damage to all rival Units. Soaked survivors gain Slow this turn.","ripple"],
 ["mist-veil","Mist Veil",2,"Cancel a Tactic or Interrupt targeting your Workshop or Unit.",[["Draw a card","mistDraw","mist"],["Skip draw","mist","mist"]],null,true],
 ["tidal-bind","Tidal Bind",4,"Enchant target Unit. While attached, it is continuously Soaked and in Stasis. The newest continuous effect on each layer takes priority.","bind","anyUnit"],
 ["aqua-shield","Aqua Shield",3,"Convert damage to target Unit or Workshop into healing this turn.","shield","any",true]
])add(id,name,cost,(i?"Interrupt ":"")+"Tactic:Conjuration"+(id==="tidal-bind"?" Enchant":""),text,k,t,{...req,...art(id)})
element="Ice"
add("penguin","Glacier Penguin",3,"0/1:Bird","ATK equals all Ice Units plus all Frozen Units. On Deploy, if Ice Attuned and a Unit is Frozen, gain Haste this turn.","penguin")
add("frostclock","Frostclock Familiar",2,"1/3:Spirit","On Hit Unit, it gains Stasis until the end of its controller’s next turn.")
add("surveyor","Frostvein Surveyor",2,"1/3:Miner","On Deploy, if Ice Attuned, gain 1 Usable Mana this Deployment.","surveyor")
add("maiden","Snowbound Maiden",2,"2/2:Mage","On Deploy, target Unit gains Slow until the end of its controller’s next turn. If already Slow, grant Stasis instead.","maiden","anyUnit")
add("bear","Hibernating Polar Bear",3,"5/5:Beast","On Deploy, gain Stasis until your next turn. When Stasis ends, gain Restless this turn.","bear")
add("frigid","Frigid Colossus",5,"6/5:Construct","On Deploy, target rival Unit gains Slow until the end of its controller’s next turn. If your Mana Capacity is greater, give it Stasis instead.","frigid","optionalEnemy")
add("sentinel","Permafrost Sentinel",3,"2/4:Construct","Can block in Stasis. On Block, gain Stasis until your next turn. +2 ATK while in Stasis.")
add("ylva","Ylva, Keeper of the Frozen Hour",4,"3/4:Chronomancer","On Deploy, target Unit gains Stasis through its controller’s next turn. Once per turn during Deployment pay 1 to remove allied Stasis and draw 1, or grant a Frozen Unit Stasis through its controller’s next turn.","ylva","anyUnit",{...unique,...req,...art("ylva")})
add("frozen-glass","Frozen Hourglass",1,hour,"",[["Give an ally Stasis and Ward 3 this turn","preserve","allyUnit"],slow,["Remove Stasis","clearStasis","stopped"]])
add("suspend","Suspended Animation",2,"Interrupt Tactic:Evocation","Target Unit gains Stasis and prevent all preventable damage to it this turn.","suspend","anyUnit")
add("ice-storm","Ice Storm",3,"Tactic:Evocation","",[["Break 1 Mana Capacity of target Workshop","loss","capacity"],["Break a rival Attunement through their next turn","breakElement","break"]],null,req)
add("winter","Winter Without End",5,"Tactic:Evocation","All rival Units gain Stasis until your next turn. +Ylva: draw 1 per rival Unit already in Stasis, up to 3.","winter",null,{...unique,...req})
element="Elementless"
add("mana-equalizer","Mana Equalizer",1,"0/1:Construct","On Deploy, gain ⏩ Haste. During either of your Deployment phases or an Interrupt window, you may Exhaust this Unit to gain 1 Usable Mana. If your Workshop has less Mana Capacity than your rival’s, gain 2 Usable Mana instead.","sprinter",null,{exhaustMana:1,behindCapacityBonus:1})

const capacityRule="Break 1 Mana Capacity of target Workshop"
element="Dark"
add("sinkhole","Sinkhole",2,"Tactic:Evocation",capacityRule+".","loss","capacity",req)
add("choking-sands","Choking Sands",3,"Tactic:Evocation",capacityRule+" without Dark Attunement. If it is Attuned to at least one element, deal 2 damage to it.\nRecycle (3), Drop this card to Draw a card.","sands","capacity",{...req,recycleCost:3})
element="Fire"
add("cryoclasm","Cryoclasm",3,"Tactic:Evocation",capacityRule+" Attuned to Light, Water, Ice or Earth. Deal 3 damage to it. Neither Workshop can Mana Boost during its next Attunement Step.","cryo","capacity",req)
add("cleansing-wildfire","Cleansing Wildfire",2,"Tactic:Evocation",capacityRule+". Its owner may Recover 1 Mana Capacity at the beginning of their next turn. Draw a card. Neither Workshop can Mana Boost during its next Attunement Step.","wildfire","capacity",req)
element="Ice"
add("thermokarst","Thermokarst",2,"Tactic:Evocation",capacityRule+". If it is Ice Attuned, heal it by 1 HP.","karst","capacity",req)

// Community Alpha 2. Append only to preserve numbered card slots.
element="Lightning"
add("spark-hopper","Spark Hopper",1,"3/1:Beast","Pierce. On Deploy, gain Haste this turn. After fighting, sacrifice this Unit.","hopper",null,{...req,pierce:true})
add("capacitor","Voltaic Capacitor",2,"0/4:Construct","During Deployment or an Interrupt window, Exhaust to gain 1 Usable Mana for this phase or step. Gain Stasis until your next turn starts. Cannot activate while New.")
add("thunderstep","Thunderstep Duelist",2,"3/1:Warrior","On Deploy.",[["Gain Haste this turn, then Stasis at turn end through your next turn","charge"],["Deploy normally","alone"]])
add("paralysis-eel","Paralysis Eel",2,"1/3:Beast","On Hit Unit, give it Stasis through its controller’s next turn. If Soaked, deal 1 additional Lightning damage to it.")
add("overcharger","Astraeum Overcharger",3,"2/3:Mage","On Deploy, you may grant another ally Haste this turn. Once per turn, when another ally gains Stasis, deal 1 to the rival Workshop.","haste","optionalAlly")
add("fenna","Fenna, Stormguard Vanguard",4,"3/4:Warrior","On Deploy, give an allied Lightning Unit Haste this turn, including Fenna. On Hit Unit, Stun it and gain Stasis until your next turn starts. Once per turn during Deployment, pay 2 to remove your Stasis and gain Haste this turn.","haste","lightningAlly",{...req,...unique,...art("fenna"),named:true,characterId:"fenna",characterName:"Fenna"})
add("voltaic-hourglass","Voltaic Hourglass",1,hour,"",[haste,["Give a Unit with Haste Stasis this turn","haltFast","fast"],["Remove allied Stasis and give +1 ATK this turn","restart","allyStopped"]])
add("hand-taser","Hand Taser",2,"Item:Equipment","Attach to a Unit. While attached, it has continuous Haste. On Hit Unit, flip a coin. Heads, Stun it. Tails, give it Stasis until the end of your rival’s next turn.","attach","anyUnit",{continuousTime:"Haste"})
add("air-taser","Air Taser",1,"Item:Equipment","Attach to a Unit. While attached, it has Anti-Air and On Hit Unit, Stun the damaged Unit.","attach","anyUnit")
add("short-circuit","Short Circuit",2,"Interrupt Tactic:Evocation","Give target Unit Stasis this turn. If it had Haste, deal 2 damage to it.","shortCircuit","anyUnit")
add("storm-bolt","Storm Bolt",4,"Tactic:Evocation","Deal 1 plus the number of Lightning Units on both fields to target Unit or Workshop. Stun a surviving Unit. If already Stunned, also grant Stasis through the next End Step.","stormBolt","any")
add("overdrive","Thunderclap Overdrive",4,"Tactic:Evocation","If you control Fenna, first deal 1 to all rival Units. All allies gain Haste this turn, then Stasis at turn end through your next turn.","overdrive",null,{...req,...unique})
element="Fire"
add("goblin-shaman","Goblin Shaman",2,"1/1:Goblin","During Deployment or an Interrupt window, Exhaust to deal 1 to target Unit or Workshop and 1 to your Workshop. Cannot activate while New.",null,null,req)
add("demolitionist","Goblin Demolitionist",4,"2/2:Goblin","Rush. On Deploy, break 1 Mana Capacity of target Workshop. Neither Workshop may Mana Boost on its next Attunement. After your next Attunement, pay 4 or sacrifice this Unit.","demolition","capacity",{...req,rush:true})
add("firebrew","Goblin Firebrew",1,"Item:Potion","",[["Burn target Unit","burn","anyUnit"],haste,["Deal 1 to target Workshop","brew","player"]],null,req)

element="Earth"
add("salvage-racoon","Salvage Racoon",3,"2/1:Beast","Persistent. On Deploy, you may return target card from your Discard pile to your hand.","salvage","none",{persistent:true,...req,flavor:"“Oh, this? Found it earlier.”"})

// Community Alpha 3 — keep these after all previous gallery slots.
add("mizuki","Mizuki Harrow, Earthbound Guardian",4,"2/5:Adventurer","On Block — At the end of combat, if Mizuki survives, the Unit she blocked gains Stasis until the end of its controller’s next turn.",null,"none",{...unique,...art("mizuki"),named:true,characterId:"mizuki",characterName:"Mizuki",identities:["Human"],flavor:"As long as I’m standing here, you’re not getting past me."})
add("stone-quarry-golem","Stone Quarry Golem",6,"5/6:Construct","Persistent. Restless — Immune to Sleep. On Defeat, flip a coin. If Heads, deal 2 damage to all Units.",null,"none",{persistent:true,...art("stone-quarry-golem"),sleepImmune:true,flavor:"“If the core starts flickering, stop hitting it.” — Sivi"})
add("rooted-guard","Rooted Guard",1,"Interrupt Tactic:Conjuration","Target allied Unit gains +0/+3 this turn. At the end of combat, it gains Stasis until the start of your next turn.","rootGuard","allyUnit",art("rooted-guard"))
add("stone-pulse","Stone Pulse",1,"Tactic:Evocation","Look at your rival’s Hand. If it contains an Earth card, you may give target Exhausted rival Unit Stasis this turn. Draw a card.","stonePulse","none",art("stone-pulse"))
add("bastion-wedge","Bastion Wedge",3,"Interrupt Tactic:Conjuration / Evocation","Up to two target allied Units gain +0/+2 this turn. A random attacking rival Unit gains Stasis until the end of its controller’s next turn.","wedge","none",art("bastion-wedge"))
add("safe-passage","Safe Passage",2,"Tactic:Evocation","Remove Stasis or Petrify from target allied Unit. Draw a card. +Mizuki — Ready that Unit and prevent all damage to it this turn.","passage","allyUnit",art("safe-passage"))
add("faultline-turn","Faultline Turn",3,"Interrupt Tactic:Conjuration / Evocation","Remove target attacking Unit from combat. It gains Stasis until the end of its controller’s next turn. +Mizuki — You may apply Petrify instead.","faultline","attackingUnit",art("faultline-turn"))
add("citadel-circuit","Citadel Circuit",5,"Tactic:Conjuration / Evocation","Up to three target rival Units gain Stasis until the end of their controller’s next turn. +Mizuki — You may apply Petrify instead to one of them.","circuit","none",art("citadel-circuit"))
add("earthen-hourglass","Earthen Hourglass",1,hour,"",[["Give a Unit Stasis this turn","earthPause","anyUnit"],["Give an allied Unit Ward 2 and Persistent this turn","earthWard","allyUnit"],["Deploy a 1/1 Clay Construct token with Persistent" ,"earthClay","none"]],null,{...art("earthen-hourglass"),flavor:"Even the smallest grain of sand knows when to stand still."})

// Community Alpha 3 — Light cards. Append to preserve all earlier gallery slots.
element="Light"
add("noelle-sanctis","Noelle Sanctis, Paladin of Light",3,"2/3:Paladin","Quickstrike. Persistent.\nOn Block, this Unit gains Ward 1 until end of turn.\nWhenever this Unit survives combat as a blocker, deal 1 damage to target rival Unit.",null,"none",{...unique,...art("noelle-sanctis"),named:true,characterId:"noelle-sanctis",characterName:"Noelle Sanctis",identities:["Human"],quickstrike:true,persistent:true,blockWard:1,flavor:"I don’t have to stand in front of everyone to protect them."})
const starlightJavelin=add("starlight-javelin","Starlight Javelin",3,"Tactic:Artillery Evocation","Deal 4 damage to target rival Unit or Workshop. If the targeted Unit has Aerial, Delete it instead. If you control a Star Unit, this Tactic ignores Ward and its damage cannot be prevented.","starlightJavelin","enemy",{...req,...art("starlight-javelin"),flavor:"One is enough for a wyvern. With enough practice, even the dragon behind it. — Proctor Surine Lunaclaire"})
starlightJavelin.effect.amount=4
add("borrowed-salvation","Borrowed Salvation",2,"Tactic","Requires an allied Unit that isn’t in Stasis.\nApply Stasis to that Unit until the end of the next turn as part of the deployment cost.\nHeal your Workshop by 4.\nRecycle (2), Drop this card to Draw a card.","borrowedSalvation","allyStasisCost",{...art("borrowed-salvation"),recycleCost:2,requirements:["Requires an allied Unit that isn’t in Stasis."]})
add("radiant-hourglass","Radiant Hourglass",1,hour,"",[
 ["Apply Stasis to target allied Unit that isn’t in Stasis until the end of the next turn, then heal your Workshop by 2","radiantHeal","allyStasisCost"],
 ["Apply Blind to target rival Unit. If it is already Blinded, apply Stasis instead until the end of the next turn","radiantBlind","radiantStasisEnemy"],
 ["Remove Stasis from target allied Unit","clearStasis","allyStopped"]
],null,{...art("radiant-hourglass"),flavor:"Even light must wait for its moment to shine."})
additions.find(c=>c.id==="radiant-hourglass").rule=additions.find(c=>c.id==="radiant-hourglass").rule.trimStart()
const sacredHilt=add("sacred-hilt","Sacred Hilt",2,"Item","Attach to an allied Unit. It has +1 ATK while this Item is attached.\nWhen the attached Unit blocks, it gains an additional +1 ATK until end of turn.\nIf attached to Noelle Sanctis, she also has +1 HP while this Item is attached.","attach","allyUnit",{...art("sacred-hilt"),blockAttack:1,bearerHpBonus:{characterId:"noelle-sanctis",amount:1},flavor:"A sword without an edge, until its wielder gives it one."})
sacredHilt.effect.amount=1
add("theocracy-lightbearer","Theocracy Lightbearer",2,"2/2:Cleric","On Deploy, you may apply Stasis to target Blinded rival Unit until the end of the next turn.","lightbearer","optionalBlindedEnemy",{...art("theocracy-lightbearer"),identities:["Human"],flavor:"Let the light still your restless soul."})

element="Wind"
add("rampaging-sky-mammoth", "Rampaging Sky Mammoth", 1, "4/4:Beast", "As an additional cost to deploy this Unit, break 1 Mana Capacity of your Workshop.", null, "none", {"art": "./art/rampaging-sky-mammoth.webp", "requiresAttunement": true, "identities": ["Beast"], "breakCost": true})
add("gloamroot-pathfinder", "Gloamroot Pathfinder", 2, "1/2:Elf Construct", "Once per turn, during Deployment or an Interrupt window, you may Recover 1 Mana Capacity of your Workshop as a cost to Ready target allied Unit.", null, "none", {"art": "./art/gloamroot-pathfinder.webp", "requiresAttunement": true, "identities": ["Elf", "Construct"]})
add("sluice-gate-infiltrator", "Sluice-Gate Infiltrator", 2, "2/2:Human Rogue", "This Unit gets +2 ATK and has Pierce while a Workshop has a broken Mana Capacity.", null, "none", {"art": "./art/sluice-gate-infiltrator.webp", "requiresAttunement": true, "identities": ["Human"]})
add("vanguard-barrier-elf", "Vanguard Barrier Elf", 2, "4/3:Elf Construct", "Deploy only if you have deployed another Wind card this turn. Pierce.", null, "none", {"art": "./art/vanguard-barrier-elf.webp", "requiresAttunement": true, "identities": ["Elf", "Construct"], "pierce": true})
add("warrior-barrier-elf", "Warrior Barrier Elf", 2, "2/3:Elf Construct", "On Deploy — You may Recover 1 Mana Capacity of your Workshop. If you do and both Workshops have Recovered Mana Capacity a combined total of five or more times this game, this Unit gets +3 ATK and gains Haste and Fleeting.", "windWarrior", "none", {"art": "./art/warrior-barrier-elf.webp", "requiresAttunement": true, "identities": ["Elf", "Construct"]})
add("cyclone-roc", "Cyclone Roc", 3, "6/3:Bird", "As an additional cost to deploy this Unit, return another allied Unit to its owner’s hand. Rush. Fleeting.", "rocCost", "allyUnit", {"art": "./art/cyclone-roc.webp", "requiresAttunement": true, "identities": ["Bird"], "rush": true, "fleeting": true})
add("calamity-of-the-upper-skies", "Calamity of the Upper Skies", 3, "7/5:Elemental", "As an additional cost to deploy this Unit, break 1 Mana Capacity of your Workshop. Rush. Fleeting.", null, "none", {"art": "./art/calamity-of-the-upper-skies.webp", "requiresAttunement": true, "identities": ["Elemental"], "rush": true, "fleeting": true, "breakCost": true})
add("vela", "Vela, Sluice-Gate Saboteur", 5, "3/3:Human Saboteur", "On Deploy or On Hit Workshop — Choose one:  • Break 1 Mana Capacity of target Workshop. • Remove one elemental Attunement from target Workshop.", "sabotage", "none", {"art": "./art/vela-sluice-gate-saboteur.webp", "requiresAttunement": true, "identities": ["Human"], "unique": true, "named": true, "characterId": "vela", "characterName": "Vela"})
add("tempest-hourglass", "Tempest Hourglass", 1, "Interrupt Item:Timepiece", "", [["Give target Unit Haste this turn", "haste", "anyUnit"], ["Target Unit gets +1 ATK and gains Pierce until end of turn", "tempestPierce", "anyUnit"], ["Recover 1 Mana Capacity of your Workshop", "windRestore", "none"]], "none", {"art": "./art/tempest-hourglass.webp"})
add("collapsing-vortex", "Collapsing Vortex", 1, "Tactic:Evocation", "As an additional cost to deploy this card, break 1 Mana Capacity of your Workshop. Break 1 Mana Capacity of target Workshop.", "loss", "capacity", {"art": "./art/collapsing-vortex.webp", "requiresAttunement": true, "breakCost": true})
add("pressure-release", "Pressure Release", 1, "Interrupt Tactic", "Recover 1 Mana Capacity of your Workshop as an additional cost to deploy this card. Draw two cards.", "windDraw", "none", {"art": "./art/pressure-release.webp", "requiresAttunement": true})
add("structural-weakness", "Structural Weakness", 3, "Tactic:Sabotage", "Target Workshop. If that Workshop has no Mana Recovery Points, break 1 Mana Capacity of that Workshop. Otherwise, deal 3 damage to that Workshop.", "structure", "player", {"art": "./art/structural-weakness.webp", "requiresAttunement": true})

element="Light"
add("dawnpiercer", "Dawnpiercer", 2, "Item:Equipment",
  "Attach to an allied Unit. As long as this Item is attached, that Unit gets +1 ATK and has Quickstrike and Pierce.\nRecycle (1), Drop this card to Draw a card.",
  "attach", "allyUnit", { grantsQuickstrike:true, grantsPierce:true, recycleCost:1, art:"", catalogDate:"2026-12-24" }).effect.amount = 1

element="Fire"
add("rosewood-berserker","Rosewood Berserker",6,"6/1:Berserker",
 "Haste, Rush. During Deployment or an Interrupt window, Exhaust to deal 3 damage to target Unit or Workshop.",
 "sprinter",null,{...req,...unique,...art("rosewood-berserker"),rush:true,identities:["Human"],catalogDate:"2026-12-24",
 flavor:"Armor? If they're still standing long enough to hit me, I haven't swung hard enough."})

export function install(cards,presets){
 const patch=(id,fields)=>Object.assign(cards.find(c=>c.id===id),fields)
 for(const id of ["aelune","evelyne"])patch(id,{attack:2,hp:3})
 const potion=cards.find(c=>c.id==="crimson-recovery-potion")
 potion.cost=3;potion.effect.afterHeal.amount=2;potion.rule=potion.rule.replace("+1 ATK","+2 ATK")
 patch("falkirk-gale-dancer",{attack:2,enter:action("gale"),rule:"On Deploy, if Wind Attuned, gain Haste this turn."})
 patch("slipstream",{rule:"Give an ally +1 ATK or Haste this turn.",modes:[{id:"atk",label:"+1 ATK",effect:{kind:"boost",amount:1,target:"allyUnit"}},{id:"speed",label:"Haste",effect:action("haste","allyUnit")}]})
 patch("gloamroot-wind-scout",{hp:1,rule:"On Deploy, give an ally or your Workshop Ward 1, or another ally Haste this turn.",modes:[{id:"ward",label:"Ward 1",effect:{kind:"ward",amount:1,target:"ally"}},{id:"speed",label:"Haste",effect:action("haste","allyUnit")}]})
 patch("snap",{effect:{...cards.find(c=>c.id==="snap").effect,draw:1},rule:"Deal 1 damage to a rival Unit. Draw a card."})
 Object.assign(additions.find(c=>c.id==="tidal-bind"),{continuousTime:"Stasis"})
 for(const id of ["gloamroot-wardkeeper","gloamroot-wind-scout","spellblade-barrier-elf","archer-barrier-elf","radiant-barrier-elf","elu-guild-assistant"])
   patch(id,{identities:["Elf","Construct"]})
 for(const id of ["gloamroot-wardkeeper","gloamroot-wind-scout","wind-blade","slipstream"])patch(id,art(id))
 cards.push(...additions.map(definition=>({...definition})))
 for(const [id,name,plan,list] of [
 ["pure-dark","Pure Dark","Attune Dark, sacrifice and recover.","bellgrave-raven* death-knight* eclipse-knight* midnight-elixir* chitose-ishioka stray weasel evelyne gart offering* recall void fractured* swamp*"],
 ["ebb-flow","Shizuku’s Ebb and Flow","Soak rival Units and redirect time.","sprite jelly* chrono* siren still* shizuku lookout sasha-navarro aqua-arrow ripple-shot mist-veil tidal-bind aqua-shield water-ball current flowing* breakwater"],
 ["eternal-winter","Ylva’s Eternal Winter","Disrupt Mana and suspend defenders.","penguin* frostclock surveyor maiden* bear frigid sentinel ylva number-five* edelweiss frozen-glass* suspend ice-storm* winter stasis icicle"],
 ["stormguard","Fenna’s Stormguard Hour","Overcharge your attackers, then release Stasis.","spark-hopper* spark capacitor thunderstep* paralysis-eel overcharger* riona fenna thunderclap-behemoth voltaic-hourglass* hand-taser air-taser lightning-punch arc short-circuit storm-bolt overdrive"],
 ["scorched-earth","Mira’s Scorched Earth","Break Mana Capacity and finish with Fireball.","runner* goblin-shaman* demolitionist* mira-golden-howitzer aelune snap cleansing-wildfire* cryoclasm* fire-wall* fireball* blazing* firebrew*"],
 ["unmoving-hour","Mizuki’s Unmoving Hour","Anchor your defense with Mizuki, recover key cards and attack with Constructs.","rosewood-elf stone-bullet rooted-guard stone-pulse earthen-hourglass* clayguard safe-passage racoon* salvage-racoon spellblade-barrier-elf velmira-vaelthorne bastion-wedge faultline-turn mizuki petrification citadel-circuit automaton stone-quarry-golem marble-golem"],
 ["guiding-light","Noelle’s Guiding Light","Protect the field with Noelle, use Blind and conditional Stasis, and recover the Workshop with Sister Celestine.","acolyte* white-slime* noelle-sanctis radiant-barrier-elf* paladin* celestine theocracy-lightbearer flash radiant-barrier borrowed-salvation* starlight-javelin* execute radiant-hourglass* sacred-hilt"],
 ["unbound-tempest","Vela’s Unbound Tempest","Break Capacity, then Recover it to Ready allies. Clear Vela’s path with Riki.","rampaging-sky-mammoth* gloamroot-pathfinder* sluice-gate-infiltrator* vanguard-barrier-elf warrior-barrier-elf* cyclone-roc calamity-of-the-upper-skies vela riki tempest-hourglass* collapsing-vortex pressure-release slipstream wind-blade* structural-weakness"],
 ["community","Community Alpha 1","Try community creations and Glitchy.","stray* weasel* racoon* prank* apotheosis sprinter* fractured* swamp* blazing* midnight-elixir* death-knight*"]
 ])presets.push({id,name,role:["unmoving-hour","guiding-light","unbound-tempest"].includes(id)?"Community Alpha 3":["stormguard","scorched-earth"].includes(id)?"Community Alpha 2":"Community Alpha 1",plan,cards:list.split(" ").flatMap(x=>x.endsWith("*")?Array(2).fill(x.slice(0,-1)):x)})
}

// Community Alpha 3.1 — Attunement Cycle
for(const [id,element,cost,attack,hp,subtype,race,prefix,ability,flavor,traits] of [
 ["hellfire-courier","Fire",3,2,1,"Courier","Demon","On Deploy, deal 3 damage to target Unit or Workshop.","you may pay 5 Mana to return this card from the field or your Discard to your hand.","Special delivery! Oh, you already received one? Well, here's another!",{enter:{kind:"damage",target:"any",amount:3}}],
 ["abyssal-songstress","Water",1,0,2,"Siren","Merfolk","","you may return another target allied non-token Unit to its owner's hand. If you do, draw 1 card.","The sailors of Veylport know better than to answer a familiar voice coming from beneath the waves."],
 ["gale-piercer","Wind",3,7,6,"Lancer","Beastkin","Pierce.","Break 2 Mana Capacity of your Workshop. If you can't, sacrifice this Unit.","You said to break through their defenses. You never said anything about the Workshop!",{pierce:true}],
 ["turncoat-sentinel","Earth",1,2,3,"Sentinel","Construct","Rush.","the player whose Workshop has the most HP gains control of this Unit. On a tie or if the receiving field is full, control stays unchanged.","Its loyalty is absolute. Unfortunately, so is its arithmetic.",{rush:true}],
 ["permafrost-maiden","Ice",3,2,2,"Mage","Human","","deal 2 damage to each rival Unit that Thawed this turn. If no rival Units Thawed this turn, Freeze target rival Unit.","The first night takes your warmth. The second takes everything else."],
 ["thunderstruck-duelist","Lightning",1,2,1,"Duelist","Beastkin","Quickstrike.","you may Exhaust this Unit to deal 1 damage to target rival Unit. Deal 2 damage instead if that Unit is Stunned.","She challenged the thunder to a duel. Neither side has conceded.",{quickstrike:true}],
 ["tax-collector","Light",1,1,1,"Paladin","Human","","if your rival's Workshop has more Mana Capacity than yours, you may increase your Workshop's Mana Capacity by up to 3. If you do, proceed directly to your Deployment step.","The Theocracy teaches that all are equal beneath the Light. Your ledger, however, suggests otherwise."],
 ["inkspire-reaper","Dark",3,3,1,"Assassin Reaper","Human","Untargetable.","draw 1 card, then deal 1 unpreventable damage to your Workshop.","In Inkspire, knowledge is never free. She simply accepts a different currency.",{untargetable:true}]
]){
 additions.push({id,name:id.split("-").map(w=>w[0].toUpperCase()+w.slice(1)).join(" "),element,cost,attack,hp,type:"Unit",subtype,identities:[race],...req,...unique,...art(id),...traits,cycle31:true,catalogDate:"2026-12-27",flavor,
 rule:(prefix?prefix+"\n":"")+"At the beginning of your Attunement step, "+ability})
}
