// Preview the next main step. Show optional windows while open, never predict hidden cards.
const names = {
  mulligan:'Opening', attune:'Attune', deploy:'Deploy', attack:'Attack', block:'Block',
  'post-deploy':'Post-Attack', 'sound-depths':'Choose', thaw:'On Thaw', over:'Result',
  'start-deployment':'Deploy', 'end-turn':'End turn', combat:'Combat',
  'after-damage':'After hit', 'finish-combat':'Post-Attack', interrupt:'Interrupt'
};
export function turnSteps(g, attackersRemain = true, attacking = false) {
  const w = g.window;
  if (g.phase === 'interrupt' && w) {
    if (w.earthPaused) return ['Resolving','Interrupt'];
    const resume = {
      deployment:'Attack', 'pre-block':attackersRemain ? 'Block' : 'Post-Attack',
      clash:'Combat', 'after-damage':'Post-Attack', 'post-deployment':'End turn',
      'tactic-response':names[w.resumePhase]
    }[w.lane];
    return [w.lane === 'tactic-response' ? 'Response' : 'Interrupt',
      g.depths ? 'Choose' : w.queue?.length ? 'Resolve' : resume];
  }
  const next = {
    mulligan:'Attune', attune:'Deploy', deploy:'Attack', attack:attacking ? 'Block' : 'End turn',
    block:'Combat', 'post-deploy':'End turn', thaw:names[g.thawResume],
    'sound-depths':names[g.depths?.resume]
  }[g.phase];
  return [names[g.phase] || 'Choose', next];
}
export function stripMarkup(label, own, phase, [now,next]) {
  return `<div class="turn-progress" role="status" aria-atomic="true" data-own="${own}"
    aria-label="${label}. Now: ${phase}.${next ? ' Next: '+next+'.' : ''}">
    <strong>${label}</strong><b aria-current="step">${now}</b>
    ${next ? '<span><small>Next</small> '+next+'</span>' : ''}
  </div>`;
}
