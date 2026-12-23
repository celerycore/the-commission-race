// Append only. Gallery numbers 247 onward follow this order.
export const rewards = [];
function reward(id,name,element,cost,rule,kind,target="none",options={}) {
  rewards.push({id,name,element,cost,type:"Tactic",commissionOnly:true,guildReward:true,
    art:"./art/commission.svg?v=1.2.3#guild-pennant",rule,
    ...(kind ? {effect:{kind,target,amount:0}} : {}), ...options});
}
const neutral="Elementless", interrupt={interrupt:true}, evocation={subtype:"Evocation"};
const unique={unique:true}, once={...unique,deleteAfter:true};
reward("emergency-recruitment","Emergency Recruitment",neutral,2,"Reveal the top 5 cards of your deck. You may deploy a Unit costing 3 or less from among them for free. Shuffle the rest into your deck.","recruit");
reward("commissioners-authority","Commissioner’s Authority",neutral,3,"Remove all negative Conditions from target allied Unit. It gets +1 ATK and +1 HP until end of turn. Draw a card.","authority","allyUnit",interrupt);
reward("requisition-order","Requisition Order",neutral,4,"Choose one. Draw 3 cards, Recover up to 2 Mana Capacity, or heal your Workshop by 6.",null,null,{modes:[
  ["draw","Draw 3 cards","draw",3],["recover","Recover up to 2 Mana Capacity","guildRecover",2],["heal","Heal your Workshop by 6","healWorkshop",6]
].map(([id,label,kind,amount])=>({id,label,effect:{kind,amount,target:"none"}}))});
reward("last-stand","Last Stand",neutral,2,"Requires 5 or less Workshop HP. Prevent all damage to your Workshop until end of turn. Delete this card after resolution.","lastStand","none",{...interrupt,deleteAfter:true});
reward("scorched-battlefield","Scorched Battlefield","Fire",5,"Deal 3 damage to all Units and 2 damage to both Workshops.","scorch","none",evocation);
reward("overwhelming-force","Overwhelming Force","Fire",2,"Target attacking Unit gets +2 ATK and Pierce until end of turn. If it now has at least 6 ATK, it gets another +2 ATK this turn.","overwhelm","attackingUnit",interrupt);
reward("reversal-of-fortune","Reversal of Fortune","Water",5,"Return all Units to their owners’ hands. Each player draws a card.","reversal","none",evocation);
reward("borrowed-tomorrow","Borrowed Tomorrow","Water",2,"Target attacking Unit gains Stasis until the end of its controller’s next turn. Draw a card.","tomorrow","attackingUnit",interrupt);
reward("whiteout","Whiteout","Ice",4,"Freeze all attacking Units. You can’t Mana Boost during your next Attunement Step.","whiteout","none",{...interrupt,...evocation});
reward("shattering-point","Shattering Point","Ice",3,"Deal 2 damage to each rival Unit. Defeat each Frozen rival Unit instead.","shatteringPoint","none",evocation);
reward("chain-overload","Chain Overload","Lightning",3,"Deal 3 damage to target Unit. If defeated, deal 2 damage to another target Unit. If that Unit is defeated, deal 1 damage to target Workshop.","chainOverload","anyUnit",evocation);
reward("unstoppable-momentum","Unstoppable Momentum","Lightning",1,"Remove Blind and Stun from target Unit. It can’t be Blinded or Stunned this turn.","momentum","anyUnit",interrupt);
reward("eye-of-the-tempest","Eye of the Tempest","Wind",3,"Remove all blockers from combat. Attacking Units get −1 ATK until end of turn.","tempestEye","none",interrupt);
reward("favorable-winds","Favorable Winds","Wind",2,"Target Unit gains Haste and Pierce until end of turn. If it has Fleeting, draw a card.","favorable","anyUnit");
reward("reinforced-foundation","Reinforced Foundation","Earth",2,"Recover up to 2 Mana Capacity. Your Mana Capacity can’t be broken until the start of your next turn.","foundation");
reward("guardian-of-the-last-gate","Guardian of the Last Gate","Earth",4,"Mocking. On Block, prevent 2 damage to this Unit. At 5 or less Workshop HP, it can block one additional attacker.",null,null,{type:"Unit",subtype:"Construct",identities:["Construct"],attack:2,hp:7});
reward("divine-intervention","Divine Intervention","Light",3,"Prevent the next single source of damage to target Workshop this turn. Heal it by the amount prevented, up to 5 HP.","divine","player",interrupt);
reward("radiant-restoration","Radiant Restoration","Light",4,"Remove all negative Conditions from your Units. Heal each by 2 and your Workshop by 3.","radiantRestore","none",evocation);
reward("equal-passage","Equal Passage","Dark",4,"Each player chooses one Unit they control. Defeat all other Units.","equalPassage","none",evocation);
reward("desperate-bargain","Desperate Bargain","Dark",1,"Your Workshop takes 3 unpreventable damage. Draw 3 cards.","bargain","none",{unpreventable:true});
reward("commissioners-seal","Commissioner’s Seal",neutral,0,"Gain 2 Usable Mana for this Deployment. Delete this card after resolution.","usableMana","none",{...once,effect:{kind:"usableMana",amount:2,target:"none"}});
reward("miracle-in-a-bottle","Miracle in a Bottle",neutral,1,"If your Workshop has less than 10 HP, heal it to 10 HP. Delete this card after resolution.","miracle","none",once);
reward("forbidden-manuscript","Forbidden Manuscript",neutral,3,"Search your deck for 2 cards and put them into your hand. Shuffle your deck. Delete this card after resolution.","manuscript","none",once);
reward("the-final-commission","The Final Commission",neutral,6,"Your Units get +2 ATK, Haste and Pierce until end of turn.","finalCommission","none",unique);
reward("guildmasters-decree","Guildmaster’s Decree",neutral,5,"Defeat all rival Units with 3 or less HP. Draw a card for each defeated this way, up to 3.","decree","none",unique);
