'use strict';

const mViewsCollection = require('./collection');
const mDomainHtml = require('../domain/html');
const mDomainColors = require('../domain/card-colors');
const mColorScript = require('./card-color-script');
const mExtras = require('./card-extras-script');
const mViewsResourceIcon = require('./resource-icon');
const mViewsResourceIconOver = require('./resource-icon-over');

/** Ship resource artwork in HTML and keep live values in the polling overlay. */
function renderResourceCardPage(card, query) {
    if (Array.isArray(card.slots)) return mViewsCollection.renderCollectionCardPage(card, query);
    if (card.layout === 'icon-under') return mViewsResourceIcon.renderIconCardPage(card, query);
    if (card.layout === 'icon-over') {
        return mViewsResourceIconOver.renderIconOverCardPage(card, query);
    }
    const width = Math.max(120, Number(query.get('w')) || 620);
    const box = card.valueBox || { left: 30, top: 45, width: 55, height: 30 };
    const hasSecondary = Boolean(card.secondary);
    // Light panels (cream/parchment art) can set 'valueColor' to a hex colour so the
    // number is dark and readable; every other card keeps the white glowing look.
    const custom = /^#[0-9a-f]{3,8}$/i.test(card.valueColor || '');
    const valueColor = custom ? card.valueColor : '#ffffff';
    const GLOWS = {
        light: '0 2px 0 rgba(255,255,255,.75),0 0 14px rgba(255,255,255,.6)',
        dark: '0 0 16px rgba(255,225,150,.85),0 0 40px rgba(255,170,60,.55),0 3px 6px rgba(0,0,0,.85)'
    };
    const textShadow = mDomainColors.isDark(valueColor) ? GLOWS.light : GLOWS.dark;
    // Cards with a 'secondary' count (e.g. Ramen Plush) show BOTH numbers as
    // text in the one existing blank box - "<cooked> Ramen Cooked VS <count>
    // Plushies" - instead of a bare number. Two independently-updated spans so
    // each number keeps its own thousands-separator grouping.
    const innerMarkup = hasSecondary
        ? `<span id="c1">${
              card.secondaryCount == null ? '?' : card.secondaryCount
          }</span> ${mDomainHtml.escapeHtml(card.secondary.label || 'Cooked')}` +
          ` <span class="vs">VS</span> <span id="n">${
              card.count == null ? '?' : card.count
          }</span> ${mDomainHtml.escapeHtml(card.secondary.primaryLabel || card.name)}`
        : `<span id="n">${card.count == null ? '?' : card.count}</span>`;
    // The pattern proven to render in Meld: image in the static HTML, plain ES5,
    // an XHR poll that only rewrites the number. Do not modernise this.
    return `<!doctype html>
<html lang="en">
<head><script src="/js/client/local-api.js"></script>
<meta charset="utf-8">
<title>${mDomainHtml.escapeHtml(card.name)}</title>
<style>
  html,body{margin:0;padding:0;background:transparent;overflow:hidden}
  #wrap{position:relative;width:${width}px}
  #wrap img{width:100%;display:block}
  #box{position:absolute;left:${box.left}%;top:${box.top}%;width:${box.width}%;height:${
        box.height
    }%;
       display:table;table-layout:fixed}
  #inner{display:table-cell;vertical-align:middle;text-align:center;white-space:nowrap}
  #inner{font-family:"Trebuchet MS","Segoe UI",Arial,sans-serif;font-weight:bold;color:${valueColor};
     font-size:${Math.round(width * (hasSecondary ? 0.05 : 0.09))}px;line-height:1.05;
     text-shadow:${textShadow}}
  .vs{font-size:.62em;opacity:.85;padding:0 .3em}
  #n{display:inline-block}${mExtras.STACK_CSS}
</style>
</head>
<body>
<div id="wrap">
  <img src="/resource-art/${encodeURIComponent(card.image)}" alt="${mDomainHtml.escapeHtml(
        card.name
    )}">
  <div id="box"><div id="inner" class="cc" data-auto-shadow="1">${innerMarkup}</div></div>
</div>
<script>
(function(){
  var hasSecondary = ${hasSecondary ? 'true' : 'false'};
  var box = document.getElementById('box');
  var inner = document.getElementById('inner');
  var n = document.getElementById('n');
  var count = null;
  window.icbX = { goal: null, scale: 100 };
  var c1 = hasSecondary ? document.getElementById('c1') : null;
  function group(v){
    var s = String(v), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s.charAt(i) + out; c++;
      if (c % 3 === 0 && i > 0) { out = ',' + out; }
    }
    return out;
  }
  function size(){
    var h = box.offsetHeight;
    if (h <= 0) { return; }
    var stacked = window.icbX.goal != null && !hasSecondary;
    var fs = Math.round(h * (hasSecondary ? 0.42 : stacked ? 0.40 : 0.70));
    inner.style.fontSize = fs + 'px';
    // Width-sensitive: the combined secondary text is a sentence, and a manual
    // total such as a profit can be many digits - shrink until it fits the box.
    var w = box.offsetWidth;
    var guard = 0;
    while ((inner.scrollWidth > w || (stacked && n.offsetHeight > h)) && fs > 8 && guard < 120) {
      fs -= 1;
      inner.style.fontSize = fs + 'px';
      guard++;
    }
  }
  function paint(){
    if (hasSecondary) { return; }
    var cur = count == null ? '?' : group(count);
    var g = window.icbX.goal;
    n.innerHTML = g == null ? cur :
      '<span id="cur">' + cur + '</span><span id="bar"></span><span id="goal">' + group(g) + '</span>';
    n.style.transform = window.icbX.scale === 100 ? '' : 'scale(' + (window.icbX.scale / 100) + ')';
    size();
  }
  window.icbRepaint = function(){ paint(); size(); };
  function poll(){
    var x = new XMLHttpRequest();
    x.open('GET', '/api/resource-trackers?src=${encodeURIComponent(
        card.id
    )}&_=' + new Date().getTime(), true);
    x.onreadystatechange = function(){
      if (x.readyState !== 4) { return; }
      if (x.status !== 200) { return; }
      try {
        var d = JSON.parse(x.responseText);
        var list = (d.resourceTrackers && d.resourceTrackers.cards) || [];
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === ${JSON.stringify(card.id)}) {
            count = list[i].count;
            if (hasSecondary) { n.innerHTML = (count == null ? '?' : group(count)); } else { paint(); }
            if (c1) { c1.innerHTML = (list[i].secondaryCount == null ? '?' : group(list[i].secondaryCount)); }
            size();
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
<script>${mColorScript.colorPollScript(card.id, GLOWS)}</script>
<script>${hasSecondary ? '' : mExtras.extrasScript(card.id)}</script>
</body></html>`;
}

// The ijustababyTV unicorn banner (2026-08-25). Native art is 1672x941 with an empty glass
// "readout" panel built into the frame - measured by eye with a pixel grid overlaid on the art
// (same method as every other frame skin in this project): the safe text-scrolling rectangle is
// left 258px, top 524px, width 1150px, height 122px of the 1672x941 original, i.e. as percentages
// left 15.43%, top 55.68%, width 68.78%, height 12.97%. Re-measure if the art is ever regenerated.

Object.assign(exports, { renderResourceCardPage });
