// 배포 안내문(latest.json)을 읽어 판 번호·내려받기 주소·고친 것을 채운다. 안내문이 없으면 '준비 중' 으로 둔다.
// 모든 쪽이 함께 쓴다 — 없는 자리는 건너뛴다. en/·ja/ 쪽은 <script data-root="../"> 로 안내문 자리를 알려 준다.
const ROOT = (document.currentScript && document.currentScript.dataset.root) || '';
const LANG = (document.documentElement.lang || 'ko').slice(0, 2);
// 쪽 보기 세기 (2026-11-21, 개인정보 처리방침 '방문·새 판 확인 횟수'): 대표 주소 hypersevenlabs.com 에서만 — 옛 주소(pages.dev)의 쪽은 머리에서
// 새 주소로 넘기므로 거기서도 세면 한 사람이 두 번 잡힌다. 쿠키·저장소 없이 쪽 경로와
// '다른 사이트에서 들어왔는지'만 보낸다 — 서버(/api/pv)는 (들어온 나라까지) 날짜별 합계만 남긴다.
// 주소에 채널 꼬리표 ?s=… 가 붙어 있으면(홍보 링크, 2026-11-24 사용자 "달고 세라") 그 값도 함께 — 서버가 알려진 값만 남기고 나머지는 'other'.
const PV_ON = /^(www\.)?hypersevenlabs\.com$/.test(location.hostname) && !!navigator.sendBeacon;
// ?s= 가 없으면 utm_source(스레드 등이 링크에 저절로 붙이는 것, 11-24)를 u= 로 — 서버가 같은 이름(th·ig·fb…)으로 바꾼다.
let PV_S = '';
let TAG = ''; // 휴대폰에서 컴퓨터로 보내는 받기 쪽 주소에 그대로 이어 붙인다
try {
  const q = new URLSearchParams(location.search);
  const s = (q.get('s') || '').slice(0, 20);
  const u = (q.get('utm_source') || '').slice(0, 30);
  PV_S = s ? 's=' + encodeURIComponent(s) : u ? 'u=' + encodeURIComponent(u) : '';
  TAG = s ? '?s=' + encodeURIComponent(s) : u ? '?utm_source=' + encodeURIComponent(u) : '';
} catch (e) {}
// 첫 화면에서 소개 쪽으로 옮겨 가도 꼬리표가 이어지게 이 탭에서만 기억한다. 쪽 보기는 지금처럼 주소에 있을 때만 세고, 받기와 '컴퓨터로 보내기'에만 쓴다 (2027-01-02)
let PV_DL = PV_S;
try {
  if (TAG) sessionStorage.setItem('hs.site.tag', TAG);
  else if (/^\?(s|utm_source)=[\w%.-]{1,90}$/.test(sessionStorage.getItem('hs.site.tag') || '')) {
    TAG = sessionStorage.getItem('hs.site.tag');
    PV_DL = TAG.replace('?utm_source=', 'u=').replace('?', '');
  }
} catch (e) {}
try {
  if (PV_ON) {
    let fromOutside = 1;
    try {
      fromOutside = document.referrer && new URL(document.referrer).hostname === location.hostname ? 0 : 1;
    } catch (e) {}
    navigator.sendBeacon('/api/pv?p=' + encodeURIComponent(location.pathname) + '&n=' + fromOutside + (PV_S ? '&' + PV_S : ''));
  }
} catch (e) {}
// 머리 막대 계정 단추: 이 브라우저가 홈페이지에 로그인해 있으면(hs_in 쿠키, 비밀 아님) '로그인' 대신 '내 계정'으로 (2026-12-13)
try {
  if (/(?:^|;\s*)hs_in=1(?:;|$)/.test(document.cookie))
    for (const a of document.querySelectorAll('.acct-link[data-in-href]')) {
      a.setAttribute('href', a.dataset.inHref);
      const s = a.querySelector('span');
      if (s) s.textContent = a.dataset.inLabel;
    }
} catch (e) {}
const T = {
  ko: { prep: '내려받기 준비 중', win: '윈도우 10·11', notesBelow: '이 버전의 업데이트 내역은 아래에서 봅니다.', notesNone: '업데이트 내역은 아래에서 봅니다.' },
  en: { prep: 'Getting the download ready', win: 'Windows 10/11', notesBelow: 'See the full release notes below.', notesNone: 'See the release notes below.' },
  ja: { prep: '準備中', win: 'Windows 10・11', notesBelow: '更新内容は下で見られます。', notesNone: '更新内容は下で見られます。' },
}[LANG] || {};
// 이 컴퓨터의 운영체제: 'win' | 'mac' | '' (휴대폰·태블릿·리눅스 등은 '' — 두 단추를 같게 둔다)
const OS = (() => {
  const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const ua = navigator.userAgent || '';
  if (/android|iphone|ipad|ipod/i.test(ua) || (/mac/i.test(p) && navigator.maxTouchPoints > 1)) return '';
  if (/win/i.test(p) || (!p && /windows/i.test(ua))) return 'win';
  if (/mac/i.test(p) || (!p && /macintosh/i.test(ua))) return 'mac';
  return '';
})();
const ON_WIN = OS === 'win';
// 받기 단추: 순서는 그대로(왼쪽 윈도우, 오른쪽 맥), 이 컴퓨터용만 진하게 — 다른 쪽은 연하게(ghost)
const primary = (os) =>
  document.querySelectorAll('.get-btns [data-os]').forEach((el) => {
    const mine = !os || el.dataset.os === os;
    el.classList.toggle('mine', !!os && mine);
    (el.matches('.btn') ? [el] : el.querySelectorAll('.btn')).forEach((b) => b.classList.toggle('ghost', !mine));
  });
primary(OS);
// 받기 단추 누른 수 (쪽·앱·운영체제·꼬리표·나라의 날짜별 합계, 2026-12-24~) — 처리방침 #counts. 누른 자리만 보내고 받기는 그대로 간다.
if (PV_ON)
  document.addEventListener('click', (e) => {
    try {
      const a = e.target.closest && e.target.closest('a[href]');
      const h = a ? a.href : '';
      const app = /9NZLHSVCKQ55|id6849680558|\/HyperSeven-Office-\d/.test(h) ? 'office' : /9N3V14L2F5MW|id6851400660|\/HyperSeven-CAD-\d/.test(h) ? 'cad' : /\/HyperSeven-Studio-(Tool-)?\d/.test(h) ? 'studio' : /\/hyperseven-design-\d/i.test(h) ? 'design' : '';
      const via = /apps\.microsoft\.com/.test(h) ? 'win-store' : /apps\.apple\.com/.test(h) ? 'ios-store' : /\.exe$/.test(h) ? 'win-file' : /\.dmg$/.test(h) ? 'mac-file' : /\.tar\.[gx]z$/.test(h) ? 'linux-file' : '';
      if (app && via) navigator.sendBeacon('/api/pv?dl=' + app + '-' + via + '&p=' + encodeURIComponent(location.pathname) + (PV_DL ? '&' + PV_DL : ''));
    } catch (e) {}
  });
// 받기 쪽(/download)의 '컴퓨터로 보내기': 들어온 꼬리표를 지킨다 (2027-01-01)
if (TAG)
  document.querySelectorAll('.dn-send, .get-send').forEach((box) => {
    box.querySelectorAll('[data-share]').forEach((b) => (b.dataset.share += TAG));
    box.querySelectorAll('[data-copy]').forEach((b) => (b.dataset.copy += TAG));
    box.querySelectorAll('code').forEach((c) => (c.textContent += TAG));
  });
// 컴퓨터로 주소 보내기 (2026-12-28): 휴대폰에서 기기의 공유 창을 연다. 공유 창이 없는 기기와 컴퓨터에서는 '설치 안내' 그대로.
if (!OS && navigator.maxTouchPoints > 0 && navigator.share)
  document.querySelectorAll('[data-share]').forEach((b) => {
    b.hidden = false;
    if (b.previousElementSibling) b.previousElementSibling.hidden = true;
    b.addEventListener('click', () => navigator.share({ title: b.dataset.shareTitle, url: b.dataset.share }).catch(() => {}));
  });
// 소개 쪽의 '컴퓨터로 보내기' (2027-01-02): 손가락으로 쓰는 기기에서만 보이고, 컴퓨터용 단추를 누르면 받기 대신 이 칸을 먼저 알려 준다. 그대로 받는 길은 칸 안에 둔다
if (!OS && navigator.maxTouchPoints > 0) {
  const box = document.querySelector('.get-send');
  if (box) {
    box.hidden = false;
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('.hero .get-btns a[href]');
      if (!a || a.getAttribute('href')[0] === '#') return;
      e.preventDefault(); e.stopPropagation();
      const any = box.querySelector('.any'); any.href = a.href; any.hidden = false;
      box.classList.add('on'); box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, true);
  }
}
// 복사 단추: 누르면 data-copy 를 클립보드로, 잠깐 data-done 글로 바꿨다가 되돌린다
document.querySelectorAll('[data-copy]').forEach((b) =>
  b.addEventListener('click', async () => {
    const was = b.textContent;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
    } catch {
      // 클립보드를 못 쓰면 주소 글자를 골라 옛 방식으로 복사해 보고, 그것도 안 되면 골라 둔 채로 (직접 복사하게)
      const code = (b.closest('[data-inapp], .dn-send, .get-send') || b.parentElement || b).querySelector('code');
      if (code) getSelection().selectAllChildren(code);
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        /* 직접 복사 */
      }
      if (!ok) return;
    }
    b.textContent = b.dataset.done || was;
    setTimeout(() => (b.textContent = was), 1800);
  }),
);
// 명령 찾기 단축키: 맥 ⌘K, 윈도우 Ctrl+Shift+K
if (ON_WIN) document.querySelectorAll('[data-k]').forEach((el) => (el.textContent = 'Ctrl+Shift+K'));
// 언어를 직접 고르면 이 방문 동안만 기억한다 (한국어 쪽의 자동 언어 고르기가 그 뜻을 따르게 — build.mjs 의 langAuto).
// 다음 방문은 다시 운영체제(브라우저 첫째) 언어로 시작한다.
document.querySelectorAll('.lang-list a[data-l]').forEach((a) =>
  a.addEventListener('click', () => {
    try {
      sessionStorage.setItem('hs.site.lang', a.dataset.l);
    } catch {
      /* 저장소를 못 쓰면 그대로 */
    }
  }),
);

// 아이폰·안드로이드 앱의 '계정 관리'에서 넘어온 탭(#app, 서버 lib/web.js handoffNext): 이 탭에서는 사는 고리와 값 칸을 보이지 않는다 (2027-01-01)
try {
  if (location.hash === '#app') {
    sessionStorage.setItem('hs.site.app', '1');
    history.replaceState(null, '', location.pathname + location.search);
  }
  if (sessionStorage.getItem('hs.site.app') === '1') document.querySelectorAll('a[href*="buy.html"], #price').forEach((a) => (a.closest('#price, .get-note, .dn-pro, li') || a).remove());
} catch {
  /* 저장소를 못 쓰면 그대로 */
}

// 머리글의 제품 메뉴: 바깥을 누르거나 Esc 를 누르거나 초점이 나가면 닫힌다. 스크립트가 없어도 단추를 다시 누르면 닫힌다(details)
(() => {
  const menu = document.querySelector('.apps');
  if (!menu) return;
  const lang = document.querySelector('.lang');
  const shut = (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; };
  document.addEventListener('pointerdown', shut);
  document.addEventListener('focusin', shut);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });
  menu.addEventListener('toggle', () => { if (menu.open && lang) lang.open = false; });
  addEventListener('pageshow', (e) => { if (e.persisted) menu.open = false; }); // 뒤로 가기로 돌아왔을 때 열린 채 남지 않게
})();

// 위로 되돌릴 때는 맨 위에 닿을 때까지 유리를 유지해 경계에서 깜빡이지 않게 한다.
(() => {
  const top = document.querySelector('.top');
  if (!top) return;
  // 파란 첫 화면(.hero)이 막대 밑에 있는 동안은 흰 글자 그대로(float), 밝은 본문에 닿으면 옅은 유리(stuck).
  const hero = document.querySelector('.hero');
  const meta = document.querySelector('meta[name="theme-color"]');
  const on = () => {
    const y = window.scrollY;
    const past = hero ? hero.getBoundingClientRect().bottom <= top.offsetHeight : y > 12;
    top.classList.toggle('stuck', past);
    top.classList.toggle('float', !past && y > 2);
    // 휴대폰 주소 막대 색도 막대 밑 바탕과 같게
    if (meta) meta.content = document.documentElement.hasAttribute('data-field') ? '#eeeef1' : '#fbfbfd';
  };
  window.addEventListener('scroll', on, { passive: true });
  on();
})();

// 매뉴얼 목차: 좁은 화면에선 접어 두고, 읽는 자리를 표시
(() => {
  const toc = document.querySelector('.toc');
  if (!toc) return;
  const det = toc.querySelector('details');
  if (det && window.matchMedia('(max-width: 1000px)').matches) det.open = false;
  toc.addEventListener('click', (e) => {
    if (det && e.target.closest('a') && window.matchMedia('(max-width: 1000px)').matches) det.open = false;
  });
  const links = new Map([...toc.querySelectorAll('a[href^="#"]')].map((a) => [a.getAttribute('href').slice(1), a]));
  const heads = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  if (!('IntersectionObserver' in window) || !heads.length) return;
  const seen = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) en.isIntersecting ? seen.add(en.target.id) : seen.delete(en.target.id);
      const cur = heads.find((h) => seen.has(h.id));
      if (!cur) return;
      links.forEach((a) => a.classList.remove('on'));
      links.get(cur.id)?.classList.add('on');
    },
    { rootMargin: '-80px 0px -60% 0px' },
  );
  heads.forEach((h) => io.observe(h));
})();

(async () => {
  const $ = (s) => document.querySelector(s);
  const all = (s) => document.querySelectorAll(s);
  const mb = (n) => `${Math.round(n / 1048576)}MB`;
  // `낱말` 은 코드 글씨로 (고친 것 글에 쓴다)
  const fill = (el, text) => text.split(/`([^`]+)`/).forEach((part, i) => el.append(i % 2 ? Object.assign(document.createElement('code'), { textContent: part }) : part));
  try {
    const r = await fetch(ROOT + 'latest.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const m = await r.json();
    // 맥(dmg·zip)과 윈도우(exe·zip, 2.0~). data-dl="auto" 와 값 없는 data-dl-meta 는 이 컴퓨터에 맞는 쪽
    const mac = (m.mac && m.mac.arm64) || {};
    const win = (m.win && m.win.x64) || {};
    if (!mac.dmg && !win.exe) throw new Error('no-build');
    const os = ON_WIN && win.exe ? 'win' : 'mac';
    const intel = (m.mac && m.mac.x64) || {};
    const FILE = { dmg: mac.dmg, zip: mac.zip || mac.dmg, dmgx64: intel.dmg, exe: win.exe, winzip: win.zip || win.exe, auto: os === 'win' ? win.exe : mac.dmg };
    // 단추 아래 작은 줄: 판 번호 · 어디서 받는지(칩) — 두 단추가 같은 꼴
    const META = { mac: mac.dmg && `${m.version} · Apple Silicon`, win: win.exe && `${m.version} · ${T.win}`, store: `${m.version} · Microsoft Store` };
    const which = (v) => (v === 'win' || v === 'mac' || v === 'store' ? v : os);
    // 화면 묶음만 올린 판이 있으면 '고친 것'은 그 판을 보여 준다 (설치 파일을 받아도 처음 실행 때 그 판이 된다)
    const newest = m.bundle && m.bundle.notes ? m.bundle : m;
    all('[data-ver]').forEach((el) => (el.textContent = newest.version));
    all('[data-date]').forEach((el) => (el.textContent = m.date));
    all('[data-dl]').forEach((el) => {
      const f = FILE[el.dataset.dl];
      if (f) el.href = f.url;
      el.classList.toggle('disabled', !f);
    });
    // 스토어 단추는 스토어에 실제로 있는 판(build.mjs 가 data-store-ver 에 적음 — 새 판이 인증 중이면 옛 판)
    all('[data-dl-meta]').forEach((el) => (el.textContent = el.dataset.dlMeta === 'store' && el.dataset.storeVer ? `${el.dataset.storeVer} · Microsoft Store` : META[which(el.dataset.dlMeta)] || T.prep));
    all('[data-sha]').forEach((el) => {
      const f = which(el.dataset.sha) === 'win' ? win.exe : mac.dmg;
      el.textContent = f ? f.sha256 : '—';
    });
    const notes = $('[data-notes]');
    // 같은 버전의 번역은 빌드 결과를 유지한다. 안내문이 앞선 경우에만 새 원문을 채운다.
    const refresh = notes && (!notes.childElementCount || notes.dataset.version !== newest.version);
    if (refresh && !newest.notes) notes.replaceChildren(Object.assign(document.createElement('p'), { className: 'muted', textContent: T.notesBelow }));
    if (refresh && newest.notes) {
      const items = newest.notes.split('\n').map((l) => l.trim()).filter(Boolean);
      const ul = document.createElement('ul');
      for (const line of items) {
        if (!line.startsWith('- ')) continue;
        const li = document.createElement('li');
        fill(li, line.slice(2));
        ul.appendChild(li);
      }
      const head = items.find((l) => !l.startsWith('- '));
      notes.replaceChildren();
      if (head) {
        const p = document.createElement('p');
        fill(p, head);
        notes.appendChild(p);
      }
      notes.appendChild(ul);
    }
  } catch {
    all('[data-dl-meta]').forEach((el) => (el.textContent = el.dataset.dlMeta === 'store' ? 'Microsoft Store' : T.prep));
    all('[data-dl]').forEach((el) => el.classList.add('disabled'));
    const notes = $('[data-notes]');
    if (notes && !notes.childElementCount) notes.replaceChildren(Object.assign(document.createElement('p'), { className: 'muted', textContent: T.notesNone }));
  }
  try {
    const s = await (await fetch(ROOT + 'site.json', { cache: 'no-store' })).json();
    if (s.contact) {
      all('[data-contact]').forEach((el) => {
        // 글은 쪽마다 그 언어로 적혀 있다 — 주소만 맞춘다 (메일 주소면 글도 그 주소로)
        if (/@/.test(s.contact)) el.textContent = s.contact;
        if (/@/.test(s.contact)) el.href = 'mailto:' + s.contact;
        else if (/^https?:/.test(s.contact)) el.href = s.contact;
      });
    }
    // 이메일 연락처(협업·기술 지원): 주소는 site.json 에만 — 바닥글 글은 주소 그대로 보여 준다 (베껴 쓰기 쉽게)
    if (/^[^@\s]+@[^@\s]+$/.test(s.email || '')) {
      all('[data-email]').forEach((el) => {
        // data-subject 가 있으면 메일 제목을 채워 연다('함께 일하기' 갈래별)
        el.href = 'mailto:' + s.email + (el.dataset.subject ? '?subject=' + encodeURIComponent(el.dataset.subject) : '');
        if (el.closest('footer') || el.hasAttribute('data-email-text')) el.textContent = s.email;
      });
    }
  } catch {
    /* 문의처가 없으면 그대로 */
  }
})();

// 번호 그림(첫 화면 '그대로 + AI'·오피스·캐드 쪽): 번호와 풀이를 서로 짚기(올리거나 누르면 짝이 진해진다)
document.querySelectorAll('.anno-pane').forEach((pane) => {
  const mark = (n) => pane.querySelectorAll('[data-pin]').forEach((el) => el.classList.toggle('hot', el.dataset.pin === n));
  pane.querySelectorAll('[data-pin]').forEach((el) => {
    el.addEventListener('mouseenter', () => mark(el.dataset.pin));
    el.addEventListener('mouseleave', () => mark(''));
    el.addEventListener('click', () => mark(el.dataset.pin));
  });
});
// 첫 화면: 오피스·캐드 바꿔 보기
document.querySelectorAll('.bridge').forEach((box) => {
  const tabs = [...box.querySelectorAll('[data-tab]')];
  const panes = [...box.querySelectorAll('[data-pane]')];
  tabs.forEach((t) =>
    t.addEventListener('click', () => {
      tabs.forEach((x) => {
        x.classList.toggle('on', x === t);
        x.setAttribute('aria-selected', String(x === t));
      });
      panes.forEach((p) => (p.hidden = p.dataset.pane !== t.dataset.tab));
    }),
  );
});

// 레퍼런스 갤러리 (2026-11-22): 그림을 누르면 크게 — <dialog> 하나를 같이 쓴다. 스크립트가 없거나 새 탭으로 열면 원본 그림이 열린다
(() => {
  const links = document.querySelectorAll('a[data-zoom]');
  if (!links.length || typeof HTMLDialogElement !== 'function') return;
  const d = document.createElement('dialog');
  d.className = 'ref-lightbox';
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'ref-x';
  x.textContent = '×';
  const img = document.createElement('img');
  const cap = document.createElement('p');
  d.append(x, img, cap);
  document.body.append(d);
  x.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  });
  d.addEventListener('close', () => img.removeAttribute('src'));
  links.forEach((a) =>
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      const small = a.querySelector('img');
      img.src = a.href;
      img.alt = small ? small.alt : '';
      // 그림 표(실제 화면·앱 렌더·AI 렌더)도 크게 볼 때 함께 — 어떤 그림인지 늘 밝힌다
      const fc = a.closest('figure')?.querySelector('figcaption');
      cap.textContent = a.dataset.cap || (fc ? fc.textContent.trim() : img.alt); // 설명 줄 앞의 표(.ref-tag)도 함께
      x.setAttribute('aria-label', a.dataset.zoom || 'Close');
      d.showModal();
    }),
  );
})();

// 12-18 제품 바꾸기 막대(.prod-switch): 기능 보기는 지금 보이는 제품을 표시하고, 업데이트 내역은 고른 제품만 보인다(#office·#cad 주소와 함께)
(() => {
  const bar = document.querySelector('.prod-switch');
  if (!bar) return;
  if (bar.hasAttribute('data-filter')) {
    const btns = [...bar.querySelectorAll('button[data-show]')];
    const parts = [...document.querySelectorAll('[data-prod]')];
    const show = (k, push) => {
      if (!btns.some((b) => b.dataset.show === k)) k = 'all';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === k)));
      parts.forEach((p) => (p.hidden = k !== 'all' && p.dataset.prod !== k));
      if (push) history.replaceState(null, '', k === 'all' ? location.pathname + location.search : '#' + k);
    };
    // 고른 제품의 첫 칸을 막대 바로 밑으로 (12-18 사용자: 첫 화면의 'CAD 1.7.1'을 누르면 오피스 목록을 지나 맨 밑으로 내려가 어색했다)
    const land = (smooth) => {
      const first = parts.find((p) => !p.hidden);
      if (first) first.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
    };
    const known = (k) => btns.some((b) => b.dataset.show === k);
    btns.forEach((b) =>
      b.addEventListener('click', () => {
        show(b.dataset.show, true);
        const first = parts.find((p) => !p.hidden);
        if (first && first.getBoundingClientRect().top < bar.getBoundingClientRect().bottom) land(true);
      }),
    );
    // 첫 화면의 '오피스 3.5.17'·'CAD 1.7.1' 같은 #office·#cad 링크: 주소로 뛰기 전에 그 제품만 보이게 하고 그 칸으로
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.closest('.prod-switch') || !known(a.hash.slice(1))) return;
      e.preventDefault();
      show(a.hash.slice(1), true);
      land(true);
    });
    bar.addEventListener('keydown', (e) => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault();
      btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length].focus();
    });
    const fromHash = () => {
      const k = location.hash.slice(1);
      show(k, false);
      if (known(k)) land(false);
    };
    addEventListener('hashchange', fromHash);
    fromHash();
    return;
  }
  const links = [...bar.querySelectorAll('a[href^="#"]')];
  const secs = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  if (!secs.length) return;
  // 지금 보는 제품: 막대 바로 아래 줄을 지난 마지막 제품 구역 (캐드는 여러 구역이 이어지므로 시작점만 본다)
  let tick = 0;
  const mark = () => {
    tick = 0;
    const line = bar.getBoundingClientRect().bottom + 80;
    let on = null;
    secs.forEach((s) => { if (s.getBoundingClientRect().top <= line) on = s; });
    links.forEach((a) => (on && a.hash === '#' + on.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(mark); }, { passive: true });
  mark();
})();

// 접어 둔 연결 방법: 주소가 그 칸을 가리키면 펼쳐 둔다 (/design#connect, /design#windows, /office#ai-npx …)
(() => {
  const open = () => {
    const at = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const fold = at && (at.closest('.cn-fold') ?? at.closest('section')?.querySelector('.cn-fold'));
    if (fold && !fold.open) { fold.open = true; at.scrollIntoView(); }
  };
  open();
  addEventListener('hashchange', open);
})();
