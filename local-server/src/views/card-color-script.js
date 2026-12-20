'use strict';

/**
 * The little script every tracker page shares so a colour picked on the dashboard shows on
 * stream within 2 seconds. Any element with class "cc" gets the card's colour; one that also
 * has data-auto-shadow picks a light or dark glow to stay readable. Output is plain ES5
 * (Meld rules: XHR poll every 2 s, no arrow functions / let / const / template strings).
 */
function colorPollScript(cardId, glows) {
    const light = glows && glows.light ? glows.light : 'none';
    const dark = glows && glows.dark ? glows.dark : 'none';
    return `
(function(){
  var cardId = ${JSON.stringify(cardId)};
  var lightGlow = ${JSON.stringify(light)};
  var darkGlow = ${JSON.stringify(dark)};
  var shown = null;
  function lum(h){
    return (0.299 * parseInt(h.substr(1, 2), 16) + 0.587 * parseInt(h.substr(3, 2), 16) +
      0.114 * parseInt(h.substr(5, 2), 16)) / 255;
  }
  function apply(c){
    var els = document.querySelectorAll('.cc');
    for (var i = 0; i < els.length; i++) {
      els[i].style.color = c;
      if (els[i].getAttribute('data-auto-shadow')) {
        els[i].style.textShadow = lum(c) < 0.55 ? lightGlow : darkGlow;
      }
    }
  }
  function pollColor(){
    var q = new XMLHttpRequest();
    q.open('GET', '/api/card-colors?_=' + new Date().getTime(), true);
    q.onreadystatechange = function(){
      if (q.readyState !== 4 || q.status !== 200) { return; }
      try {
        var d = JSON.parse(q.responseText);
        var v = d.colors[cardId];
        if (typeof v === 'string' && v !== shown) {
          shown = v; apply(v);
          // her own pick beats the gold "goal reached" colour
          document.body.className = v !== d.defaults[cardId] ? 'custom-color' : '';
        }
      } catch (e) { }
    };
    q.send();
  }
  pollColor();
  setInterval(pollColor, 2000);
})();`;
}

module.exports = { colorPollScript };
