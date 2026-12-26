'use strict';

const mDomainHtml = require('../domain/html');
const mColorScript = require('./card-color-script');

/**
 * Animated "icon + number on it" look: the picture gently floats and glows with the live
 * count sitting on the picture (position from the card's valueBox, in % of the picture).
 * When the count changes the number pops and the picture hops. Opt in per card with
 * `layout: "icon-over"`; add `?anim=0` to the page address to switch the motion off.
 * Meld rules: plain ES5 in the page, XHR poll every 2 s, image in the static HTML.
 */
function renderIconOverCardPage(card, query) {
    const width = Math.max(100, Number(query.get('w')) || 320);
    const animated = query.get('anim') !== '0';
    const box = card.valueBox || { left: 25, top: 55, width: 50, height: 25 };
    const custom = /^#[0-9a-f]{3,8}$/i.test(card.valueColor || '');
    const color = custom ? card.valueColor : '#ffffff';
    const hasGoal = card.goal !== undefined && card.goal !== null;
    // With a goal the number is stacked like a fraction: collected on top, a line, the goal below.
    const stacked = (cur) =>
        hasGoal
            ? `<span id="cur">${cur}</span><span id="bar"></span><span id="goal">${Number(
                  card.goal
              ).toLocaleString('en-US')}</span>`
            : cur;
    const textScale = Number(card.textScale) > 0 ? Number(card.textScale) : 100;
    const float = animated ? 'animation:float 3.6s ease-in-out infinite;' : '';
    const glow = animated ? 'animation:glow 2.4s ease-in-out infinite;' : '';
    return `<!doctype html>
<html lang="en">
<head><script src="/js/client/local-api.js"></script>
<meta charset="utf-8">
<title>${mDomainHtml.escapeHtml(card.name)}</title>
<style>
  html,body{margin:0;padding:0;background:transparent;overflow:hidden}
  #wrap{position:relative;width:${width}px;padding:4% 0}
  #stage{position:relative;transform-origin:50% 90%;${float}}
  #stage.hop{animation:hop .6s ease-out}
  #stage img{width:100%;display:block;${glow}}
  #box{position:absolute;left:${box.left}%;top:${box.top}%;width:${box.width}%;height:${
        box.height
    }%;
       display:table;table-layout:fixed}
  #inner{display:table-cell;vertical-align:middle;text-align:center;white-space:nowrap;color:${color}}
  #num{display:inline-block;font-family:"Trebuchet MS","Segoe UI",Arial,sans-serif;font-weight:bold;
     color:inherit;line-height:1.05;
     text-shadow:0 3px 0 rgba(0,0,0,.9),0 0 10px rgba(0,0,0,.85),0 0 24px rgba(160,80,255,.7)}
  #zoom{display:inline-block;transform-origin:50% 50%;transform:scale(${textScale / 100})}
  #cur{display:block}
  #bar{display:block;height:0;border-top:.07em solid currentColor;margin:.06em 0}
  #goal{display:block;font-size:.62em;opacity:.92}
  #num.reached{color:#ffd54a}
  body.custom-color #num.reached{color:inherit}
  #num.pop{animation:pop .5s ease-out}
  html.still #stage,html.still #stage img,html.still #num{animation:none !important}
  @keyframes float{0%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-3.5%) rotate(1.5deg)}100%{transform:translateY(0) rotate(-1.5deg)}}
  @keyframes glow{0%{filter:drop-shadow(0 0 4px rgba(190,120,255,.35))}50%{filter:drop-shadow(0 0 16px rgba(220,160,255,.9))}100%{filter:drop-shadow(0 0 4px rgba(190,120,255,.35))}}
  @keyframes pop{0%{transform:scale(1)}35%{transform:scale(1.4)}100%{transform:scale(1)}}
  @keyframes hop{0%{transform:translateY(0) scale(1)}30%{transform:translateY(-9%) scale(1.06)}60%{transform:translateY(0) scale(.97)}100%{transform:translateY(0) scale(1)}}
</style>
</head>
<body>
<div id="wrap">
  <div id="stage">
    <img src="/resource-art/${encodeURIComponent(card.image)}" alt="${mDomainHtml.escapeHtml(
        card.name
    )}">
    <div id="box"><div id="inner" class="cc"><span id="zoom"><span id="num">${stacked(
        card.count == null ? '?' : card.count
    )}</span></span></div></div>
  </div>
</div>
<script>
(function(){
  var animated = ${animated ? 'true' : 'false'};
  var motion = true;
  var box = document.getElementById('box');
  var inner = document.getElementById('inner');
  var num = document.getElementById('num');
  var stage = document.getElementById('stage');
  var last = null;
  var goal = ${hasGoal ? Number(card.goal) : 'null'};
  var count = null;
  var zoom = document.getElementById('zoom');
  var textScale = ${textScale};
  function group(v){
    var s = String(v), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s.charAt(i) + out; c++;
      if (c % 3 === 0 && i > 0) { out = ',' + out; }
    }
    return out;
  }
  function paint(){
    var cur = count == null ? '?' : group(count);
    num.innerHTML = goal == null ? cur :
      '<span id="cur">' + cur + '</span><span id="bar"></span><span id="goal">' + group(goal) + '</span>';
    num.className = num.className.replace(/\\s*reached/, '');
    if (goal != null && count != null && count >= goal) { num.className += ' reached'; }
    size();
  }
  function pollGoal(){
    var g = new XMLHttpRequest();
    g.open('GET', '/api/card-goals?_=' + new Date().getTime(), true);
    g.onreadystatechange = function(){
      if (g.readyState !== 4 || g.status !== 200) { return; }
      try {
        var v = JSON.parse(g.responseText).goals[${JSON.stringify(card.id)}];
        if (typeof v === 'number' && v !== goal) { goal = v; paint(); }
      } catch (e) { }
    };
    g.send();
  }
  function pollAnim(){
    var a = new XMLHttpRequest();
    a.open('GET', '/api/card-anim?_=' + new Date().getTime(), true);
    a.onreadystatechange = function(){
      if (a.readyState !== 4 || a.status !== 200) { return; }
      try {
        var v = JSON.parse(a.responseText).anim[${JSON.stringify(card.id)}];
        if (typeof v === 'boolean' && v !== motion) {
          motion = v;
          document.documentElement.className = v ? '' : 'still';
        }
      } catch (e) { }
    };
    a.send();
  }
  function pollText(){
    var t = new XMLHttpRequest();
    t.open('GET', '/api/card-text?_=' + new Date().getTime(), true);
    t.onreadystatechange = function(){
      if (t.readyState !== 4 || t.status !== 200) { return; }
      try {
        var v = JSON.parse(t.responseText).scales[${JSON.stringify(card.id)}];
        if (typeof v === 'number' && v !== textScale) {
          textScale = v;
          zoom.style.transform = 'scale(' + (v / 100) + ')';
        }
      } catch (e) { }
    };
    t.send();
  }
  function size(){
    var h = box.offsetHeight;
    if (h <= 0) { return; }
    var fs = Math.round(h * (goal == null ? 0.78 : 0.46)), guard = 0;
    num.style.fontSize = fs + 'px';
    while ((num.offsetWidth > box.offsetWidth || (goal != null && num.offsetHeight > box.offsetHeight)) && fs > 8 && guard < 120) {
      fs -= 1; num.style.fontSize = fs + 'px'; guard++;
    }
  }
  function restart(el, name){
    el.className = el.className.replace(name, '').replace(/\\s+$/, '');
    void el.offsetWidth;
    el.className = (el.className ? el.className + ' ' : '') + name;
  }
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
            var c = list[i].count;
            count = c;
            paint();
            if (animated && motion && last !== null && c !== last) {
              restart(num, 'pop');
              restart(stage, 'hop');
            }
            last = c;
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
  pollText(); setInterval(pollText, 2000);
  pollAnim(); setInterval(pollAnim, 2000);
  pollGoal(); setInterval(pollGoal, 2000);
})();
</script>
<script>${mColorScript.colorPollScript(card.id)}</script>
</body></html>`;
}

Object.assign(exports, { renderIconOverCardPage });
