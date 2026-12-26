'use strict';

/**
 * Goal and text size for the plain tracker cards (framed art and icon-under). The page keeps
 * `window.icbX = { goal, scale }` and defines `window.icbRepaint()`; this script polls the two
 * local settings every 2 s and repaints when one changes. Plain ES5 (Meld rules).
 */
const STACK_CSS =
    '#cur{display:block}#bar{display:block;height:0;border-top:.07em solid currentColor;margin:.06em 0}' +
    '#goal{display:block;font-size:.62em;opacity:.92}';

function extrasScript(cardId) {
    return `
(function(){
  var id = ${JSON.stringify(cardId)};
  function get(url, pick){
    var q = new XMLHttpRequest();
    q.open('GET', url + '?_=' + new Date().getTime(), true);
    q.onreadystatechange = function(){
      if (q.readyState !== 4 || q.status !== 200) { return; }
      try { pick(JSON.parse(q.responseText)); } catch (e) { }
    };
    q.send();
  }
  function poll(){
    get('/api/card-goals', function(d){
      var v = d.goals[id];
      if (typeof v === 'number' && v !== window.icbX.goal) { window.icbX.goal = v; window.icbRepaint(); }
    });
    get('/api/card-text', function(d){
      var v = d.scales[id];
      if (typeof v === 'number' && v !== window.icbX.scale) { window.icbX.scale = v; window.icbRepaint(); }
    });
  }
  poll();
  setInterval(poll, 2000);
})();`;
}

module.exports = { STACK_CSS, extrasScript };
