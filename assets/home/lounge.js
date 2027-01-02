// 라운지(2027-01-02): 선 하나 → 건물 · 소리 · 문서 · 그림. 같은 점 배열에서 정해진 규칙으로 넷을 모두 계산한다. 밖으로 보내는 것도, 부르는 것도 없다.
// 글은 쪽에 적힌 #lg-js(site-src/lounge.json 의 js)에서 온다. 점검은 docs/site-lounge-2027-01-02/check
const $ = (q, r = document) => r.querySelector(q), INK = '#111318', RED = '#F2481D';
const lerp = (a, b, k) => a + (b - a) * k, hyp = Math.hypot, TAU = Math.PI * 2;
const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join()})`; };

// ── 선: 길이를 따라 고르게 나눈 점
const N = 96;
function even(p, n = N) {
  const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const T = L.at(-1) || 1e-6, out = []; let j = 1;
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * T; while (j < p.length - 1 && L[j] < t) j++; const k = (t - L[j - 1]) / ((L[j] - L[j - 1]) || 1e-6); out.push([lerp(p[j - 1][0], p[j][0], k), lerp(p[j - 1][1], p[j][1], k)]); }
  return out;
}
const len = (p) => p.reduce((s, q, i) => i ? s + hyp(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
function thin(p, e) { // 더글러스-포이커: 꺾이는 곳만 남긴다
  const keep = new Set([0, p.length - 1]), go = (a, b) => { let m = 0, k = -1; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, l = hyp(dx, dy); for (let i = a + 1; i < b; i++) { const d = l < 1e-6 ? hyp(p[i][0] - ax, p[i][1] - ay) : Math.abs(dx * (p[i][1] - ay) - dy * (p[i][0] - ax)) / l; if (d > m) m = d, k = i; } if (m > e) keep.add(k), go(a, k), go(k, b); };
  go(0, p.length - 1); return [...keep].sort((a, b) => a - b).map((i) => p[i]);
}
const LINES = { ground: [[0, .5], [1, .5]], seven: [[.2, .2], [.74, .2], [.46, .84]], wave: Array.from({ length: 40 }, (_, i) => [.1 + i / 39 * .8, .5 - .27 * Math.sin(i / 39 * 7.2)]), stair: [[.12, .8], [.12, .6], [.36, .6], [.36, .4], [.62, .4], [.62, .2], [.88, .2]], spiral: Array.from({ length: 70 }, (_, i) => { const a = i / 69 * 9.4, r = .07 + i / 69 * .33; return [.5 + r * Math.cos(a), .5 + r * Math.sin(a)]; }) };

// ── 건물: 선을 평면으로 놓고 일곱 층을 올린다
const M = 90, FL = 7, FH = 4, DEEP = 13; // 한 변 90 m, 층고 4 m, 깊이 13 m
function footprint(p) {
  const q = thin(p, .008), w = DEEP / M / 2, n = q.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const d = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = hyp(x, y) || 1; return [x / l, y / l]; }, a = i ? d(q[i - 1], q[i]) : d(q[0], q[1]), b = i < n - 1 ? d(q[i], q[i + 1]) : a, t = [a[0] + b[0], a[1] + b[1]], l = hyp(...t) || 1, u = [-t[1] / l, t[0] / l], k = Math.min(1 / Math.max(.3, Math.abs(u[0] * -a[1] + u[1] * a[0])), 2.2) * w;
    L.push([q[i][0] + u[0] * k, q[i][1] + u[1] * k]); R.push([q[i][0] - u[0] * k, q[i][1] - u[1] * k]); }
  return { q, L, R };
}
function building(c, W, H, p, grow, k = 1) {
  const { q, L, R } = footprint(p), fh = FH / M, C = Math.cos(Math.PI / 6), full = FL * fh, pr = (x, y, z) => [(x - y) * C, (x + y) * .5 - z];
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const a of [...L, ...R]) for (const z of [0, full]) { const [x, y] = pr(a[0], a[1], z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const low = H < 230, s = Math.min(W * .84 / Math.max(x1 - x0, .6), H * (low ? .6 : .7) / Math.max(y1 - y0, .5)), ox = W / 2 - (x0 + x1) / 2 * s, oy = H * (low ? .385 : .47) - (y0 + y1) / 2 * s, P = (a, z = 0) => { const [x, y] = pr(a[0], a[1], z); return [ox + x * s, oy + y * s]; };
  const poly = (a, f, st, w) => { c.beginPath(); a.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](v[0], v[1])); c.closePath(); if (f) c.fillStyle = f, c.fill(); if (st) c.strokeStyle = st, c.lineWidth = w, c.stroke(); };
  c.lineJoin = 'round'; const sh = [-.62 * full * grow, .3 * full * grow], add = (a) => [a[0] + sh[0], a[1] + sh[1]];
  const hull = (a) => { a = [...a].sort((m, n) => m[0] - n[0] || m[1] - n[1]); const h = (v) => { const o = []; for (const r of v) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (r[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (r[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(r); } return o.slice(0, -1); }; return [...h(a), ...h([...a].reverse())]; };
  for (let i = 0; i < q.length - 1; i++) { const a = [L[i], L[i + 1], R[i + 1], R[i]]; poly(hull([...a, ...a.map(add)].map((v) => P(v))), '#d5dbf8', '#d5dbf8', 1); }
  // 나무와 사람: 건물과 그림자에서 떨어진 자리에만
  const far = (a) => Math.min(...p.map((v) => hyp(v[0] - a[0], v[1] - a[1]))), spots = []; for (let i = 0; i < 90; i++) { const a = [(i * .6180339 + .13) % 1 * 1.1 - .05, (i * .7548776 + .37) % 1 * 1.1 - .05]; if (far(a) > .125 && far([a[0] - sh[0], a[1] - sh[1]]) > .1 && far([a[0] - sh[0] / 2, a[1] - sh[1] / 2]) > .1) spots.push([a, i]); }
  const items = spots.filter(([a]) => { const [x, y] = P(a); return x > 8 && x < W - 8 && y < H * (low ? .68 : .86); }).slice(0, 18).map(([a, i]) => ({ d: a[0] + a[1], f: () => { const [x, y] = P(a), r = s * (.017 + (i % 5) * .003) * k; { c.fillStyle = '#d5dbf8'; c.beginPath(); c.ellipse(x - r * .9, y + r * .1, r * 1.1, r * .5, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x, y - r * 1.05, r, 0, TAU); c.fillStyle = i % 2 ? '#8db39a' : '#a9c8b2'; c.fill(); } } }));
  const face = (a, b, s0) => { const nx = b[1] - a[1], ny = a[0] - b[0], l = hyp(nx, ny); if (l < 1e-6 || nx + ny <= 0) return; const t = Math.max(0, Math.min(1, .5 + .5 * (nx - ny) / l)), wall = mix('#ffffff', '#cfd6fb', t), glass = mix('#9fb0ff', '#4f66ee', t), at = (k, z) => P([lerp(a[0], b[0], k), lerp(a[1], b[1], k)], z);
    for (let f = 0; f < FL; f++) { const z0 = f * fh * grow, z1 = (f + 1) * fh * grow, g0 = lerp(z0, z1, f ? .24 : .04), g1 = lerp(z0, z1, .84); poly([at(0, z0), at(1, z0), at(1, z1), at(0, z1)], wall, wall, .6); poly([at(0, g0), at(1, g0), at(1, g1), at(0, g1)], glass, glass, .4);
      c.strokeStyle = wall; c.lineWidth = Math.max(.7, s * .0052); const step = 3 / M; c.beginPath(); for (let u = Math.ceil(s0 / step) * step; u < s0 + l; u += step) { const k = (u - s0) / l; c.moveTo(...at(k, g0)); c.lineTo(...at(k, g1)); } c.stroke(); } };
  const roofs = [], edges = []; let run = 0; for (let i = 0; i < q.length - 1; i++) { const l = hyp(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]), m = Math.max(1, Math.ceil(l / .05)); for (let j = 0; j < m; j++) { const at = (A, k) => [lerp(A[i][0], A[i + 1][0], k), lerp(A[i][1], A[i + 1][1], k)], a = at(L, j / m), b = at(L, (j + 1) / m), d = at(R, (j + 1) / m), e = at(R, j / m), s0 = run + l * j / m, first = !i && !j, last = i === q.length - 2 && j === m - 1;
      items.push({ d: (a[0] + b[0] + d[0] + e[0] + a[1] + b[1] + d[1] + e[1]) / 4, f: () => { face(a, b, s0); face(d, e, s0); if (first) face(e, a, 0); if (last) face(b, d, 0); } }); const top = [a, b, d, e]; edges.push(() => poly(top.map((v) => P(v, full * grow)), null, INK, 2.3 * k + .8)); roofs.push(() => poly(top.map((v) => P(v, full * grow)), '#ffffff', '#ffffff', .8)); } run += l; }
  items.sort((a, b) => a.d - b.d).forEach((o) => o.f()); edges.forEach((f) => f()); roofs.forEach((f) => f());
  c.strokeStyle = RED; c.lineWidth = Math.max(2.4, s * .017); c.lineCap = 'butt'; c.beginPath(); q.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](...P(v, full * grow))); c.stroke();
}

// ── 소리: 같은 선을 그대로 · 뒤집어 늦게 · 두 배로 늘여 낮게. 5음 음계라 늘 어울린다
const SCALE = [0, 2, 5, 7, 9], STEPS = 16;
function notes(p) {
  const s = even(p, STEPS), y = s.map((v) => v[1]), lo = Math.min(...y), hi = Math.max(...y), deg = y.map((v) => Math.round((hi - lo < .02 ? .5 : (hi - v) / (hi - lo)) * 9)), pit = (d, base) => base + 12 * Math.floor(d / 5) + SCALE[((d % 5) + 5) % 5], out = [];
  for (let r = 0; r < 2; r++) deg.forEach((d, i) => out.push({ v: 0, t: r * STEPS + i, l: .9, m: pit(d, 62) }));
  deg.forEach((d, i) => out.push({ v: 1, t: 4 + i * 1, l: .9, m: pit(9 - d, 50) })); deg.slice(0, 12).forEach((d, i) => out.push({ v: 1, t: 20 + i, l: .9, m: pit(9 - d, 50) }));
  deg.forEach((d, i) => out.push({ v: 2, t: i * 2, l: 1.9, m: pit(Math.round(d / 2), 38) }));
  return out;
}
function score(c, W, H, p, grow, head) {
  const ns = notes(p), T = STEPS * 2, x = (t) => W * .07 + t / T * W * .86, lo = 36, hi = 84, y = (m) => H * .8 - (m - lo) / (hi - lo) * H * .66, h = Math.min(H * .66 / 24, (x(1) - x(0)) * 1.15);
  for (const n of [...ns].sort((a, b) => b.v - a.v)) { if (n.t / T > grow * 1.02) continue; const on = head != null && head >= n.t && head < n.t + n.l; c.fillStyle = n.v === 0 ? RED : n.v === 1 ? '#7a3fe0' : '#c9aef8'; if (on) c.fillStyle = INK; c.fillRect(x(n.t), y(n.m) - h / 2, x(n.l) - x(0) - 1, h); }
}
// ── 문서: 열두 달 값과 거기서 나온 문장
const values = (p) => { const s = even(p, 12), y = s.map((v) => v[1]); return y.map((v) => Math.max(0, Math.min(100, Math.round((1 - v) * 100)))); };
function sentence(v, L) { const at = (x) => v.flatMap((a, i) => a === x ? [i + 1] : []), hi = Math.max(...v), lo = Math.min(...v); return hi === lo ? L.flat(hi) : L.peak(at(hi), hi, at(lo), lo); }
function sheet(c, W, H, p, grow, L) {
  const low = H < 230, v = values(p), w = Math.min(W * .78, H * .98), h = H * (low ? .64 : .74), x0 = (W - w) / 2, y0 = H * (low ? .05 : .08), pad = w * .08, u = w / 100; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h);
  c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `800 ${u * 5.6}px Pretendard Variable,Pretendard,sans-serif`; c.fillText(L.title, x0 + pad, y0 + pad + u * 4.6); c.font = `500 ${u * 3.3}px Pretendard Variable,Pretendard,sans-serif`; c.fillStyle = '#4a4e5c'; { const s = sentence(v, L), k = Math.min(1, (w - pad * 2) / c.measureText(s).width); if (k < 1) c.font = `500 ${u * 3.3 * k}px Pretendard Variable,Pretendard,sans-serif`; c.fillText(s, x0 + pad, y0 + pad + u * 11); }
  const cx = x0 + pad, cw = w - pad * 2, by = y0 + h - pad - u * 9, ch = by - (y0 + pad + u * 17), bw = cw / 12; v.forEach((a, i) => { const q = a / 100 * ch * grow; c.fillStyle = a === Math.max(...v) ? '#ffc4ad' : '#ffe6da'; c.fillRect(cx + i * bw, by - q, bw * .78, q); c.fillStyle = INK; c.textAlign = 'center'; c.font = `700 ${u * 3.3}px Pretendard Variable,Pretendard,sans-serif`; c.fillText(Math.round(a * grow), cx + i * bw + bw * .39, by + u * 4.6); c.fillStyle = '#8a8ea0'; c.font = `500 ${u * 2.7}px Pretendard Variable,Pretendard,sans-serif`; c.fillText(i + 1, cx + i * bw + bw * .39, by + u * 8.6); });
  c.strokeStyle = RED; c.lineWidth = u * .95; c.lineJoin = 'round'; c.beginPath(); v.forEach((a, i) => c[i ? 'lineTo' : 'moveTo'](cx + i * bw + bw * .39, by - a / 100 * ch * grow)); c.stroke();
}
// ── 그림: 같은 선 스물네 획을 돌리며 키운다
const STROKES = 24;
function strokes(p) { const q = thin(p, .004), mx = q.reduce((s, v) => s + v[0], 0) / q.length, my = q.reduce((s, v) => s + v[1], 0) / q.length, r = Math.max(...q.map((v) => hyp(v[0] - mx, v[1] - my))) || 1; return Array.from({ length: STROKES }, (_, i) => { const k = i / (STROKES - 1), s = (.16 + 1.25 * k ** 1.25) / r * .62, a = k * 1.9 - .5, C = Math.cos(a), S = Math.sin(a); return { w: .0022 + .019 * k ** 2, p: q.map((v) => { const x = (v[0] - mx) * s, y = (v[1] - my) * s; return [.5 + x * C - y * S, .5 + x * S + y * C]; }) }; }); }
function poster(c, W, H, p, grow) { const s = Math.max(W, H) * .96, ox = W * .54 - s / 2, oy = H * .5 - s / 2; c.lineJoin = 'miter'; c.lineCap = 'butt'; strokes(p).forEach((o, i) => { if (i / STROKES > grow) return; c.strokeStyle = i === 0 ? INK : '#fff'; c.lineWidth = Math.max(.8, o.w * s); c.beginPath(); o.p.forEach((v, j) => c[j ? 'lineTo' : 'moveTo'](ox + v[0] * s, oy + v[1] * s)); c.stroke(); }); }

// ── 세 언어의 달과 문장
const TEXT = JSON.parse($('#lg-js').textContent), lang = document.documentElement.lang.slice(0, 2), calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 900px)');
const EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], run = (q) => q.length > 1 && q.at(-1) - q[0] === q.length - 1;
const SAY = {
  ko: { month: (i) => `${i}월`, flat: (v) => `열두 달 내내 ${v}입니다.`, peak: (a, x, b, y) => { const m = (q) => (run(q) ? `${q[0]}~${q.at(-1)}월` : `${q.join('·')}월`), ro = (n) => n + ([0, 3, 6].includes(n % 10) ? '으로' : '로'); return `${m(a)}이 ${ro(x)} 가장 높고 ${m(b)}이 ${ro(y)} 가장 낮습니다.`; } },
  en: { month: (i) => EN[i - 1], flat: (v) => `Every month stays at ${v}.`, peak: (a, x, b, y) => { const m = (q) => (run(q) ? `${EN[q[0] - 1]}–${EN[q.at(-1) - 1]}` : q.map((i) => EN[i - 1]).join(', ').replace(/, (\w+)$/, ' and $1')); return `${m(a)} ${a.length > 1 ? 'are' : 'is'} highest at ${x}, ${m(b)} lowest at ${y}.`; } },
  ja: { month: (i) => `${i}月`, flat: (v) => `12か月ずっと${v}です。`, peak: (a, x, b, y) => { const m = (q) => (run(q) ? `${q[0]}〜${q.at(-1)}月` : `${q.join('・')}月`); return `${m(a)}が${x}で最も高く、${m(b)}が${y}で最も低い。`; } },
};
const L = { ...TEXT, ...(SAY[lang] ?? SAY.en) };

// ── 소리 내기: 짧은 현 소리. 음 하나에 배음 넷을 담은 파형 하나라 휴대폰에서도 가볍다
const BPS = 4.4;
function sound(ac, p) {
  const out = ac.createGain(), soft = ac.createDynamicsCompressor(), dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); out.gain.value = .42; dl.delayTime.value = .29; fb.gain.value = .32; wet.gain.value = .22;
  soft.threshold.value = -12; soft.ratio.value = 6; out.connect(soft); out.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(soft); soft.connect(ac.destination);
  const wave = ac.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, .32, .1, .05]), { disableNormalization: true }), st = ac.currentTime + .08;
  for (const n of notes(p)) { const t = st + n.t / BPS, d = n.v === 2 ? 2.2 : 1.1, g = ac.createGain(), o = ac.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = 440 * 2 ** ((n.m - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime([.3, .19, .34][n.v], t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d); }
  return st;
}

// ── 화면
function mount(root) {
  const pad = $('.lg-pad', root), fc = $('canvas', pad), hint = $('.lg-hint', root), hear = $('.hear', root), tiles = Object.fromEntries(['b', 's', 'd', 'p'].map((k) => [k, $(`[data-t="${k}"] canvas`, root)])), rule = $('[data-t="b"] small', root);
  let cur = even(LINES.ground), from = cur, to = cur, t0 = 0, dur = 1, grow = 0, on = false, mine = false, pen = null, head = null, dirty = true, seen = true, raf = 0;
  const fit = (c) => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) c.width = w, c.height = h; const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height); return [x, r.width, r.height]; };
  const box = (W, H) => { const s = Math.min(W, H); return [(W - s) / 2, (H - s) / 2, s]; };
  const put = (k, f, p, ...more) => { const [c, W, H] = fit(tiles[k]); if (W && H) f(c, W, H, p, grow, ...more); };
  function draw(only) {
    const p = pen && len(pen) > .15 ? even(pen) : cur; if (only) return put('s', score, p, head);
    const [c, W, H] = fit(fc), [ox, oy, s] = box(W, H), q = pen && len(pen) > .04 ? pen : thin(cur, .002); c.strokeStyle = RED; c.lineWidth = Math.max(7, s * .022); c.lineJoin = 'miter'; c.lineCap = 'butt'; c.beginPath(); q.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](ox + v[0] * s, oy + v[1] * s)); c.stroke();
    put('b', building, p); put('s', score, p, head); put('d', sheet, p, L); put('p', poster, p);
    const t = L.b.replace('{m}', Math.round(len(p) * M)); if (rule.textContent !== t) rule.textContent = t;
  }
  const ease = (x) => 1 - (1 - x) ** 4, goTo = (p, ms) => { from = cur; to = even(p); t0 = performance.now(); dur = ms; wake(); };
  // 할 일이 있을 때만 돈다: 선이 움직이거나, 그림이 자라거나, 소리가 나는 동안
  function tick(now) {
    raf = 0; if (to !== cur && !pen) { const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = ease(k); cur = k === 1 ? to : from.map((v, i) => [lerp(v[0], to[i][0], e), lerp(v[1], to[i][1], e)]); dirty = true; }
    if (on && grow < 1) grow = Math.min(1, grow + .016), dirty = true;
    if (seen && (dirty || head != null)) draw(!dirty), dirty = false;
    if (to !== cur || (on && grow < 1) || head != null) wake();
  }
  const wake = () => { raf ||= requestAnimationFrame(tick); }, redraw = () => { dirty = true; wake(); };
  // 혼자 있을 때는 7 → 물결 → 계단 → 7 로 한 번만 돌고 멈춘다. 손이 닿으면 그때부터는 그은 선만 보인다
  const tour = ['wave', 'stair', 'seven'], next = () => { if (mine || head != null) return; const k = tour.shift(); if (!k) return; goTo(LINES[k], 1500); setTimeout(next, 5200); };
  if (calm.matches) cur = to = from = even(LINES.seven), on = true, grow = 1; else setTimeout(() => { if (mine || pen) return; on = true; goTo(LINES.seven, 1100); setTimeout(next, 5200); }, 600);
  const at = (e) => { const r = fc.getBoundingClientRect(), [ox, oy, s] = box(r.width, r.height); return [(e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s]; };
  fc.addEventListener('pointerdown', (e) => { if (e.button) return; try { fc.setPointerCapture(e.pointerId); } catch {} pen = [at(e)]; });
  fc.addEventListener('pointermove', (e) => { if (!pen) return; const a = at(e), b = pen.at(-1); if (hyp(a[0] - b[0], a[1] - b[1]) > .008) pen.push(a), on = true, grow = Math.max(grow, .35), redraw(); });
  fc.addEventListener('pointerup', () => { if (!pen) return; if (len(pen) > .15) { mine = true; on = true; hint.textContent = L.same; stop(); const k = even(pen); cur = from = to = k.map((v, i) => (i && i < N - 1 ? [(k[i - 1][0] + v[0] * 2 + k[i + 1][0]) / 4, (k[i - 1][1] + v[1] * 2 + k[i + 1][1]) / 4] : v)); grow = Math.min(grow, .35); } pen = null; redraw(); });
  fc.addEventListener('pointercancel', () => { pen = null; redraw(); });   // 위아래로 쓸면 쪽이 움직이고, 긋던 선은 버린다
  // 손가락: 거의 곧게 위아래로 쓸 때만 쪽을 넘기고, 비스듬히 시작한 것은 선으로 받는다 (브라우저에 맡기면 45도부터 쓸기로 봐서 긋던 선이 사라진다)
  let first = null, mineTouch = null; fc.addEventListener('touchstart', (e) => { const t = e.touches[0]; first = e.touches.length === 1 ? [t.clientX, t.clientY] : null; mineTouch = null; }, { passive: true });
  fc.addEventListener('touchmove', (e) => { if (!first) return; if (mineTouch == null) { const t = e.touches[0], x = Math.abs(t.clientX - first[0]), y = Math.abs(t.clientY - first[1]); if (!x && !y) return; mineTouch = y < x * 2.4; } if (mineTouch && e.cancelable) e.preventDefault(); }, { passive: false });
  new ResizeObserver(redraw).observe(root); document.fonts?.ready.then(redraw);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) redraw(); }, { rootMargin: '60px' }).observe(root);
  // 듣기
  let ac, st = 0, beat = 0;
  function stop() { cancelAnimationFrame(beat); if (ac) ac.close(), ac = null; head = null; hear.textContent = L.hear; hear.removeAttribute('data-on'); redraw(); }
  const follow = () => { if (!ac) return; head = (ac.currentTime - st) * BPS; if (head > STEPS * 2 + 4) return stop(); wake(); beat = requestAnimationFrame(follow); };
  const A = window.AudioContext || window.webkitAudioContext; hear.hidden = !A; hear.textContent = L.hear;
  hear.addEventListener('click', () => { if (ac) return stop(); mine = true; if (to !== cur) cur = from = to; ac = new A(); ac.resume?.(); st = sound(ac, cur); hear.textContent = L.stop; hear.dataset.on = ''; follow(); });
  addEventListener('pagehide', () => ac && stop());
  redraw();
  return { get line() { return pen ? cur : to; }, set(p) { mine = true; on = true; cur = from = to = even(Array.isArray(p) ? p : LINES[p]); grow = 1; redraw(); }, stop };
}

// ── 포스터 한 장(4:5): 그은 선과 네 결과
function card(p, L) { const k = document.createElement('canvas'); k.width = 1080; k.height = 1350; const c = k.getContext('2d'), F = 'Pretendard Variable,Pretendard,sans-serif'; c.fillStyle = '#fff'; c.fillRect(0, 0, 1080, 1350); c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.font = `850 62px ${F}`; c.letterSpacing = '-2px'; L.card.forEach((t, i) => c.fillText(t, 60, 130 + i * 74)); c.letterSpacing = '0px';
  const q = thin(p, .002), X = q.map((v) => v[0]), Y = q.map((v) => v[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), z = Math.min(330, 380 / (x1 - x0 || 1), 260 / (y1 - y0 || 1)); c.strokeStyle = RED; c.lineWidth = 11; c.beginPath(); q.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](1010 - (x1 - v[0]) * z, 190 + (v[1] - (y0 + y1) / 2) * z)); c.stroke();
  [[building, '#eef1ff'], [score, '#f4eefe'], [sheet, '#fff3ec'], [poster, RED]].forEach(([f, bg], i) => { c.save(); c.translate(i % 2 * 540, 370 + (i >> 1) * 440); c.beginPath(); c.rect(0, 0, 540, 440); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, 540, 440); f === sheet ? f(c, 540, 500, p, 1, L) : f(c, 540, f === score ? 500 : 470, p, 1, f === building ? 1.6 : null); c.restore(); });
  c.fillStyle = INK; c.textAlign = 'left'; c.font = `800 34px ${F}`; c.fillText('HyperSeven Labs', 60, 1312); c.textAlign = 'right'; c.font = `600 30px ${F}`; c.fillText('hypersevenlabs.com/lounge', 1020, 1312); return k; }

// ── 가져가기: 같은 선으로 파일 넷
function files(p, L) {
  const { q, L: A, R: B } = footprint(p), ring = [...A, ...[...B].reverse()], m = (v) => [(v[0] * M).toFixed(3), ((1 - v[1]) * M).toFixed(3)], e = []; const face = (a, b, c, d) => e.push('0', '3DFACE', '8', 'WALL', ...[a, b, c, d].flatMap((v, i) => [`${10 + i}`, v[0], `${20 + i}`, v[1], `${30 + i}`, v[2]]));
  for (let f = 0; f <= FL; f++) { e.push('0', 'POLYLINE', '8', f < FL ? `FLOOR-${f + 1}` : 'ROOF', '66', '1', '70', '9', '10', '0', '20', '0', '30', '0'); for (const v of ring) { const [x, y] = m(v); e.push('0', 'VERTEX', '8', f < FL ? `FLOOR-${f + 1}` : 'ROOF', '10', x, '20', y, '30', String(f * FH), '70', '32'); } e.push('0', 'SEQEND'); }
  ring.forEach((v, i) => { const a = m(v), b = m(ring[(i + 1) % ring.length]); face([...a, '0'], [...b, '0'], [...b, String(FL * FH)], [...a, String(FL * FH)]); });
  const dxf = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ...e, '0', 'ENDSEC', '0', 'EOF', ''].join('\r\n');
  const TPQ = 480, vl = (n) => { const o = [n & 127]; while (n >>= 7) o.unshift(n & 127 | 128); return o; }, u32 = (n) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], trk = (ev) => { let t = 0, o = []; for (const [at, b] of ev.sort((x, y) => x[0] - y[0] || x[2] - y[2])) o.push(...vl(at - t), ...b), t = at; o.push(0, 255, 47, 0); return [77, 84, 114, 107, ...u32(o.length), ...o]; }, name = (s) => { const b = [...new TextEncoder().encode(s)]; return [255, 3, b.length, ...b]; };
  const ns = notes(p), tr = [0, 1, 2].map((v) => trk([[0, name(['Line', 'Line, inverted', 'Line, half speed'][v]), 0], ...ns.filter((n) => n.v === v).flatMap((n) => [[n.t * TPQ / 2, [144 + v, n.m, [88, 70, 80][v]], 2], [Math.round((n.t + n.l) * TPQ / 2), [128 + v, n.m, 0], 1]])])), mid = new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 1, 0, 4, TPQ >> 8, TPQ & 255, ...trk([[0, [255, 81, 3, 6, 239, 145], 0], [0, [255, 88, 4, 4, 2, 24, 8], 1]]), ...tr.flat()]);
  const v = values(p), csv = '\ufeff' + [L.cols, ...v.map((a, i) => `${L.month(i + 1)},${a}`)].join('\r\n') + '\r\n';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><rect width="1000" height="1000" fill="${RED}"/>${strokes(p).map((o, i) => `<polyline points="${o.p.map((a) => a.map((x) => (x * 1000).toFixed(1)).join()).join(' ')}" fill="none" stroke="${i ? '#FFFFFF' : INK}" stroke-width="${(o.w * 1000).toFixed(1)}"/>`).join('')}</svg>`;
  return { 'line.dxf': dxf, 'line.mid': mid, 'line.csv': csv, 'line.svg': svg };
}

// ── 한 묶음(zip): 눌러 담지 않고 그대로 넣는다
function zip(list) {
  const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n >>> 0; }), crc = (d) => { let c = -1; for (const b of d) c = T[(c ^ b) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
  const le = (n, v) => Array.from({ length: n }, (_, i) => v / 256 ** i & 255), now = new Date(), day = (now.getFullYear() - 1980) << 9 | now.getMonth() + 1 << 5 | now.getDate(), at = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, out = [], dir = []; let pos = 0;
  for (const [name, body] of Object.entries(list)) { const d = typeof body === 'string' ? new TextEncoder().encode(body) : body, f = new TextEncoder().encode(name), same = [...le(2, 20), ...le(2, 0), ...le(2, 0), ...le(2, at), ...le(2, day), ...le(4, crc(d)), ...le(4, d.length), ...le(4, d.length), ...le(2, f.length), ...le(2, 0)];
    const h = new Uint8Array([80, 75, 3, 4, ...same, ...f]); out.push(h, d); dir.push(...[80, 75, 1, 2, ...le(2, 20), ...same, ...le(2, 0), ...le(2, 0), ...le(2, 0), ...le(4, 0), ...le(4, pos), ...f]); pos += h.length + d.length; }
  const n = Object.keys(list).length; return new Blob([...out, new Uint8Array(dir), new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...le(2, n), ...le(2, n), ...le(4, dir.length), ...le(4, pos), 0, 0])], { type: 'application/zip' });
}

const line = mount($('#line'));
// ── 가져가기: 넓은 화면은 파일 넷을 한 묶음으로, 휴대폰은 포스터 한 장을 나누기로. 나누기가 없는 앱 안 브라우저에서는 그림을 띄워 길게 눌러 저장한다
{
  const take = $('.take'), box = $('.lg-save'), name = () => { take.textContent = small.matches ? L.poster : L.files; }; name(); take.hidden = false; small.addEventListener('change', name);
  const save = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); };
  const show = (url) => { $('img', box).src = url; $('p', box).textContent = L.hold; $('button', box).textContent = L.close; box.showModal(); };
  $('button', box).addEventListener('click', () => box.close()); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  take.addEventListener('click', async () => {
    if (!small.matches) return save(zip(files(line.line, L)), 'hyperseven-line.zip');
    const url = card(line.line, L).toDataURL('image/png'), file = new File([Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0))], 'hyperseven-line.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
    if (matchMedia('(pointer: coarse)').matches) show(url); else save(file, file.name);
  });
}
// ── 질문: 다섯 장 가운데 표만 틀렸다
{
  const q = $('.lg-q'), say = $('.lg-said', q); let done = false;
  q.querySelectorAll('.lg-five button').forEach((b, i) => b.addEventListener('click', () => { if (done) return; if (i !== 3) return void (say.textContent = q.dataset.no); done = true; b.classList.add('ok'); const t = $('.bad', b); t.textContent = '12'; t.setAttribute('fill', RED); say.textContent = q.dataset.yes; }));
}
// ── 연구실: 가는 선이 한 번 접히며 로고가 된다
if (!calm.matches && 'IntersectionObserver' in window) {
  const f = $('.lg-f'), [a, b] = f.querySelectorAll('path'), LOGO = [[[0, 0], [58, 0], [50.36, 18], [0, 18]], [[58, 0], [69.91, 18], [48.69, 68], [29.14, 68]]], THIN = [[[0, 8], [60, 8], [59, 10], [0, 10]], [[60, 8], [61, 10], [39.5, 68], [37.5, 68]]], FLAT = [[[0, 33], [36, 33], [36, 35], [0, 35]], [[36, 33], [36, 35], [70, 35], [70, 33]]];
  const mid = (A, B, k) => A.map((v, i) => v.map((x, j) => lerp(x, B[i][j], k))), D = (q) => `M${q.map((v) => v.map((x) => x.toFixed(2)).join(' ')).join('L')}Z`, E = (x) => 1 - (1 - x) ** 4;
  const set = (t) => { const k = E(Math.min(1, t * 2)), m = E(Math.max(0, Math.min(1, t * 2 - 1))); [a, b].forEach((e, i) => e.setAttribute('d', D(mid(mid(FLAT[i], THIN[i], k), LOGO[i], m)))); a.setAttribute('fill', mix(RED, INK, m)); };
  set(0); new IntersectionObserver(([x], o) => { if (!x.isIntersecting) return; o.disconnect(); const s = performance.now(), go = (n) => { const t = Math.min(1, (n - s) / 2200); set(t); if (t < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }, { threshold: .5 }).observe(f);
}
// 점검과 공유 그림에서 쓰는 손잡이
window.hsLine = { line, files: () => files(line.line, L), zip: () => zip(files(line.line, L)), card: () => card(line.line, L), sound, notes, L, draw: { building, score, sheet, poster, even, thin, LINES } };
