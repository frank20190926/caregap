'use strict';
const CareGap = (() => {
  function predict(model, input) {
    const x = model.schema.map(([key, op, arg]) => {
      const v = input[key], missing = !Number.isFinite(v);
      switch (op) {
        case 'number': return missing ? arg : v;
        case 'missing': return +missing;
        case 'equals': return +(v === arg);
        case 'other': return +!arg.includes(v);
        case 'frequency': return arg[v] ?? 0;
        default: throw Error('Unknown encoding');
      }
    });
    const logits = model.base.slice();
    for (const round of model.rounds) {
      round.forEach((tree, k) => {
        let node = tree[0];
        while (Array.isArray(node)) node = tree[x[node[0]] <= node[1] ? node[2] : node[3]];
        logits[k] += node;
      });
    }
    const max = Math.max(...logits);
    const weights = logits.map(z => Math.exp((z-max)/model.temperature));
    const sum = weights.reduce((a,b) => a+b);
    const p = weights.map(w => w/sum);
    const dot = a => a.reduce((s,x,i) => s+x*p[i],0);
    return {p, over30:p[3]+p[4], day100:p[4], cappedWait:dot([0,4,19,60.5,100]),
            days:[dot([0,1,8,30,30]),dot([0,7,30,30,30])]};
  }
  return {predict};

})();
if (typeof module !== 'undefined') module.exports=CareGap;
