'use strict';
// Gingerbread Starting Soon: scenery effects (fit, twinkle bulbs, window snow, fire flicker).
// Plain ES5 for Meld's embedded browser. window.GBFX.set(flags) turns effects on and off.
(function () {
    var stage = document.getElementById('stage');
    var scale = 1;

    function $(id) {
        return document.getElementById(id);
    }

    /* fit the 1672x941 art to the layer (1920x1080 in Meld), cropping the edges like the original */
    function fit() {
        scale = Math.max(window.innerWidth / 1672, window.innerHeight / 941);
        stage.style.transform = 'scale(' + scale + ') translate(-50%,-50%)';
        sizeSnow();
    }

    /* twinkling bulbs: [x, y, size] measured on the art */
    var BULBS = [
        [1024, 29, 81],
        [618, 46, 76],
        [814, 22, 55],
        [905, 26, 53],
        [1144, 448, 46],
        [961, 40, 42],
        [554, 546, 42],
        [866, 47, 33],
        [735, 36, 32],
        [107, 179, 27],
        [524, 445, 25],
        [288, 356, 24],
        [999, 51, 22],
        [51, 279, 22],
        [94, 53, 21],
        [108, 237, 21],
        [127, 285, 21],
        [213, 329, 19],
        [943, 486, 19],
        [50, 27, 18],
        [154, 376, 18],
        [210, 396, 18],
        [723, 488, 18],
        [1422, 5, 17],
        [17, 128, 17],
        [1036, 472, 17],
        [187, 392, 16],
        [1107, 497, 16],
        [1381, 21, 15],
        [474, 39, 15],
        [28, 226, 15],
        [617, 458, 15],
        [1124, 41, 14],
        [159, 157, 14],
        [197, 377, 14],
        [1140, 553, 14],
        [849, 30, 13],
        [1351, 40, 13],
        [673, 49, 13],
        [234, 55, 13],
        [1254, 67, 13],
        [138, 72, 13],
        [166, 73, 13],
        [77, 187, 13],
        [6, 207, 13],
        [152, 232, 13],
        [535, 9, 12],
        [1130, 20, 12],
        [258, 37, 12],
        [761, 36, 12],
        [913, 48, 12],
        [354, 72, 12],
        [1282, 80, 12],
        [329, 84, 12],
        [265, 405, 12],
        [495, 449, 12],
        [598, 527, 12],
        [121, 4, 11],
        [1043, 20, 11],
        [1179, 43, 11],
        [719, 50, 11],
        [701, 53, 11],
        [1308, 68, 11],
        [381, 89, 11],
        [187, 250, 11],
        [7, 292, 11],
        [222, 349, 11],
        [241, 349, 11],
        [268, 365, 11],
        [628, 30, 10],
        [420, 76, 10],
        [292, 249, 10],
        [291, 277, 10],
        [27, 396, 10],
        [737, 476, 10],
        [1055, 533, 10],
        [529, 557, 10],
        [100, 8, 9],
        [592, 24, 9],
        [822, 43, 9],
        [1237, 76, 9],
        [1175, 443, 9],
        [1401, 29, 8],
        [76, 263, 8],
        [233, 316, 8],
        [582, 490, 8],
        [698, 495, 8],
        [1146, 495, 8],
        [1024, 531, 8],
        [791, 47, 7],
        [68, 236, 7],
        [30, 269, 7],
        [46, 388, 7],
        [134, 393, 7],
        [944, 504, 7],
        [158, 49, 6],
        [13, 88, 6],
        [495, 92, 6],
        [95, 251, 6],
        [85, 407, 6],
        [685, 477, 6],
        [975, 497, 6],
        [539, 501, 6],
        [721, 507, 6],
        [1084, 512, 6],
        [631, 526, 6],
        [36, 8, 5],
        [450, 48, 5],
        [535, 80, 5],
        [1161, 92, 5],
        [167, 178, 5],
        [20, 192, 5],
        [175, 285, 5],
        [156, 300, 5],
        [185, 336, 5],
        [287, 407, 5],
        [1065, 499, 5],
        [5, 17, 4],
        [1332, 44, 4],
        [303, 47, 4],
        [752, 52, 4],
        [155, 207, 4],
        [114, 254, 4],
        [199, 297, 4],
        [34, 299, 4],
        [156, 399, 4],
        [1094, 483, 4],
        [1124, 505, 4],
        [274, 25, 3],
        [242, 27, 3],
        [1369, 45, 3],
        [489, 52, 3],
        [119, 61, 3],
        [517, 95, 3],
        [170, 119, 3],
        [33, 142, 3],
        [94, 216, 3],
        [192, 229, 3],
        [109, 298, 3],
        [225, 408, 3],
        [662, 497, 3],
        [490, 507, 3],
        [1153, 512, 3],
        [566, 519, 3],
        [643, 541, 3],
        [101, 269, 2],
        [249, 329, 2]
    ];
    var bulbWrap = $('bulbs');
    for (var b = 0; b < BULBS.length; b++) {
        var d = document.createElement('div'),
            sz = Math.max(22, Math.min(46, BULBS[b][2] * 3.2));
        d.className = 'layer bulb';
        d.style.left = BULBS[b][0] - sz / 2 + 'px';
        d.style.top = BULBS[b][1] - sz / 2 + 'px';
        d.style.width = sz + 'px';
        d.style.height = sz + 'px';
        d.style.animationDuration = (2 + Math.random() * 4).toFixed(2) + 's';
        d.style.animationDelay = '-' + (Math.random() * 6).toFixed(2) + 's';
        bulbWrap.appendChild(d);
    }

    /* snow inside the window shape */
    var cv = $('snow'),
        cx = cv.getContext('2d'),
        W = 275,
        H = 445,
        flakes = [];
    function sizeSnow() {
        var s = scale * (window.devicePixelRatio || 1);
        cv.width = Math.round(W * s);
        cv.height = Math.round(H * s);
        cx.setTransform(s, 0, 0, s, 0, 0);
    }

    function flake(init) {
        var far = Math.random() < 0.55;
        return {
            x: Math.random() * W,
            y: init ? Math.random() * H : -6,
            r: far ? 0.7 + Math.random() * 1.1 : 1.6 + Math.random() * 1.8,
            v: far ? 9 + Math.random() * 10 : 20 + Math.random() * 18,
            a: far ? 0.45 + Math.random() * 0.3 : 0.75 + Math.random() * 0.25,
            ph: Math.random() * 6.28,
            sw: far ? 3 + Math.random() * 4 : 6 + Math.random() * 8
        };
    }

    for (var i = 0; i < 75; i++) flakes.push(flake(true));

    /* fire flicker: a smoothed random target */
    var flame = $('flame'),
        glow = $('fireGlow'),
        wash = $('fireWash'),
        fire = { t: 0.6, c: 0.6, next: 0 },
        fx = { snow: true, fire: true },
        last = Date.now();

    function frame() {
        var now = Date.now(),
            dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (fx.snow) {
            cx.clearRect(0, 0, W, H);
            for (var k = 0; k < flakes.length; k++) {
                var p = flakes[k];
                p.y += p.v * dt;
                p.ph += dt * 0.9;
                if (p.y > H + 6) {
                    flakes[k] = flake(false);
                    continue;
                }
                cx.globalAlpha = p.a;
                cx.fillStyle = '#F2F7FF';
                cx.beginPath();
                cx.arc(p.x + Math.sin(p.ph) * p.sw, p.y, p.r, 0, 6.283);
                cx.fill();
            }
            cx.globalAlpha = 1;
        }
        if (fx.fire) {
            if (now > fire.next) {
                fire.t = 0.45 + Math.random() * 0.55;
                fire.next = now + 150 + Math.random() * 250;
            }
            fire.c += (fire.t - fire.c) * Math.min(1, dt * 9);
            var j = (Math.random() - 0.5) * 0.06;
            glow.style.opacity = (0.55 + fire.c * 0.45 + j).toFixed(3);
            wash.style.opacity = (0.55 + fire.c * 0.45).toFixed(3);
            flame.style.opacity = (0.15 + fire.c * 0.45 + j).toFixed(3);
            flame.style.transform =
                'scale(' +
                (1 + (fire.c - 0.6) * 0.02).toFixed(4) +
                ',' +
                (1 + fire.c * 0.035).toFixed(4) +
                ')';
        }
        (
            window.requestAnimationFrame ||
            function (f) {
                setTimeout(f, 33);
            }
        )(frame);
    }

    function show(ids, on) {
        for (var n = 0; n < ids.length; n++) {
            var el = $(ids[n]);
            if (el) el.className = el.className.replace(/\s*\boff\b/g, '') + (on ? '' : ' off');
        }
    }

    /** Turn effects on/off. A missing flag counts as on (older saved countdowns have none). */
    function set(f) {
        f = f || {};
        fx.snow = f.fxSnow !== false;
        fx.fire = f.fxFire !== false;
        show(['snowWrap'], fx.snow);
        show(['flame', 'fireGlow', 'fireWash'], fx.fire);
        show(['bulbs'], f.fxLights !== false);
        show(['shine'], f.fxShine !== false);
        var sparks = document.querySelectorAll('.spark');
        for (var s = 0; s < sparks.length; s++)
            sparks[s].style.display = f.fxSparkles === false ? 'none' : '';
        stage.className = f.fxUnicorns === false ? 'still' : '';
    }

    window.addEventListener('resize', fit);
    fit();
    frame();
    window.GBFX = { set: set };
})();
