'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const facts = require('../known-facts.js');

test('all 144 questions have every legal neighbour and the correct grid and arithmetic', () => {
  assert.equal(facts.bank.size,144);
  for (const strategies of facts.bank.values()) {
    const [a,b] = strategies[0].target;
    assert.equal(strategies.length,4-[a,b].filter(n=>n===1||n===12).length);
    for (const strategy of strategies) {
      const [r,c] = strategy.known;
      assert(r>=1 && r<=12 && c>=1 && c<=12);
      assert.equal(Math.abs(a-r)+Math.abs(b-c),1);
      assert.equal(strategy.adjustment,strategy.axis==='row'?b:a);
      assert.equal(strategy.knownAnswer,r*c);
      const direction = strategy.operation==='+'?1:-1;
      assert.equal(strategy.knownAnswer+direction*strategy.adjustment,a*b);
      assert.equal(strategy.finalAnswer,a*b);
      assert.equal(facts.find(strategies,r,c),strategy);
      const transpose = facts.bank.get([b,a].join(',')).find(s=>String(s.known)===String([c,r]));
      assert.equal(transpose.operation,strategy.operation);
      assert.equal(transpose.adjustment,strategy.adjustment);
      assert.notEqual(transpose.axis,strategy.axis);
      const tiles = facts.visual(strategy);
      const changed = tiles.filter(([, , colour])=>colour!=='blue');
      assert.equal(changed.length,strategy.adjustment);
      const changedLine = strategy.axis==='row'?0:1;
      for (const tile of changed) {
        assert.equal(tile[changedLine],Math.max(strategy.target[changedLine],strategy.known[changedLine]));
        assert.equal(tile[2],direction===1?'added':'removed');
      }
      assert.equal(tiles.length,Math.max(a*b,r*c));
      assert.equal(facts.feedback(strategy,{knownAnswer:r*c,operation:strategy.operation,adjustment:strategy.adjustment,answer:a*b}),'');
    }
  }
});

test('the supplied examples use the expected starting facts', () => {
  const cases = [
    [3,7,2,7],[4,6,5,6],[4,9,4,10],[5,6,5,5],[6,7,5,7],[6,6,5,6],
    [7,5,6,5],[7,9,7,10],[7,7,6,7],[8,6,8,5],[8,7,9,7],[8,8,9,8],
    [8,9,8,10],[9,5,10,5],[9,9,10,9],[9,12,10,12],[11,6,10,6],
    [11,11,10,11],[12,5,11,5],[12,9,12,10],[12,12,11,12],
    [12,3,11,3],[12,4,11,4],[12,6,11,6],[12,7,11,7],[12,8,11,8]
  ];
  for (const [a,b,r,c] of cases) assert.deepEqual(facts.bank.get([a,b].join(','))[0].known,[r,c],`${a} × ${b}`);
});

test('11-times anchors are bounded and commute, and demonstrated facts take priority', () => {
  for (let n=1;n<=10;n++) {
    assert(facts.isAnchor(11,n));
    assert(facts.isAnchor(n,11));
  }
  assert(!facts.isAnchor(11,11));
  assert(!facts.isAnchor(11,12));
  assert(!facts.isAnchor(12,11));
  const secure = new Set([facts.factKey(12,11)]);
  assert(facts.neighbours(12,12,secure).every(s=>s.demonstrated));
  assert.deepEqual(facts.neighbours(8,7,new Set([facts.factKey(7,7)]))[0].known,[7,7]);
  const alternate = facts.find(facts.bank.get('12,9'),11,9);
  assert.equal(alternate.knownAnswer,99);
  assert.equal(alternate.finalAnswer,108);
});

test('scaffolds start from an accessible fact and never use the target as a prerequisite', () => {
  const example = facts.bank.get('8,7')[0];
  assert.deepEqual(facts.scaffold(example).map(s=>s.target),[[9,7]]);
  for (const strategies of facts.bank.values()) for (const strategy of strategies) {
    const chain = facts.scaffold(strategy);
    if (strategy.anchor) {
      assert.equal(chain.length,0);
      continue;
    }
    if (!chain.length) {
      // Both routes out of the 12 × 12 corner use the target or its transpose.
      assert.deepEqual(strategy.known,[12,12]);
      assert.equal(strategy.targetAnswer,132);
      continue;
    }
    assert(facts.isAnchor(...chain[0].known));
    assert.deepEqual(chain.at(-1).target,strategy.known);
    const visited = new Set([String(strategy.target),String([...strategy.target].reverse()),String(chain[0].known)]);
    chain.forEach((step,i)=>{
      if (i) assert.deepEqual(chain[i-1].target,step.known);
      assert(!visited.has(String(step.target)));
      visited.add(String(step.target));
      assert.equal(Math.abs(step.target[0]-step.known[0])+Math.abs(step.target[1]-step.known[1]),1);
    });
  }
});

test('feedback identifies the operation, group value, starting fact and calculation errors', () => {
  const strategy = facts.bank.get('9,6')[0];
  const answer = {knownAnswer:60,operation:'−',adjustment:6,answer:54};
  assert.match(facts.feedback(strategy,{...answer,adjustment:1}),/Subtract 6, not 1/);
  assert.match(facts.feedback(strategy,{...answer,operation:'+'}),/one fewer row of 6/);
  assert.match(facts.feedback(strategy,{...answer,knownAnswer:61}),/starting fact/);
  assert.match(facts.feedback(strategy,{...answer,answer:55}),/Check 60 − 6/);
});
