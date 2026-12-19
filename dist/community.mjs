// Stable order also assigns permanent gallery slots, starting at 161.
export const additions=[]
const action=(kind,target="none")=>({kind,target,amount:0})
function add(id,name,cost,type,rule,kind,target,traits={}){
 const [category,subtype]=type.split(":"),unit=category.includes("/")
 const [attack,hp]=category.split("/").map(Number)
 const d={id,name,cost,element,type:unit?"Unit":category.replace("Interrupt ",""),subtype,interrupt:category.startsWith("Interrupt"),rule,...traits}
 if(unit) Object.assign(d,{attack,hp,identities:[["Mage","Mage / Archer","Miner","Chronomancer"].includes(subtype)?"Human":subtype]})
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
add("racoon","Disruptive Racoon",3,"2/3:Beast","On Deploy, transform target Unit into a 0/3 Vending Machine that cannot attack or block until your next turn. Then you may Hide an allied Unit for one turn cycle.","machine","anyUnit",{flavor:"Definitely not those orange pandas again!? · GoldenPando @AIGamdev"})
element="Elementless"
add("prank","Pranking Marionette",1,"4/4:Construct","On Deploy, gain Stasis. Deal 2 damage to a Unit or Workshop unless your rival pays 2 Mana. Pay 3 during Deployment to remove Stasis. Deploy for 5 instead to remove Stasis and gain Restless, Anti-Air and 🃏 Mocking.",[["Normal • 1 Mana","sleepDoll","any"],["Awakened • 5 Mana","wakeDoll","any"]],null,{flavor:"Card designed by D.S."})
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
 ["tidal-bind","Tidal Bind",4,"Enchant target Unit. Lock it in Soaked and Stasis while attached.","bind","anyUnit"],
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

export function install(cards,presets){
 const patch=(id,fields)=>Object.assign(cards.find(c=>c.id===id),fields)
 for(const id of ["aelune","evelyne"])patch(id,{attack:2,hp:3})
 const potion=cards.find(c=>c.id==="crimson-recovery-potion")
 potion.cost=3;potion.effect.afterHeal.amount=2;potion.rule=potion.rule.replace("+1 ATK","+2 ATK")
 patch("falkirk-gale-dancer",{attack:2,enter:action("gale"),rule:"On Deploy, if Wind Attuned, gain Haste this turn."})
 patch("slipstream",{rule:"Give an ally +1 ATK or Haste this turn.",modes:[{id:"atk",label:"+1 ATK",effect:{kind:"boost",amount:1,target:"allyUnit"}},{id:"speed",label:"Haste",effect:action("haste","allyUnit")}]})
 patch("gloamroot-wind-scout",{hp:1,rule:"On Deploy, give an ally or your Workshop Ward 1, or another ally Haste this turn.",modes:[{id:"ward",label:"Ward 1",effect:{kind:"ward",amount:1,target:"ally"}},{id:"speed",label:"Haste",effect:action("haste","allyUnit")}]})
 cards.push(...additions.map(definition=>({...definition})))
 for(const [id,name,plan,list] of [
 ["pure-dark","Pure Dark","Attune Dark, sacrifice and recover.","bellgrave-raven* death-knight* eclipse-knight* midnight-elixir* chitose-ishioka stray weasel evelyne gart offering* recall void fractured* swamp*"],
 ["ebb-flow","Shizuku’s Ebb and Flow","Soak rival Units and redirect time.","sprite jelly* chrono* siren still* shizuku lookout sasha-navarro aqua-arrow ripple-shot mist-veil tidal-bind aqua-shield water-ball current flowing* breakwater"],
 ["eternal-winter","Ylva’s Eternal Winter","Disrupt Mana and suspend defenders.","penguin* frostclock surveyor maiden* bear frigid sentinel ylva number-five* edelweiss frozen-glass* suspend ice-storm* winter stasis icicle"],
 ["community","Community Alpha 1","Try community creations and Glitchy.","stray* weasel* racoon* prank* apotheosis sprinter* fractured* swamp* blazing* midnight-elixir* death-knight*"]
 ])presets.push({id,name,role:"Community Alpha 1",plan,cards:list.split(" ").flatMap(x=>x.endsWith("*")?Array(2).fill(x.slice(0,-1)):x)})
}
