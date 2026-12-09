/* 하이퍼세븐 접은 7 움직임 (12-09) — 펴진 띠가 접혀 7 이 되고, 스프링처럼 찰랑이며 멈춘다. 의존 없음, 2 KB 안팎.
 *
 * 쓰는 법: 로고 SVG 를 문서 안에 그대로 넣는다(<img> 로는 움직이지 않는다).
 *   <svg data-hs7="drop"> … <g class="hs7" data-front="#111318" data-back="#F2481D">
 *       <path class="hs7-front"/><path class="hs7-stem"/></g> … </svg>
 *   data-hs7 = "drop"(기본, 머리 로고: 주홍 기둥이 접힌 금에서 떨어져 찰랑)
 *            | "fold"(큰 7: 펴진 띠가 통째로 접혀 7) | "still"(움직이지 않음)
 *   처음 화면에 보일 때 한 번, 마우스를 올리면 살짝 튕김(flick). prefers-reduced-motion 이면 그대로 둔다.
 *   첫 그림이 번쩍이지 않게: <head> 에
 *     <style>.hs7-pre [data-hs7] .hs7-stem{opacity:0}</style>
 *     <script>document.documentElement.classList.add('hs7-pre');setTimeout(function(){document.documentElement.classList.remove('hs7-pre')},2500)</script>
 *   그리고 이 파일은 </body> 앞에서 불러온다.
 * 시험용: window.HS7_AT = 0.4 를 이 파일보다 먼저 두면 모든 로고가 그 시각에 멈춘다. HS7.play(svg, 'flick') — 다시 재생.
 * 같은 계산: brand.py(motion_frames) · 캐드(Rust)는 README 의 식. */
(function () {
  'use strict';
  var T = 18, TH = 23 * Math.PI / 180, BAR = 58, H = 68;
  var TAN = Math.tan(TH), PHI = Math.PI / 4 + TH / 2, PBX = BAR + T / Math.tan(PHI);
  function Lx(y) { return BAR - y * TAN; }
  function Rx(y) { return PBX - (y - T) * TAN; }
  var FRONT = [[0, 0], [BAR, 0], [Lx(T), T], [0, T]];
  var FRONT_FLAT = [[0, 0], [BAR, 0], [PBX, T], [0, T]];   // 접히는 동안: 앞면이 접힌 금까지 이어진다
  var STEM = [[BAR, 0], [PBX, T], [Rx(H), H], [Lx(H), H]];
  var ul = Math.hypot(PBX - BAR, T), UX = (PBX - BAR) / ul, UY = T / ul;   // 접힌 금 방향
  var MX = (BAR + PBX) / 2, MY = T / 2;                                    // 흔들림 중심 = 접힌 금 가운데
  var MODES = {
    fold:  { from: 0,   zeta: 0.32, freq: 1.25, sway: 7, delay: 0.12 },
    drop:  { from: 90,  zeta: 0.30, freq: 1.6,  sway: 6, delay: 0.2 },
    flick: { from: 140, zeta: 0.28, freq: 2.0,  sway: 4, delay: 0 }
  };

  // 감쇠 스프링(처음 속도 0): 접힌 각 a(t) 와 흔들림 s(t)
  function spring(m, t) {
    t = Math.max(0, t - m.delay);
    var w = 2 * Math.PI * m.freq, z = m.zeta, wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * t);
    var a = 180 + (m.from - 180) * e * (Math.cos(wd * t) + z / Math.sqrt(1 - z * z) * Math.sin(wd * t));
    var s = m.sway * e * Math.sin(wd * t);
    return [a, s, t > 4.6 / (z * w)];
  }

  function stemAt(a, s) {
    var c = -Math.cos(a * Math.PI / 180), r = s * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
    return STEM.map(function (p) {
      var k = (p[0] - BAR) * UX + p[1] * UY, fx = BAR + k * UX, fy = k * UY;
      var x = fx + (p[0] - fx) * c, y = fy + (p[1] - fy) * c;
      var dx = x - MX, dy = y - MY;
      return [MX + dx * cs - dy * sn, MY + dx * sn + dy * cs];
    });
  }

  function d(pts) {
    return 'M' + pts.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join('L') + 'Z';
  }

  function hex(c) { var m = /^#([0-9a-f]{6})$/i.exec(c || ''); return m ? [0, 2, 4].map(function (i) { return parseInt(m[1].substr(i, 2), 16); }) : null; }
  function mix(c, to, k) {
    var a = hex(c); if (!a || k <= 0) return c;
    return 'rgb(' + a.map(function (v, i) { return Math.round(v + (to[i] - v) * k); }).join(',') + ')';
  }

  function draw(g, a, s, rest) {
    var front = g.querySelector('.hs7-front'), stem = g.querySelector('.hs7-stem');
    if (!front || !stem) return;
    if (rest) { front.setAttribute('d', d(FRONT)); stem.setAttribute('d', d(STEM)); stem.setAttribute('fill', g.dataset.back); return; }
    var tilt = 1 - Math.abs(Math.cos(a * Math.PI / 180));        // 0 = 마주 봄, 1 = 옆에서 봄
    front.setAttribute('d', d(FRONT_FLAT));
    stem.setAttribute('d', d(stemAt(a, s)));
    stem.setAttribute('fill', a > 90 ? mix(g.dataset.back, [0, 0, 0], 0.3 * tilt) : mix(g.dataset.front, [128, 128, 128], 0.35 * tilt));
  }

  function groups(svg) { return Array.prototype.slice.call(svg.querySelectorAll('.hs7')); }

  function at(svg, mode, t) {
    var m = MODES[mode] || MODES.drop, v = spring(m, t);
    groups(svg).forEach(function (g) { draw(g, v[0], v[1], v[2]); });
    return v;
  }

  function play(svg, mode) {
    if (svg.__hs7) return;
    var m = MODES[mode] || MODES.drop, t0 = null;
    svg.__hs7 = true;
    function step(now) {
      if (t0 === null) t0 = now;
      var v = at(svg, mode, (now - t0) / 1000);
      if (v[2]) { svg.__hs7 = false; return; }
      requestAnimationFrame(step);
    }
    at(svg, mode, 0);
    requestAnimationFrame(step);
  }

  function init() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var list = Array.prototype.slice.call(document.querySelectorAll('svg[data-hs7]'));
    list.forEach(function (svg) {
      var mode = svg.getAttribute('data-hs7') || 'drop';
      svg.style.overflow = 'visible';                     // 펴진 띠가 그림 칸 밖으로 나가도 잘리지 않게
      if (typeof window.HS7_AT === 'number') { at(svg, mode, window.HS7_AT); return; }   // 시험용: 그 시각에 멈춘 그림
      if (reduce || mode === 'still') return;
      at(svg, mode, 0);                                   // 보이기 전엔 접기 전 모습
      var host = svg.closest('a') || svg;
      host.addEventListener('mouseenter', function () { play(svg, 'flick'); });
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); play(svg, mode); } });
        }, { threshold: 0.6 });
        io.observe(svg);
      } else {
        play(svg, mode);
      }
    });
    document.documentElement.classList.remove('hs7-pre');
  }

  window.HS7 = { at: at, play: play, init: init, modes: MODES };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
