// Pro 구입(/buy)과 산 뒤(/thanks) 화면의 움직임. 본문과 값은 scripts/site/pro.mjs 가 굽는다. 살 때 로그인은 묻지 않는다.
(() => {
  const box = document.querySelector('[data-pro]');
  if (!box) return;
  const D = JSON.parse(document.getElementById('pro-data').textContent);
  const $ = (s, r = box) => r.querySelector(s);
  const q = new URLSearchParams(location.search);
  const PRE = location.pathname.startsWith('/ko/') ? '/ko' : D.lang === 'ko' ? '' : `/${D.lang}`;

  // 구입 화면과 제품 쪽의 값 칸이 함께 쓴다
  const prices = () => {
    // 값은 날짜를 따라 스스로 바뀐다 (price.js priceAt 과 같은 규칙, 한국 날짜). 여는 날은 앱마다 다르다
    const T = D.table, add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
    const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
    const phase = (app) => {
      const { from, days } = T.launch[app];
      const reg = from && add(from, days);
      if (!reg || today < reg) return 'launch';
      const held = (Date.parse(T.event.from) - Date.parse(reg)) / 864e5 >= T.holdDays;
      return held && today >= T.event.from && today < add(T.event.from, T.event.days) ? 'event' : 'regular';
    };
    const money = (v) => (D.lang === 'ko' ? `${v.krw.toLocaleString('ko-KR')}원` : `$${v.usd}`);
    for (const el of box.querySelectorAll('.pr-price')) {
      const w = el.dataset.who, app = el.closest('[data-app]').dataset.app, now = phase(app);
      if (now === 'launch') continue;
      const L = T.lists[T.products[app].list], event = now === 'event';
      $('[data-now]', el).textContent = money(event ? L.sale[w] : L.regular[w]);
      $('[data-note]', el).textContent = '';
      $('[data-off]', el).hidden = !event;
      if (event) { const s = $('[data-was]', el); s.textContent = money(L.regular[w]); s.hidden = false; }
    }
    return phase;
  };
  if (box.dataset.pro === 'tour') return void prices();

  if (box.dataset.pro === 'buy') {
    const apps = [...box.querySelectorAll('.pr')];
    const show = (app) => {
      if (!apps.some((s) => s.id === app)) app = apps[0].id;
      apps.forEach((s) => (s.hidden = s.id !== app));
      box.querySelectorAll('[data-tab]').forEach((x) => (x.dataset.tab === app ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
      // 좁은 화면에서는 고른 앱 이름이 가운데로 오게 줄만 옆으로 민다(쪽은 움직이지 않는다)
      const tab = box.querySelector('[aria-current]'), row = tab?.parentElement;
      if (row) row.scrollLeft += tab.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - tab.offsetWidth) / 2;
    };
    show(location.hash.slice(1) || q.get('app'));
    addEventListener('hashchange', () => show(location.hash.slice(1)));
    box.querySelectorAll('[data-tab]').forEach((x) => x.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', `?app=${x.dataset.tab}`); show(x.dataset.tab); }));

    const phase = prices();

    const P = D.prices || {};
    // Paddle 의 파일은 쪽이 뜬 뒤에 부른다. 광고 차단이나 끊긴 연결로 못 받으면 단추를 누를 때 한 번 더 부르고, 그래도 안 되면 알린다
    let file = null, ready = false;
    const load = () => (window.Paddle ? Promise.resolve() : (file ??= new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
      s.onload = () => (window.Paddle ? ok() : no());
      s.onerror = no;
      setTimeout(no, 10000);
      document.head.append(s);
    }).catch((e) => { file = null; throw e; })));
    if (P.token) addEventListener('load', () => load().catch(() => {}));
    const paddle = () => {
      if (ready || !window.Paddle || !P.token) return ready;
      if (P.env === 'sandbox') window.Paddle.Environment.set('sandbox');
      window.Paddle.Initialize({ token: P.token, checkout: { settings: { displayMode: 'overlay', locale: D.lang, allowLogout: false } }, eventCallback: (e) => { if (e.name === 'checkout.completed' && e.data?.transaction_id) location.href = `${PRE}/thanks?_txn=${encodeURIComponent(e.data.transaction_id)}`; } });
      return (ready = true);
    };
    // 학교 메일의 꼴 — 서버(lib/pro.js isSchool)가 다시 본다. 꼴로 모르는 학교는 결제한 뒤 메일로 확인한다
    for (const f of box.querySelectorAll('[data-buy]')) {
      const school = $('[data-school]', f), input = $('input', school);
      const who = () => f.elements.who.value;
      f.addEventListener('change', () => { school.hidden = who() !== 'student'; f.querySelectorAll('.pr-price').forEach((p) => (p.hidden = p.dataset.who !== who())); });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const mail = input.value.trim(), student = who() === 'student';
        const bad = student && !/^\S+@\S+\.\S+$/.test(mail);
        school.classList.toggle('bad', bad);
        if (bad) return input.focus();
        // 보이는 값과 청구하는 값이 늘 같게: 날짜로 고른 때(sale·regular)의 가격 번호를 쓴다
        const id = P.ids?.[f.dataset.buy]?.[who()]?.[phase(f.dataset.buy) === 'regular' ? 'regular' : 'sale'];
        const btn = $('button[type=submit]', f), sorry = $('[data-fail]', f);
        sorry.hidden = btn.disabled = true;
        try {
          await load();
          if (!id || !paddle()) throw 0;
          window.Paddle.Checkout.open({ items: [{ priceId: id, quantity: 1 }], ...(student ? { customer: { email: mail } } : {}) });
        } catch {
          sorry.hidden = false;
        }
        btn.disabled = false;
      });
    }
    return;
  }

  // ───────── 산 뒤 ─────────
  const KEY = 'hs-pro-txn';
  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
  const txn = q.get('_txn') || store.get(KEY) || '';
  const say = (h, p) => { $('[data-h]').textContent = h; $('[data-p]').textContent = p || ''; };
  const L = D.text;
  let email = '', tries = 0;
  if (!/^txn_[a-z0-9]{20,40}$/.test(txn)) return say(L.none);
  store.set(KEY, txn);
  const wantLink = store.get(KEY + '-link') === '1';
  store.set(KEY + '-link', null);

  async function claim(link) {
    let r, j = {};
    try {
      r = await fetch('/api/pro/claim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ txn, ...(email ? { email } : {}), ...(link ? { link: true } : {}) }) });
      j = await r.json();
    } catch {}
    if (r?.ok) return done(j);
    if (j.error === 'email') { say(L.mail); $('[data-mail]').hidden = false; return; }
    if (j.error === 'taken') return claim(false).then(() => { $('[data-link-sub]').textContent = L.taken; });
    if (L[{ held: 'held', refunded: 'refunded', 'not-found': tries > 4 ? 'none' : '' }[j.error]]) return say(L[{ held: 'held', refunded: 'refunded', 'not-found': 'none' }[j.error]]);
    // 결제가 막 끝나 아직 처리 중이거나 몰린 때: 조금씩 늦춰 가며 다시
    if (++tries > 12) return say(L.slow);
    setTimeout(() => claim(link), Math.min(1500 * 1.35 ** tries, 12000) + Math.random() * 800);
  }
  function done(j) {
    say(L.done, L.doneSub);
    $('[data-mail]').hidden = true;
    $('[data-ok]').hidden = false;
    $('[data-serial]').textContent = j.serial;
    $('[data-until]').textContent = L.until.replace('{d}', new Intl.DateTimeFormat(D.lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(j.updates_until + 'T00:00:00Z')));
    $('[data-get]').href = `${D.h}${j.app}.html#download`;
    if (j.linked) { $('[data-link]').hidden = true; $('[data-link-sub]').textContent = L.linked; }
  }
  $('[data-mail]').addEventListener('submit', (e) => { e.preventDefault(); email = $('[data-mail] input').value.trim(); tries = 0; claim(false); });
  $('[data-copy-serial]').addEventListener('click', async (e) => { try { await navigator.clipboard.writeText($('[data-serial]').textContent); e.target.textContent = L.copied; } catch {} });
  $('[data-link]').addEventListener('click', () => { store.set(KEY + '-link', '1'); location.href = `${PRE}/login?next=${PRE}/thanks`; });
  $('[data-send]').addEventListener('click', async () => {
    const url = `${location.origin}${PRE}/thanks?_txn=${txn}`;
    try { await navigator.share({ url }); } catch (e) { if (e?.name !== 'AbortError') try { await navigator.clipboard.writeText(url); $('[data-send]').textContent = L.copied; } catch {} }
  });
  claim(wantLink);
})();
