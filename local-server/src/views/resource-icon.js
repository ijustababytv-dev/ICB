'use strict';

const mDomainHtml = require('../domain/html');
const mColorScript = require('./card-color-script');
const mExtras = require('./card-extras-script');

/**
 * Simple "icon + number" look: a plain picture with the live count underneath.
 * Opt in per card with `layout: "icon-under"`; every other card keeps its framed art.
 * Meld rules: plain ES5, XHR poll every 2 s, image in the static HTML.
 */
function renderIconCardPage(card, query) {
    const width = Math.max(100, Number(query.get('w')) || 320);
    const custom = /^#[0-9a-f]{3,8}$/i.test(card.valueColor || '');
    const color = custom ? card.valueColor : '#ffffff';
    return `<!doctype html>
<html lang="en">
<head><script src="/js/client/local-api.js"></script>
<meta charset="utf-8">
<title>${mDomainHtml.escapeHtml(card.name)}</title>
<style>
  html,body{margin:0;padding:0;background:transparent;overflow:hidden}
  #wrap{position:relative;width:${width}px;text-align:center}
  #wrap img{width:100%;display:block}
  #num{font-family:"Trebuchet MS","Segoe UI",Arial,sans-serif;font-weight:bold;color:${color};
     font-size:${Math.round(
         width * 0.3
     )}px;line-height:1.15;padding-bottom:.1em;white-space:nowrap;margin-top:1%;
     text-shadow:0 3px 0 rgba(0,0,0,.85),0 0 14px rgba(0,0,0,.7),0 0 30px rgba(120,60,200,.6)}
  ${mExtras.STACK_CSS}
</style>
</head>
<body>
<div id="wrap">
  <img src="/resource-art/${encodeURIComponent(card.image)}" alt="${mDomainHtml.escapeHtml(
        card.name
    )}">
  <div id="num" class="cc">${card.count == null ? '?' : card.count}</div>
</div>
<script>
(function(){
  var num = document.getElementById('num');
  var wrap = document.getElementById('wrap');
  var base = Math.round(wrap.offsetWidth * 0.3);
  var count = null;
  window.icbX = { goal: null, scale: 100 };
  function group(v){
    var s = String(v), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s.charAt(i) + out; c++;
      if (c % 3 === 0 && i > 0) { out = ',' + out; }
    }
    return out;
  }
  function size(){
    var fs = Math.round(base * window.icbX.scale / 100), guard = 0;
    num.style.fontSize = fs + 'px';
    while (num.scrollWidth > wrap.offsetWidth && fs > 12 && guard < 120) {
      fs -= 2; num.style.fontSize = fs + 'px'; guard++;
    }
  }
  function paint(){
    var cur = count == null ? '?' : group(count);
    var g = window.icbX.goal;
    num.innerHTML = g == null ? cur :
      '<span id="cur">' + cur + '</span><span id="bar"></span><span id="goal">' + group(g) + '</span>';
    size();
  }
  window.icbRepaint = paint;
  function poll(){
    var x = new XMLHttpRequest();
    x.open('GET', '/api/resource-trackers?src=${encodeURIComponent(
        card.id
    )}&_=' + new Date().getTime(), true);
    x.onreadystatechange = function(){
      if (x.readyState !== 4 || x.status !== 200) { return; }
      try {
        var d = JSON.parse(x.responseText);
        var list = (d.resourceTrackers && d.resourceTrackers.cards) || [];
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === ${JSON.stringify(card.id)}) {
            count = list[i].count;
            paint();
            return;
          }
        }
      } catch (e) { }
    };
    x.send();
  }
  window.onload = size;
  size(); poll();
  setInterval(poll, 2000);
})();
</script>
<script>${mColorScript.colorPollScript(card.id)}</script>
<script>${mExtras.extrasScript(card.id)}</script>
</body></html>`;
}

Object.assign(exports, { renderIconCardPage });
