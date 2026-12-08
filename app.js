(function () {
  'use strict';

  var C = window.SciCalc;
  var $ = function (id) { return document.getElementById(id); };
  var STORE = 'sci-calc.v1';

  /* ---------- 키 배치 (5열) ---------- */
  // kind: digit | dot | op(이항) | post(후위) | term(항) | exp
  var ROWS = [
    [
      { act: 'second', label: '2nd', cls: 'fn toggle', aria: '두 번째 기능' },
      { label: 'sin', alt: 'sin⁻¹', ins: 'sin(', altIns: 'asin(', kind: 'term', cls: 'fn' },
      { label: 'cos', alt: 'cos⁻¹', ins: 'cos(', altIns: 'acos(', kind: 'term', cls: 'fn' },
      { label: 'tan', alt: 'tan⁻¹', ins: 'tan(', altIns: 'atan(', kind: 'term', cls: 'fn' },
      { label: '√', alt: '∛', ins: '√(', altIns: '∛(', kind: 'term', cls: 'fn', aria: '제곱근', altAria: '세제곱근' }
    ],
    [
      { label: 'x²', alt: 'x³', ins: '^2', altIns: '^3', kind: 'post', cls: 'fn', aria: '제곱', altAria: '세제곱' },
      { label: 'xʸ', alt: '10ˣ', ins: '^', altIns: '10^', kind: 'op', altKind: 'term', cls: 'fn', aria: '거듭제곱', altAria: '10의 x제곱' },
      { label: 'ln', alt: 'eˣ', ins: 'ln(', altIns: 'e^', kind: 'term', cls: 'fn', aria: '자연로그', altAria: 'e의 x제곱' },
      { label: 'log', alt: 'abs', ins: 'log(', altIns: 'abs(', kind: 'term', cls: 'fn', aria: '상용로그', altAria: '절댓값' },
      { label: 'n!', alt: '1/x', ins: '!', altIns: '1÷(', kind: 'post', altKind: 'term', cls: 'fn', aria: '계승', altAria: '역수' }
    ],
    [
      { label: '(', ins: '(', kind: 'term', cls: 'fn' },
      { label: ')', ins: ')', kind: 'close', cls: 'fn' },
      { label: 'π', alt: 'e', ins: 'π', altIns: 'e', kind: 'term', cls: 'fn', aria: '파이', altAria: '자연상수 e' },
      { label: 'nPr', alt: 'nCr', ins: 'nPr', altIns: 'nCr', kind: 'op', cls: 'fn', aria: '순열', altAria: '조합' },
      { label: 'EXP', ins: 'E', kind: 'exp', cls: 'fn', aria: '10의 거듭제곱 표기' }
    ],
    [
      { act: 'mc', label: 'MC', cls: 'mem', aria: '메모리 지우기' },
      { act: 'mr', label: 'MR', cls: 'mem', aria: '메모리 불러오기' },
      { act: 'mplus', label: 'M+', cls: 'mem', aria: '메모리에 더하기' },
      { act: 'mminus', label: 'M−', cls: 'mem', aria: '메모리에서 빼기' },
      { label: 'Ans', ins: 'Ans', kind: 'term', cls: 'mem', aria: '이전 결과' }
    ],
    [
      { label: '7', ins: '7', kind: 'digit' }, { label: '8', ins: '8', kind: 'digit' }, { label: '9', ins: '9', kind: 'digit' },
      { act: 'del', label: '⌫', cls: 'clr', aria: '한 칸 지우기' },
      { act: 'ac', label: 'AC', cls: 'clr', aria: '모두 지우기' }
    ],
    [
      { label: '4', ins: '4', kind: 'digit' }, { label: '5', ins: '5', kind: 'digit' }, { label: '6', ins: '6', kind: 'digit' },
      { label: '×', ins: '×', kind: 'op', cls: 'op', aria: '곱하기' }, { label: '÷', ins: '÷', kind: 'op', cls: 'op', aria: '나누기' }
    ],
    [
      { label: '1', ins: '1', kind: 'digit' }, { label: '2', ins: '2', kind: 'digit' }, { label: '3', ins: '3', kind: 'digit' },
      { label: '+', ins: '+', kind: 'op', cls: 'op', aria: '더하기' }, { label: '−', ins: '−', kind: 'op', cls: 'op', aria: '빼기' }
    ],
    [
      { label: '0', ins: '0', kind: 'digit' }, { label: '.', ins: '.', kind: 'dot', aria: '소수점' },
      { label: '%', ins: '%', kind: 'post', cls: 'op', aria: '퍼센트' },
      { act: 'eq', label: '=', cls: 'eq', aria: '계산' }
    ]
  ];

  /* ---------- 상태 ---------- */
  var st = { expr: '', evalExpr: '', result: '', err: '', justEval: false, second: false, mode: 'DEG', mem: 0, memSet: false, ans: 0, history: [] };

  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!s) return;
      if (['DEG', 'RAD', 'GRAD'].indexOf(s.mode) >= 0) st.mode = s.mode;
      if (isFinite(s.mem)) st.mem = s.mem;
      st.memSet = !!s.memSet;
      if (isFinite(s.ans)) st.ans = s.ans;
      if (Array.isArray(s.history)) st.history = s.history.slice(0, 50);
    } catch (e) { /* 무시 */ }
  }
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify({ mode: st.mode, mem: st.mem, memSet: st.memSet, ans: st.ans, history: st.history })); } catch (e) { /* 무시 */ }
  }

  /* ---------- 표시 ---------- */
  function pretty(s) {
    return s.replace(/asin/g, 'sin⁻¹').replace(/acos/g, 'cos⁻¹').replace(/atan/g, 'tan⁻¹');
  }

  function render() {
    var ex = $('expr');
    ex.textContent = st.justEval ? pretty(st.evalExpr) + ' =' : pretty(st.expr);
    ex.scrollLeft = ex.scrollWidth;

    var out = $('out'), text = '', cls = 'out';
    if (st.err) { text = st.err; cls += ' error'; }
    else if (st.justEval) { text = st.result; }
    else if (!st.expr) { text = '0'; }
    else {
      var r = C.evaluate(st.expr, { mode: st.mode, ans: st.ans });
      var worth = /[+−×÷^!%()]|sin|cos|tan|ln|log|abs|√|∛|π|e|nPr|nCr|Ans|E/.test(st.expr);
      if (r.ok && worth) { text = C.format(r.value); cls += ' preview'; }
      else text = ' ';
    }
    var len = text.length;
    if (!st.err) cls += len > 16 ? ' sm' : (len > 10 ? ' md' : '');
    out.className = cls;
    out.textContent = text;
    out.scrollLeft = 0;

    $('mode').textContent = st.mode;
    $('memInd').hidden = !st.memSet;
    $('keys').classList.toggle('second-on', st.second);
    var t = document.querySelector('.key.toggle'); if (t) t.classList.toggle('on', st.second);
    document.querySelectorAll('.key[data-alt]').forEach(function (b) {
      var k = b._k, a = st.second;
      b.textContent = a ? k.alt : k.label;
      b.setAttribute('aria-label', (a ? (k.altAria || k.alt) : (k.aria || k.label)));
    });
  }

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1300);
  }

  /* ---------- 입력 처리 ---------- */
  var OPCH = '+−×÷';
  function last() { return st.expr.slice(-1); }
  function openCount() { return (st.expr.match(/\(/g) || []).length - (st.expr.match(/\)/g) || []).length; }

  function startInput(kind) {
    st.err = '';
    if (st.justEval) {
      // 계산 직후: 연산자/후위 연산이면 Ans로 이어가고, 아니면 새로 시작
      if (kind === 'op' || kind === 'post') st.expr = 'Ans'; else st.expr = '';
      st.justEval = false; st.result = '';
    }
  }

  function insert(text, kind) {
    try { insertInner(text, kind); } finally { render(); }   // 무시된 입력에서도 화면을 항상 최신으로
  }

  function insertInner(text, kind) {
    startInput(kind);
    var l = last();
    if (kind === 'digit') { st.expr += text; }
    else if (kind === 'dot') {
      var seg = /[\d.]*$/.exec(st.expr)[0];
      if (seg.indexOf('.') >= 0) return;
      st.expr += '.';
    }
    else if (kind === 'exp') {
      var m = /[\d.]+(E[+−]?\d*)?$/.exec(st.expr);
      if (!m || m[1] !== undefined) return;     // 숫자 뒤에서 한 번만
      st.expr += 'E';
    }
    else if (kind === 'close') {
      if (openCount() <= 0 || !l || l === '(' || OPCH.indexOf(l) >= 0 || l === '^') return;
      st.expr += ')';
    }
    else if (kind === 'post') {
      if (!l || l === '(' || OPCH.indexOf(l) >= 0 || l === '^' || l === 'E') return;
      st.expr += text;
    }
    else if (kind === 'op') {
      var isSign = (text === '−' || text === '+');
      if (text === '^' || text === 'nPr' || text === 'nCr' || text === '×' || text === '÷') {
        if (!l || l === '(' || OPCH.indexOf(l) >= 0 || l === '^' || /(nPr|nCr)$/.test(st.expr)) {
          if (l && OPCH.indexOf(l) >= 0 && (text === '×' || text === '÷')) { st.expr = st.expr.slice(0, -1) + text; }
          return;
        }
        st.expr += text;
      } else if (isSign) {
        if (l && OPCH.indexOf(l) >= 0) {
          var prev = st.expr.slice(-2, -1);
          // 5×−3 처럼 곱셈·나눗셈 뒤 부호는 허용, 그 외는 연산자 교체
          if (text === '−' && (l === '×' || l === '÷')) st.expr += text;
          else if (prev && OPCH.indexOf(prev) >= 0 && (prev === '×' || prev === '÷')) st.expr = st.expr.slice(0, -2) + text;
          else st.expr = st.expr.slice(0, -1) + text;
        } else st.expr += text;
      }
    }
    else { st.expr += text; }  // term
  }

  var TOKEN_END = /(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|ln\(|log\(|abs\(|√\(|∛\(|nPr|nCr|Ans|[\s\S])$/;
  function del() {
    st.err = '';
    if (st.justEval) { st.justEval = false; st.result = ''; st.expr = st.evalExpr; }
    st.expr = st.expr.replace(TOKEN_END, '');
    render();
  }
  function allClear() { st.expr = ''; st.evalExpr = ''; st.result = ''; st.err = ''; st.justEval = false; render(); }

  function equals() {
    if (!st.expr) return;
    var r = C.evaluate(st.expr, { mode: st.mode, ans: st.ans });
    if (r.ok) {
      st.ans = r.value; st.result = C.format(r.value); st.evalExpr = st.expr; st.justEval = true; st.err = '';
      st.history.unshift({ e: st.expr, r: st.result });
      st.history = st.history.slice(0, 50);
      persist();
    } else if (r.error !== 'empty') {
      st.err = r.error === 'math' ? '수학 오류' : '구문 오류'; st.justEval = false;
    }
    render();
  }

  function currentValue() {
    if (st.justEval) return st.ans;
    if (!st.expr) return null;
    var r = C.evaluate(st.expr, { mode: st.mode, ans: st.ans });
    return r.ok ? r.value : null;
  }
  function numText(v) {
    var s = C.format(v);
    if (s.charAt(0) === '-') return '(−' + s.slice(1) + ')';
    return s;
  }

  function doAct(act) {
    switch (act) {
      case 'second': st.second = !st.second; render(); break;
      case 'del': del(); break;
      case 'ac': allClear(); break;
      case 'eq': equals(); break;
      case 'mc': st.mem = 0; st.memSet = false; persist(); render(); break;
      case 'mr': if (st.memSet) insert(numText(st.mem), 'term'); break;
      case 'mplus': case 'mminus':
        var v = currentValue();
        if (v == null) { toast('계산할 값이 없어요'); break; }
        st.mem += act === 'mplus' ? v : -v; st.memSet = true; persist(); render(); toast('메모리 ' + C.format(st.mem));
        break;
    }
  }

  function press(k) {
    try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) { /* 무시 */ }
    if (k.act) { doAct(k.act); return; }
    if (k.alt && st.second) { insert(k.altIns, k.altKind || k.kind); st.second = false; render(); return; }
    insert(k.ins, k.kind);
  }

  /* ---------- 키패드 생성 ---------- */
  var keysEl = $('keys');
  ROWS.forEach(function (row) {
    row.forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'key ' + (k.cls || '');
      b.textContent = k.label;
      b.setAttribute('aria-label', k.aria || k.label);
      if (k.alt) { b.setAttribute('data-alt', '1'); }
      b._k = k;
      b.addEventListener('click', function () { press(k); });
      keysEl.appendChild(b);
    });
  });

  $('mode').addEventListener('click', function () {
    st.mode = { DEG: 'RAD', RAD: 'GRAD', GRAD: 'DEG' }[st.mode];
    persist(); render();
  });

  /* ---------- 결과 복사 ---------- */
  async function copyOut() {
    var txt = st.justEval ? st.result : ($('out').className.indexOf('preview') >= 0 ? $('out').textContent : '');
    if (!txt || txt === '0') return;
    try { await navigator.clipboard.writeText(txt); toast('복사했어요'); } catch (e) { toast('복사할 수 없어요'); }
  }
  $('out').addEventListener('click', copyOut);
  $('out').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copyOut(); } });

  /* ---------- 기록 ---------- */
  function renderHist() {
    var ul = $('histList'); ul.textContent = '';
    if (!st.history.length) {
      var li = document.createElement('li'); li.className = 'hist-empty'; li.textContent = '아직 계산 기록이 없어요.'; ul.appendChild(li); return;
    }
    st.history.forEach(function (h) {
      var li = document.createElement('li');
      var e = document.createElement('button'); e.className = 'e'; e.type = 'button'; e.textContent = pretty(h.e);
      e.setAttribute('aria-label', '수식 불러오기: ' + h.e);
      e.addEventListener('click', function () { st.expr = h.e; st.justEval = false; st.err = ''; closeHist(); render(); });
      var r = document.createElement('button'); r.className = 'r'; r.type = 'button'; r.textContent = '= ' + h.r;
      r.setAttribute('aria-label', '결과 입력: ' + h.r);
      r.addEventListener('click', function () {
        var n = parseFloat(h.r.replace('−', '-'));
        closeHist();
        insert(isFinite(n) ? numText(n) : h.r, 'term');
      });
      li.appendChild(e); li.appendChild(r); ul.appendChild(li);
    });
  }
  function openHist() { renderHist(); $('histWrap').hidden = false; $('histClose').focus(); }
  function closeHist() { $('histWrap').hidden = true; $('histBtn').focus(); }
  $('histBtn').addEventListener('click', openHist);
  $('histClose').addEventListener('click', closeHist);
  $('histBackdrop').addEventListener('click', closeHist);
  $('histClear').addEventListener('click', function () { st.history = []; persist(); renderHist(); });

  /* ---------- 키보드 ---------- */
  var KEYMAP = {
    '0': ['0', 'digit'], '1': ['1', 'digit'], '2': ['2', 'digit'], '3': ['3', 'digit'], '4': ['4', 'digit'],
    '5': ['5', 'digit'], '6': ['6', 'digit'], '7': ['7', 'digit'], '8': ['8', 'digit'], '9': ['9', 'digit'],
    '.': ['.', 'dot'], ',': ['.', 'dot'],
    '+': ['+', 'op'], '-': ['−', 'op'], '*': ['×', 'op'], 'x': ['×', 'op'], '/': ['÷', 'op'], '^': ['^', 'op'],
    '(': ['(', 'term'], ')': [')', 'close'], '!': ['!', 'post'], '%': ['%', 'post'],
    's': ['sin(', 'term'], 'c': ['cos(', 'term'], 't': ['tan(', 'term'], 'l': ['ln(', 'term'], 'g': ['log(', 'term'],
    'r': ['√(', 'term'], 'p': ['π', 'term'], 'e': ['e', 'term'], 'a': ['Ans', 'term'], 'E': ['E', 'exp']
  };
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('histWrap').hidden) { if (e.key === 'Escape') closeHist(); return; }
    var t = e.target;
    if (t && (t.id === 'out') && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); return; }
    if (e.key === 'Backspace') { e.preventDefault(); del(); return; }
    if (e.key === 'Escape') { e.preventDefault(); allClear(); return; }
    var m = KEYMAP[e.key];
    if (m) { e.preventDefault(); insert(m[0], m[1]); }
  });

  /* ---------- PWA ---------- */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; $('install').hidden = false; });
  $('install').addEventListener('click', async function () {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (e) { /* 무시 */ }
    deferred = null; $('install').hidden = true;
  });
  window.addEventListener('appinstalled', function () { $('install').hidden = true; });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* 무시 */ }); });
  }

  loadState();
  render();
})();
