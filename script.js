'use strict';

const levels = [
  ['Build It', 'Make equal groups and turn them into an array.', 'Getting started', 'grid'],
  ['Work It Out', 'Solve times-table facts with a visual model when you need it.', 'Getting started', '?'],
  ['Use What You Know', 'Use facts you know to work out new ones.', 'Building confidence', '+ −'],
  ['Break It Down', 'Split an array into two facts that are easier to multiply.', 'Building confidence', 'split'],
  ['Beyond 12', 'Multiply teen numbers by splitting them into ten and ones.', 'Challenge', '10+'],
  ['Tens and Ones', 'Use place value to multiply bigger numbers in your head.', 'Challenge', '×10']
];
const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const storageKey = 'multiplication-unlocked';
function readStorage() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { return {}; }
}
const saved = readStorage();
const preferences = { sound: false, reduce: false, dyslexia: false, keypad: false, labels: true, totals: false, ...saved.preferences };
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ preferences, progress: saved.progress })); } catch { /* Storage may be disabled. */ }
}
const prefs = [
  ['sound', 'Sound effects'], ['reduce', 'Reduce motion'], ['dyslexia', 'Dyslexia-friendly display'],
  ['keypad', 'On-screen number keypad'], ['labels', 'Show row and column labels'], ['totals', 'Show selected totals when a model is visible']
];
const checked = value => value ? ' checked' : '';
const opt = (value, label, current) => `<option value="${value}"${String(value) === String(current) ? ' selected' : ''}>${label}</option>`;
const btn = (label, action, extra = '') => `<button type="button" class="btn ${extra}" data-action="${action}">${label}</button>`;
const toggle = (label, action, on) => `<button type="button" class="btn" data-action="${action}" aria-pressed="${!!on}">${label}</button>`;
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const key = (r, c) => `${r},${c}`;
const title = (heading, intro, back = true) => `<div class="view-head">${back ? '<div class="actions"><button class="btn" type="button" data-action="home">← All levels</button></div>' : ''}<h1>${heading}</h1><p>${intro}</p></div>`;
const fact = (a, b) => `${a} × ${b}`;
const rectangle = (a, b, colour = 'blue') => new Map(range(1, a).flatMap(r => range(1, b).map(c => [key(r, c), colour])));
const difficulty = i => `<span class="dots" aria-hidden="true">${range(0,2).map(n => `<b class="${n <= Math.floor(i/2) ? 'on' : ''}"></b>`).join('')}</span>`;
const artwork = (i, icon) => i === 0 || i === 3 ? `<span class="mini-grid">${range(1,12).map(n => `<b class="${i === 3 && n > 8 ? 'alt' : ''}"></b>`).join('')}</span>` : icon;
let view = 'home', level = 0, session, question, model, teacher;
let config = { table: 'mixed', count: 10, support: 'demand', guided: false, timed: false, challenge: false };
const selectedTables = [[], []];
let activeInput, gesture, audio, modalType;

function applyPreferences() {
  document.body.classList.toggle('dyslexia', preferences.dyslexia);
  document.body.classList.toggle('reduce', preferences.reduce);
}
function chime() {
  if (!preferences.sound || !window.AudioContext) return;
  audio ||= new AudioContext();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = 630;
  gain.gain.setValueAtTime(.08, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .22);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + .23);
}
function render(focus = false) {
  document.querySelectorAll('.nav-btn').forEach(button => {
    const current = button.dataset.action === (view === 'teacher' ? 'teacher' : 'home');
    button.classList.toggle('active', current);
    if (current) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  let scroll;
  if (!focus) {
    const scroller = app.querySelector('.array-scroller');
    if (scroller) scroll = [scroller.scrollTop, scroller.scrollLeft];
  }
  activeInput = null;
  ({ home: renderHome, setup: renderSetup, play: renderPlay, teacher: renderTeacher, summary: renderSummary })[view]();
  if (scroll) app.querySelector('.array-scroller')?.scrollTo(scroll[1], scroll[0]);
  if (focus) app.focus();
}
function renderHome() {
  app.innerHTML = `<section class="hero" aria-labelledby="hero-title">
    <div><span class="eyebrow">◆ &nbsp; Primary maths · Years 2–4</span>
    <h1 id="hero-title">Multiplication<br><span>Unlocked</span></h1>
    <p class="tagline">Build it. Break it down. Work it out.</p>
    <p>Explore multiplication with interactive arrays, known facts and strategies you can do in your head.</p>
    <div class="actions">${btn('Start playing &nbsp; →','level-0','primary')}${btn('▣ &nbsp; Teacher mode','teacher')}</div></div>
    <div class="hero-visual" aria-hidden="true"><div class="hero-board"><div class="hero-grid">${range(1,24).map(n => `<span class="tile ${n > 18 ? 'orange' : 'blue'}"></span>`).join('')}</div><div class="hero-equation">4 × 6 = 24</div></div><span class="float times">×</span><span class="float plus">+</span><span class="float star">✦</span></div>
    </section>
    <section aria-labelledby="levels-title"><div class="section-heading"><div><h2 id="levels-title">Choose a level</h2><p>Start wherever you feel ready.</p></div><span class="level-count">6 levels</span></div>
    <div class="level-list">${levels.map(([name, desc, diff, icon], i) => `<button class="level-card" data-action="level-${i}"><span class="card-top"><span class="level-art" aria-hidden="true" style="--art:${['#e5f2ff','#e9edff','#fff0d7','#e7f5ff','#fff0dc','#e9efff'][i]}">${artwork(i,icon)}</span><span class="level-kicker">Level ${i+1}</span></span><h3>${name}</h3><p>${desc}</p><span class="card-bottom"><span class="difficulty">${difficulty(i)}${diff}</span><span class="card-arrow" aria-hidden="true">→</span></span></button>`).join('')}</div></section>`;
}
function renderSetup() {
  app.innerHTML = title(levels[level][0], levels[level][1]) + `<form id="setup" class="panel setup">
    <h2>Set up your practice</h2><p class="muted">Choose the facts and the amount of help you want.</p>
    <div class="form-grid">
      <label class="field">Level<select name="level">${levels.map(([n],i)=>opt(i,`${i+1}. ${n}`,level)).join('')}</select></label>
      ${level >= 2 ? `<label class="field">Times tables<select name="table">${opt('mixed','Mixed facts',config.table)}${range(level===2?1:2, level >= 4 ? 9 : 12).map(n=>opt(n,`${n} times table`,config.table)).join('')}</select></label>` : ''}
      <label class="field">Questions<select name="count">${[5,10,15,20].map(n=>opt(n,n,config.count)).join('')}</select></label>
      <label class="field">Scaffolds<select name="support">${[['full','Full support'],['partial','Partial support'],['demand','On-demand support'],['none','Independent']].map(([v,n])=>opt(v,n,config.support)).join('')}</select></label>
      <label class="field">Practice style<select name="guided">${opt('no','Independent practice',config.guided?'yes':'no')}${opt('yes','Guided practice',config.guided?'yes':'no')}</select></label>
      <label class="field">Timing<select name="timed">${opt('no','Untimed',config.timed?'yes':'no')}${opt('yes','Show elapsed time',config.timed?'yes':'no')}</select></label>
    </div>
    ${level < 2 ? `<fieldset class="table-picker" aria-describedby="table-help">
      <legend>Times tables</legend>
      <p id="table-help" class="help">Choose one or more tables. Leave all boxes unticked for mixed facts.</p>
      <div class="table-options">${range(2,12).map(n=>`<label><input type="checkbox" name="tables" value="${n}"${checked(selectedTables[level].includes(n))}> ${n}×<span class="sr-only"> table</span></label>`).join('')}</div>
    </fieldset>` : ''}
    <div class="checks">${[3,4].includes(level) ? `<label><input type="checkbox" name="challenge"${checked(config.challenge)}> ${level === 3 ? 'Find two different partitions' : 'Try a strategy using 20 groups'}</label>` : ''}</div>
    <button type="submit" class="btn primary">Start practice →</button>
    </form>`;
}
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function questionList() {
  const chosen = selectedTables[level] || [];
  const columns = level < 2 ? (chosen.length ? chosen : range(2,12))
    : config.table === 'mixed' ? range(level===2?1:2, level >= 4 ? 9 : 12) : [Number(config.table)];
  let rows = range(2,12);
  if (level === 2) rows = range(1,12);
  if (level === 3) rows = range(config.challenge ? 4 : 3,12);
  if (level === 4) rows = range(13,19);
  if (level === 5) rows = range(10,99);
  let pool = shuffle(rows.flatMap(a => columns.map(b => ({ a, b }))));
  if (level === 0) {
    const easy = pool.filter(({a,b}) => [2,5,10].includes(a) || [2,5,10].includes(b));
    const further = pool.filter(q => !easy.includes(q));
    pool = [...easy.slice(0, Math.ceil(config.count / 2)), ...further, ...easy.slice(Math.ceil(config.count / 2))];
  }
  if (chosen.length > 1) {
    const families = shuffle(columns.map(b => pool.filter(question => question.b === b)));
    pool = rows.flatMap((_, i) => families.map(family => family[i]));
  }
  if (level === 5 && config.table === 'mixed') {
    const round = pool.findIndex(q => q.a % 10 === 0);
    if (round > 2) pool.splice(2, 0, ...pool.splice(round, 1));
  }
  return range(0,config.count-1).map(i => pool[i % pool.length]);
}
function start(list = questionList()) {
  session = { list, results: [], index: 0, started: Date.now() };
  newQuestion();
}
function makeModel(rows=12, cols=12) {
  return { rows, cols, cells: new Map(), undo: [], colour: 'blue', labels: preferences.labels, totals: preferences.totals, area: false, split: 0, dragSplit: false, legends: [], guideRows: 0, guideCols: 0, cursor: [1,1], scroll: false };
}
function strategyFactors(a,b,strategy,size) {
  return strategy.columns ? [a,size] : [size,b];
}
function newQuestion() {
  const { a, b } = session.list[session.index];
  const stage = Math.min(2, Math.floor(3 * session.index / session.list.length));
  const support = config.support;
  const initialVisual = support === 'full' || support === 'partial';
  question = {
    a, b, stage, attempts: 0, scaffold: initialVisual, visible: level === 0 || level === 1 && support !== 'none' || initialVisual, values: {},
    guides: {}, done: false, message: '', strategy: {}, previousPartition: null,
    guidedMath: initialVisual && level >= 2,
    freeStrategy: false
  };
  if (level >= 4) {
    question.strategy = { first: Math.floor(a/10)*10, second: a%10, minus: false };
    if (stage === 2 && !config.guided) {
      question.visible = initialVisual && support === 'full';
      question.guidedMath = question.visible;
      question.scaffold = question.visible;
    }
  }
  if (level === 3) question.strategy = { first: Math.min(5,a-1), second: a-Math.min(5,a-1), minus: false };
  if ((level === 3 || level === 4) && config.challenge) {
    question.visible = true;
    question.guidedMath = true;
    question.scaffold = true;
    if (level === 4) {
      question.strategy = { first:20, second:20-a, minus:true };
      question.freeStrategy = true;
    }
  }
  model = makeModel(Math.max(12, a),12);
  if (level === 2) setupKnownFactQuestion();
  else if (level >= 2 && question.visible) applyStrategy();
  if (level === 1 && support === 'full') { model.cells = rectangle(a,b); question.guides.array = true; }
  if (level === 1 && (support === 'full' || support === 'partial')) {
    model.guideRows = a;
    model.guideCols = b;
    if (support === 'partial') { model.cells = rectangle(a,b); question.guides.array = true; }
    question.guides.rows = question.guides.cols = true;
  }
  if (level === 5) model.area = a >= 40;
  if (support === 'none') model.totals = false;
  if (question.visible && model.totals || config.guided) question.scaffold = true;
  view = 'play';
  render(true);
}
function applyStrategy() {
  const { a, b, strategy } = question;
  const { first, minus, columns } = strategy;
  const target = columns ? b : a;
  const [rows, cols] = strategyFactors(a,b,strategy,minus ? first : target);
  const split = minus ? target : first < target ? first : 0;
  model.rows = Math.max(12,rows);
  model.cols = Math.max(12,cols);
  model.split = columns ? 0 : split;
  model.columnSplit = columns ? split : 0;
  model.dragSplit = level === 3 || level >= 4 && !minus;
  model.cells = rectangle(rows,cols);
  for (const [position] of model.cells) {
    const index = Number(position.split(',')[columns ? 1 : 0]);
    if (split && index > split) model.cells.set(position,minus?'minus':'orange');
  }
  model.legends = [first,strategy.second].map((size,i)=>{
    const [aPart,bPart] = strategyFactors(a,b,strategy,size);
    return { colour:i===0?'blue':minus?'minus':'orange', a:aPart, b:bPart };
  });
}
function cellLabel(r,c,colour) {
  return `Row ${r}, column ${c}, ${({blue:'blue group',orange:'orange group',minus:'group to remove',added:'group to add',removed:'group to subtract'})[colour] || 'unshaded'}`;
}
function canPaint() { return view === 'teacher' || view === 'play' && !question.done && level < 2; }
function dividerBounds(axis = model.columnSplit ? 'column' : 'row') {
  if (view==='teacher' || level<2) return [1,model.rows-1];
  if (level===2) {
    const size = axis==='row' ? question.a : question.b;
    return [Math.max(1,size-1),Math.min(11,size)];
  }
  return [1,question.a-1];
}
function showDivider() {
  const [min,max] = dividerBounds();
  return model.dragSplit && (model.split || model.columnSplit) && min<max &&
    (view==='teacher' || !question.done);
}
function modelCellColour(r,c) {
  const colour = model.cells.get(key(r,c)) || '';
  return colour && view==='play' && level<2 && model.split && r>model.split ? 'orange' : colour;
}
function areaParts() {
  if (model.legends.length) return model.legends.filter(p=>p.a && p.b);
  const parts = [];
  for (const colour of ['blue','orange','minus']) {
    const points = [...model.cells].filter(([,value]) => value === colour).map(([position])=>position.split(',').map(Number));
    if (!points.length) continue;
    const rows = new Set(points.map(([r])=>r)).size;
    const cols = new Set(points.map(([,c])=>c)).size;
    const rectangular = arrayShape(new Map(points.map(([r,c])=>[key(r,c),colour])), rows, cols) === 'correct';
    parts.push({ colour, a:rows, b:cols, irregular:!rectangular, count:points.length });
  }
  return parts;
}
function arrayHTML() {
  if (model.area) {
    const parts = areaParts();
    const handle = view==='play' && level>=4 && showDivider() ?
      '<span class="drag-divider area-handle" aria-hidden="true" title="Drag to split the area">↔</span>' : '';
    return parts.length ? `<div class="area ${handle?'area-with-divider':''}" aria-label="Area model">${parts.map((p,i)=>`<div class="area-part ${p.colour}" style="flex:${p.count || p.a*p.b}">${p.irregular ? `${p.count} shaded squares` : fact(p.a,p.b)}${p.colour === 'minus' ? '<small>Remove</small>' : ''}${i===0?handle:''}</div>`).join('')}</div>` : '<p class="help">Shade squares in the array to build an area model.</p>';
  }
  const { rows, cols, labels, split } = model;
  const gridRow = (r, content) => `<div role="row" data-row="${r}" class="grid-row ${labels?'':'no-labels'} ${r>0&&(r-1)%10===0&&r>1?'group-start':''} ${r===split+1&&split?'partition':''}">${content}</div>`;
  const label = (n, guide, role) => `<span class="label ${guide?'guide':''}" role="${role}">${n || ''}</span>`;
  const header = labels ? gridRow(0,label(0,false,'columnheader')+range(1,cols).map(c=>label(c,c<=model.guideCols,'columnheader')).join('')) : '';
  const body = range(1,rows).map(r => {
    const cells = range(1,cols).map(c => {
      const colour = modelCellColour(r,c);
      const guide = r <= model.guideRows && c <= model.guideCols;
      const cursor = r===model.cursor[0] && c===model.cursor[1];
      return `<button type="button" role="gridcell" class="cell ${colour} ${model.columnSplit && c===model.columnSplit+1?'column-divider':''} ${guide?'guide':''}" data-r="${r}" data-c="${c}" aria-label="${cellLabel(r,c,colour)}" aria-selected="${!!colour}" tabindex="${cursor?0:-1}"></button>`;
    }).join('');
    const divider = showDivider() && split && r === split+1 ? '<span class="drag-divider" aria-hidden="true" title="Drag to split the array">↕</span>' : '';
    return gridRow(r,(labels ? label(r,r<=model.guideRows,'rowheader') : '') + cells + divider);
  }).join('');
  const columnHandle = showDivider() && model.columnSplit ?
    '<span class="drag-divider column-handle" aria-hidden="true" title="Drag to split the columns">↔</span>' : '';
  return `<div role="grid" class="${columnHandle?'column-split-grid':''}" aria-label="${rows} by ${cols} multiplication array" style="--cols:${cols};--split:${model.columnSplit || 0};--label-width:${labels?'27px':'0px'}">${columnHandle}${header}${body}</div>`;
}
function modelInfo() {
  const count = [...model.cells.values()].filter(c=>c !== 'minus' && c !== 'removed').length;
  const legends = model.legends.filter(p=>p.a && p.b).map(({colour,a,b})=>`<span><i class="swatch ${colour}" aria-hidden="true"></i> ${['minus','removed'].includes(colour)?'Remove ':colour==='added'?'Add ':''}${fact(a,b)}</span>`);
  return `<div class="legend">${legends.join('')}</div>${model.totals ? `<p class="count">${count} squares selected${model.legends.some(p=>['minus','removed'].includes(p.colour))?' after removal':''}</p>` : ''}${view==='play' && question.guides.counting ? `<p class="help">Count in ${question.b}s: ${range(1,question.a).map(n=>n*question.b).join(', ')}</p>` : ''}`;
}
function dividerHTML() {
  const columns = Boolean(model.columnSplit);
  const axis = columns ? 'column' : 'row';
  const [min,max] = dividerBounds(axis);
  const split = columns ? model.columnSplit : model.split;
  const chooseAxis = view==='play' && level===2 && model.dragSplit && !question.done ?
    `<label class="field">Move the divider along<select id="divider-axis">${opt('row','Rows',axis)}${opt('column','Columns',axis)}</select></label>` : '';
  const slider = showDivider() ? `<label class="field">Divide after ${axis} <span id="split-position">${split}</span><input type="range" id="split-range" min="${min}" max="${max}" value="${split}"></label>` : '';
  const note = chooseAxis && !slider ? `<p class="help">This ${axis} has one possible divider position. Try the other direction if you want to change the strategy.</p>` : '';
  return chooseAxis + slider + note;
}
function renderModel() {
  const paint = canPaint();
  const teacherMode = view === 'teacher';
  const head = teacherMode ? 'Whiteboard' : 'Your model';
  const controls = [
    ...(paint ? [toggle('Blue','blue',model.colour==='blue'),...(teacherMode?[toggle('Orange','orange',model.colour==='orange'),toggle('Remove','minus',model.colour==='minus')]:[]),toggle('Erase','erase',model.colour==='erase'),btn('Undo','undo'),btn('Clear grid','clear')] : []),
    ...(teacherMode || view==='play' && level===0 && !question.done ? [btn('↻ Rotate','rotate')] : []),
    ...(paint ? [toggle('Pan grid','scroll',model.scroll)] : []),
    toggle('Labels','labels',model.labels),
    ...(!teacherMode&&!question.done&&level<2&&config.support!=='none' ?
      [toggle('Divider','practice-divider',Boolean(model.split))] : []),
    ...(!teacherMode&&!question.done&&level>=4&&question.guidedMath&&!question.strategy.minus ?
      (question.customSplit ? [btn('Use tens and ones','reset-practice-split')]
        : !model.split ? [btn('Split rows','practice-divider')] : []) : []),
    ...(teacherMode || config.support!=='none' ? [toggle('Totals','totals',model.totals)] : []),
    ...(teacherMode || view==='play'&&level>=4 ? [toggle('Area model','area',model.area)] : [])
  ];
  return `<section class="panel model-panel ${!teacherMode&&level===2?'known-model':''}"><div class="model-head"><h2>${head}</h2><span class="pill">${model.rows} × ${model.cols} grid</span></div>
    <p class="help">${paint ? 'Tap or drag to shade squares. Use arrow keys and Space on a keyboard.' : 'Each row shows one equal group.'}</p>
    <div class="tools">${controls.join('')}</div><div id="divider-control">${dividerHTML()}</div>
    <div class="array-scroller ${!paint || model.scroll ? 'pan-grid' : ''}">${arrayHTML()}</div><div id="model-info">${modelInfo()}</div>
    </section>`;
}
function input(name, label, readOnly = false, fallback = '') {
  const value = readOnly && fallback !== '' ? fallback : question.values[name] ?? fallback;
  return `<input data-answer name="${name}" aria-label="${label}" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="${/^\d*$/.test(value)?value:''}"${readOnly || question.done?' readonly':''}>`;
}
const mathLine = text => `<div class="mathline">${text}</div>`;
function partitionPrompt(q, guided = false) {
  if (level<4) return '';
  if (q.strategy.minus) return guided ? 'Subtract the extra groups from the product.' : 'Start with 20 groups. How many groups must you remove?';
  if (q.customSplit) return guided ? 'Work out each product, then add them together.' : 'How does each part of the model match the equation?';
  if (level===4) return guided ? 'Work out the product for ten groups first, then the product for the ones.' : 'Think about how to split a teen number into ten and ones.';
  return guided ? 'Multiply the number of tens, then use place value to turn that result into groups of ten.' : 'Think in blocks of ten rows, then multiply the remaining ones.';
}
function fixedPartition(q) {
  return (!q.strategy.minus && (model.area || q.dividerChosen)) ||
    (config.support==='full' && (q.stage===0 || config.guided) && !q.freeStrategy);
}
function strategyHTML() {
  const {a,b,strategy} = question;
  const {first,second,minus} = strategy;
  const operation = minus ? '−' : '+';
  const knownFact = fact(first,b);
  const adjustmentFact = fact(second,b);
  const fixed = fixedPartition(question);
  let markup = '';
  if (level===3) markup += mathLine(`${a} = ${first} + ${second} &nbsp;·&nbsp; ${fact(a,b)} = (${fact(first,b)}) + (${fact(second,b)})`);
  if (level>=4) {
    markup += mathLine(`${a} = ${input('part1','First group count',fixed,fixed?first:'')} ${operation} ${input('part2','Second group count',fixed,fixed?second:'')}`);
    markup += mathLine(`${fact(a,b)} = (${input('factor1','First row factor',fixed,fixed?first:'')} × ${b}) ${operation} (${input('factor2','Second row factor',fixed,fixed?second:'')} × ${b})`);
    if (level===5) {
      markup += first%10===0 ?
        `<p class="help">${fact(first,b)} = ${first/10} × ${b} × 10. Each block of ten rows represents ${fact(10,b)}.</p>` :
        '<p class="help">Multiply both parts, then add the products. You can return to the tens-and-ones split at any time.</p>';
    }
  }
  markup += mathLine(`${knownFact} = ${input('product1','First partial product')}`);
  markup += mathLine(`${adjustmentFact} = ${input('product2','Second partial product')}`);
  markup += mathLine(`${input('combine1','First product in calculation')} ${operation} ${input('combine2','Second product in calculation')} = ${input('combined','Combined product')}`);
  return `<div class="steps" id="strategy-steps">${markup}</div>`;
}
function setupKnownFactQuestion() {
  const q = question;
  q.knownStage = Math.min(3,Math.floor(4*session.index/session.list.length));
  q.secureFacts = new Set(session.results.filter(r=>!r.attempts && !r.scaffold)
    .map(r=>KnownFacts.factKey(r.a,r.b)));
  q.neighbours = q.secureFacts.size ? KnownFacts.neighbours(q.a,q.b,q.secureFacts) : KnownFacts.bank.get(key(q.a,q.b));
  q.preferredKnown = q.neighbours[0];
  const distractor = [3,1,12].find(n=>Math.abs(n-q.b)>1);
  q.knownOptions = shuffle([...q.neighbours.map(s=>s.known),[q.a,distractor]]);
  q.visible = false;
  q.scaffold = false;
  if (q.knownStage<2) {
    q.chosenKnown = q.preferredKnown;
    showKnownModel(q.chosenKnown);
  }
}

function chosenKnownFact() {
  const q = question;
  if (q.knownStage<2) return q.preferredKnown;
  if (q.knownStage===2) return q.neighbours.find(s=>String(s.known)===q.values.knownChoice);
  return KnownFacts.find(q.neighbours,Number(q.values.knownA),Number(q.values.knownB));
}

function showKnownModel(strategy) {
  const [rows,cols] = strategy.target;
  const [knownRows,knownCols] = strategy.known;
  const colour = strategy.operation==='+' ? 'added' : 'removed';
  const changedRows = strategy.axis==='row';
  question.visible = question.scaffold = true;
  model.dragSplit = question.knownStage>=2;
  model.split = changedRows ? Math.min(rows,knownRows) : 0;
  model.columnSplit = changedRows ? 0 : Math.min(cols,knownCols);
  model.cells = new Map(KnownFacts.visual(strategy).map(([r,c,tone])=>[key(r,c),tone]));
  model.legends = [
    {colour:'blue',a:Math.min(rows,knownRows),b:Math.min(cols,knownCols)},
    {colour,a:changedRows?1:rows,b:changedRows?cols:1}
  ];
}

function knownChainHTML(strategy) {
  const chain = KnownFacts.scaffold(strategy,question.secureFacts);
  if (!chain.length) return strategy.anchor || strategy.demonstrated ? '' :
    '<p class="help">If you already know this fact, use it. You can also choose a different neighbouring fact.</p>';
  const anchor = chain[0];
  const steps = chain.map(s=>`<li>${fact(...s.target)} = ${s.knownAnswer} ${s.operation} ${s.adjustment} = ${s.finalAnswer}</li>`);
  return `<details class="known-chain"><summary>Build up to this known fact</summary><ol><li>${fact(...anchor.known)} = ${anchor.knownAnswer}</li>${steps.join('')}</ol></details>`;
}

function knownFactHTML() {
  const q = question;
  const stage = q.knownStage;
  const strategy = chosenKnownFact();
  const disabled = q.done?'disabled':'';
  let markup = '';
  if (stage===2) {
    markup += `<label class="field">Which known fact could help you?<select id="known-choice" ${disabled}>
      ${opt('','Choose a multiplication fact',q.values.knownChoice || '')}
      ${q.knownOptions.map(([a,b])=>opt(key(a,b),fact(a,b),q.values.knownChoice)).join('')}
      </select></label>`;
  }
  if (stage===3) {
    markup += mathLine(`I know that ${input('knownA','First factor of your known fact')} × ${input('knownB','Second factor of your known fact')} = ${input('knownProduct','Product of your known fact')}`);
  } else if (strategy) {
    markup += mathLine(`I know that ${fact(...strategy.known)} = ${strategy.knownAnswer}.`);
  }
  const showChain = strategy && (stage<3 || q.visible);
  markup += `<div id="known-chain">${showChain?knownChainHTML(strategy):''}</div>`;
  if (strategy || stage===3) {
    const startingValue = stage===3 ? input('startValue','Starting value') : strategy.knownAnswer;
    const operation = stage===0 ? strategy.operation : `<select id="known-operation" aria-label="Add or subtract" ${disabled}>${opt('','+ or −',q.values.operation||'')}${opt('+','+',q.values.operation)}${opt('−','−',q.values.operation)}</select>`;
    markup += `<p class="help">${stage===0?'What is the value of the whole group?':'Do you need one more group or one fewer group?'}</p>`;
    markup += mathLine(`So ${startingValue} ${operation} ${input('adjustment','Value of the row or column to add or subtract')} = ${input('answer','Your final answer')}`);
  }
  return `<div class="steps" id="strategy-steps">${markup}</div>`;
}

function validateKnownFact() {
  const q = question;
  const strategy = chosenKnownFact();
  if (!strategy) {
    return q.knownStage===2 && !q.values.knownChoice
      ? 'Choose a known multiplication fact first.'
      : 'Start with a neighbouring fact. Keep one factor the same and change the other by exactly 1.';
  }
  const knownAnswer = q.knownStage===3 ? Number(q.values.knownProduct) : strategy.knownAnswer;
  if (q.knownStage===3 && knownAnswer===strategy.knownAnswer && Number(q.values.startValue)!==knownAnswer) {
    return 'Use the product of your known fact as the starting value in the next line.';
  }
  const message = KnownFacts.feedback(strategy,{
    knownAnswer,
    operation:q.knownStage===0 ? strategy.operation : q.values.operation,
    adjustment:Number(q.values.adjustment),
    answer:Number(q.values.answer)
  });
  if (!message) q.chosenKnown = strategy;
  return message;
}
function keypad() {
  return preferences.keypad ? `<div class="keypad" role="group" aria-label="Number keypad">${range(0,9).map(i=>btn(i,`digit-${i}`)).join('')}${btn('⌫','digit-back')}</div>` : '';
}
function repeatedAddition() {
  const { a,b } = question;
  if (a>19) return `Think in blocks of ten rows of ${b}, then add the ones.`;
  return range(1,a).map(()=>b).join(' + ') + (question.done ? ` = ${a*b}` : ' = ?');
}
function renderPlay() {
  const q = question;
  const { a,b,done,visible } = q;
  const intro = partitionPrompt(q) || [
    `Can you show ${a} groups of ${b}? Shade ${a} rows with ${b} squares in each row.`,
    'Work out the answer. Each row has the same number of squares.',
    'What do you already know? Think about one more or one fewer row or column.',
    'Split the rows into two groups that are easy to multiply.'
  ][level];
  const hints = config.support === 'none' && level!==2 || done ? '' : `<div class="tools" aria-label="Scaffolds">
    ${level===2 ? (!visible ? btn('Show model','hint-model') : '')
      : level>0&&!visible?btn('Show model','hint-model'):''}
    ${level===1?[toggle('Guide rows','hint-rows',q.guides.rows),toggle('Guide columns','hint-cols',q.guides.cols),toggle('Fill array','hint-array',q.guides.array),toggle('Count in steps','hint-counting',q.guides.counting)].join(''):''}
    ${level<2?toggle('Repeated addition','hint-addition',q.guides.addition):''}
    ${level===4&&!config.challenge?btn(q.strategy.minus?'Use ten and ones':'Try near 20','teen-strategy'):''}
    ${btn('Show me','example')}</div>`;
  const seconds = Math.floor((Date.now()-session.started)/1000);
  app.innerHTML = title(levels[level][0], `Level ${level+1} · Multiplication practice`) +
    `<div class="progress-wrap"><div class="progress-label"><span>Question ${session.index+1} of ${session.list.length}</span><span>★ ${session.results.length+(done?1:0)} stars ${config.timed?` · <span id="timer">${seconds}s</span>`:''}</span></div><progress aria-label="Questions completed" max="${session.list.length}" value="${session.results.length+(done?1:0)}"></progress></div>
    <div class="play-layout ${visible?'':'single'}">${visible?renderModel():''}
      <section class="panel question-panel"><span class="eyebrow">${level===2?`Stage ${'ABCD'[q.knownStage]} · ${['Use a given fact','Choose the adjustment','Choose a known fact','Explain your strategy'][q.knownStage]}`:`Question ${session.index+1}`}</span><div class="equation">${fact(a,b)} = ${done?a*b:'?'}</div><p id="strategy-intro">${intro}</p>
      ${config.guided&&!done?`<p class="mathline" id="strategy-guide">${partitionPrompt(q,true) || [
        'Start by shading one row. Make each new row the same length.',
        'Try a fact you remember. If you are unsure, draw one equal group at a time.',
        'Try a 10 times fact, a square fact, a 5 times fact or a nearby 11 times fact. Could you add or remove rows or columns?',
        'Choose a split that gives you at least one multiplication fact you know.'
      ][level]}</p>`:''}
      <form id="answer-form" novalidate>
        ${level===2 ? knownFactHTML() : `${q.guidedMath?strategyHTML():''}
        <label class="field">${level===0?'How many squares are there altogether?':'Your answer'}${input('answer',level===0?'How many squares are there altogether?':'Your final answer')}</label>`}
        ${keypad()}
        <p class="feedback ${done?'correct':q.attempts?'error':''}" id="feedback" role="status">${q.message}</p>
        <div class="actions">${done?btn(session.index===session.list.length-1?'See my results →':'Next question →','next','primary'):'<button type="submit" class="btn primary">Check answer</button>'}</div>
      </form>${hints}
      ${q.guides.addition?`<p class="mathline">${repeatedAddition()}</p>`:''}
      </section></div>`;
}
function arrayShape(cells, a, b) {
  const chosen = [...cells.keys()].map(pos=>pos.split(',').map(Number));
  if (!chosen.length) return 'empty';
  const rows = new Map();
  chosen.forEach(([r,c])=>{ if (!rows.has(r)) rows.set(r,[]); rows.get(r).push(c); });
  const rowKeys = [...rows.keys()].sort((x,y)=>x-y);
  const widths = [...rows.values()].map(cols=>cols.length);
  if (widths.some(width=>width!==widths[0])) return 'unequal';
  const sortedColumns = [...rows.values()].map(cs=>cs.sort((x,y)=>x-y));
  const consecutive = nums => nums.every((n,i)=>i===0 || n===nums[i-1]+1);
  if (!consecutive(rowKeys) || sortedColumns.some(cs=>!consecutive(cs) || cs[0]!==sortedColumns[0][0])) return 'gaps';
  if (rows.size === a && widths[0] === b) return 'correct';
  if (rows.size === b && widths[0] === a) return 'reversed';
  return 'wrong';
}
function validate() {
  const q = question;
  const {a,b,strategy,values} = q;
  const {first,second,minus} = strategy;
  const known = strategyFactors(a,b,strategy,first);
  const adjustment = strategyFactors(a,b,strategy,second);
  const knownProduct = known[0]*known[1];
  const adjustmentProduct = adjustment[0]*adjustment[1];
  const removal = strategy.columns ? `${second} from each of the ${a} rows` : `${second} ${second===1?'group':'groups'} of ${b}`;
  const number = name => values[name] === '' || values[name] === undefined ? NaN : Number(values[name]);
  if (level===0) {
    const shape = arrayShape(model.cells,a,b);
    if (shape==='empty') return `Shade ${a} rows of ${b} to start your array.`;
    if (shape==='reversed') return `Your array has ${a*b} squares. Swapping the factors gives the same total. This time, can you show ${a} rows of ${b}?`;
    if (shape==='unequal') return `The rows have different numbers of squares. Give each row exactly ${b} squares.`;
    if (shape==='gaps') return 'Move the groups together so they make a rectangle with no gaps.';
    if (shape!=='correct') return model.cells.size===a*b ? `You have the right total. Rearrange it into ${a} rows with ${b} squares in each row.` : `Check the shape. Make ${a} rows with ${b} squares in each row.`;
  }
  if (q.guidedMath) {
    if (level>=4 && !fixedPartition(q)) {
      if (number('part1')!==first || number('part2')!==second) return minus ? 'Start with 20 groups. How many groups should you remove?' : q.customSplit ? 'Check the two parts shown by the divider. Together they must make the original number of rows.' : 'Split the number into its tens and ones. How many whole tens are there?';
      if (number('factor1')!==first || number('factor2')!==second) return `Use both parts of your partition. Multiply each part by ${b}.`;
    }
    if (number('product1')!==knownProduct) {
      if (level===5 && first%10===0 && number('product1')===first/10*b) return `You found ${first/10} × ${b}. These are groups of ten. Multiply that product by 10.`;
      return `Check ${fact(...known)}. Think of ${known[0]} groups of ${known[1]}.`;
    }
    if (number('product2')!==adjustmentProduct) return `Your first product is correct. Check ${fact(...adjustment)} before combining your answers.`;
    if (number('combine1')!==knownProduct || number('combine2')!==adjustmentProduct) return 'Bring your two partial products into the combining step in order.';
    if (number('combined')!==a*b) return minus ? `Remember to remove ${removal}.` : 'Both partial products are correct. Check their sum.';
  }
  const answer = number('answer');
  if (Number.isNaN(answer)) return 'Enter a number for your answer.';
  if (answer===a*b) return '';
  if (answer===a+b) return `That is ${a} + ${b}. Here you need ${a} equal groups of ${b}.`;
  if (minus && answer===knownProduct+adjustmentProduct && level>=2) return `This strategy removes ${removal}. Try subtracting that product.`;
  if (level>=4 && answer===knownProduct) return `You worked out ${fact(first,b)}. Remember to include the ${second} ${second===1?'group':'groups'} of ${b}.`;
  return `Check how many there are in ${a} equal groups of ${b}, then try again.`;
}
function checkAnswer() {
  const q = question;
  if (q.done) return;
  app.querySelectorAll('[data-answer]').forEach(el=>{ q.values[el.name]=el.value.trim(); });
  const message = level===2 ? validateKnownFact() : validate();
  if (message) {
    q.attempts++;
    q.message = message;
    const feedback = app.querySelector('#feedback');
    feedback.className = 'feedback error';
    feedback.textContent = message;
    return;
  }
  if (level===3 && config.challenge && q.previousPartition===null && q.a>3) {
    q.previousPartition = Math.min(q.strategy.first,q.strategy.second);
    q.values = {};
    q.message = 'That partition works! Move the divider to find two different group sizes, then work out the products again.';
    render();
    return;
  }
  if (level===3 && q.previousPartition!==null && q.previousPartition===Math.min(q.strategy.first,q.strategy.second)) {
    app.querySelector('#feedback').textContent = 'Those are the same two group sizes. Move the divider to try a different pair.';
    return;
  }
  q.done = true;
  if (level===2) {
    const strategy = q.chosenKnown;
    q.message = `I know that ${fact(...strategy.known)} = ${strategy.knownAnswer}, so I also know that ${fact(q.a,q.b)} = ${strategy.knownAnswer} ${strategy.operation} ${strategy.adjustment} = ${strategy.finalAnswer}. ★`;
  } else q.message = `You got it! ${fact(q.a,q.b)} = ${q.a*q.b}. ★`;
  chime();
  render();
  app.querySelector('[data-action=next]').focus();
}
function nextQuestion() {
  if (!question.done) return;
  const { a,b,attempts,scaffold,strategy,guidedMath } = question;
  const method = level===2 ? (question.chosenKnown.operation==='+'?'Adding one group':'Subtracting one group') : level===0 ? 'Equal groups and arrays' : !guidedMath ? 'Multiplication facts' : strategy.minus ? 'Subtracting a known fact' : level===3 || question.customSplit ? 'Partitioning an array' : 'Partitioning into tens and ones';
  session.results.push({a,b,attempts,scaffold,method});
  session.index++;
  if (session.index < session.list.length) newQuestion();
  else {
    saved.progress = { level:level+1, questions:session.results.length, firstTry:session.results.filter(r=>!r.attempts).length };
    save();
    view = 'summary';
    render(true);
  }
}
function renderSummary() {
  const results = session.results;
  const correct = results.filter(r=>r.attempts===0).length;
  const scaffolded = results.filter(r=>r.scaffold).length;
  const retry = results.filter(r=>r.attempts);
  const strategies = [...new Set(results.map(r=>r.method))].join(', ');
  const stat = (label,value) => `<div class="stat"><strong>${value}</strong>${label}</div>`;
  app.innerHTML = title('Practice complete!', `Level ${level+1} · ${levels[level][0]}`) + `<section class="panel summary">
    <h2>★ ${results.length+1} stars earned</h2><p>One star for each correct answer and a bonus star for finishing.</p>
    <div class="stat-grid">${stat('Questions completed',results.length)}${stat('First-attempt accuracy',Math.round(100*correct/results.length)+'%')}${stat('Corrected answers',retry.length)}${stat('Answered independently',results.length-scaffolded)}${stat('Used a scaffold',scaffolded)}${config.timed?stat('Elapsed time',Math.round((Date.now()-session.started)/1000)+'s'):''}</div>
    <p><strong>Facts to practise</strong><br>${retry.length?[...new Set(retry.map(r=>fact(r.a,r.b)))].join(', '):'You got every fact on the first try.'}</p>
    <p><strong>Strategies demonstrated</strong><br>${strategies}</p>
    <p><strong>Next step</strong><br>${retry.length?'Practise the facts above again and explain how you worked them out.':level<5?'Try the next level, or repeat this level with fewer hints.':'Explain two different mental strategies for one of these facts.'}</p>
    <div class="actions">${btn('Try again','again','primary')}${retry.length?btn('Practise missed facts','retry'):''}${level<5?btn('Next level →',`level-${level+1}`):''}${btn('Print summary','print')}${btn('Main menu','home')}</div>
    </section>`;
}
function openTeacher() {
  if (view !== 'teacher') {
    teacher = { a:7, b:5, rows:12, cols:12, blank:false, expressions:true, answers:false, step:0 };
    model = makeModel();
    model.dragSplit = true;
  }
  view = 'teacher';
  render(true);
}
function teacherExpressions() {
  if (!teacher.expressions || teacher.blank) return '';
  const {a,b,step,answers} = teacher;
  const parts = model.legends;
  const first = parts[0]?.a;
  const second = parts[1]?.a;
  const minus = parts[1]?.colour === 'minus';
  const operation = minus ? '−' : '+';
  const total = second !== undefined && first !== undefined ? (first + (minus ? -second : second))*b : a*b;
  let markup = mathLine(`${fact(a,b)} = ${answers?a*b:'?'}`);
  if (step>=1) markup += parts.length===2 ? mathLine(`${fact(first,b)} ${operation} ${fact(second,b)}`) : mathLine(`${a} equal groups with ${b} in each group`);
  if (step>=2 && parts.length===2) {
    markup += mathLine(`${fact(first,b)} = ${answers?first*b:'?'} &nbsp; and &nbsp; ${fact(second,b)} = ${answers?second*b:'?'}`);
    if (step>=3) markup += mathLine(`${answers?first*b:'?'} ${operation} ${answers?second*b:'?'} = ${answers?total:'?'}`);
  }
  return `<div class="steps teacher-steps" id="teacher-expressions">${markup}</div>`;
}
function renderTeacher() {
  const t = teacher;
  const previous = document.querySelector('#teacher-layout');
  const fullscreen = !!previous && document.fullscreenElement === previous;
  const content = `${renderModel()}<section class="panel question-panel">
    <h2>Demonstration controls</h2><p class="help">Set the calculation, then decide what to show.</p>
    <div class="tools">${toggle('Blank canvas','blank',t.blank)}${btn(fullscreen?'Exit full screen':'Full screen','fullscreen')}</div>
    <form id="teacher-form" class="teacher-controls">
      ${t.blank?'':`<label class="field">Number of groups<input type="number" name="a" value="${t.a}" min="1" max="99" required></label><label class="field">Squares in each group<input type="number" name="b" value="${t.b}" min="1" max="99" required></label>`}
      <label class="field">Grid rows<input type="number" name="rows" value="${t.rows}" min="1" max="99" required></label><label class="field">Grid columns<input type="number" name="cols" value="${t.cols}" min="1" max="99" required></label>
      <button class="btn primary" type="submit">Apply settings</button>
    </form>
    <div class="tools">${!t.blank ? btn('Shade calculation','teacher-shade') : ''}${btn('Add group','add-group')}${btn('Remove group','remove-group')}${toggle('Divider','teacher-divider',!!model.split)}${btn('Reset model','reset-teacher')}</div>
    ${t.blank?'':`<div class="tools">${toggle('Expressions','expressions',t.expressions)}${toggle('Answers','answers',t.answers)}${btn('Reveal next step','reveal')}${btn('Hide steps','hide-steps')}</div><div id="teacher-maths">${teacherExpressions()}</div>`}
    <p class="feedback" role="status" id="teacher-status"></p>
    </section>`;
  if (fullscreen && previous) previous.innerHTML = content;
  else app.innerHTML = title('Teacher mode','A whiteboard for exploring multiplication together.') + `<div id="teacher-layout" class="play-layout teacher-layout">${content}</div>`;
}
function teacherShade() {
  model.rows = teacher.rows = Math.max(model.rows,teacher.a);
  model.cols = teacher.cols = Math.max(model.cols,teacher.b);
  model.cells = rectangle(teacher.a,teacher.b);
  if (model.split) setSplit(model.split,false);
  else model.legends = [{ colour:'blue',a:teacher.a,b:teacher.b }];
}
function snapshot() {
  model.undo.push({
    rows:model.rows, cols:model.cols, cells:new Map(model.cells), split:model.split, dragSplit:model.dragSplit, legends:model.legends.map(p=>({...p})),
    cursor:[...model.cursor], teacher: view==='teacher'?{...teacher}:null
  });
  if (model.undo.length>75) model.undo.shift();
}
function updateModel() {
  const scroller = app.querySelector('.array-scroller');
  if (!scroller) return;
  const focus = document.activeElement?.classList.contains('cell');
  const { scrollTop, scrollLeft } = scroller;
  scroller.innerHTML = arrayHTML();
  if (focus) scroller.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  scroller.scrollTo(scrollLeft,scrollTop);
  app.querySelector('#model-info').innerHTML = modelInfo();
}
function selectDividerFact(axis,position) {
  const q = question;
  const target = axis==='row' ? q.a : q.b;
  const operation = position<target ? '+' : '−';
  const strategy = q.neighbours.find(s=>s.axis===axis && s.operation===operation);
  if (!strategy) return;
  q.chosenKnown = strategy;
  q.values = q.knownStage===2 ? {knownChoice:String(strategy.known)} :
    {knownA:String(strategy.known[0]),knownB:String(strategy.known[1])};
  q.message = '';
  showKnownModel(strategy);
}

function setSplit(raw, update = true, axis = model.columnSplit ? 'column' : 'row') {
  const [min,max] = dividerBounds(axis);
  if (max < min) return;
  const split = Math.max(min,Math.min(max,Number(raw)));
  if (view==='play' && level===2) {
    selectDividerFact(axis,split);
  } else {
    model.split = split;
    if (view==='play') {
      question.scaffold = true;
      if (level>=3) {
        question.strategy = { first:split,second:question.a-split,minus:false };
        if (level>=4) {
          question.dividerChosen = true;
          question.customSplit = split!==Math.floor(question.a/10)*10;
        }
        question.message = '';
        question.values = {};
        applyStrategy();
      }
    } else {
      for (const [pos,colour] of model.cells) {
        if (colour !== 'minus') model.cells.set(pos, Number(pos.split(',')[0]) <= split?'blue':'orange');
      }
      model.legends = [];
      const {a,b,blank} = teacher;
      if (!blank && split < a && arrayShape(model.cells,a,b)==='correct') {
        model.legends = [{colour:'blue',a:split,b},{colour:'orange',a:a-split,b}];
      }
    }
  }
  if (!update) return;
  updateModel();
  const slider = app.querySelector('#split-range');
  if (slider) slider.value = split;
  const splitPosition = app.querySelector('#split-position');
  if (splitPosition) splitPosition.textContent = split;
  if (view==='teacher') {
    if (!teacher.blank) app.querySelector('#teacher-maths').innerHTML = teacherExpressions();
  } else if (level>=2) {
    app.querySelector('#strategy-steps').outerHTML = level===2 ? knownFactHTML() : strategyHTML();
    activeInput = null;
    app.querySelector('#feedback').textContent = '';
    if (level>=3) app.querySelector('[name=answer]').value = '';
    if (level>=4) {
      app.querySelector('#strategy-intro').textContent = partitionPrompt(question);
      const guide = app.querySelector('#strategy-guide');
      if (guide) guide.textContent = partitionPrompt(question,true);
      const reset = app.querySelector('[data-action=reset-practice-split]');
      if (question.customSplit && !reset) app.querySelector('.model-panel .tools').insertAdjacentHTML('beforeend',btn('Use tens and ones','reset-practice-split'));
      if (!question.customSplit) reset?.remove();
    }
  }
}
function addGroup(remove) {
  const active = [...model.cells.keys()].map(pos=>Number(pos.split(',')[0]));
  const top = Math.max(0,...active);
  if (remove) {
    if (!top) return;
    snapshot();
    const faded = [...model.cells].some(([pos,colour])=>Number(pos.split(',')[0])===top && colour==='minus');
    for (const [pos] of model.cells) {
      if (Number(pos.split(',')[0])!==top) continue;
      if (faded) model.cells.delete(pos); else model.cells.set(pos,'minus');
    }
    model.legends = [];
    if (!teacher.blank && !faded && top===teacher.a+1) {
      const retained = new Map([...model.cells].filter(([,colour])=>colour!=='minus'));
      const removed = new Map([...model.cells].filter(([,colour])=>colour==='minus'));
      if (arrayShape(retained,teacher.a,teacher.b)==='correct' && arrayShape(removed,1,teacher.b)==='correct') {
        model.legends = [{colour:'blue',a:top,b:teacher.b},{colour:'minus',a:1,b:teacher.b}];
      }
    }
  } else if (top<99) {
    snapshot();
    const columns = teacher.blank ? model.cols : teacher.b;
    model.rows = teacher.rows = Math.max(model.rows,top+1);
    model.cols = teacher.cols = Math.max(model.cols,columns);
    for (const c of range(1,columns)) model.cells.set(key(top+1,c),model.colour==='blue'?'blue':'orange');
    model.legends = [];
    if (!teacher.blank && top+1===teacher.a && top>0 && arrayShape(model.cells,teacher.a,teacher.b)==='correct') {
      model.legends = [{colour:'blue',a:top,b:columns},{colour:'orange',a:1,b:columns}];
    }
  }
}
function rotate() {
  snapshot();
  model.cells = new Map([...model.cells].map(([pos,colour])=>[pos.split(',').reverse().join(','),colour]));
  [model.rows,model.cols] = [model.cols,model.rows];
  model.cursor.reverse();
  model.split = 0;
  model.legends = [];
  if (view==='teacher') {
    [teacher.a,teacher.b] = [teacher.b,teacher.a];
    [teacher.rows,teacher.cols] = [model.rows,model.cols];
  } else question.message = 'The rows became columns. The same number of squares is still shaded.';
}
function paintCell(r,c,colour) {
  const pos = key(r,c);
  if (colour==='erase') model.cells.delete(pos);
  else model.cells.set(pos,colour);
  model.legends = [];
  const cell = app.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
  if (cell) {
    const visibleColour = modelCellColour(r,c);
    cell.classList.remove('blue','orange','minus');
    if (visibleColour) cell.classList.add(visibleColour);
    cell.setAttribute('aria-label',cellLabel(r,c,visibleColour));
    cell.setAttribute('aria-selected',String(model.cells.has(pos)));
  }
}
function paintLine(from,to,colour) {
  const distance = Math.max(1,Math.abs(to[0]-from[0]),Math.abs(to[1]-from[1]));
  for (const i of range(1,distance)) {
    paintCell(Math.round(from[0]+(to[0]-from[0])*i/distance),Math.round(from[1]+(to[1]-from[1])*i/distance),colour);
  }
}
function setCursor(cell) {
  app.querySelector('.cell[tabindex="0"]')?.setAttribute('tabindex','-1');
  model.cursor = [Number(cell.dataset.r),Number(cell.dataset.c)];
  cell.tabIndex = 0;
}
app.addEventListener('pointerdown',event=>{
  if (event.button!==0 || gesture) return;
  const divider = event.target.closest('.drag-divider');
  const cell = event.target.closest('.cell');
  if (divider) {
    if (view==='teacher' || level<2) snapshot();
    const area = divider.closest('.area');
    gesture = {id:event.pointerId, divider:divider.classList.contains('column-handle')?'column':'row'};
    if (area) {
      gesture.area = { start:event.clientX, width:area.clientWidth, split:model.split };
    }
    app.setPointerCapture(event.pointerId);
    event.preventDefault();
  } else if (cell && canPaint() && !model.scroll) {
    snapshot();
    setCursor(cell);
    cell.focus({preventScroll:true});
    const [r,c] = model.cursor;
    const colour = model.cells.get(key(r,c))===model.colour?'erase':model.colour;
    gesture = {id:event.pointerId, last:[r,c],colour};
    app.setPointerCapture(event.pointerId);
    paintCell(r,c,colour);
    event.preventDefault();
  }
});
app.addEventListener('pointermove',event=>{
  if (gesture?.id!==event.pointerId) return;
  const target = document.elementFromPoint(event.clientX,event.clientY);
  if (gesture.area) {
    const {start,width,split} = gesture.area;
    const next = Math.max(1,Math.min(question.a-1,split+Math.round((event.clientX-start)*question.a/width)));
    if (next!==model.split) setSplit(next);
  } else if (gesture.divider) {
    const columns = gesture.divider==='column';
    const items = [...app.querySelectorAll(columns ? '.cell[data-r="1"]' : '.grid-row[data-row]:not([data-row="0"])')];
    if (!items.length) return;
    const coordinate = columns ? event.clientX : event.clientY;
    const item = items.find(element=>{
      const bounds = element.getBoundingClientRect();
      return coordinate <= (columns ? bounds.right : bounds.bottom);
    }) || items.at(-1);
    const [min,max] = dividerBounds(gesture.divider);
    const position = Number(columns ? item.dataset.c : item.dataset.row) - 1;
    const split = Math.max(min,Math.min(max,position));
    if (split !== (columns ? model.columnSplit : model.split)) setSplit(split,true,gesture.divider);
  } else {
    const cell = target?.closest('.cell');
    if (!cell) return;
    const point = [Number(cell.dataset.r),Number(cell.dataset.c)];
    paintLine(gesture.last,point,gesture.colour);
    gesture.last = point;
  }
});
function endGesture(event) {
  if (gesture?.id!==event.pointerId) return;
  gesture = null;
  const info = app.querySelector('#model-info');
  if (info) info.innerHTML = modelInfo();
  if (view==='teacher' && !teacher.blank) app.querySelector('#teacher-maths').innerHTML = teacherExpressions();
}
app.addEventListener('pointerup',endGesture);
app.addEventListener('pointercancel',endGesture);
app.addEventListener('lostpointercapture',endGesture);
app.addEventListener('keydown',event=>{
  const cell = event.target.closest('.cell');
  if (!cell || event.altKey || event.ctrlKey) return;
  const directions = {ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const [r,c] = model.cursor;
  const next = app.querySelector(`.cell[data-r="${r+direction[0]}"][data-c="${c+direction[1]}"]`);
  if (next) { setCursor(next); next.focus(); }
});
function showSettings() {
  modalType = 'settings';
  dialog.innerHTML = `<h2 id="dialog-title">Accessibility settings</h2><div class="checks">${prefs.map(([id,label])=>`<label><input type="checkbox" data-pref="${id}"${checked(preferences[id])}> ${label}</label>`).join('')}</div><div class="actions">${btn('Done','close-dialog','primary')}</div>`;
  dialog.showModal();
}
function showExample(step=0) {
  if (step===0) question.scaffold = true;
  modalType = 'example';
  const alternatives = [[4,5],[6,4],[9,4],[7,4],[14,4],[42,4]];
  let [a,b] = alternatives[level];
  if (a===question.a && b===question.b) b++;
  const first = [a,a,10,5,10,40][level];
  const second = level===2?1:a-first;
  const minus = level===2;
  const steps = level<2 ? [
    `Make ${a} equal rows with ${b} squares in each row.`,
    `Count in ${b}s: ${range(1,a).map(n=>n*b).join(', ')}.`,
    `So ${fact(a,b)} = ${a*b}.`
  ] : [
    minus?`Start with ten groups of ${b}, then remove one group of ${b}.`:`Split ${a} into ${first} and ${second} equal groups of ${b}.`,
    `Work out ${fact(first,b)} = ${first*b} and ${fact(second,b)} = ${second*b}.`,
    `Combine the products: ${first*b} ${minus?'−':'+'} ${second*b} = ${a*b}. So ${fact(a,b)} = ${a*b}.`
  ];
  const visual = level<2 ? `<div class="mini-example" style="--example-cols:${b}" aria-hidden="true">${range(1,a*b).map(()=>'<span class="tile blue"></span>').join('')}</div>` : `<div class="area"><div class="area-part blue" style="flex:${first}">${fact(first,b)}</div><div class="area-part ${minus?'removed':'orange'}" style="flex:${second}">${minus?'Remove ':''}${fact(second,b)}</div></div>`;
  dialog.innerHTML = `<h2 id="dialog-title" tabindex="-1">Worked example · ${fact(a,b)}</h2>${visual}<ol>${steps.slice(0,step+1).map(s=>`<li>${s}</li>`).join('')}</ol><div class="actions">${step<2?btn('Reveal next step',`example-step-${step+1}`,'primary'):''}${btn('Back to my question','close-dialog',step===2?'primary':'')}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('h2').focus();
}
function formConfig(form) {
  const data = new FormData(form);
  if (level < 2) selectedTables[level] = data.getAll('tables').map(Number);
  const table = data.get('table') ?? config.table;
  config = {
    table:Number(table)> (Number(data.get('level'))>=4?9:12)?'mixed':table,
    count:Number(data.get('count')), support:data.get('support'), guided:data.get('guided')==='yes',
    timed:data.get('timed')==='yes', challenge:data.has('challenge')
  };
  level = Number(data.get('level'));
}
app.addEventListener('submit',event=>{
  event.preventDefault();
  const form = event.target;
  if (form.id==='setup') { formConfig(form); start(); }
  if (form.id==='answer-form') checkAnswer();
  if (form.id==='teacher-form') {
    const data = new FormData(form);
    snapshot();
    if (!teacher.blank) {
      teacher.a = Number(data.get('a'));
      teacher.b = Number(data.get('b'));
    }
    teacher.rows = model.rows = Number(data.get('rows'));
    teacher.cols = model.cols = Number(data.get('cols'));
    for (const pos of model.cells.keys()) {
      const [r,c] = pos.split(',').map(Number);
      if (r>model.rows || c>model.cols) model.cells.delete(pos);
    }
    model.cursor = [1,1];
    model.legends = [];
    model.split = model.split<model.rows?model.split:0;
    teacher.step = 0;
    render();
  }
});
app.addEventListener('focusin',event=>{
  if (event.target.matches('[data-answer]:not([readonly])')) activeInput = event.target;
  if (event.target.matches('.cell')) setCursor(event.target);
  if (event.target.id==='split-range' && view==='teacher') snapshot();
});
app.addEventListener('input', event=>{
  const input = event.target;
  if (input.matches('[data-answer]')) question.values[input.name] = input.value = input.value.replace(/\D/g,'');
  if (view==='play' && level===2 && ['knownA','knownB'].includes(input.name) && question.visible) {
    const strategy = chosenKnownFact();
    const panel = app.querySelector('.model-panel');
    if (strategy) {
      showKnownModel(strategy);
      panel.outerHTML = renderModel();
    } else {
      question.visible = false;
      panel.remove();
      app.querySelector('.play-layout').classList.add('single');
      if (!app.querySelector('[data-action=hint-model]')) {
        app.querySelector('[aria-label=Scaffolds]').insertAdjacentHTML('afterbegin',btn('Show model','hint-model'));
      }
    }
    const chain = app.querySelector('#known-chain');
    if (chain) chain.innerHTML = strategy && question.visible ? knownChainHTML(strategy) : '';
  }
  if (input.id==='split-range') setSplit(input.value);
});
document.addEventListener('change',event=>{
  const input = event.target;
  if (input.dataset.pref) {
    preferences[input.dataset.pref] = input.checked;
    if (model && ['labels','totals'].includes(input.dataset.pref)) {
      model[input.dataset.pref] = input.checked && (input.dataset.pref==='labels' || view!=='play' || config.support!=='none');
      if (input.dataset.pref==='totals' && view==='play' && question.visible && model.totals) question.scaffold = true;
    }
    applyPreferences();
    save();
  }
  if (input.matches('#setup [name=level]')) { formConfig(input.form); render(); app.querySelector('[name=level]').focus(); }
  if (input.id==='divider-axis') {
    const axis = input.value;
    const strategy = question.neighbours.find(s=>s.axis===axis);
    const size = axis==='row' ? question.a : question.b;
    selectDividerFact(axis,strategy.operation==='+'?size-1:size);
    render();
    app.querySelector('#divider-axis').focus();
  }
  if (input.id==='known-operation') question.values.operation = input.value;
  if (input.id==='known-choice') {
    question.values = { knownChoice:input.value };
    question.message = '';
    question.chosenKnown = chosenKnownFact();
    if (question.chosenKnown && (question.visible || ['full','partial'].includes(config.support))) showKnownModel(question.chosenKnown);
    else if (question.visible) question.visible = false;
    render();
    app.querySelector('#known-choice').focus();
  }
});
dialog.addEventListener('close',()=>{
  if (modalType==='settings' && (view==='play' || view==='teacher')) render();
  modalType = null;
});
function hint(action) {
  const q = question;
  if (action==='model' && level===2) {
    const newChoice = q.knownStage===2 && !q.values.knownChoice ||
      q.knownStage===3 && !q.values.knownA && !q.values.knownB;
    const strategy = chosenKnownFact() || (newChoice ? q.preferredKnown : null);
    if (!strategy) {
      app.querySelector('#feedback').textContent = 'Choose a fact that changes just one row or one column, then show the model.';
      return;
    }
    if (q.knownStage===2 && newChoice) q.values.knownChoice = String(strategy.known);
    if (q.knownStage===3 && !q.values.knownA && !q.values.knownB) {
      [q.values.knownA,q.values.knownB] = strategy.known.map(String);
    }
    showKnownModel(strategy);
    render();
    return;
  }
  q.scaffold = true;
  if (action==='model') {
    q.visible = true;
    if (level>=2) {
      q.guidedMath = true;
      applyStrategy();
    }
  }
  if (action==='rows' || action==='cols') {
    q.visible = true;
    q.guides[action] = !q.guides[action];
    model.guideRows = q.guides.rows ? q.a : 0;
    model.guideCols = q.guides.cols ? q.b : 0;
  }
  if (action==='array') {
    q.visible = true;
    q.guides.array = !q.guides.array;
    snapshot();
    model.cells = q.guides.array?rectangle(q.a,q.b):new Map();
  }
  if (['counting','addition'].includes(action)) {
    q.guides[action] = !q.guides[action];
    if (action==='counting') q.visible = true;
  }
  render();
}
function changeModel(action) {
  if (['blue','orange','minus','erase'].includes(action)) model.colour = action;
  if (['area','labels','totals','scroll'].includes(action)) model[action] = !model[action];
  if (action==='totals' && view==='play' && model.totals) question.scaffold = true;
  if (action==='clear') {
    snapshot();
    model.cells.clear();
    model.legends = [];
  }
  if (action==='undo' && model.undo.length) {
    const old = model.undo.pop();
    if (old.teacher) teacher = old.teacher;
    delete old.teacher;
    Object.assign(model,old);
  }
  if (action==='rotate') rotate();
  render();
}
function teacherAction(action) {
  if (action==='fullscreen') {
    const fullscreen = document.fullscreenElement ? document.exitFullscreen() : app.querySelector('#teacher-layout').requestFullscreen?.();
    if (fullscreen) fullscreen.then(()=>render()).catch(()=>{ app.querySelector('#teacher-status').textContent='Full screen is unavailable in this browser window.'; });
    else app.querySelector('#teacher-status').textContent='Full screen is unavailable in this browser window.';
    return;
  }
  if (action==='blank') { snapshot(); teacher.blank = !teacher.blank; model.cells.clear(); model.split=0; model.legends=[]; teacher.step=0; }
  if (action==='teacher-shade') { snapshot(); teacherShade(); }
  if (action==='add-group' || action==='remove-group') addGroup(action==='remove-group');
  if (action==='teacher-divider') {
    snapshot();
    if (model.split) { model.split = 0; model.legends = []; }
    else setSplit(Math.min(5,teacher.a-1,model.rows-1),false);
  }
  if (action==='reset-teacher') {
    snapshot();
    Object.assign(model,{cells:new Map(), split:0, legends:[], area:false});
    teacher.step = 0;
    teacher.answers = false;
  }
  if (action==='expressions' || action==='answers') teacher[action] = !teacher[action];
  if (action==='reveal') { teacher.expressions=true; teacher.step=Math.min(3,teacher.step+1); }
  if (action==='hide-steps') teacher.step=0;
  render();
}
document.addEventListener('click',event=>{
  const cell = event.target.closest('.cell');
  if (cell && event.detail===0 && canPaint()) {
    setCursor(cell);
    snapshot();
    const [r,c] = model.cursor;
    paintCell(r,c,model.cells.get(key(r,c))===model.colour?'erase':model.colour);
    app.querySelector('#model-info').innerHTML = modelInfo();
    if (view==='teacher' && !teacher.blank) app.querySelector('#teacher-maths').innerHTML = teacherExpressions();
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (action==='home') { view='home'; render(true); }
  else if (action==='teacher') openTeacher();
  else if (action==='settings') showSettings();
  else if (action==='close-dialog') dialog.close();
  else if (action.startsWith('level-')) {
    level=Number(action.slice(6));
    if (level>=4 && Number(config.table)>9) config.table='mixed';
    config.challenge=false;
    view='setup';
    render(true);
  } else if (action==='next') nextQuestion();
  else if (action==='again') start(questionList());
  else if (action==='retry') {
    const unique = new Map(session.results.filter(r=>r.attempts).map(({a,b})=>[key(a,b),{a,b}]));
    start([...unique.values()]);
  } else if (action==='print') window.print();
  else if (action==='example') showExample();
  else if (action.startsWith('example-step-')) showExample(Number(action.slice(13)));
  else if (action.startsWith('hint-')) hint(action.slice(5));
  else if (action==='practice-divider') {
    if (level<2) {
      snapshot();
      if (model.split) model.split = model.dragSplit = 0;
      else {
        model.dragSplit = true;
        setSplit(Math.min(5,Math.max(1,question.a-1)),false);
      }
    } else setSplit(question.a>10?question.a-10:5,false);
    render();
  } else if (action==='reset-practice-split') {
    const first = Math.floor(question.a/10)*10;
    question.dividerChosen = true;
    question.message = '';
    question.customSplit = false;
    question.strategy = { first,second:question.a-first,minus:false };
    question.values = {};
    applyStrategy();
    render();
    (app.querySelector('#split-range') || app.querySelector('[data-action=practice-divider]'))?.focus();
  } else if (action==='teen-strategy') {
    const minus = !question.strategy.minus;
    question.dividerChosen = false;
    question.message = '';
    question.freeStrategy = minus;
    question.customSplit = false;
    question.strategy = minus ? {first:20,second:20-question.a,minus:true} : {first:10,second:question.a-10,minus:false};
    question.visible = question.guidedMath = question.scaffold = true;
    question.values = {};
    applyStrategy();
    render();
  } else if (action.startsWith('digit-')) {
    const field = activeInput || app.querySelector('[data-answer]:not([readonly])');
    if (!field) return;
    const digit = action.slice(6);
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    if (digit==='back') field.setRangeText('',start===end?Math.max(0,start-1):start,end,'end');
    else if (field.value.length-(end-start)<field.maxLength) field.setRangeText(digit,start,end,'end');
    field.focus();
    field.dispatchEvent(new Event('input',{bubbles:true}));
  } else if (['blue','orange','minus','erase','area','labels','totals','scroll','clear','undo','rotate'].includes(action)) changeModel(action);
  else if (view==='teacher') teacherAction(action);
  if (control.isConnected || dialog.open || ['home','teacher','next','again','retry'].includes(action) || action.startsWith('level-')) return;
  document.querySelector(`[data-action="${action}"]`)?.focus({preventScroll:true});
});
setInterval(()=>{
  const timer = document.querySelector('#timer');
  if (timer) timer.textContent = `${Math.floor((Date.now()-session.started)/1000)}s`;
},1000);
applyPreferences();
render();

