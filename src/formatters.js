(function (root) {
  'use strict';

  function formatEuro(val) {
    var num = Number(val) || 0;
    var sign = num < 0 ? '−' : '';
    var abs = Math.abs(Math.round(num));
    return sign + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
  }

  function formatEuroShort(val) {
    var num = Number(val) || 0;
    if (Math.abs(num) >= 1000) {
      return Math.round(num / 1000) + 'k €';
    }
    return Math.round(num) + ' €';
  }

  var FORMATTERS = {
    formatEuro: formatEuro,
    formatEuroShort: formatEuroShort
  };

  root.FORMATTERS = FORMATTERS;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FORMATTERS;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
