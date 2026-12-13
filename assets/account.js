// 하이퍼세븐 계정 — 홈페이지 로그인(login.html)·내 계정(account.html) 쪽 (2026-12-13).
// 서버는 services/report-api/functions/api/web/* (네트워크팀 저장소). 로그인 유지는 HttpOnly 쿠키라 이 스크립트는 토큰을 보지 않는다.
// 공급자가 준 이름·메일은 textContent 로만 넣는다(HTML 로 읽지 않는다).
(() => {
  const LANG = (document.documentElement.lang || 'ko').slice(0, 2);
  const PRE = LANG === 'ko' ? '' : '/' + LANG;
  const LOCALE = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP' }[LANG] || 'ko-KR';
  const T = {
    ko: {
      apple: 'Apple로 로그인', google: 'Google 계정으로 로그인', kakao: '카카오 로그인', dev: '시험 계정으로 계속하기',
      pApple: 'Apple', pGoogle: 'Google', pKakao: '카카오', pDev: '시험 계정',
      office: '하이퍼세븐 오피스', cad: '하이퍼세븐 캐드', web: '홈페이지',
      off: '지금은 로그인을 받지 않습니다. 잠시 뒤에 다시 와 주세요.',
      err: { cancelled: '로그인을 취소했습니다.', provider: '로그인 서비스에서 문제가 생겼습니다. 잠시 뒤 다시 해 주세요.', verify: '로그인을 확인하지 못했습니다. 다시 해 주세요.', expired: '로그인 시간이 지났거나 다른 창에서 시작한 로그인입니다. 다시 해 주세요.', auth: '먼저 로그인해 주세요.', 'merge-conflict': '두 계정을 바로 합칠 수 없습니다. 이메일로 알려 주시면 함께 정리하겠습니다.', net: '서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.', 'last-one': '마지막 남은 로그인 방법은 끊을 수 없습니다.' },
      linked: (p) => `${p} 로그인을 이 계정에 이었습니다. 이제 어느 방법으로 로그인해도 같은 계정입니다.`,
      merged: (p) => `${p}(으)로 따로 쓰던 계정을 이 계정으로 합쳤습니다. 그 계정의 기기와 기록도 이제 여기서 봅니다.`,
      noName: '하이퍼세븐 사용자', noMail: '메일 없음',
      devices: (n) => (n ? `로그인한 기기 ${n}대` : '이 계정으로 로그인한 기기가 아직 없습니다'),
      last: (d) => `마지막 사용 ${d}`, since: (d) => `처음 로그인 ${d}`, joined: (d) => `${d}부터 함께했습니다`,
      open: '제품 보기', download: '내려받기',
      here: '이 브라우저', signout: '로그아웃', linkBtn: '잇기', unlink: '끊기', linkedAt: (d) => `${d}에 이음`,
      unknownDevice: '이름 없는 기기', confirmUnlink: (p) => `${p} 로그인을 끊을까요? 다음부터 ${p}(으)로는 이 계정에 들어올 수 없습니다.`,
      confirmAll: '모든 기기에서 로그아웃할까요? 오피스·캐드에서도 다시 로그인해야 합니다.',
      st: { active: '사용 중', trialing: '체험 중', past_due: '결제 확인 중', paused: '멈춤', canceled: '해지됨', paid: '완료', refunded: '환불됨', revoked: '해지됨' }, until: (d) => `${d}까지`,
      seats: (n) => `${n}대`, serialNo: '시리얼',
    },
    en: {
      apple: 'Sign in with Apple', google: 'Sign in with Google', kakao: 'Login with Kakao', dev: 'Continue with a test account',
      pApple: 'Apple', pGoogle: 'Google', pKakao: 'Kakao', pDev: 'Test account',
      office: 'HyperSeven Office', cad: 'HyperSeven CAD', web: 'Website',
      off: 'Sign-in is not open right now. Please come back a little later.',
      err: { cancelled: 'Sign-in was cancelled.', provider: 'The sign-in service had a problem. Please try again shortly.', verify: 'We could not verify the sign-in. Please try again.', expired: 'The sign-in timed out or was started in another window. Please try again.', auth: 'Please sign in first.', 'merge-conflict': 'These two accounts cannot be combined automatically. Email us and we will sort it out together.', net: 'Could not reach the server. Check your connection and try again.', 'last-one': 'You cannot remove your last sign-in method.' },
      linked: (p) => `${p} is now connected to this account. Any of your sign-in methods opens the same account.`,
      merged: (p) => `The separate account you had with ${p} is now part of this one, with its devices and history.`,
      noName: 'HyperSeven user', noMail: 'No email',
      devices: (n) => (n ? `Signed in on ${n} device${n > 1 ? 's' : ''}` : 'Not signed in on any device yet'),
      last: (d) => `Last used ${d}`, since: (d) => `First signed in ${d}`, joined: (d) => `Member since ${d}`,
      open: 'Product page', download: 'Download',
      here: 'This browser', signout: 'Sign out', linkBtn: 'Connect', unlink: 'Remove', linkedAt: (d) => `Connected ${d}`,
      unknownDevice: 'Unnamed device', confirmUnlink: (p) => `Remove ${p} sign-in? You will no longer be able to open this account with ${p}.`,
      confirmAll: 'Sign out on every device? You will need to sign in again in Office and CAD.',
      st: { active: 'Active', trialing: 'Trial', past_due: 'Payment pending', paused: 'Paused', canceled: 'Cancelled', paid: 'Paid', refunded: 'Refunded', revoked: 'Revoked' }, until: (d) => `until ${d}`,
      seats: (n) => `${n} device${n > 1 ? 's' : ''}`, serialNo: 'Serial',
    },
    ja: {
      apple: 'Appleでサインイン', google: 'Googleでログイン', kakao: 'カカオログイン', dev: 'テストアカウントで続ける',
      pApple: 'Apple', pGoogle: 'Google', pKakao: 'カカオ', pDev: 'テストアカウント',
      office: 'HyperSeven Office', cad: 'HyperSeven CAD', web: 'ウェブサイト',
      off: 'ただいまログインを受け付けていません。しばらくしてからお試しください。',
      err: { cancelled: 'ログインをキャンセルしました。', provider: 'ログインサービスで問題が起きました。しばらくしてからお試しください。', verify: 'ログインを確認できませんでした。もう一度お試しください。', expired: 'ログインの有効時間が過ぎたか、別のウィンドウで始めたログインです。もう一度お試しください。', auth: '先にログインしてください。', 'merge-conflict': 'この二つのアカウントは自動ではまとめられません。メールでご連絡ください。', net: 'サーバーに接続できませんでした。接続を確認してもう一度お試しください。', 'last-one': '最後のログイン方法は外せません。' },
      linked: (p) => `${p} をこのアカウントにつなぎました。どの方法でログインしても同じアカウントです。`,
      merged: (p) => `${p} で別に使っていたアカウントをこのアカウントにまとめました。端末と履歴もここで見られます。`,
      noName: 'HyperSeven ユーザー', noMail: 'メールなし',
      devices: (n) => (n ? `${n} 台でログイン中` : 'まだどの端末でもログインしていません'),
      last: (d) => `最終利用 ${d}`, since: (d) => `初回ログイン ${d}`, joined: (d) => `${d} から利用`,
      open: '製品ページ', download: 'ダウンロード',
      here: 'このブラウザ', signout: 'ログアウト', linkBtn: 'つなぐ', unlink: '外す', linkedAt: (d) => `${d} につないだ`,
      unknownDevice: '名前のない端末', confirmUnlink: (p) => `${p} のログインを外しますか？ 今後 ${p} ではこのアカウントに入れません。`,
      confirmAll: 'すべての端末でログアウトしますか？ Office と CAD でももう一度ログインが必要です。',
      st: { active: '利用中', trialing: '体験中', past_due: '支払い確認中', paused: '停止中', canceled: '解約済み', paid: '完了', refunded: '返金済み', revoked: '無効' }, until: (d) => `${d} まで`,
      seats: (n) => `${n} 台`, serialNo: 'シリアル',
    },
  }[LANG];
  const PNAME = { apple: T.pApple, google: T.pGoogle, kakao: T.pKakao, dev: T.pDev, naver: 'NAVER' };
  const ORDER = ['apple', 'google', 'kakao', 'dev'];
  const date = (s) => (s ? new Intl.DateTimeFormat(LOCALE, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(s * 1000)) : '');
  const $ = (sel) => document.querySelector(sel);
  /** 작은 DOM 만들기: 글은 모두 textContent */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }
  async function api(path, body) {
    try {
      const r = await fetch(path, body === undefined ? { credentials: 'same-origin', headers: { accept: 'application/json' } } : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      return { status: r.status, j: await r.json().catch(() => ({})) };
    } catch {
      return { status: 0, j: { error: 'net' } };
    }
  }
  const startUrl = (provider, extra) => '/api/web/start?' + new URLSearchParams({ provider, ...extra });
  const q = new URLSearchParams(location.search);
  const say = (box, text, ok) => {
    if (!box) return;
    box.textContent = text;
    box.hidden = !text;
    box.classList.toggle('ok', !!ok);
  };
  const cleanUrl = () => history.replaceState(null, '', location.pathname);
  const root = document.querySelector('[data-acct-page]');
  if (!root) return;

  // ───────── 로그인 쪽 ─────────
  if (root.dataset.acctPage === 'login') {
    const next = /^\/(?:(?:en|ja)\/)?[a-z0-9-]{0,40}(?:\.html)?$/.test(q.get('next') || '') ? q.get('next') : PRE + '/account';
    const from = PRE + '/login';
    const msg = $('[data-acct-msg]');
    const err = q.get('error');
    if (err) say(msg, T.err[err] || T.err.provider);
    if (err) cleanUrl();
    const btns = $('[data-signin-btns]');
    for (const a of btns.querySelectorAll('a[data-provider]')) a.href = startUrl(a.dataset.provider, { next, from });
    api('/api/web/me').then(({ status, j }) => {
      if (status === 200) return location.replace(next);
      const list = (j.detail && j.detail.providers) || [];
      if (status === 0) return say(msg, T.err.net);
      // 서버가 켠 방법만 보인다 (시험 서버의 'dev' 는 단추를 새로 만든다)
      for (const a of btns.querySelectorAll('a[data-provider]')) a.hidden = !list.includes(a.dataset.provider);
      if (list.includes('dev') && !btns.querySelector('[data-provider="dev"]')) btns.append(h('a', { class: 'signin-btn dev', 'data-provider': 'dev', href: startUrl('dev', { next, from }) }, T.dev));
      if (!list.length) say(msg, T.off);
      root.classList.add('ready');
    });
    return;
  }

  // ───────── 내 계정 쪽 ─────────
  const msg = $('[data-acct-msg]');
  let view = null;
  const busy = (btn, on) => {
    if (btn) btn.disabled = on;
  };
  async function post(path, body, btn) {
    busy(btn, true);
    const r = await api(path, body);
    busy(btn, false);
    if (r.status === 401) return location.replace(`login.html?next=${encodeURIComponent(PRE + '/account')}`);
    if (r.status !== 200) say(msg, T.err[r.j.error] || T.err.provider);
    return r;
  }

  function renderHead(u) {
    const name = u.name || u.email || T.noName;
    $('[data-acct-avatar]').textContent = [...name.trim()][0] || 'H';
    $('[data-acct-name]').textContent = name;
    $('[data-acct-mail]').textContent = [u.email && u.email !== name ? u.email : '', u.created ? T.joined(date(u.created)) : ''].filter(Boolean).join(' · ');
  }

  function renderProducts(v) {
    const box = $('[data-acct-products]');
    box.replaceChildren(
      ...v.products.map((p) =>
        h(
          'article',
          { class: 'acct-prod ' + p.app },
          h('img', { src: `${PRE ? '..' : '.'}/assets/brand/icon-${p.app}.svg`, alt: '', width: 48, height: 48 }),
          h(
            'div',
            { class: 'acct-prod-body' },
            h('h3', null, T[p.app] || p.app),
            h('p', null, [T.devices(p.devices), p.last_seen ? T.last(date(p.last_seen)) : ''].filter(Boolean).join(' · ')),
            h('div', { class: 'acct-prod-links' }, h('a', { href: `${p.app}.html` }, T.open), h('a', { href: `${p.app}.html#download` }, T.download)),
          ),
        ),
      ),
    );
    renderOwned(v);
  }

  // 계정에 묶인 구입 내역·시리얼·구독 — 있을 때만 그 칸을 보인다
  const icon = (app) => h('span', { class: 'acct-ico' }, h('img', { src: `${PRE ? '..' : '.'}/assets/brand/icon-${app}.svg`, alt: '', width: 28, height: 28, onerror: (e) => e.currentTarget.remove() }));
  const money = (n, cur) => {
    if (n == null || !cur) return '';
    const zero = ['KRW', 'JPY'].includes(cur);
    try {
      return new Intl.NumberFormat(LOCALE, { style: 'currency', currency: cur }).format(zero ? n : n / 100);
    } catch {
      return `${n} ${cur}`;
    }
  };
  function fill(sel, items, row) {
    const list = $(sel);
    list.replaceChildren(...items.map(row));
    list.closest('[data-acct-own-part]').hidden = !items.length;
    return items.length;
  }
  function renderOwned(v) {
    const n =
      fill('[data-acct-orders]', v.orders || [], (o) => h('li', null, icon(o.app), h('div', { class: 'acct-main' }, h('b', null, `${T[o.app] || o.app} · ${o.item}`), h('span', null, [date(o.at), money(o.amount, o.currency), T.st[o.status] || o.status, o.id].filter(Boolean).join(' · '))))) +
      fill('[data-acct-serials]', v.serials || [], (s) => h('li', null, icon(s.app), h('div', { class: 'acct-main' }, h('b', null, `${T[s.app] || s.app} · ${s.plan}`), h('span', null, [`${T.serialNo} ····-${s.tail}`, T.seats(s.seats), s.expires ? T.until(s.expires) : '', s.revoked ? T.st.revoked : ''].filter(Boolean).join(' · '))))) +
      fill('[data-acct-subs]', v.subscriptions || [], (s) => h('li', null, icon(s.app), h('div', { class: 'acct-main' }, h('b', null, `${T[s.app] || s.app} · ${s.plan}`), h('span', null, [T.st[s.status] || s.status, s.period_end ? T.until(date(s.period_end)) : ''].filter(Boolean).join(' · ')))));
    $('[data-acct-own-sec]').hidden = !n;
  }

  function renderIdentities(v) {
    const have = new Map(v.identities.map((i) => [i.provider, i]));
    const shown = ORDER.filter((p) => have.has(p) || v.providers.includes(p));
    for (const p of have.keys()) if (!shown.includes(p)) shown.push(p);
    $('[data-acct-ids]').replaceChildren(
      ...shown.map((p) => {
        const i = have.get(p);
        const btn = i
          ? h('button', { type: 'button', class: 'acct-btn', disabled: have.size < 2 || null, onclick: (e) => unlink(p, e.currentTarget) }, T.unlink)
          : h('a', { class: 'acct-btn', href: startUrl(p, { link: '1', next: PRE + '/account', from: PRE + '/account' }) }, T.linkBtn);
        return h('li', { class: i ? 'on' : 'off' }, h('span', { class: 'acct-ico prov ' + p }, (PNAME[p] || p).slice(0, 1)), h('div', { class: 'acct-main' }, h('b', null, PNAME[p] || p), h('span', null, i ? [i.email || '', T.linkedAt(date(i.created))].filter(Boolean).join(' · ') : '—')), btn);
      }),
    );
  }

  function renderDevices(v) {
    $('[data-acct-devices]').replaceChildren(
      ...v.devices.map((d) => {
        const icon = d.app === 'web' ? h('span', { class: 'acct-ico web', 'aria-hidden': 'true' }, '⌘') : h('span', { class: 'acct-ico' }, h('img', { src: `${PRE ? '..' : '.'}/assets/brand/icon-${d.app}.svg`, alt: '', width: 28, height: 28 }));
        return h(
          'li',
          null,
          icon,
          h('div', { class: 'acct-main' }, h('b', null, `${T[d.app] || d.app} · ${d.device || T.unknownDevice}`, d.current ? h('em', { class: 'acct-tag' }, T.here) : null), h('span', null, [T.last(date(d.last_seen)), T.since(date(d.created))].join(' · '))),
          h('button', { type: 'button', class: 'acct-btn', onclick: (e) => signout(d, e.currentTarget) }, T.signout),
        );
      }),
    );
  }

  async function load() {
    const { status, j } = await api('/api/web/me');
    if (status === 401) return location.replace(`login.html?next=${encodeURIComponent(PRE + '/account')}`);
    if (status !== 200) return say(msg, T.err.net);
    view = j;
    renderHead(j.user);
    renderProducts(j);
    renderIdentities(j);
    renderDevices(j);
    root.classList.add('ready');
  }
  async function unlink(p, btn) {
    if (!confirm(T.confirmUnlink(PNAME[p] || p))) return;
    const r = await post('/api/web/unlink', { provider: p }, btn);
    if (r && r.status === 200) load();
  }
  async function signout(d, btn) {
    const r = await post('/api/web/signout', { id: d.id }, btn);
    if (r && r.status === 200) d.current ? location.replace(PRE + '/') : load();
  }

  $('[data-acct-logout]').addEventListener('click', async (e) => {
    const r = await post('/api/web/logout', {}, e.currentTarget);
    if (r && r.status === 200) location.replace(PRE + '/');
  });
  $('[data-acct-all]').addEventListener('click', async (e) => {
    if (!confirm(T.confirmAll)) return;
    const r = await post('/api/web/signout', { all: true }, e.currentTarget);
    if (r && r.status === 200) location.replace(PRE + '/');
  });
  // 계정 지우기: 확인 칸을 고른 뒤에만
  const dlg = $('[data-acct-del-dialog]');
  const sure = $('[data-acct-del-sure]');
  const go = $('[data-acct-del-go]');
  $('[data-acct-del]').addEventListener('click', () => {
    sure.checked = false;
    go.disabled = true;
    dlg.showModal();
  });
  sure.addEventListener('change', () => (go.disabled = !sure.checked));
  $('[data-acct-del-cancel]').addEventListener('click', () => dlg.close());
  go.addEventListener('click', async () => {
    const r = await post('/api/web/delete', { confirm: 'delete' }, go);
    dlg.close();
    if (r && r.status === 200) location.replace(PRE + '/?deleted=1');
  });

  const err = q.get('error');
  const linked = q.get('linked');
  if (err) say(msg, T.err[err] || T.err.provider);
  else if (linked) say(msg, (q.get('merged') === '1' ? T.merged : T.linked)(PNAME[linked] || linked), true);
  if (err || linked) cleanUrl();
  load();
})();
