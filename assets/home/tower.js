// 일곱 층과 지하 1층 (2026-12-26, 지하는 12-27): 층마다 투명한 그림 두 장(방 n6, 앞면 n6_front)이고, 정축 투상이라 층을 드는 일은 위아래로 옮기는 것뿐이다.
// 화면은 둘이다: 넓은 화면(wide)은 글이 왼쪽 · 건물이 오른쪽, 세로로 든 휴대폰(tall)은 방이 위 · 글이 아래 · 엘리베이터가 오른쪽 아래. 그 밖(눕힌 휴대폰, 스크립트 없음)은 CSS 의 흐름만 쓴다.
// 스크롤 자리를 a 로 바꾼다 — 0 건물 전체, 1~7 = 7층~1층, 8 = 지하 1층(위에서 아래로). 지하 1층의 층 번호는 0 이다.
// 어느 자리에서 멈춰도 한 층이 온전히 보인다 (2027-01-01, 대표 "스크롤이 중간에서 멈추는 경우가 많은데 층마다 걸리는 범위는 넓혀서"): 걸음(.tw-step)의 구간 전체가 그 층이고,
// 경계 가까이에서는 다음 층이 조금 열려 보이다가, 경계를 넘으면 그 층으로 끝까지 간다. 스크롤 자리는 건드리지 않는다.
(() => {
  const tw = document.querySelector('.tw'), wide = matchMedia('(min-width: 1081px)'), tall = matchMedia('(max-width: 1080px) and (orientation: portrait) and (min-height: 460px)'), calm = matchMedia('(prefers-reduced-motion: reduce)'), modeNow = () => (wide.matches ? 'wide' : tall.matches && CSS.supports('height', '1svh') ? 'tall' : ''); let mode = modeNow();
  if (!tw) return;
  // 가볍게 (2026-12-31): 스크롤마다 바뀌는 값은 자식에게 물려주지 않게 해 그 요소만 다시 셈하고, 달라졌을 때만 쓴다
  for (const name of ['--tw-bg', '--tw-page', '--tw-bar', '--glow', '--on', '--vis']) try { CSS.registerProperty({ name, syntax: '*', inherits: false }) } catch {}
  const set = (el, p, v) => { const w = (el._w ??= {}); v = String(v); if (w[p] !== v) { w[p] = v; p[0] === '-' ? el.style.setProperty(p, v) : (el.style[p] = v) } };
  const meta = JSON.parse(tw.querySelector('.tw-meta').textContent), cv = tw.querySelector('.tw-cv'), c = cv.getContext('2d'), stage = tw.querySelector('.tw-stage');
  const steps = [...tw.querySelectorAll('.tw-step')], index = tw.querySelector('.tw-index'), rows = [...index.children], lift = tw.querySelector('.tw-lift'), cab = lift.querySelector('i'), keys = [...lift.querySelectorAll('a')], root = document.documentElement, bar = document.querySelector('.top'), light = stage.querySelector('.v-light'), lead = steps[0].querySelector('.tw-lead');
  const H = 269.1, FLOOR = [-1, 7, 6, 5, 4, 3, 2, 1, 0], N = FLOOR.length - 1, DARK = [0] /* 불 꺼진 층 */, BG = ['#ffffff', '#ffffff', '#f6f7ff', '#fbf0e8', '#fff8ee', '#eef4ff', '#fff1f4', '#eef4ec', '#0f1c1b'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10) }, mix = (a, b, k) => a + (b - a) * k, span = (x, a, b) => ease((x - a) / (b - a));
  // 그림: 절반짜리를 먼저 받아 바로 그리고, 큰 것은 뒤에 받는다
  // 다 풀린 뒤에 끼우고(decode), 큰 것은 보는 층에서 가까운 것부터 하나씩, 그림이 멈춰 있을 때 바꿔 끼운다
  // 그래픽카드로 그리는 기기는 다 풀어 둔 그림(ImageBitmap)이, 그렇지 않은 기기는 브라우저가 크기를 기억해 두는 보통 그림이 빠르다
  const gpu = (() => { const g = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true }); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g && !!self.createImageBitmap })();
  const pic = (url) => { const plain = () => { const i = new Image(); i.decoding = 'async'; i.src = url; return i.decode().then(() => i) }; return gpu ? fetch(url).then((q) => (q.ok ? q.blob() : Promise.reject())).then((b) => createImageBitmap(b)).catch(plain) : plain() };
  const img = {}, href = (k, s) => `${tw.dataset.dir}${k}${s ? '-s' : ''}.webp?v=${meta[k].v}`, load = (k) => pic(href(k, 1)).then((i) => { (img[k] ??= {})[1] = i; wake() }, () => {});
  const big = {}, fresh = [], home = (k) => (k === 'seven' ? 7 : k.startsWith('ground') ? 1 : +k[1]); let hungry = false, fetching = false;
  const feed = () => { if (!hungry || fetching || !cam.length) return; const first = cam[0].z * full > .5 && a < 1; let best = '', far = 9; for (const k in meta) if (k !== 'toy' && !big[k]) { const d = Math.abs(a - 8 + home(k)); if ((first || d < 3.1) && d < far) { far = d; best = k } } if (!best) return; fetching = big[best] = true; pic(href(best, 0)).then((i) => { fresh.push([best, i]); wake() }, () => {}).finally(() => { fetching = false; feed() }) };
  let W = 0, Ht = 0, Vh = 0, S = 0, foot = 0, sized = '', ride = null, leave = 0, tail = 0, tapped = false, spare = 0, here = 0, turn = 0, hereW = innerWidth;
  let dpr = 1, full = 1, wrap = [0, 0], a = 0, goal = 0, time = 0, sway = 0, lastY = 0, raf = 0, then = 0, seen = true, started = false; const pull = Array(8).fill(0); let hot = -1, out = 0, tags = [], cam = [], room = [];
  const start = () => { if (started || !mode) return; started = true; for (const k in meta) if (k !== 'toy') load(k); if (mode === 'tall' && innerWidth * devicePixelRatio < 1300) return; const go = () => { hungry = true; feed() }, soon = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 1200)); document.readyState === 'complete' ? soon() : addEventListener('load', soon, { once: true }) };

  // 휴대폰에서 만지는 장면: 층에 닿으면 한 번 저절로 움직이고, 방을 누르면 다시 움직인다. 바뀌는 곳만 잘라 둔 그림(t6.webp …)을 방 위에 겹친다
  // from → to 는 도착했을 때, again 은 누를 때마다 처음부터, 아니면 켰다 껐다. ring 은 눌러 보라는 고리의 자리
  const TOY = { 6: { ms: 78, again: 1, ring: ['pen', -30, 60] }, 5: { ms: 110, ring: ['note', 0, 0] }, 4: { ms: 62, again: 1, ring: ['curve', 0, 0] }, 3: { ms: 92, again: 1, ring: ['result', 0, -30] }, 2: { ms: 95, back: 1, ring: ['cherry', -30, 30] }, 1: { ms: 85, again: 1, ring: ['model', 0, 0] }, 7: { ms: 92, again: 1, ring: ['ai', 0, 40] }, 0: { ms: 190, again: 1, ring: ['rooms', -60, 30] } }; const stop = (f) => 8 - f;
  for (const f in TOY) { const q = TOY[f], n = meta.toy[f].n - 1; q.n = n; q.rest = q.back || !q.again ? 0 : n; q.start = q.back ? n : 0; q.p = q.start; q.to = q.start }
  let kick = 0, kt = 9, idle = 0; const still = () => calm.matches || root.hasAttribute('data-still');
  const level = () => Math.round(a), fit = (k) => Math.abs(a - k) < .45;
  const toys = (dt) => { let busy = false; for (const f in TOY) { const q = TOY[f], d = Math.abs(a - stop(f)); if (d < 1.4 && !q.ask) { q.ask = true; pic(`${tw.dataset.dir}t${f}.webp?v=${meta.toy[f].v}`).then((i) => { q.img = i; q.ok = true; wake() }, () => {}) }
      if (still()) { if (!q.held) q.p = q.to = q.rest; continue } if (d > .92) { q.met = q.held = false; q.p = q.to = q.start } else if (d < .16 && !q.met && q.ok && !ride) { q.met = true; q.to = q.start ? 0 : q.n } if (q.p !== q.to) { const v = dt * 1000 / q.ms; q.p = q.to > q.p ? Math.min(q.to, q.p + v) : Math.max(q.to, q.p - v); busy = true; idle = 0 } }
    if (kt < 7) { kt += dt; busy = true } return busy };
  const play = (f) => { tapped = true; navigator.vibrate?.(8); if (f === 7) { kick = .42; kt = 0 } { const q = TOY[f]; if (!q.ok) return wake(); q.met = q.held = true; if (q.again) { q.p = still() ? q.n : 0; q.to = q.n } else { q.to = q.to ? 0 : q.n; if (still()) q.p = q.to } } wake() };
  const onWall = (x, y) => x < -60 && y < -x * .57735 - 60;                                    // 왼쪽 벽에 걸린 것
  let hd = 68, T0 = 0, TH = 0, tops = []; const top = () => hd;
  const lay = () => { hd = parseFloat(getComputedStyle(root).getPropertyValue('--top-height')) || 68; T0 = tw.offsetTop; TH = tw.offsetHeight; tops = steps.map((s) => [s.offsetTop, s.offsetHeight]) };
  // 카메라: 어디를(world x, y) 화면 어디에(sx, sy) 얼마로(z) 둘지
  const pose = (k) => {
    const h = top(), f = FLOOR[k], [L, R] = wrap;
    if (mode === 'tall') {
      // foot = 글이 시작하는 높이. 방은 머리글과 글 사이를 채운다
      if (!k) { const need = listW(), z = Math.min((spare[1] - spare[0]) / 3200, (W - wrap[0] - 12 - need) / 1960, .4), all = 1960 * z + need; return { x: 73, y: 1336, z, sx: Math.max(12, (W - all) / 2) + 801 * z, sy: (spare[0] + spare[1]) / 2 } } // 건물 몸 1602 + 크레인 끝까지 350, 그 오른쪽이 층 이름
      const free = foot - h;
      if (f === 7) { const z = Math.min(W / 2080, free / 1660, .6); return { x: 240, y: 470, z, sx: W / 2, sy: h + free / 2 } }
      if (!f) { const z = Math.min(W / 1980, (free - 24) / 1440, .6); return { x: 190, y: 7 * H + 356, z, sx: W / 2, sy: h + free / 2 - 10 } } // 지하 1층은 썬큰만큼 넓다
      const z = Math.min((W - 12) / 1640, (free - 6) / 1290, .62); return { x: 73, y: (7 - f) * H + 340, z, sx: W / 2, sy: h + free / 2 };
    }
    if (!k) { const l = W < 1241 ? 400 : 480, i = W < 1241 ? 190 : 236, z = Math.min((Ht - h - 26) / 3215, (R - L - l - i - 16) / 2300, .34); return { x: 0, y: 1299, z, sx: L + l + (R - L - l - i) / 2 + 4, sy: h + (Ht - h) / 2 } }
    const left = L + (W < 1241 ? 350 : 392) + 26, free = R - left;
    if (f === 7) { const z = Math.min(free / 2150, (Ht - h - 50) / 1500, .6); return { x: 120, y: 200, z, sx: left + free / 2 + 10, sy: h + (Ht - h) / 2 } }
    if (!f) { const m = room[k] || 58, z = Math.min((free - m) / 2060, (Ht - h - 50) / 1500, .62); return { x: 196, y: 7 * H + 352, z, sx: left + (free - m) / 2 + 8, sy: h + (Ht - h) * .49 } }
    const m = room[k] || 58, z = Math.min((free - m) / 1660, (Ht - h - 70) / 1330, .66); return { x: 73, y: (7 - f) * H + 356, z, sx: left + (free - m) / 2 + 6, sy: h + (Ht - h) * .465 };
  };
  const camera = (v) => { const i = Math.floor(clamp(v, 0, N - .0001)), t = ease(v - i), p = cam[i], q = cam[i + 1]; return { x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), z: Math.exp(mix(Math.log(p.z), Math.log(q.z), t)), sx: mix(p.sx, q.sx, t), sy: mix(p.sy, q.sy, t) } };
  const at = (C, x, y) => [C.sx + (x - C.x) * C.z, C.sy + (y - C.y) * C.z];
  const listW = () => Math.max(...rows.map((li) => li.firstElementChild.offsetWidth));
  const foot0 = (f, C) => (f ? at(C, 874 + pull[f] * 150, (7 - f) * H + 385 + pull[f] * 86.6) : at(C, meta.n0.at.edge[0], 7 * H + meta.n0.at.edge[1])); // 안내선이 닿는 층의 모서리

  const size = () => {
    const was = mode; mode = modeNow(); lay(); root.toggleAttribute('data-tall', mode === 'tall');
    // 휴대폰을 눕히거나 세워도 보던 층에 그대로 있게 한다. 사파리가 돌린 뒤 스스로 한 번 더 옮기므로 두 번 맞춘다
    if (was !== mode && here) { const k = here; turn = performance.now() + 900; for (const ms of [60, 420]) setTimeout(() => { if (mode === 'tall') board(k); else { const s = steps[k]; scrollTo({ top: s.getBoundingClientRect().top + scrollY - (mode ? 0 : top()) + (mode === 'wide' ? (s.offsetHeight - Ht) / 2 : 0), behavior: 'instant' }) } }, ms) }
    if (!mode) { sized = ''; root.removeAttribute('data-tw'); root.removeAttribute('data-night'); return } start();
    // 휴대폰: 주소창이 접히고 펴질 때마다 resize 가 온다. svh·lvh 는 그대로이므로 폭과 두 높이가 같으면 다시 재지 않는다
    if (mode === 'tall') { const h = stage.clientHeight, v = tw.querySelector('article').offsetHeight, key = [root.clientWidth, h, v, document.fonts?.status].join(); if (key === sized) return; sized = key; Vh = v } else sized = '';
    W = root.clientWidth; Ht = stage.clientHeight; S = steps[1].getBoundingClientRect().height; full = Math.min(2, devicePixelRatio || 1); dpr = 0; res(full); lay();
    const r = steps[0].querySelector('.v-wrap').getBoundingClientRect(); wrap = [r.left, r.right]; tw.style.removeProperty('--tt'); tw.removeAttribute('data-tt'); if (mode === 'tall') { // 글이 가장 긴 층에 맞춰 방의 자리를 정한다. 첫 화면은 제목과 받기 사이가 건물의 자리다
      foot = Math.min(...steps.slice(1).map((s) => { const el = s.querySelector('article'), b = el.getBoundingClientRect().top; return Math.min(...[...el.children].filter((q) => q.offsetHeight).map((q) => q.getBoundingClientRect().top - b)) })) - 10; tw.style.setProperty('--tt', `${foot + 10}px`); tw.setAttribute('data-tt', '');
      const el = steps[0].querySelector('.tw-lead'), b = el.getBoundingClientRect().top; spare = [el.querySelector('.v-lead').getBoundingClientRect().bottom - b + 6, el.querySelector('.tw-grab').getBoundingClientRect().top - b - 16];
      rows.forEach((li) => { li.style.right = '' });
      // 낮은 화면에서는 층 목록의 줄을 좁히고, 그래도 넘치면 이름만 남긴다 — 첫 줄이 문구를 덮지 않게
      for (const v of ['', 'snug', 'bare']) { tw.dataset.rows = v; if ((rows[0].offsetHeight + 1) * N <= spare[1] + 6 - spare[0]) break }
      for (let k = 0; k <= N; k++) cam[k] = pose(k);
      // 층 이름: 건물 오른쪽에 층 차례로 세운다. 층 사이가 글보다 좁으면 가운데서부터 고르게 벌리고, 선이 비스듬히 잇는다
      { const C = cam[0], x = at(C, 874 + 356, 0)[0], y = rows.map((li) => foot0(+li.dataset.f, C)[1]), h = rows[0].offsetHeight, gap = Math.min(Math.max(H * C.z, h + 1), Math.max(h + 1, (spare[1] + 6 - spare[0] - h) / (N - 1))), mid = (y[0] + y[N - 1]) / 2, last = Math.min(Math.max(mid + gap * (N - 1) / 2, spare[0] + h + gap * (N - 1)), spare[1] + 6); const need = listW(); rows.forEach((li, i) => { li._x = x; li._w = need; li.style.right = ''; li.style.left = `${x}px`; li.style.top = `${Math.round(last - gap * (N - 1 - i))}px` }) }
      // 방 안의 이름표: 방의 윗변 위로 선을 세우고, 왼쪽 것은 왼쪽으로 · 오른쪽 것은 오른쪽으로 눕힌다
      tags = steps.map((s, k) => { const C = cam[k], f = FLOOR[k], m = meta[`n${f}`]?.at, all = [...s.querySelectorAll('.tw-tags li')].map((li) => { const [px, py] = m[li.dataset.at], p = at(C, px, (7 - f) * H + py), dir = px < 0 ? -1 : 1, skip = !f || (f === 7 && px > -200); li.hidden = skip; return { li, skip, dir, w: li.offsetWidth, p, wall: 1, y: at(C, 0, (7 - f) * H + Math.abs(px) * .57735 - 262)[1], world: [px, (7 - f) * H + py] } }).filter((q) => !q.skip);
        for (const d of [-1, 1]) { let low = 1e9; for (const q of all.filter((v) => v.dir === d).sort((a, b) => Math.abs(b.world[0]) - Math.abs(a.world[0]))) { q.y = Math.min(q.y, low - 19); low = q.y } }
        for (const q of all) { if (q.dir > 0) q.y -= Math.max(0, q.p[0] + q.w - W + 10) * .6; q.y = Math.max(q.y, top() + 18); q.li.style.top = `${Math.round(q.y)}px`; q.x0 = Math.round(clamp(q.dir < 0 ? q.p[0] - q.w : q.p[0], 10, W - 10 - q.w)); q.li.style.left = `${q.x0}px` }
        const kept = []; for (const q of all) { const hit = kept.some((v) => Math.abs(v.y - q.y) < 17 && q.x0 < v.x0 + v.w + 6 && v.x0 < q.x0 + q.w + 6); q.li.hidden = hit; if (!hit) kept.push(q) } return kept });
      read(); if (!ride) a = goal; wake(); return;
    }
    tw.querySelectorAll('.tw-tags li').forEach((li) => { li.hidden = false }); tw.dataset.rows = ''; // 세로에서 가린 이름표를 되살린다(태블릿을 돌릴 때)
    room = steps.map((s) => { const at = meta[`n${s.dataset.f}`]?.at || {}; return Math.max(58, ...[...s.querySelectorAll('.tw-tags li')].filter((li) => { const [x, y] = at[li.dataset.at]; return !onWall(x, y) }).map((li) => li.offsetWidth + 12)) }); for (let k = 0; k <= N; k++) cam[k] = pose(k);
    rows.forEach((li) => { const f = +li.dataset.f; li.style.left = ''; li.style.top = `${at(cam[0], 0, (7 - f) * H + 385)[1]}px`; li.style.right = `${W - wrap[1]}px` });
    // 이름표: 표시점 높이 순으로 오른쪽 끝에 세우고, 서로 겹치지 않게 벌린다
    tags = steps.map((s, k) => { const list = [...s.querySelectorAll('.tw-tags li')]; if (!list.length) return []; const m = meta[`n${FLOOR[k]}`].at, C = cam[k];
      const all = list.map((li) => { const [px, py] = m[li.dataset.at], p = at(C, px, (7 - FLOOR[k]) * H + py), wall = onWall(px, py); return { li, w: li.offsetWidth, p, wall, y: wall ? at(C, 0, (7 - FLOOR[k]) * H - px * .57735 - 240)[1] - 40 : p[1] - 40, world: [px, (7 - FLOOR[k]) * H + py] } }), t = all.filter((q) => !q.wall).sort((q, w) => q.p[1] - w.p[1]), gap = 58, roof = FLOOR[k] === 7 ? at(C, 0, m.hook[1] + meta.seven.h + 24)[1] + 34 : top() + 46; /* 7층은 매달린 숫자 7 아래부터 */ t[0].y = Math.max(t[0].y, roof); for (const q of all) if (q.wall) { q.li.style.top = `${Math.round(q.y)}px`; q.li.style.left = `${Math.round(q.p[0] - q.w)}px` }
      for (let n = 0; n < 40; n++) for (let i = 1; i < t.length; i++) { const d = gap - (t[i].y - t[i - 1].y); if (d > 0) { t[i].y += d / 2; t[i - 1].y -= d / 2 } }
      const lo = roof - t[0].y, hi = t.at(-1).y - (Ht - 46), sh = lo > 0 ? lo : hi > 0 ? -hi : 0; for (const q of t) { q.y += sh; q.li.style.top = `${q.y}px`; q.li.style.left = `${wrap[1] - q.w}px`; const dx = Math.abs(q.p[1] - q.y) * 1.732; q.ex = Math.min(q.p[0] + dx, wrap[1] - q.w - 14) } return all });
    read(); if (!ride) a = goal; wake();
  };
  // 지금 보고 있는 층(건물을 지나 내려갔으면 0). 화면을 돌리는 동안에는 바꾸지 않는다
  const mark = () => { if (innerWidth !== hereW) { hereW = innerWidth; turn = Math.max(turn, performance.now() + 900) } if (performance.now() < turn) return; const mid = innerHeight / 2; if (mode === 'wide') { const y = scrollY - T0; here = y > TH - mid ? 0 : Math.max(0, tops.findLastIndex(([t]) => y >= t)); return } here = Math.max(0, tops.findIndex(([t, h]) => { const y = T0 + t - scrollY; return y <= mid && y + h > mid })) };
  // 건물이 화면에 있는 동안만 머리글이 층의 색을 따른다. 마지막 층이 어두우므로, 지나가면 흰 글씨도 함께 거둔다
  const inside = (on) => { root.toggleAttribute('data-tw', on); if (!on) root.removeAttribute('data-night') };
  // u: 스크롤을 층으로 센 값(정수가 그 층의 한가운데). at0: 지금 걸린 층. 경계를 조금 넘어야 바뀌어 그 자리에서 떨리지 않는다
  let at0 = 0, rest = true, restT = 0; const HOLD = .28, PEEK = .2;
  const catchFloor = (u) => { if (Math.abs(u - at0) > .53) at0 = clamp(Math.round(u), 0, N); const d = u - at0, k = clamp((Math.abs(d) - HOLD) / (.5 - HOLD)); goal = rest || calm.matches ? at0 : clamp(at0 + Math.sign(d) * PEEK * k * k * (3 - 2 * k), 0, N) };
  const settle = () => { clearTimeout(restT); if (rest) return; rest = true; if (mode) { read(); wake() } };
  const read = () => {
    if (mode === 'tall') {
      const y = scrollY - T0; catchFloor(clamp(y / S, 0, N)); set(steps[N].querySelector('article'), 'position', y < N * S - 1 ? 'fixed' : ''); // 지하 1층 글은 닿기 전까지 다른 층처럼 제자리에, 닿은 뒤에는 쪽과 함께 올라간다
      const b = T0 + TH - scrollY; seen = b > 0; out = clamp((Vh - b) / 80); leave = clamp((y - N * S - 16) / 130); tail = leave; inside(b > top() + 8); set(lead, 'translate', scrollY < 0 ? `0 ${-scrollY}px` : ''); return;
    }
    set(steps[N].querySelector('article'), 'position', ''); const y = scrollY - T0, end = tops[N][0] + tops[N][1] - Ht; let k = 0; while (k < N && y >= tops[k + 1][0]) k++; const s = tops[k][0], part = clamp((y - s) / ((k < N ? tops[k + 1][0] : end) - s)); catchFloor(k ? k - .5 + part : part / 2);
    tail = clamp((y - end + Ht * .10) / (Ht * .10)); leave = clamp((y - end) / (Ht * .2));
    const b = T0 + TH - scrollY; seen = b > 0; out = clamp((Ht - b) / 80); inside(mode === 'wide' && b > top() + 8);
  };

  // clip: 다시 그릴 자리(없으면 화면 전체). 이 자리와 만나지 않는 그림은 그리지 않는다
  let clip = null, prev = null; const miss = (x, y, w, h) => { const q = clip || [0, 0, PW, PH]; return x >= q[2] || y >= q[3] || x + w <= q[0] || y + h <= q[1] };
  // 성기게 그릴 때도 그림판은 그대로 두고 왼쪽 위만 써서 늘려 보인다. 그림판을 새로 잡으면 그때마다 한 번씩 걸린다(그래픽카드가 없으면 작은 그림판이 더 가벼워 새로 잡는다)
  let PW = 0, PH = 0, quick = false; const res = (v) => { if (v === dpr) return; dpr = v; const k = gpu ? full : v, w = Math.round(W * k), h = Math.round(Ht * k); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h; PW = Math.round(W * v); PH = Math.round(Ht * v); cv.style.transformOrigin = '0 0'; cv.style.transform = v === k ? '' : `scale(${w / PW}, ${h / PH})`; stale = true };
  const put = (k, y, al = 1, C, dx = 0) => { const m = meta[k], z = C.z * dpr, i = img[k]; if (!i || al <= .004) return; const s = z <= .5 && i[1] ? i[1] : i[0] || i[1]; const [px, py] = at(C, m.x + dx, m.y + y); if (miss(px * dpr, py * dpr, m.w * z, m.h * z)) return; c.globalAlpha = al; c.drawImage(s, px * dpr, py * dpr, m.w * z, m.h * z) };
  const film = (f, y, al, C) => { const q = TOY[f], t = meta.toy[f], i = Math.round(q.p), w = t.w / 2 /* 그림은 절반 크기 */, h = t.h / 2, z = C.z * dpr, [px, py] = at(C, t.x, t.y + y); if (i !== (q.back || !q.again ? 0 : q.n)) { c.globalAlpha = al; c.drawImage(q.img, i % t.c * w, Math.floor(i / t.c) * h, w, h, px * dpr, py * dpr, t.w * z, t.h * z) } };
  // 서버의 작은 불이 깜빡인다: 켜진 불 위에 꺼진 칸을 잠깐씩 덮는다 (선반 9개 × 10단, 자리는 그림의 n0 과 같다)
  const lamps = (y, C) => (x, h) => { const [px, py] = at(C, (x - 1.16) * 72.832, y + (x + 1.16) * 42.05 - h * 84.1); return [px * dpr, py * dpr] }, lit = () => ((mode === 'tall' && ride) || !img.n0 ? 0 : clamp((a - N + .2) * 6));
  const blink = (y, C) => { const al = lit(); if (al <= 0) return; const pt = lamps(y, C); c.fillStyle = '#2c3149'; c.globalAlpha = al; c.beginPath(); for (let i = 0; i < 9; i++) for (let j = 0; j < 10; j++) if ((i * 5 + j * 3) % 7 > 3 && Math.sin(time * (1.6 + (i * 7 + j * 13) % 5 * .5) + i * 1.7 + j * 2.3) > .3) { const x = 1.5 + i * .67 + .37, h = .21 + j * .188; [[x, h], [x + .07, h], [x + .07, h + .07], [x, h + .07]].forEach((q, n) => (n ? c.lineTo(...pt(...q)) : c.moveTo(...pt(...q)))); c.closePath() } c.fill() };
  // 층마다: 들림(up), 앞면 열림(open), 위층과 벌어지는 틈(gap). act 는 층 f 가 주인공인 걸음 (7층=1 … 1층=7, 지하=8)
  const act = stop, up = (f) => { const k = act(f); return span(a, k + .02, k + .78) }, open = (f) => { const k = act(f); return f === 7 ? 0 : span(a, k - .62, k - .06) };
  const sep = (f) => (f < 7 ? clamp(1 - Math.abs(a - act(f)) * 1.25) : 0), gap = (f) => { let g = 0; for (let q = f + 1; q <= 6; q++) g += sep(q) * 96; return g }, rise = (f) => (7 - f) * H + gap(f) - up(f) * 1250;
  // 저절로 움직이는 것들: 매달린 7, 데이브의 빛, 서버의 불, 휴대폰의 장면과 고리
  const hang = (C) => { const h = meta.n7.at.hook, p = pull[7], [x, y] = at(C, h[0] + p * 150, h[1] + rise(7) + p * 86.6); return { al: 1 - span(up(7), .45, 1), x: x * dpr, y: y * dpr, z: C.z * dpr, r: Math.sin(time * 1.05) * .035 + sway + kick * Math.sin(kt * 3.4) * Math.exp(-kt * .75) } };
  const glint = (C) => { const p = meta.n2.at.dave, [x, y] = at(C, p[0], 5 * H + p[1] + gap(2)); return { al: clamp(1 - Math.abs(a - 6) * 2.5), x: x * dpr, y: y * dpr, r: (126 + 13 * Math.sin(time * 2.1)) * (mode === 'tall' ? 1.12 - .42 * TOY[2].p / TOY[2].n : 1) * C.z * dpr } };
  const hint = (C) => { if (mode !== 'tall' || tapped || idle <= .5 || still()) return null; const k = level(), f = FLOOR[k], g = k ? TOY[f].ring : null; if (!g) return null; const p = meta[`n${f}`].at[g[0]], [x, y] = at(C, p[0] + g[1], (7 - f) * H + p[1] + g[2]); return { f, x, y } };
  const spots = (C) => { const l = [], s = hang(C), d = glint(C), h = hint(C); if (s.al > .01) { const m = meta.seven, v = Math.sin(s.r), w = Math.cos(s.r); for (const x of [m.x, m.x + m.w]) for (const y of [m.y, m.y + m.h]) l.push([s.x + (x * w - y * v) * s.z, s.y + (x * v + y * w) * s.z]) } if (d.al > .01) l.push([d.x - d.r, d.y - d.r], [d.x + d.r, d.y + d.r]); if (lit() > 0) { const pt = lamps(rise(1) + up(1) * 1250 + H, C); for (const x of [1.8, 7.4]) for (const y of [.1, 2.1]) l.push(pt(x, y)) } if (h) l.push([(h.x - 34) * dpr, (h.y - 34) * dpr], [(h.x + 34) * dpr, (h.y + 34) * dpr]);
    if (mode === 'tall') for (const f in TOY) if (Math.abs(a - stop(f)) < .9 && TOY[f].p !== TOY[f].drawn) { const t = meta.toy[f], y = f > 0 ? rise(+f) : rise(1) + up(1) * 1250 + H; l.push(...[[t.x, t.y], [t.x + t.w, t.y + t.h]].map(([p, q]) => at(C, p, q + y).map((v) => v * dpr))) }
    if (!l.length) return null; const x = l.map((p) => p[0]), y = l.map((p) => p[1]); return [Math.min(...x) - 3, Math.min(...y) - 3, Math.max(...x) + 3, Math.max(...y) + 3] };
  // all 이 아니면 저절로 움직이는 것들이 있던 자리와 있을 자리만 다시 그린다. 그림은 전체를 그린 것과 점 하나까지 같다
  const paint = (all) => {
    const C = camera(a), now = spots(C), k0 = Math.floor(clamp(a, 0, N - .0001)), t = a - k0, near = Math.round(a);
    const i = k0, e = ease(t), bg = BG[i].map((v, j) => Math.round(mix(v, BG[i + 1][j], i > 6 ? span(t, .36, .64) : span(t, .15, .85)))), css = `rgb(${bg})`; /* 휴대폰은 쪽의 바탕만 칠한다. 붙박이 판(stage)에 색을 주면 사파리가 그 색을 아래 막대 뒤에 남긴다 → 마지막 층의 색은 캔버스 안에 그린다(아래) */ clip = null; if (!all) { const u = now && prev ? [Math.min(now[0], prev[0]), Math.min(now[1], prev[1]), Math.max(now[2], prev[2]), Math.max(now[3], prev[3])] : now || prev; prev = now; if (!u) return; clip = [Math.max(0, Math.floor(u[0])), Math.max(0, Math.floor(u[1])), Math.min(PW, Math.ceil(u[2])), Math.min(PH, Math.ceil(u[3]))]; if (clip[2] <= clip[0] || clip[3] <= clip[1]) return } prev = now;
    set(stage, 'backgroundColor', mode === 'tall' ? '' : css); set(bar, '--tw-bg', bg.join(' ')); if (mode === 'tall') set(document.body, '--tw-page', bg.map((v) => Math.round(mix(v, 255, clamp(tail * 3)))).join(' ')); set(bar, '--tw-bar', ((mode === 'tall' ? 1 : .94) * Math.max(clamp((a - 1) * 6), out)).toFixed(2));
    if (light) { const g = clamp(1 - (a - 1) * 1.7).toFixed(3), off = g === '0.000'; set(light, '--glow', g); set(light, 'visibility', off ? 'hidden' : ''); if (light.hasAttribute('data-off') !== off) { light.toggleAttribute('data-off', off); if (!off) light.dispatchEvent(new Event('lit')) } } // 빛이 다 스러지면 그리는 일도 쉰다
    c.save(); if (clip) { c.beginPath(); c.rect(clip[0], clip[1], clip[2] - clip[0], clip[3] - clip[1]); c.clip() } c.clearRect(0, 0, PW + 2, PH + 2); c.imageSmoothingQuality = quick ? 'medium' : 'high'; /* 움직이는 동안은 한 단계 낮춰 그린다: 줄여 그리는 값의 대부분이 여기서 나온다. 사파리는 낮춰도 같고 되돌릴 때 걸려서 그대로 둔다 */
    // 주인공 아래쪽은 바탕색으로 옅게 덮는다
    const fogOf = (f) => { const k = act(f); return k > a ? (mode === 'tall' ? .93 : .80) * span(a, 1.35, 1.95) * clamp((k - a) * 1.6) : 0 };
    const veil = (al) => { if (al > .01) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = al; c.fillStyle = '#000'; c.fillRect(0, 0, PW, PH); c.globalCompositeOperation = 'source-over' } };
    const y0 = 6 * H + gap(1), hf = (f) => pull[f], see = 1 - ease(pull[0]);                      // see: 안내 줄의 지하 1층에 손을 대면 땅이 비쳐 방이 보인다
    // 지하 1층: 땅이 뚜껑이다. 1층이 들릴 때 땅이 먼저 걷히고, 이어 앞쪽 흙이 걷힌다
    { const y = y0 + H; put('n0', y, 1, C); if (mode === 'tall' && TOY[0].ok && Math.abs(a - N) < .9) film(0, y, 1, C); put('n0_front', y, (1 - open(0)) * see, C); blink(y, C); veil(fogOf(0) - fogOf(1)) }
    put('ground', y0, (1 - .5 * span(a, 6.4, 7)) * (1 - span(a, 7.02, 7.5)) * see, C); if (mode === 'wide') { // 글 기둥과 이름표 뒤의 나무는 지운다
      const m = span(a, 6.2, 6.9) * (1 - span(a, 7.02, 7.5)); if (m > .01) { const w = 470 * dpr, x0 = wrap[0] * dpr, x1 = (wrap[1] + 40) * dpr, g = c.createLinearGradient(x0, 0, x0 + w, 0), q = c.createLinearGradient(x1 - 290 * dpr, 0, x1 - 150 * dpr, 0); g.addColorStop(0, '#000'); g.addColorStop(.8, 'rgba(0,0,0,.96)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = m; c.fillStyle = g; c.fillRect(0, 0, x0 + w, PH); c.fillStyle = q; c.fillRect(x1 - 290 * dpr, 0, PW, PH); c.globalCompositeOperation = 'source-over' } }
    
    for (let f = 1; f <= 7; f++) {
      const u = up(f), al = 1 - span(u, .45, 1), y = rise(f), o = open(f), p = hf(f), dx = p * 150, dy = p * 86.6;
      if (f > 1) { const g = fogOf(f - 1); if (g > fogOf(f) + .02) veil(g - fogOf(f)) }
      put(`n${f}`, y + dy, al, C, dx); if (mode === 'tall' && al > .01 && TOY[f].ok && Math.abs(a - stop(f)) < .9) film(f, y + dy, al, C);
      const fo = Math.max(o, p * .82); put(`n${f}_front`, y + dy + fo * 60, al * (1 - fo), C, dx); if (f === 1) { put('ground_front', y0, (1 - span(a, 6.3, 6.9)) * see, C); const m = mode === 'wide' ? span(a, 5.2, 5.85) * (1 - span(a, 6.9, 7.1)) : 0; if (m > .01) { const w = 440 * dpr, x0 = wrap[0] * dpr, g = c.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#000'); g.addColorStop(.88, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = m; c.fillStyle = g; c.fillRect(0, 0, x0 + w, PH); c.globalCompositeOperation = 'source-over' } } // 2층은 글이 아래까지 내려오므로 글 기둥 뒤의 나무를 지운다
      if (f === 7 && al > .01) { const q = hang(C), m = meta.seven, z = q.z, s = img.seven?.[z <= .5 ? 1 : 0] || img.seven?.[1]; if (s) { c.save(); c.globalAlpha = al; c.translate(q.x, q.y); c.rotate(q.r); c.drawImage(s, m.x * z, m.y * z, m.w * z, m.h * z); c.restore() } }
    }
    // 휴대폰: 글이 놓이는 아래쪽은 그림을 풀어 바탕만 남긴다
    if (mode === 'tall' && a > .3) { const y1 = foot * dpr, h = 70 * dpr, g = c.createLinearGradient(0, y1 - h, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = span(a, .3, .8); c.fillStyle = g; c.fillRect(0, y1 - h, PW, PH); c.globalCompositeOperation = 'source-over' }
    // 7층은 아래층들을 그대로 보이되 발치를 풀고, 마지막 층은 떠날 때 아래를 풀어 다음 글로 이어지게 한다
    if (mode && a < .5) { const y1 = mode === 'tall' ? (spare[1] + 14) * dpr : PH, h = (mode === 'tall' ? 46 : 84) * dpr, g = c.createLinearGradient(0, y1 - h, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1 - span(a, .2, .5); c.fillStyle = g; c.fillRect(0, y1 - h, PW, PH); c.globalCompositeOperation = 'source-over' } // 첫 화면의 땅은 화면 아래로 이어진다
    const foothold = Math.max(span(a, .3, .9) * (1 - span(a, 1.1, 1.7)), tail); if (mode === 'wide' && foothold > .01) { const h = 190 * dpr, g = c.createLinearGradient(0, PH - h, 0, PH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = foothold; c.fillStyle = g; c.fillRect(0, PH - h, PW, h); c.globalCompositeOperation = 'source-over' }
    // 데이브의 빛
    const { al: dv, x: dvx, y: dvy, r } = glint(C); if (dv > .01) { const g = c.createRadialGradient(dvx, dvy, 0, dvx, dvy, r); g.addColorStop(0, 'rgba(140,220,255,.50)'); g.addColorStop(1, 'rgba(80,150,255,0)'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = dv; c.fillStyle = g; c.fillRect(dvx - r, dvy - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over' }
    // 휴대폰의 마지막 층: 쪽이 희어지는 동안에도 이 층의 바탕은 그림 안에 남는다 (붙박이 판에 색을 주면 사파리 아래 막대 뒤에 띠가 남는다)
    if (mode === 'tall' && a > N - .02) { c.globalCompositeOperation = 'destination-over'; c.globalAlpha = 1; c.fillStyle = css; c.fillRect(0, 0, PW, PH); c.globalCompositeOperation = 'source-over' }
    // 안내선
    c.setTransform(dpr, 0, 0, dpr, 0, 0); const line = (pts, al, dot, col, rim, r0 = 4) => { c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(...p) : c.moveTo(...p))); if (rim) { c.globalAlpha = al * .8; c.strokeStyle = rim; c.lineWidth = 3; c.stroke() } c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = 1; c.stroke(); c.fillStyle = '#f2481d'; c.beginPath(); c.arc(dot[0], dot[1], r0, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = r0 < 4 ? 1 : 1.5; c.stroke() };
    const h0 = clamp(1 - a * 3.4); if (mode === 'tall' && h0 > 0) rows.forEach((li) => { const f = +li.dataset.f, [px, py] = foot0(f, C), y = Math.round(parseFloat(li.style.top)) + .5; line([[li._x + li._w, y], [li._x - 2, y], [px, py]], h0 * (hot >= 0 && hot !== f ? .3 : 1), [px, py], '#111215', '', 2.6) });
    if (mode === 'wide' && h0 > 0) rows.forEach((li) => { const f = +li.dataset.f, dim = hot >= 0 && hot !== f ? .3 : 1, [px, py] = foot0(f, C), y = parseFloat(li.style.top); line([[wrap[1], Math.round(y) + .5], [px + Math.abs(py - y) * 1.732, Math.round(y) + .5], [px, py]], h0 * dim, [px, py], '#111215') });
    tags.forEach((list, k) => { const on = span(1 - Math.abs(a - k) * 4.2, 0, 1) * (1 - tail); if (on <= 0) return; const col = DARK.includes(FLOOR[k]) ? '#c9cfe8' : '#111215'; for (const q of list) { const p = at(C, q.world[0], q.world[1]); if (q.wall) { const y = Math.round(q.y) + .5, x = Math.round(q.p[0]) + .5, h = mix(0, 1, clamp(on * 1.6)), w = clamp(on * 1.6 - .6); line([[x, p[1]], [x, mix(p[1], y, h)], ...(!w ? [] : q.dir ? [[mix(x, q.dir < 0 ? q.x0 + q.w : q.x0, w), y], [mix(x, q.dir < 0 ? q.x0 : q.x0 + q.w, w), y]] : [[x - q.w * w, y]])], on, p, col, '', mode === 'tall' ? 2.6 : 4); continue } const R = wrap[1], ex = q.ex, far = R - p[0], cut = R - far * on; const pts = [[R, q.y], [Math.max(ex, cut), q.y]]; if (cut < ex) { const s = (ex - cut) / Math.max(1, ex - p[0]); pts.push([mix(ex, p[0], s), mix(q.y, p[1], s)]) } line(pts, on, on > .97 ? p : pts.at(-1), col, FLOOR[k] ? '' : '#0f1c1b') } }); // 지하 1층은 바탕이 어둡고 방이 밝아, 선에 어두운 테를 둘러 어디서나 보이게 한다
    // 눌러 보라는 고리: 한 번이라도 누르면 다시 나오지 않는다
    const eye = hint(C); if (eye) { { const { f, x: px, y: py } = eye, u = (idle - .5) % 1.7 / 1.7, col = DARK.includes(f) ? '#ffffff' : '#f2481d'; for (const o of [0, .26]) { const v = clamp(u * 1.25 - o); if (v <= 0 || v >= 1) continue; c.globalAlpha = (1 - v) * .85; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 6 + 24 * (1 - (1 - v) ** 2), 0, 7); c.stroke() } c.globalAlpha = .95; c.fillStyle = col; c.beginPath(); c.arc(px, py, 5, 0, 7); c.fill() } }
    c.restore(); c.globalAlpha = 1; for (const f in TOY) TOY[f].drawn = TOY[f].p; if (!all) return;
    // 글과 엘리베이터
    const gone = tail.toFixed(2); steps.forEach((s, k) => { const on = mode === 'tall' ? clamp((.47 - Math.abs(a - k)) * 6) : clamp(1 - Math.abs(a - k) * (k ? 3 : 3.4)), v = on.toFixed(3), key = v + gone + (mode === 'tall' ? clamp(1 - Math.abs(a - k) * 5).toFixed(2) : ''); if (s._on !== key) { s._on = key; const el = s.querySelector('article') || s.querySelector('.tw-lead'); set(el, '--on', v); set(el, '--vis', on > 0 ? 'visible' : 'hidden'); if (!k) { set(index, '--on', v); set(index, '--vis', on > 0 ? 'visible' : 'hidden') } const tg = s.querySelector('.tw-tags'); if (tg) { const o = clamp(1 - Math.abs(a - k) * 5) * (1 - tail); set(tg, '--on', o.toFixed(3)); set(tg, '--vis', o > 0 ? 'visible' : 'hidden') } } });
    const row = Math.max(0, a - 1); set(cab, 'transform', mode === 'tall' ? `translateY(${(row * 100).toFixed(2)}%)` : `translateY(${(row * 32).toFixed(2)}px)`); set(cab, 'opacity', clamp(a * 4 - 1.4).toFixed(3)); const lo = clamp(a * 4 - 1.2) * (1 - leave); set(lift, 'opacity', lo.toFixed(3)); set(lift, 'visibility', lo > 0 ? 'visible' : 'hidden'); const cur = a > .55 ? Math.round(row) : -1; if (cur !== lift._cur) { lift._cur = cur; keys.forEach((el, n) => (n === cur ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'))) }
    root.toggleAttribute('data-night', !!mode && root.hasAttribute('data-tw') && bg[0] < 128);
  };

  const lively = () => !calm.matches && !root.hasAttribute('data-still') && seen && (a < 1.9 || Math.abs(a - 6) < .4 || a > N - .2);
  // 박자: 층을 옮기는 동안은 화면이 주는 대로 다 그리고, 멈춰서 7 이나 불빛만 움직일 때는 그 자리만 1초에 30번 그린다.
  // 옮기는 동안 화면이 밀리는 기기에서는 그동안만 그림을 조금 성기게 그렸다가, 멈추면 곧바로 원래대로 또렷하게 그린다. 다시 잘 돌면 한 번은 되돌린다. 그래픽카드가 없는 기기에서는 처음부터 성기게 그린다
  let vel = 0, stale = true, seenAt = 0, beat = 99, lag = 0, webkit = /apple/i.test(navigator.vendor), n = 0, soft = gpu ? 1 : .5, still0 = 0, easy = 0, fell = 0;
  const tick = (t) => {
    raf = 0; if (!mode || document.hidden || !started) return; const raw = seenAt ? t - seenAt : 0; seenAt = t; if (raw > 4) beat = Math.min(beat, raw);
    const d = goal - a, moving = Math.abs(d) > .0006 || Math.abs(vel) > .004, flow = moving || !!ride;
    if (!flow && !stale && Math.abs(sway) < .006 && t - then < 30) { raf = requestAnimationFrame(tick); return }
    const dt = Math.min(.05, (t - (then || t)) / 1000), was = a; then = t; if (moving && !calm.matches) { const w = mode === 'tall' ? 15 : 10.5, x = -d, q = (vel + w * x) * dt, e = Math.exp(-w * dt); vel = clamp((vel - w * q) * e, -9, 9); a = clamp(Math.abs(d) > 1.6 ? a + vel * dt : goal + (x + q) * e, 0, N) } else { a = goal; vel = 0 }
    if (ride) { ride.t += dt; const q = clamp(ride.t / ride.d); a = mix(ride.from, ride.to, q < .5 ? 4 * q * q * q : 1 - (2 - 2 * q) ** 3 / 2); vel = 0; if (q === 1) ride = null }
    if (lively()) time += dt; const lean = sway; sway += (clamp((lastY - scrollY) * .0016, -.10, .10) - sway) * (1 - Math.exp(-dt * 3)); if (Math.abs(sway) < .0004) sway = 0; lastY = scrollY; let busy = moving || Math.abs(sway) > .001, all = stale || a !== was; stale = false;
    pull.forEach((p, f) => { const g = f === hot && a < .3 ? 1 : 0, q = p + (g - p) * (calm.matches ? 1 : 1 - Math.exp(-dt * 8)); if (Math.abs(q - g) > .003) busy = true; pull[f] = Math.abs(q - g) > .003 ? q : g; if (pull[f] !== p) all = true });
    if (mode === 'tall') { if (toys(dt)) busy = true; const k = level(); if (!tapped && !still() && k > 0 && Math.abs(a - k) < .04 && !busy) { idle += dt; busy = true } else if (Math.abs(a - k) >= .04) idle = 0 }
    if (flow) { still0 = 0; if (raw > 0 && raw < 250) { lag = n++ ? lag * .88 + raw * .12 : raw; if (n > 10 && lag > Math.max(24, beat * 1.5) && soft > .5) { soft -= .25; n = easy = 0; fell++ } else if (gpu && soft < 1 && fell < 2 && lag < Math.max(18, beat * 1.15)) { if (++easy > 90) { soft += .25; easy = n = 0 } } else easy = 0 } quick = !webkit; if (soft < 1) res(Math.max(Math.min(full, .8), full * soft)) }
    else { still0 ||= t; n = 0; if (quick) { quick = false; all = true } if (dpr !== full) { if (t - still0 > 140) { res(full); all = true } else busy = true } if (fresh.length) { for (const [k, i] of fresh.splice(0)) (img[k] ??= {})[0] = i; all = true } }
    if (stale) { stale = false; all = true } if (seen) paint(all); if (all) feed(); if (busy || ride || lively()) raf = requestAnimationFrame(tick); else then = seenAt = 0;
  };
  const wake = () => { stale = true; if (!raf) { then = seenAt = 0; raf = requestAnimationFrame(tick) } };

  // 안내 줄이나 건물의 층에 손을 대면 그 층이 서랍처럼 나온다
  const touch = (f) => { if (hot !== f) { hot = f; tw.style.cursor = f >= 0 ? 'pointer' : ''; wake() } };
  rows.forEach((li) => { const f = +li.dataset.f; li.addEventListener('pointerenter', () => touch(f)); li.addEventListener('focusin', () => touch(f)); li.addEventListener('focusout', () => touch(-1)) });
  // 첫 화면의 제품 이름도 안내 줄과 같다: 가리키면 그 층이 나오고, 누르면 그 층으로 간다
  tw.querySelectorAll('.tw-name').forEach((l) => { const f = +document.getElementById(l.hash.slice(1)).dataset.f; for (const n of ['pointerenter', 'focus']) l.addEventListener(n, () => touch(f)); for (const n of ['pointerleave', 'blur']) l.addEventListener(n, () => touch(-1)) });
  // 어느 층 위인지: 7~1, 지하 1층(땅과 썬큰)은 0, 아무 층도 아니면 -1, 물을 때가 아니면 null
  const pick = (e) => { if (a > .2 || e.target.closest('a, button, .tw-lead, .tw-lift')) return null; const C = cam[0], x = (e.clientX - C.sx) / C.z + C.x, y = (e.clientY - C.sy) / C.z + C.y; const low = y > 1463 + Math.abs(x) * .57735 && y < 3090 - Math.abs(x - 116) * .57735 ? 0 : -1; if (x < -728 || x > 874) return low; const edge = 925 - Math.abs(x - 145.7) * .57735, f = 7 - Math.floor((y - edge + 233) / H); return y < edge - 233 ? (y > -420 + Math.abs(x) * .577 ? 7 : -1) : f >= 1 ? f : low };
  tw.addEventListener('pointermove', (e) => { if (mode !== 'wide' || e.pointerType === 'touch') return; const f = pick(e); if (f !== null) touch(f) }, { passive: true }); tw.addEventListener('pointerleave', () => touch(-1));
  // 휴대폰의 엘리베이터: 자리는 바로 옮기고 그림이 층을 지나며 따라간다. 층이 멀수록 조금 더 걸린다
  // 사파리는 밀어서 붙은 층을 기억했다가, 코드로 옮겨도 그 층으로 되돌린다. 엘리베이터로 가는 동안에는 붙기를 끈다
  let loose = 0; const html = document.documentElement, resnap = () => { clearTimeout(loose); loose = 0; html.style.scrollSnapType = '' };
  const unsnap = (y) => { clearTimeout(loose); html.style.scrollSnapType = 'none'; html.offsetHeight; loose = setTimeout(() => { resnap(); let n = 0; const id = loose = -1, hold = () => { if (loose !== id || n++ > 20) return; if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(hold) }; requestAnimationFrame(hold) }, 900) };
  const board = (k) => { const from = a, y = tw.offsetTop + k * S; unsnap(y); if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); read(); if (!calm.matches && Math.abs(k - from) > .02) ride = { from, to: k, t: 0, d: .42 + Math.abs(k - from) * .16 }; wake() };
  const spot = (id) => { const s = document.getElementById(id); return s?.closest('.tw-step') || s };                                   // 게임 이름으로 열어도 그 층으로
  const go = (id) => { const s = spot(id); if (!s) return false; const k = steps.indexOf(s); if (mode === 'tall') { board(k); return true } scrollTo({ top: s.offsetTop + tw.offsetTop + (k > 0 ? (s.offsetHeight - Ht) / 2 : 0), behavior: calm.matches ? 'auto' : 'smooth' }); return true };
  tw.addEventListener('click', (e) => { if (!mode) return; const l = e.target.closest('.tw-index a, .tw-lift a, .tw-name'); if (mode === 'tall' && !l && a > .5) { const k = level(); if (!e.target.closest('a, button, article *, .tw-lift') && fit(k) && e.clientY < foot && e.clientY > top()) play(stop(k)); return } if (l) { if (go(l.hash.slice(1))) { e.preventDefault(); history.replaceState(null, '', l.hash) } return } const f = pick(e); if (f !== null && f >= 0) { const to = () => go(steps[stop(f)].id); if (mode === 'tall' && !calm.matches) { touch(f); setTimeout(() => { touch(-1); to() }, 260) } else to() } });
  // 메뉴의 '홈'과 로고: 첫 쪽에서는 쪽을 다시 읽지 않고 맨 위, 건물이 다 보이는 첫 화면으로 간다
  document.querySelectorAll('.top [data-home]').forEach((l) => l.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); history.replaceState(null, '', location.pathname + location.search); if (mode === 'tall') board(0); else scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }) }));
  let held = 0; const scrub = (e) => { const r = lift.getBoundingClientRect(), n = Math.round(clamp((e.clientY - r.top - 4) / (r.height - 8) * N - .5, 0, N - 1)), k = n + 1; if (k !== held) { held = k; navigator.vibrate?.(6); board(k) } };
  lift.addEventListener('pointerdown', (e) => { if (mode !== 'tall') return; held = Math.round(a); lift.setPointerCapture(e.pointerId); scrub(e) }); lift.addEventListener('pointermove', (e) => { if (mode === 'tall' && held && lift.hasPointerCapture(e.pointerId)) scrub(e) }); for (const n of ['pointerup', 'pointercancel']) lift.addEventListener(n, () => { held = 0 });

  addEventListener('scroll', () => { rest = false; clearTimeout(restT); restT = setTimeout(settle, 130); mark(); read(); wake() }, { passive: true }); addEventListener('scrollend', settle); for (const n of ['touchstart', 'wheel']) addEventListener(n, (e) => { if (!lift.contains(e.target)) { ride = null; if (loose) resnap() } }, { passive: true }); addEventListener('resize', size); wide.addEventListener('change', size); tall.addEventListener('change', size); calm.addEventListener('change', size); document.addEventListener('visibilitychange', wake); document.querySelector('.motion')?.addEventListener('click', () => setTimeout(wake)); document.fonts?.ready.then(size);
  document.documentElement.setAttribute('data-tower', ''); size(); // 주소 끝에 #house·#lectures 가 있으면 그 자리에 세운다. 글꼴·그림이 들어오며 쪽 길이가 바뀌므로, 손대기 전까지는 다 들어온 뒤에도 다시 맞춘다
  const aim = location.hash.slice(1), hands = new AbortController(), land = () => { const s = aim && !hands.signal.aborted && spot(aim); if (!s) return; if (!mode || !steps.includes(s)) s.scrollIntoView({ block: 'start', behavior: 'instant' }); else scrollTo({ top: mode === 'tall' ? tw.offsetTop + steps.indexOf(s) * S : s.offsetTop + tw.offsetTop + (s.offsetHeight - Ht) / 2, behavior: 'instant' }); read(); if (mode) a = goal; wake() };
  if (aim) { for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(n, () => hands.abort(), { passive: true, signal: hands.signal }); land(); setTimeout(land); document.fonts?.ready.then(() => setTimeout(land)); const full = () => { land(); setTimeout(() => { land(); hands.abort() }, 700) }; if (document.readyState === 'complete') full(); else addEventListener('load', full, { once: true }) }
})();

// 휴대폰 머리글의 메뉴
(() => {
  const bar = document.querySelector('.top'), b = bar?.querySelector('.tw-menu'); if (!b) return;
  const set = (on) => { bar.toggleAttribute('data-menu', on); b.setAttribute('aria-expanded', on) }, open = () => bar.hasAttribute('data-menu');
  b.addEventListener('click', () => set(!open())); bar.querySelector('.tw-sheet').addEventListener('click', (e) => { if (e.target.closest('a')) set(false) });
  document.addEventListener('pointerdown', (e) => { if (open() && !bar.contains(e.target)) set(false) }); document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open()) { set(false); b.focus() } });
  addEventListener('pageshow', (e) => { if (e.persisted) set(false) });
})();
