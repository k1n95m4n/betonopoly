(function (root) {
  'use strict';

  /**
   * Sicherer rekursiver Abstiegs-Parser für arithmetische Ausdrücke (+, -, *, /, Klammern, Vorzeichen).
   * Verzicht auf dynamische Code-Ausführung -> 100 % CSP-konform für Ilias / Moodle / strenge Browser-Policies.
   */
  function tokenize(expr) {
    var s = String(expr || '').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (s.length > 160) throw new Error('Ausdruck zu lang');
    var tokens = [];
    var i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (ch === ' ' || ch === '\t' || ch === '\n') {
        i++;
        continue;
      }
      if ((ch >= '0' && ch <= '9') || ch === '.') {
        var start = i;
        var hasDot = false;
        while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
          if (s[i] === '.') {
            if (hasDot) throw new Error('Ungültige Dezimalzahl');
            hasDot = true;
          }
          i++;
        }
        var raw = s.slice(start, i);
        if (raw === '.') throw new Error('Ungültige Zahl');
        tokens.push({ type: 'num', value: parseFloat(raw) });
        continue;
      }
      if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '(' || ch === ')') {
        tokens.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      throw new Error('Unerlaubtes Zeichen: ' + ch);
    }
    return tokens;
  }

  function evaluateExpression(expr) {
    var tokens = tokenize(expr);
    if (!tokens.length) return 0;
    var pos = 0;

    function peek() {
      return pos < tokens.length ? tokens[pos] : null;
    }
    function consume() {
      return tokens[pos++];
    }

    function parseExpr() {
      var left = parseTerm();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        var op = consume().value;
        var right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      var left = parseUnary();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
        var op = consume().value;
        var right = parseUnary();
        if (op === '/') {
          if (right === 0) throw new Error('Division durch 0');
          left = left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        var op = consume().value;
        var val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      var tok = peek();
      if (!tok) throw new Error('Unerwartetes Ende');
      if (tok.type === 'num') {
        consume();
        return tok.value;
      }
      if (tok.type === 'op' && tok.value === '(') {
        consume();
        var inner = parseExpr();
        var closing = consume();
        if (!closing || closing.type !== 'op' || closing.value !== ')') {
          throw new Error('Schließende Klammer fehlt');
        }
        return inner;
      }
      throw new Error('Syntaxfehler');
    }

    var result = parseExpr();
    if (pos !== tokens.length) throw new Error('Unerwartete Zeichen am Ende');
    if (typeof result !== 'number' || !isFinite(result)) throw new Error('Kein endliches Ergebnis');
    return result;
  }

  function initCalculator(getActiveInput) {
    if (typeof document === 'undefined') return null;
    var disp = document.getElementById('calc-display');
    var keys = document.getElementById('calc-keys');
    var closeBtn = document.getElementById('btn-close-calc');
    var win = document.getElementById('calc-window');
    if (!disp || !keys) return null;

    var calcExpr = '';

    function formatResult(num) {
      if (!isFinite(num)) return 'Err';
      return String(Math.round(num * 10000) / 10000);
    }

    keys.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var act = btn.getAttribute('data-k');
      if (act === 'C') {
        calcExpr = '';
      } else if (act === 'BACK') {
        calcExpr = calcExpr === 'Err' ? '' : calcExpr.slice(0, -1);
      } else if (act === 'FYD') {
        if (calcExpr === 'Err') calcExpr = '';
        calcExpr += '(500/1.15)';
      } else if (act === 'C0315') {
        if (calcExpr === 'Err') calcExpr = '';
        calcExpr += '0.315';
      } else if (act === 'POW23') {
        try {
          var v = evaluateExpression(calcExpr || '0');
          if (v < 0) throw new Error('Negativ');
          calcExpr = formatResult(Math.pow(v, 2 / 3));
        } catch (err) {
          calcExpr = 'Err';
        }
      } else if (act === 'SQRT') {
        try {
          var v2 = evaluateExpression(calcExpr || '0');
          if (v2 < 0) throw new Error('Negativ');
          calcExpr = formatResult(Math.sqrt(v2));
        } catch (err) {
          calcExpr = 'Err';
        }
      } else if (act === '=') {
        try {
          calcExpr = formatResult(evaluateExpression(calcExpr || '0'));
        } catch (err) {
          calcExpr = 'Err';
        }
      } else if (act === 'INSERT') {
        var inp = typeof getActiveInput === 'function' ? getActiveInput() : null;
        if (inp && !inp.disabled && calcExpr && calcExpr !== 'Err') {
          try {
            var val = evaluateExpression(calcExpr);
            inp.value = Math.round(val * 100) / 100;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          } catch (err) {}
        }
      } else {
        if (calcExpr === 'Err') calcExpr = '';
        calcExpr += act;
      }
      disp.value = calcExpr || '0';
    });

    if (closeBtn && win) {
      closeBtn.addEventListener('click', function () {
        win.classList.add('hidden');
      });
    }

    return {
      reset: function () {
        calcExpr = '';
        disp.value = '0';
      },
      getExpression: function () {
        return calcExpr;
      }
    };
  }

  var CALC_PARSER = {
    evaluateExpression: evaluateExpression,
    initCalculator: initCalculator
  };

  root.CALC_PARSER = CALC_PARSER;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CALC_PARSER;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
