'use strict';

const KnownFacts = (() => {
  const core = [1, 2, 5, 10];
  const preferred = [0, 2, 1, 2, 5, 4, 5, 6, 9, 10, 9, 10, 11];
  // The teaching examples settle choices where several nearby facts can help.
  const examples = {
    '3,7': [2,7], '4,6': [5,6], '4,9': [4,10], '5,6': [5,5],
    '6,7': [5,7], '6,6': [5,6], '7,5': [6,5], '7,9': [7,10],
    '7,7': [6,7], '8,6': [8,5], '8,7': [9,7], '8,8': [9,8],
    '8,9': [8,10], '9,5': [10,5], '9,9': [10,9],
    '11,6': [10,6], '11,11': [10,11],
    '12,12': [11,12]
  };
  const text = (a,b) => `${a} × ${b}`;
  const inGrid = n => Number.isInteger(n) && n>=1 && n<=12;
  const factKey = (a,b) => [Math.min(a,b),Math.max(a,b)].join(',');
  function isAnchor(a,b) {
    return inGrid(a) && inGrid(b) && (core.includes(a) || core.includes(b) ||
      a===11 && b<=10 || b===11 && a<=10);
  }
  const dimensions = Array.from({length:12},(_,i)=>i+1);
  const anchors = dimensions.flatMap(r=>dimensions.filter(c=>isAnchor(r,c)).map(c=>[r,c]));
  const anchorDistance = dimensions.map(r=>dimensions.map(c=>
    Math.min(...anchors.map(([ar,ac])=>Math.abs(r-ar)+Math.abs(c-ac)))
  ));

  function neighbours(a,b,secure = new Set()) {
    if (!inGrid(a) || !inGrid(b)) return [];
    const example = examples[[a,b]] || examples[[b,a]]?.slice().reverse();
    const answer = a*b;
    const strategies = [];
    for (const axis of ['row','column']) {
      const target = axis==='row' ? a : b;
      const adjustment = axis==='row' ? b : a;
      for (const delta of [-1,1]) {
        const size = target+delta;
        if (!inGrid(size)) continue;
        const rows = axis==='row' ? size : a;
        const cols = axis==='column' ? size : b;
        const knownAnswer = rows*cols;
        const anchor = isAnchor(rows,cols);
        const demonstrated = secure.has(factKey(rows,cols));
        const operation = delta===1 ? '−' : '+';
        const crosses = n => Math.floor(knownAnswer/n)!==Math.floor(answer/n);
        const mentalSteps = 1 + (demonstrated ? 0 : anchorDistance[rows-1][cols-1]) +
          Number(crosses(10)) + Number(crosses(100));
        const tier = anchor ? 0 : [9,11].includes(size) ? 1 : [4,6].includes(size) ? 2 : 3;
        // Compare all neighbours, including the familiar 11-times route to 12.
        const priority = [
          Number(!demonstrated), tier, Number(!!example && (rows!==example[0] || cols!==example[1])), Number(crosses(100)), Number(crosses(10)),
          mentalSteps, Number(adjustment>=10), Number(size!==preferred[target]), adjustment,
          Number(operation==='−')
        ];
        const action = operation==='+' ? 'add' : 'subtract';
        strategies.push({
          target: [a,b], targetAnswer: answer, known: [rows,cols], knownAnswer, anchor,
          demonstrated, operation, adjustment, finalAnswer: answer, axis, priority, mentalSteps,
          explanation: `To get ${text(a,b)} from ${text(rows,cols)}, ${action} one ${axis} of ${adjustment}. ${action==='add'?'Add':'Subtract'} ${adjustment}, the value of the whole ${axis}.`
        });
      }
    }
    return strategies.sort((x,y)=>{
      for (const [i,value] of x.priority.entries()) {
        if (value!==y.priority[i]) return value-y.priority[i];
      }
      return 0;
    });
  }
  function find(strategies,a,b) {
    return strategies.find(s=>s.known[0]===a && s.known[1]===b) ||
      strategies.find(s=>s.known[0]===b && s.known[1]===a);
  }
  function scaffold(strategy,secure = new Set()) {
    if (strategy.anchor || strategy.demonstrated) return [];
    const queue = [{ fact:strategy.known, steps:[] }];
    const seen = new Set([String(strategy.target),String([...strategy.target].reverse()),String(strategy.known)]);
    for (const {fact,steps} of queue) {
      if (isAnchor(...fact) || secure.has(factKey(...fact))) return steps;
      const routes = neighbours(...fact,secure);
      routes.sort((x,y)=>Number(y.axis===strategy.axis)-Number(x.axis===strategy.axis));
      for (const next of routes) {
        const id = String(next.known);
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push({ fact:next.known, steps:[next,...steps] });
      }
    }
    return [];
  }
  function visual(strategy) {
    const [rows,cols] = strategy.target;
    const [knownRows,knownCols] = strategy.known;
    const result = [];
    for (let r=1; r<=Math.max(rows,knownRows); r++) {
      for (let c=1; c<=Math.max(cols,knownCols); c++) {
        const inTarget = r<=rows && c<=cols;
        const inKnown = r<=knownRows && c<=knownCols;
        if (inTarget || inKnown) {
          result.push([r,c,inTarget && inKnown ? 'blue' : inTarget ? 'added' : 'removed']);
        }
      }
    }
    return result;
  }
  function feedback(strategy, { knownAnswer, operation, adjustment, answer }) {
    const { known, target, axis } = strategy;
    if (knownAnswer!==strategy.knownAnswer) return `Check the starting fact. What is ${text(...known)}?`;
    const direction = strategy.operation==='+' ? 'more' : 'fewer';
    const action = strategy.operation==='+' ? 'add' : 'subtract';
    const context = `You know that ${text(...known)} = ${knownAnswer}. To calculate ${text(...target)}, you need one ${direction} ${axis} of ${strategy.adjustment}.`;
    if (operation!==strategy.operation) return `${context} Will you ${action} that group?`;
    if (adjustment!==strategy.adjustment) {
      const correction = adjustment===1 && strategy.adjustment!==1 ? ', not 1' : '';
      return `${context} ${action==='add'?'Add':'Subtract'} ${strategy.adjustment}${correction}.`;
    }
    if (answer!==strategy.finalAnswer) return `The adjustment is right. Check ${knownAnswer} ${operation} ${adjustment} again.`;
    return '';
  }
  const bank = new Map();
  for (let a=1; a<=12; a++) for (let b=1; b<=12; b++) bank.set([a,b].join(','),neighbours(a,b));
  return { isAnchor, factKey, neighbours, find, scaffold, visual, feedback, bank };
})();
if (typeof module!=='undefined') module.exports = KnownFacts;
