// 마스코트 세븐 — 쪽 여기저기를 날아다니는 작은 새 (2026-12-11 사용자: "메뉴 안에서도 세븐이 돌아다니게 해서 여기저기 랜덤으로
// 다니게 … 좀 생동감 있게 … 클릭하면 도망가고").
// - 앉는 곳: 머리 메뉴 줄(메뉴 글자와 같은 줄의 빈자리, 조금 작게), 제목·글줄·그림·단추·카드의 윗변. 앉은 몸은 글·링크·그림을 가리지 않는다.
// - 앉아서: 콩콩, 두리번(좌우 돌기), 옆으로 한 걸음, 가끔 짹(talk)·기쁨(happy). 마우스가 다가오면 그쪽을 보고, 오래 머물면 한 걸음 비킨다.
// - 7–16초 뒤 다른 곳으로 난다. 가끔 화면 밖으로 나갔다가 돌아온다.
// - 누르면(손가락도) 놀라서 멀리 도망간다. 잇달아 누르면 잠깐 숨었다가 다시 온다.
// - 쪽을 굴리면 앉은 자리를 따라가다가, 자리가 화면 밖·머리 막대 밑으로 가면 새 자리로 난다.
// - 동작 줄이기 설정이면 날지 않는다(첫 화면의 앉은 그림만 남음). ?noseven 이면 없음(녹화·점검). 404 쪽은 조는 그림만.
// 아무것도 저장하거나 보내지 않는다. 시험용 손잡이: window.__seven (state·go·flee).
(function () {
  'use strict';
  if (!window.requestAnimationFrame || !document.createRange || !window.CSS || !CSS.supports('scale', '-1 1')) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (/[?&]noseven\b/.test(location.search) || document.querySelector('.seven-404')) return;

  const me = document.currentScript;
  const BASE = me && me.src ? new URL('seven/', me.src).href : 'assets/seven/';
  const POSES = ['sit', 'talk', 'happy', 'fly-up', 'fly-down', 'grabbed'];
  // 그림(정사각) 안의 새 자리 — 앉은 그림의 불투명 상자 비율 (스프라이트 512px 에서 잼)
  const FOOT = 0.859, BL = 0.17, BR = 0.8, BT = 0.235;
  const HK = 0.66; // 머리 메뉴 줄에서는 이만큼 작게
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let B = 76; // 그림 한 변(px)
  let pos = { x: -200, y: -200 }, k = 1, face = 1, tilt = 0;
  let mode = 'off'; // off · sit · fly
  let perch = null; // { el, ox, oy, k, head, sl, sr } — el 의 화면 자리에서 떨어진 만큼
  let raf = 0, timers = [], watching = false, nearSince = 0, lastMove = 0, clicks = 0, lastClick = 0;

  const root = document.createElement('div');
  root.className = 'seven-fly';
  root.setAttribute('aria-hidden', 'true');
  const body = document.createElement('span');
  body.className = 'seven-body';
  const imgs = {};
  POSES.forEach((p) => {
    const im = document.createElement('img');
    im.alt = '';
    im.draggable = false;
    im.decoding = 'async';
    im.src = BASE + p + '.webp';
    imgs[p] = im;
    body.appendChild(im);
  });
  const hit = document.createElement('i');
  hit.className = 'seven-hit';
  root.appendChild(body);
  root.appendChild(hit);
  let cur = 'sit';
  imgs.sit.classList.add('on');

  function show(p) {
    if (p === cur) return;
    imgs[cur].classList.remove('on');
    imgs[p].classList.add('on');
    cur = p;
  }
  function render() {
    root.style.transform =
      'translate(' + (pos.x - B / 2).toFixed(1) + 'px,' + (pos.y - FOOT * B).toFixed(1) + 'px) rotate(' + tilt.toFixed(1) + 'deg) scale(' + k.toFixed(3) + ')';
    body.style.scale = face < 0 ? '-1 1' : '';
  }
  function later(f, ms) {
    timers.push(setTimeout(f, ms));
  }
  function clearAll() {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(raf);
    raf = 0;
  }
  // 새 몸 상자 (발 x,y · 크기 kk)
  function bbox(x, y, kk) {
    const w = B * kk;
    return { l: x + (BL - 0.5) * w, r: x + (BR - 0.5) * w, t: y - (FOOT - BT) * w, b: y - 2 };
  }
  function headRect() {
    const h = document.querySelector('header.top');
    return h ? h.getBoundingClientRect() : null;
  }

  // 화면에 보이는 글줄·그림·링크·단추 상자(가리면 안 되는 것)와 앉을 만한 윗변
  const SOLID = 'img,svg,video,canvas,iframe,input,select,textarea,button,summary,a,.btn,picture';
  const SURF = 'article,figure,blockquote,pre,table,.plate';
  function scan() {
    const vh = innerHeight;
    const obs = [], surf = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 3) return /\S/.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        if (n === root || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(n.tagName) || n.classList.contains('seven-perch')) return NodeFilter.FILTER_REJECT; // 첫 화면 그림 세븐은 깨어난 뒤 숨김
        const r = n.getBoundingClientRect();
        if (r.width > 0 && (r.bottom < -40 || r.top > vh + 40)) return NodeFilter.FILTER_REJECT;
        if (n.matches(SOLID)) {
          if (r.width > 0 && r.height > 0) {
            const box = { l: r.left, r: r.right, t: r.top, b: r.bottom, el: n };
            obs.push(box);
            // 그림·단추 윗변에도 앉는다 (세븐 그림 위는 빼고)
            if (!n.closest('.seven-mail') && n.tagName !== 'A' && n.tagName !== 'SUMMARY') surf.push(box);
          }
          return NodeFilter.FILTER_REJECT;
        }
        if (n.matches(SURF) && r.width > 0) surf.push({ l: r.left, r: r.right, t: r.top, b: r.bottom, el: n });
        return NodeFilter.FILTER_SKIP;
      },
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeType !== 3 || !n.parentElement) continue;
      range.selectNodeContents(n);
      const rs = range.getClientRects();
      for (let i = 0; i < rs.length; i++) {
        const r = rs[i];
        if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh) continue;
        const box = { l: r.left, r: r.right, t: r.top, b: r.bottom, el: n.parentElement };
        obs.push(box);
        surf.push(box);
      }
    }
    return { obs, surf };
  }
  function free(bb, obs) {
    for (let i = 0; i < obs.length; i++) {
      const o = obs[i];
      if (bb.l < o.r + 4 && bb.r > o.l - 4 && bb.t < o.b + 4 && bb.b > o.t + 1) return false;
    }
    return true;
  }
  // 앉을 자리 후보: 머리 메뉴 줄(head) + 글·그림 윗변
  function candidates() {
    const vw = innerWidth, vh = innerHeight;
    const { obs, surf } = scan();
    const out = [];
    const hr = headRect();
    const hb = hr ? Math.max(0, hr.bottom) : 0;
    if (hr && hr.bottom > 30) {
      const a = document.querySelector('header.top nav a');
      let base = hr.top + hr.height * 0.62;
      if (a) {
        range1.selectNodeContents(a);
        const tr = range1.getBoundingClientRect();
        if (tr.height) base = tr.bottom - tr.height * 0.16;
      }
      const head = document.querySelector('header.top');
      // 메뉴가 놓인 폭(.wrap) 안 — 로고와 메뉴 사이 빈자리 같은 곳
      const w = (head.querySelector('.wrap') || head).getBoundingClientRect();
      const lo = Math.max(hr.left + 30, w.left), hi = Math.min(hr.right - 30, w.right);
      for (let x = lo; x < hi; x += 14) {
        const bb = bbox(x, base, HK);
        if (bb.t < hr.top + 2) break;
        if (bb.l < 6 || bb.r > vw - 6) continue;
        if (free(bb, obs)) out.push({ x, y: base, k: HK, head: true, el: head, sl: lo, sr: hi });
      }
    }
    // 글·그림 윗변 — 섞어서 앞쪽 일부만 본다
    for (let i = surf.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const t = surf[i];
      surf[i] = surf[j];
      surf[j] = t;
    }
    let tried = 0;
    for (let i = 0; i < surf.length && tried < 160; i++) {
      const s = surf[i];
      if (s.r - s.l < 14 || s.t < hb + 40 || s.t > vh - 6) continue;
      for (let n = 0; n < 2; n++) {
        tried++;
        const x = rand(s.l + 6, s.r - 6);
        const bb = bbox(x, s.t, 1);
        if (bb.l < 4 || bb.r > vw - 4 || bb.t < hb + 4) continue;
        if (free(bb, obs)) out.push({ x, y: s.t, k: 1, head: false, el: s.el, sl: s.l, sr: s.r });
      }
    }
    return { out, obs };
  }
  const range1 = document.createRange();

  function choose(from, onlyHead) {
    let { out } = candidates();
    if (onlyHead) out = out.filter((p) => p.head);
    if (!out.length) return null;
    const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    if (from) {
      out.sort((a, b) => d(b, from) - d(a, from));
      const top = out.slice(0, Math.max(1, Math.ceil(out.length * 0.15)));
      return pin(top[(Math.random() * top.length) | 0]);
    }
    const heads = out.filter((p) => p.head && Math.abs(p.x - pos.x) > 120);
    const rest = out.filter((p) => !p.head && d(p, pos) > 140 && d(p, pos) < 1100);
    const wantHead = heads.length && Math.random() < (perch && perch.head ? 0.18 : 0.34);
    const pool = wantHead ? heads : rest.length ? rest : heads.length ? heads : out;
    return pin(pool[(Math.random() * pool.length) | 0]);
  }
  // 자리를 요소 기준으로 적어 둔다 — 쪽을 굴려도 따라가게
  function pin(p) {
    const r = p.el.getBoundingClientRect();
    return { el: p.el, ox: p.x - r.left, oy: p.y - r.top, k: p.k, head: p.head, sl: p.sl - r.left, sr: p.sr - r.left };
  }
  function at(p) {
    const r = p.el.getBoundingClientRect();
    return { x: r.left + p.ox, y: r.top + p.oy };
  }
  // 지금 자리가 아직 괜찮은지 (화면 안, 머리 막대 밑이 아님)
  function okHere() {
    if (!perch || !perch.el.isConnected) return false;
    const bb = bbox(pos.x, pos.y, k);
    const hr = headRect();
    const hb = hr ? hr.bottom : 0;
    if (bb.r < 0 || bb.l > innerWidth || pos.y > innerHeight - 2) return false;
    if (!perch.head && bb.t < hb + 2) return false;
    return true;
  }

  const easeIO = (u) => 0.5 - Math.cos(Math.PI * u) / 2;
  // 날기: 3차 곡선으로 떠올랐다 내려앉기. 목표는 매 장면 요소 자리에서 다시 읽는다(쪽을 굴려도 그 자리로).
  function flyTo(dest, opt) {
    opt = opt || {};
    clearAll();
    mode = 'fly';
    watching = false;
    root.classList.add('flying');
    root.classList.remove('sitting');
    const p0 = { x: pos.x, y: pos.y };
    const k0 = k, k1 = dest.k || 1;
    const target = () => (dest.el ? at(dest) : dest);
    let p3 = target();
    const dist = Math.hypot(p3.x - p0.x, p3.y - p0.y);
    const speed = opt.fast ? 1300 : opt.hop ? 160 : rand(560, 720);
    const dur = opt.hop ? 280 : clamp((dist / speed) * 1000, 520, 2300);
    const lift = opt.hop ? 12 : Math.min(190, 36 + dist * 0.28) * rand(0.7, 1.25);
    face = p3.x < p0.x ? -1 : 1;
    const t0 = performance.now();
    let prev = { x: p0.x, y: p0.y };
    function frame(now) {
      const u = Math.min(1, (now - t0) / dur);
      const e = easeIO(u);
      p3 = target();
      const top = Math.min(p0.y, p3.y);
      const c1 = { x: p0.x + (p3.x - p0.x) * 0.22, y: top - lift };
      const c2 = { x: p3.x - (p3.x - p0.x) * 0.22, y: top - lift * 0.75 };
      const m = 1 - e;
      pos.x = m * m * m * p0.x + 3 * m * m * e * c1.x + 3 * m * e * e * c2.x + e * e * e * p3.x;
      pos.y = m * m * m * p0.y + 3 * m * m * e * c1.y + 3 * m * e * e * c2.y + e * e * e * p3.y;
      if (!opt.hop) pos.y += Math.sin(u * Math.PI * 5) * 3 * (1 - u); // 날갯짓에 몸이 조금 오르내림
      k = k0 + (k1 - k0) * e;
      const vx = pos.x - prev.x, vy = pos.y - prev.y;
      prev = { x: pos.x, y: pos.y };
      if (!opt.hop) {
        if (Math.abs(vx) > 0.6) face = vx < 0 ? -1 : 1;
        tilt = face * clamp((Math.atan2(vy, Math.abs(vx) + 0.001) * 180) / Math.PI * 0.45, -16, 16);
        show(u > 0.86 ? 'fly-down' : ((now / 85) | 0) % 2 ? 'fly-up' : 'fly-down');
      }
      render();
      if (u < 1) raf = requestAnimationFrame(frame);
      else {
        raf = 0;
        tilt = 0;
        if (opt.exit) gone(opt.back || rand(4000, 9000));
        else land(dest);
      }
    }
    raf = requestAnimationFrame(frame);
  }
  function land(dest) {
    perch = dest;
    const p = at(dest);
    pos.x = p.x;
    pos.y = p.y;
    k = dest.k || 1;
    mode = 'sit';
    root.classList.remove('flying');
    root.classList.add('sitting');
    show('sit');
    render();
    if (body.animate)
      body.animate([{ transform: 'scale(1.1,0.88)' }, { transform: 'scale(0.97,1.04)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    if (!okHere()) {
      later(() => move(), 300);
      return;
    }
    later(fidget, rand(1400, 3000));
    later(move, perch.head ? rand(6000, 12000) : rand(7000, 16000));
  }
  function gone(back) {
    mode = 'off';
    perch = null;
    root.classList.remove('on', 'flying', 'sitting');
    later(enter, back);
  }
  function enter() {
    const dest = choose();
    if (!dest) {
      later(enter, 4000);
      return;
    }
    const p = at(dest);
    const left = Math.random() < 0.5;
    pos.x = left ? -B : innerWidth + B;
    pos.y = clamp(p.y - rand(80, 260), 10, innerHeight * 0.6);
    k = dest.k || 1;
    root.classList.add('on');
    flyTo(dest);
  }
  function exit(fast, back) {
    const away = pos.x < innerWidth / 2 ? -1 : 1;
    flyTo({ x: away < 0 ? -B * 1.3 : innerWidth + B * 1.3, y: Math.max(-B, pos.y - rand(120, 260)), k }, { exit: true, fast, back });
  }
  function move() {
    if (document.hidden) return;
    if (Math.random() < 0.08) return exit(false, rand(4000, 9000));
    const dest = choose();
    if (dest) flyTo(dest);
    else if (!okHere()) exit(false, rand(3000, 6000));
    else later(move, 5000);
  }
  // 앉은 채 꼼지락
  function fidget() {
    if (mode !== 'sit') return;
    const r = Math.random();
    if (!watching) {
      if (r < 0.3) {
        face = -face;
        render();
      } else if (r < 0.58) step(0);
      else if (r < 0.74) blink('talk', 1100);
      else if (r < 0.84) blink('happy', 900);
    }
    later(fidget, rand(1600, 4200));
  }
  function blink(p, ms) {
    show(p);
    later(() => {
      if (mode === 'sit' && !watching) show('sit');
    }, ms);
  }
  // 옆으로 한 걸음 (away: 그쪽에서 비켜서기)
  function step(away) {
    if (mode !== 'sit' || !perch) return;
    const { obs } = scan();
    const dir = away ? (away < pos.x ? 1 : -1) : Math.random() < 0.5 ? -1 : 1;
    const r = perch.el.getBoundingClientRect();
    for (const dx of [rand(16, 38), rand(10, 18)]) {
      const x = pos.x + dir * dx * k;
      if (x < r.left + perch.sl + 4 || x > r.left + perch.sr - 4) continue;
      // 지금 몸이 차지한 자리는 빼고 본다
      if (!free(bbox(x, pos.y, k), obs)) continue;
      const dest = { el: perch.el, ox: x - r.left, oy: perch.oy, k: perch.k, head: perch.head, sl: perch.sl, sr: perch.sr };
      face = dir;
      flyTo(dest, { hop: true });
      return;
    }
  }
  // 누르면 놀라서 도망
  function flee(x, y) {
    const now = performance.now();
    clicks = now - lastClick < 12000 ? clicks + 1 : 1;
    lastClick = now;
    clearAll();
    watching = false;
    mode = 'fly';
    root.classList.add('flying');
    root.classList.remove('sitting');
    face = x < pos.x ? 1 : -1;
    show('grabbed');
    render();
    if (body.animate) body.animate([{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }], { duration: 170, easing: 'ease-out' });
    later(() => {
      if (clicks >= 3) {
        clicks = 0;
        exit(true, rand(12000, 18000));
        return;
      }
      if (Math.random() < 0.25) return exit(true, rand(5000, 9000));
      const dest = choose({ x, y });
      if (dest) flyTo(dest, { fast: true });
      else exit(true, rand(5000, 9000));
    }, 170);
  }

  hit.addEventListener('pointerdown', (e) => {
    if (mode !== 'sit') return;
    e.preventDefault();
    e.stopPropagation();
    flee(e.clientX, e.clientY);
  });
  // 마우스가 다가오면 그쪽을 보고, 위에 오래 있으면 한 걸음 비킨다
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || mode !== 'sit') return;
      const now = performance.now();
      if (now - lastMove < 70) return;
      lastMove = now;
      const cx = pos.x, cy = pos.y - 0.32 * B * k;
      const d = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (d < 120) {
        const f = e.clientX < cx ? -1 : 1;
        if (f !== face) {
          face = f;
          render();
        }
        if (!watching) {
          watching = true;
          show('talk');
        }
        if (d < 40) {
          if (!nearSince) nearSince = now;
          else if (now - nearSince > 1500) {
            nearSince = 0;
            watching = false;
            step(e.clientX);
          }
        } else nearSince = 0;
      } else if (watching && d > 170) {
        watching = false;
        nearSince = 0;
        show('sit');
      }
    },
    { passive: true }
  );
  // 쪽을 굴리면 앉은 자리를 따라간다
  let scrollQ = false;
  addEventListener(
    'scroll',
    () => {
      if (scrollQ || mode !== 'sit') return;
      scrollQ = true;
      requestAnimationFrame(() => {
        scrollQ = false;
        if (mode !== 'sit' || !perch) return;
        const p = at(perch);
        pos.x = p.x;
        pos.y = p.y;
        render();
        if (!okHere()) move();
      });
    },
    { passive: true }
  );
  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      B = innerWidth < 720 ? 62 : 76;
      root.style.width = root.style.height = B + 'px';
      if (mode !== 'sit' || !perch) return;
      const p = at(perch);
      pos.x = p.x;
      pos.y = p.y;
      render();
      const { obs } = scan();
      if (!okHere() || !free(bbox(pos.x, pos.y, k), obs)) move();
    }, 250);
  });
  // 말 바꾸기 목록이 열리면 그 앞에서 비킨다
  document.addEventListener(
    'toggle',
    (e) => {
      if (mode !== 'sit' || !e.target.open) return;
      const list = e.target.querySelector('.lang-list');
      if (!list) return;
      const r = list.getBoundingClientRect(), bb = bbox(pos.x, pos.y, k);
      if (bb.l < r.right && bb.r > r.left && bb.t < r.bottom && bb.b > r.top - 4) move();
    },
    true
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const was = mode;
      clearAll();
      if (was === 'fly') gone(rand(2000, 4000)); // 날다가 숨으면 다시 들어온다
      else if (was === 'off') timers.push(setTimeout(enter, 3000));
      return;
    }
    if (mode === 'sit') {
      later(fidget, 1500);
      later(move, rand(4000, 9000));
    } else if (mode === 'off' && !timers.length) later(enter, rand(1500, 3000));
  });

  function start() {
    B = innerWidth < 720 ? 62 : 76;
    root.style.width = root.style.height = B + 'px';
    document.body.appendChild(root);
    document.documentElement.classList.add('seven-live');
    // 첫 화면: 카드 위에 앉아 있던 세븐이 그 자리에서 깨어난다
    const still = document.querySelector('.seven-perch');
    const sr = still && still.getBoundingClientRect();
    const hr = headRect();
    if (sr && sr.width && sr.top > (hr ? hr.bottom : 0) && sr.bottom < innerHeight) {
      const parent = still.parentElement.getBoundingClientRect();
      const x = sr.left + sr.width / 2, y = sr.top + FOOT * sr.height;
      perch = { el: still.parentElement, ox: x - parent.left, oy: y - parent.top, k: sr.width / B, head: false, sl: sr.left - parent.left - 10, sr: sr.right - parent.left + 10 };
      pos.x = x;
      pos.y = y;
      k = perch.k;
      face = 1;
      render();
      root.classList.add('on', 'sitting');
      mode = 'sit';
      later(fidget, rand(1200, 2400));
      later(move, rand(5000, 8000));
    } else later(enter, rand(1500, 3200));
  }
  window.__seven = {
    state: () => ({ mode, x: Math.round(pos.x), y: Math.round(pos.y), k: +k.toFixed(2), head: !!(perch && perch.head), pose: cur, face, on: perch ? perch.el.tagName + '.' + perch.el.className : '' }),
    go: (head) => {
      if (mode === 'fly') return 0;
      if (mode === 'off') return clearAll(), enter();
      const d = choose(null, head === 'head');
      return d && flyTo(d);
    },
    flee: () => mode === 'sit' && flee(pos.x + 20, pos.y - 20),
    candidates: () => candidates().out.length,
  };
  if (document.readyState === 'complete') setTimeout(start, 300);
  else addEventListener('load', () => setTimeout(start, 300));
})();
