import {actor,abilities,manaActions} from './game.mjs?v=tempest3'

// handActions starts with the engine's playable moves. It also adds entries
// with no play targets for cards that only offer Recycle or a mana action.
export function playCue(g,side,choice,step){
 if(!choice||actor(g)!==side||g.requests?.length)return ''
 if(!['deploy','post-deploy','interrupt'].includes(g.phase)||g.window?.used[side])return ''
 if(step!==undefined&&(step?.action!=='choose-card'||step.value!==choice.entry.uid))return ''
 if(!choice.targets.length||choice.modes&&!choice.modes.some(m=>m.targets.length))return ''
 if(choice.canDeployNormally===false&&(!choice.sacrifices?.length||g.phase==='interrupt'))return ''
 if(choice.cost>g.players[side].mana&&!choice.deleteCosts?.length)return ''
 return g.phase==='interrupt'?'Respond':'Play'
}

export const timeAbility=a=>['recharge','wake','release','halt','reverse'].includes(a.k)

export function fieldCues(g,side){
 const cues=new Map()
 if(side!==actor(g)||g.requests?.length)return cues
 for(const a of manaActions(g,side))if(a.kind==='exhaust')cues.set(a.uid,'Mana')
 for(const a of abilities(g))cues.set(a.u.uid,timeAbility(a)?'Time':'Ability')
 return cues
}
