(function (root) {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderMathOnly(tex, displayMode) {
    var cleanTex = String(tex || '').trim();
    if (cleanTex.slice(0, 2) === '$$' && cleanTex.slice(-2) === '$$') {
      cleanTex = cleanTex.slice(2, -2).trim();
      displayMode = true;
    } else if (cleanTex.charAt(0) === '$' && cleanTex.charAt(cleanTex.length - 1) === '$') {
      cleanTex = cleanTex.slice(1, -1).trim();
    }
    if (root.katex && typeof root.katex.renderToString === 'function') {
      try {
        return root.katex.renderToString(cleanTex, {
          throwOnError: false,
          displayMode: !!displayMode,
          strict: 'ignore'
        });
      } catch (e) {
        return '<span class="mono">' + escapeHtml(cleanTex) + '</span>';
      }
    }
    return '<span class="mono">' + escapeHtml(cleanTex) + '</span>';
  }

  /**
   * Rendert Mischtext mit $$...$$ (Display-Math) und $...$ (Inline-Math) via KaTeX.
   */
  function renderRichText(str) {
    var input = String(str || '');
    if (!input) return '';
    // Erst $$...$$, dann $...$
    var re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
    var out = '';
    var lastIdx = 0;
    var match;
    while ((match = re.exec(input)) !== null) {
      if (match.index > lastIdx) {
        out += escapeHtml(input.slice(lastIdx, match.index));
      }
      if (match[1] !== undefined) {
        out += renderMathOnly(match[1], true);
      } else {
        out += renderMathOnly(match[2], false);
      }
      lastIdx = re.lastIndex;
    }
    if (lastIdx < input.length) {
      out += escapeHtml(input.slice(lastIdx));
    }
    return out;
  }

  /**
   * Zerlegt einen kurzen Canvas-Text in normale Segmente, Tiefstellungen (_...) und Hochstellungen (^...).
   */
  function tokenizeCanvasMath(text) {
    var tokens = [];
    var s = String(text || '');
    var re = /([A-Za-zα-ωΑ-ΩØΣ]+)_([A-Za-z0-9,]+)|([A-Za-zα-ωΑ-ΩØΣ0-9)]+)\^([0-9./-]+)/g;
    var last = 0;
    var m;
    while ((m = re.exec(s)) !== null) {
      if (m.index > last) {
        tokens.push({ kind: 'plain', text: s.slice(last, m.index) });
      }
      if (m[1] !== undefined) {
        tokens.push({ kind: 'base', text: m[1] });
        tokens.push({ kind: 'sub', text: m[2] });
      } else {
        tokens.push({ kind: 'base', text: m[3] });
        tokens.push({ kind: 'sup', text: m[4] });
      }
      last = re.lastIndex;
    }
    if (last < s.length) {
      tokens.push({ kind: 'plain', text: s.slice(last) });
    }
    return tokens;
  }

  /**
   * Zeichnet Canvas-Beschriftungen mit echten typografischen Tief-/Hochstellungen ohne Unterstriche.
   */
  function drawMathCanvas(ctx, text, x, y, opts) {
    opts = opts || {};
    var baseFont = opts.font || ctx.font || 'bold 12px Consolas, monospace';
    var align = opts.align || ctx.textAlign || 'left';
    var mSize = baseFont.match(/(\d+(?:\.\d+)?)px/);
    var pxSize = mSize ? parseFloat(mSize[1]) : 12;
    var subSize = Math.max(8, Math.round(pxSize * 0.72));
    var subFont = baseFont.replace(/(\d+(?:\.\d+)?)px/, subSize + 'px');

    var tokens = tokenizeCanvasMath(text);

    ctx.save();
    // Gesamtbreite messen für center/right alignment
    var totalW = 0;
    for (var i = 0; i < tokens.length; i++) {
      ctx.font = (tokens[i].kind === 'sub' || tokens[i].kind === 'sup') ? subFont : baseFont;
      totalW += ctx.measureText(tokens[i].text).width;
    }

    var curX = x;
    if (align === 'center') curX = x - totalW / 2;
    else if (align === 'right') curX = x - totalW;

    ctx.textAlign = 'left';
    for (var j = 0; j < tokens.length; j++) {
      var tk = tokens[j];
      if (tk.kind === 'sub') {
        ctx.font = subFont;
        ctx.fillText(tk.text, curX, y + Math.round(pxSize * 0.30));
      } else if (tk.kind === 'sup') {
        ctx.font = subFont;
        ctx.fillText(tk.text, curX, y - Math.round(pxSize * 0.38));
      } else {
        ctx.font = baseFont;
        ctx.fillText(tk.text, curX, y);
      }
      curX += ctx.measureText(tk.text).width;
    }
    ctx.restore();
  }

  root.MATH_RENDER = {
    escapeHtml: escapeHtml,
    renderMathOnly: renderMathOnly,
    renderRichText: renderRichText,
    drawMathCanvas: drawMathCanvas
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.MATH_RENDER;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
