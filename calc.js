/* calc.js - 공학용 계산 엔진 (eval 미사용, UI와 분리) */
(function (root) {
  'use strict';

  function err(code) { var e = new Error(code); e.code = code; return e; }

  /* ---------- 토큰화 ---------- */
  function tokenize(src) {
    var s = String(src).replace(/\s+/g, '');
    var i = 0, out = [], m;
    while (i < s.length) {
      var rest = s.slice(i);
      if ((m = /^(\d+\.?\d*|\.\d+)(E[+\-−]?\d+)?/.exec(rest))) {
        out.push({ t: 'num', v: parseFloat(m[0].replace('−', '-')) });
        i += m[0].length; continue;
      }
      if ((m = /^(asin|acos|atan|sin|cos|tan|ln|log|abs)/.exec(rest))) {
        out.push({ t: 'fn', v: m[1] }); i += m[1].length; continue;
      }
      if (rest.indexOf('nPr') === 0 || rest.indexOf('nCr') === 0) {
        out.push({ t: 'op', v: rest.slice(0, 3) }); i += 3; continue;
      }
      if (rest.indexOf('Ans') === 0) { out.push({ t: 'ans' }); i += 3; continue; }
      var ch = s.charAt(i);
      if (ch === 'π') out.push({ t: 'num', v: Math.PI });
      else if (ch === 'e') out.push({ t: 'num', v: Math.E });
      else if (ch === '√') out.push({ t: 'fn', v: 'sqrt' });
      else if (ch === '∛') out.push({ t: 'fn', v: 'cbrt' });
      else if (ch === '+') out.push({ t: 'op', v: '+' });
      else if (ch === '-' || ch === '−') out.push({ t: 'op', v: '-' });
      else if (ch === '×' || ch === '*') out.push({ t: 'op', v: '*' });
      else if (ch === '÷' || ch === '/') out.push({ t: 'op', v: '/' });
      else if (ch === '^' || ch === '(' || ch === ')' || ch === '!' || ch === '%') out.push({ t: 'op', v: ch });
      else throw err('syntax');
      i++;
    }
    return out;
  }

  /* ---------- 수학 보조 ---------- */
  function snap(r) { return Math.abs(r) < 1e-15 ? 0 : r; }
  function isInt(n) { return n === Math.floor(n); }
  function fact(n) {
    if (n < 0 || !isInt(n) || n > 170) throw err('math');
    var r = 1;
    for (var i = 2; i <= n; i++) r *= i;
    return r;
  }
  function nPr(n, r) {
    if (!isInt(n) || !isInt(r) || n < 0 || r < 0 || r > n) throw err('math');
    var v = 1;
    for (var i = 0; i < r; i++) v *= (n - i);
    return v;
  }
  function nCr(n, r) {
    if (!isInt(n) || !isInt(r) || n < 0 || r < 0 || r > n) throw err('math');
    var k = Math.min(r, n - r), v = 1;
    for (var i = 1; i <= k; i++) v = v * (n - k + i) / i;
    return Math.round(v);
  }

  /* ---------- 계산 ---------- */
  // opt: { mode: 'DEG'|'RAD'|'GRAD', ans: number }
  // 반환: { ok:true, value } | { ok:false, error:'syntax'|'math'|'empty' }
  function evaluate(src, opt) {
    opt = opt || {};
    var mode = opt.mode || 'DEG', ans = opt.ans || 0;
    function toRad(x) { return mode === 'DEG' ? x * Math.PI / 180 : mode === 'GRAD' ? x * Math.PI / 200 : x; }
    function fromRad(x) { return mode === 'DEG' ? x * 180 / Math.PI : mode === 'GRAD' ? x * 200 / Math.PI : x; }

    function callFn(name, a) {
      switch (name) {
        case 'sin': return snap(Math.sin(toRad(a)));
        case 'cos': return snap(Math.cos(toRad(a)));
        case 'tan':
          if (Math.abs(Math.cos(toRad(a))) < 1e-14) throw err('math');
          return snap(Math.tan(toRad(a)));
        case 'asin': if (Math.abs(a) > 1) throw err('math'); return fromRad(Math.asin(a));
        case 'acos': if (Math.abs(a) > 1) throw err('math'); return fromRad(Math.acos(a));
        case 'atan': return fromRad(Math.atan(a));
        case 'ln': if (a <= 0) throw err('math'); return Math.log(a);
        case 'log': if (a <= 0) throw err('math'); return Math.log10(a);
        case 'abs': return Math.abs(a);
        case 'sqrt': if (a < 0) throw err('math'); return Math.sqrt(a);
        case 'cbrt': return Math.cbrt(a);
      }
      throw err('syntax');
    }

    try {
      var toks = tokenize(src);
      if (!toks.length) return { ok: false, error: 'empty' };
      var p = 0;
      var isOp = function (v) { var t = toks[p]; return !!t && t.t === 'op' && t.v === v; };
      var startsPrimary = function () {
        var t = toks[p];
        return !!t && (t.t === 'num' || t.t === 'fn' || t.t === 'ans' || (t.t === 'op' && t.v === '('));
      };
      var closeParen = function () {
        if (isOp(')')) p++;
        else if (p < toks.length) throw err('syntax'); // 입력 끝이면 자동으로 닫음
      };

      var expr = function () {
        var v = term();
        while (isOp('+') || isOp('-')) {
          var o = toks[p++].v, r = term();
          v = o === '+' ? v + r : v - r;
        }
        return v;
      };
      var term = function () {
        var v = unary();
        for (;;) {
          if (isOp('*')) { p++; v *= unary(); }
          else if (isOp('/')) { p++; var d = unary(); if (d === 0) throw err('math'); v /= d; }
          else if (startsPrimary()) { v *= unary(); } // 암시적 곱셈: 2π, 2(3), 3sin(30)
          else break;
        }
        return v;
      };
      var unary = function () {
        if (isOp('-')) { p++; return -unary(); }
        if (isOp('+')) { p++; return unary(); }
        return comb();
      };
      var comb = function () {
        var v = power();
        while (isOp('nPr') || isOp('nCr')) {
          var o = toks[p++].v, r = power();
          v = o === 'nPr' ? nPr(v, r) : nCr(v, r);
        }
        return v;
      };
      var power = function () {
        var b = postfix();
        if (isOp('^')) {
          p++;
          var r = Math.pow(b, unary());   // 오른쪽 결합, 2^-1 허용
          if (!isFinite(r)) throw err('math');
          return r;
        }
        return b;
      };
      var postfix = function () {
        var v = primary();
        for (;;) {
          if (isOp('!')) { p++; v = fact(v); }
          else if (isOp('%')) { p++; v = v / 100; }
          else break;
        }
        return v;
      };
      var primary = function () {
        var t = toks[p];
        if (!t) throw err('syntax');
        if (t.t === 'num') { p++; return t.v; }
        if (t.t === 'ans') { p++; return ans; }
        if (t.t === 'op' && t.v === '(') { p++; var v = expr(); closeParen(); return v; }
        if (t.t === 'fn') {
          p++;
          var a;
          if (isOp('(')) { p++; a = expr(); closeParen(); }
          else a = postfix();
          return callFn(t.v, a);
        }
        throw err('syntax');
      };

      var value = expr();
      if (p < toks.length) throw err('syntax');
      if (!isFinite(value)) throw err('math');
      return { ok: true, value: value };
    } catch (e) {
      if (e && e.code) return { ok: false, error: e.code };
      return { ok: false, error: 'syntax' };
    }
  }

  /* ---------- 숫자 표시 (유효숫자 12자리) ---------- */
  function format(v) {
    if (v === 0 || Object.is(v, -0)) return '0';
    var a = Math.abs(v);
    if (a >= 1e12 || a < 1e-9) {
      var parts = v.toExponential(11).split('e');
      var mant = parts[0].replace(/\.?0+$/, '');
      return mant + 'E' + parseInt(parts[1], 10);
    }
    var s = String(Number(v.toPrecision(12)));
    return s.replace('e', 'E').replace('E+', 'E');
  }

  var API = { evaluate: evaluate, format: format, tokenize: tokenize };
  root.SciCalc = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
