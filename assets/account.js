// 하이퍼세븐 계정 — 홈페이지 로그인(login.html)·내 계정(account.html) 쪽 (2026-12-13).
// 서버는 services/report-api/functions/api/web/* (네트워크팀 저장소). 로그인 유지는 HttpOnly 쿠키라 이 스크립트는 토큰을 보지 않는다.
// 공급자가 준 이름·메일은 textContent 로만 넣는다(HTML 로 읽지 않는다).
(() => {
  const LANG = (document.documentElement.lang || 'ko').slice(0, 2);
  const PRE = location.pathname.startsWith('/ko/') ? '/ko' : LANG === 'ko' ? '' : '/' + LANG;
  const LOCALE = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP' }[LANG] || 'ko-KR';
  const T = {
    ko: {
      apple: 'Apple로 로그인', google: 'Google 계정으로 로그인', kakao: '카카오 로그인', email: '메일로 로그인', dev: '시험 계정으로 계속하기',
      pApple: 'Apple', pGoogle: 'Google', pKakao: '카카오', pEmail: '메일', pDev: '시험 계정',
      office: '하이퍼세븐 오피스', cad: '하이퍼세븐 캐드', studio: '하이퍼세븐 스튜디오', design: '하이퍼세븐 디자인', web: '홈페이지',
      off: '지금은 로그인을 받지 않습니다. 잠시 뒤에 다시 와 주세요.',
      fromApp: (w) => `이 브라우저는 ${w} 계정으로 로그인돼 있습니다. 앱과 같은 계정인지 확인해 주세요. 다르면 로그아웃한 뒤 앱에서 쓰는 방법으로 로그인하세요.`, toAcct: '이 계정의 내 계정 보기',
      err: { cancelled: '로그인을 취소했습니다.', provider: '로그인 서비스에서 문제가 생겼습니다. 잠시 뒤 다시 해 주세요.', verify: '로그인을 확인하지 못했습니다. 다시 해 주세요.', expired: '로그인 시간이 지났거나 다른 창에서 시작한 로그인입니다. 다시 해 주세요.', auth: '먼저 로그인해 주세요.', 'merge-conflict': '두 계정을 바로 합칠 수 없습니다. 이메일로 알려 주시면 함께 정리하겠습니다.', 'merge-failed': '두 계정을 합치지 못했습니다. 잠시 뒤 다시 해 주세요.', net: '서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.', changed: '다른 탭에서 계정이 바뀌었습니다. 쪽을 새로 읽었으니 다시 확인해 주세요.', reauth: '로그인 방법을 이으려면 먼저 이 계정으로 다시 로그인해 주세요.', 'reauth-other': '다른 계정의 로그인이라 아무것도 바꾸지 않았습니다. 이 계정에 이어진 방법으로 다시 로그인해 주세요.', 'last-one': '마지막 남은 로그인 방법은 끊을 수 없습니다.' },
      linked: (p) => `${p} 로그인을 이 계정에 이었습니다. 이제 어느 방법으로 로그인해도 같은 계정입니다.`,
      merged: (p) => `${p}(으)로 따로 쓰던 계정을 이 계정으로 합쳤습니다. 그 계정의 기록은 이제 여기서 보고, 그 계정으로 로그인해 있던 기기는 로그아웃했습니다.`,
      fresh: '다시 로그인했습니다. 10분 안에 로그인 방법을 이을 수 있습니다.', ra: { title: '먼저 다시 로그인해 주세요', lead: '로그인 방법을 더 이으려면, 보안을 위해 이 계정에 이어진 방법으로 한 번 더 로그인해야 합니다.', with: (p) => `${p}(으)로 다시 로그인`, close: '닫기' },
      noName: '하이퍼세븐 사용자', noMail: '메일 없음',
      devices: (n) => (n ? `로그인한 기기 ${n}대` : '이 계정으로 로그인한 기기가 아직 없습니다'),
      last: (d) => `마지막 사용 ${d}`, since: (d) => `처음 로그인 ${d}`, joined: (d) => `${d}부터 함께했습니다`,
      open: '제품 보기', download: '내려받기',
      here: '이 브라우저', signout: '로그아웃', linkBtn: '잇기', unlink: '끊기', linkedAt: (d) => `${d}에 이음`,
      unknownDevice: '이름 없는 기기', confirmUnlink: (p) => `${p} 로그인을 끊을까요? 다음부터 ${p}(으)로는 이 계정에 들어올 수 없습니다.`, unlinkSame: (m) => `이 계정의 다른 로그인 방법에도 같은 메일(${m})이 있어서, 다음에 이 방법으로 로그인하면 그 메일로 다시 이 계정에 이어질 수 있습니다.`,
      confirmAll: '모든 기기에서 로그아웃할까요? 앱에서도 다시 로그인해야 합니다.',
      st: { active: '사용 중', trialing: '체험 중', past_due: '결제 확인 중', paused: '멈춤', canceled: '해지됨', paid: '완료', refunded: '환불됨', revoked: '해지됨' }, until: (d) => `${d}까지`,
      seats: (n) => `${n}대`, serialNo: '시리얼',
      sw: { title: '앱에서 연 하이퍼세븐 계정', lead: '이 계정으로 홈페이지에 로그인합니다.', current: (w) => `지금 이 브라우저는 ${w}(으)로 로그인돼 있습니다. 계속하면 위 계정으로 바꿉니다.`, go: '이 계정으로 계속', cancel: '취소', expired: '앱에서 넘어온 시간이 지났습니다. 앱에서 다시 눌러 주세요.' },
      mg: { title: '두 계정을 합칠까요?', lead: (p) => `방금 이은 ${p} 로그인은 따로 만든 다른 하이퍼세븐 계정에 이어져 있습니다.`, what: '합치면 그 계정의 로그인 방법·사용 기록이 이 계정으로 옮겨 오고, 그 계정은 닫힙니다. 그 계정으로 로그인해 있던 기기는 로그아웃되며, 앱에서 다시 로그인하면 이 계정으로 들어옵니다. 되돌릴 수 없습니다.', other: '합칠 계정', dev: (n) => `기기 ${n}대`, go: '이 계정으로 합치기', cancel: '합치지 않기', kept: (p) => `합치지 않았습니다. ${p} 로그인도 잇지 않았습니다.` },
    },
    en: {
      apple: 'Sign in with Apple', google: 'Sign in with Google', kakao: 'Login with Kakao', email: 'Sign in with email', dev: 'Continue with a test account',
      pApple: 'Apple', pGoogle: 'Google', pKakao: 'Kakao', pEmail: 'Email', pDev: 'Test account',
      office: 'HyperSeven Office', cad: 'HyperSeven CAD', studio: 'HyperSeven Studio', design: 'HyperSeven Design', web: 'Website',
      off: 'Sign-in is not open right now. Please come back a little later.',
      fromApp: (w) => `This browser is signed in as ${w}. Check that this is the same account as in the app. If not, sign out and sign in with the method you use in the app.`, toAcct: 'Open this account',
      err: { cancelled: 'Sign-in was cancelled.', provider: 'The sign-in service had a problem. Please try again shortly.', verify: 'We could not verify the sign-in. Please try again.', expired: 'The sign-in timed out or was started in another window. Please try again.', auth: 'Please sign in first.', 'merge-conflict': 'These two accounts cannot be combined automatically. Email us and we will sort it out together.', 'merge-failed': 'The accounts could not be combined. Please try again shortly.', net: 'Could not reach the server. Check your connection and try again.', changed: 'The account changed in another tab. This page has been reloaded, so please check again.', reauth: 'To add a sign-in method, sign in to this account again first.', 'reauth-other': 'That sign-in belongs to a different account, so nothing changed. Sign in again with a method linked to this account.', 'last-one': 'You cannot remove your last sign-in method.' },
      linked: (p) => `${p} is now connected to this account. Any of your sign-in methods opens the same account.`,
      merged: (p) => `The separate account you had with ${p} is now part of this one. Its history is here now, and devices that were signed in to it have been signed out.`,
      fresh: 'Signed in again. You can add a sign-in method within the next 10 minutes.', ra: { title: 'Sign in again first', lead: 'To add another sign-in method, sign in once more with a method already linked to this account. This keeps your account safe.', with: (p) => `Sign in again with ${p}`, close: 'Close' },
      noName: 'HyperSeven user', noMail: 'No email',
      devices: (n) => (n ? `Signed in on ${n} device${n > 1 ? 's' : ''}` : 'Not signed in on any device yet'),
      last: (d) => `Last used ${d}`, since: (d) => `First signed in ${d}`, joined: (d) => `Member since ${d}`,
      open: 'Product page', download: 'Download',
      here: 'This browser', signout: 'Sign out', linkBtn: 'Connect', unlink: 'Remove', linkedAt: (d) => `Connected ${d}`,
      unknownDevice: 'Unnamed device', confirmUnlink: (p) => `Remove ${p} sign-in? You will no longer be able to open this account with ${p}.`, unlinkSame: (m) => `Another sign-in method on this account uses the same email (${m}), so signing in with this method later may connect it to this account again through that email.`,
      confirmAll: 'Sign out on every device? You will need to sign in again in each app.',
      st: { active: 'Active', trialing: 'Trial', past_due: 'Payment pending', paused: 'Paused', canceled: 'Cancelled', paid: 'Paid', refunded: 'Refunded', revoked: 'Revoked' }, until: (d) => `until ${d}`,
      seats: (n) => `${n} device${n > 1 ? 's' : ''}`, serialNo: 'Serial',
      sw: { title: 'HyperSeven account opened from the app', lead: 'You will be signed in to the website with this account.', current: (w) => `This browser is signed in as ${w}. Continue to switch to the account above.`, go: 'Continue with this account', cancel: 'Cancel', expired: 'The link from the app has expired. Please press it again in the app.' },
      mg: { title: 'Combine the two accounts?', lead: (p) => `The ${p} sign-in you just connected belongs to another HyperSeven account you created separately.`, what: 'Combining moves that account’s sign-in methods and usage history into this one and closes it. Devices signed in to that account are signed out; signing in again in the apps brings them to this account. This cannot be undone.', other: 'Account to combine', dev: (n) => `${n} device${n > 1 ? 's' : ''}`, go: 'Combine into this account', cancel: 'Don’t combine', kept: (p) => `Nothing was combined, and ${p} was not connected.` },
    },
    ja: {
      apple: 'Appleでサインイン', google: 'Googleでログイン', kakao: 'カカオログイン', email: 'メールでログイン', dev: 'テストアカウントで続ける',
      pApple: 'Apple', pGoogle: 'Google', pKakao: 'カカオ', pEmail: 'メール', pDev: 'テストアカウント',
      office: 'HyperSeven Office', cad: 'HyperSeven CAD', studio: 'HyperSeven Studio', design: 'HyperSeven Design', web: 'ウェブサイト',
      off: 'ただいまログインを受け付けていません。しばらくしてからお試しください。',
      fromApp: (w) => `このブラウザは ${w} でログインしています。アプリと同じアカウントか確かめてください。違う場合はログアウトして、アプリで使う方法でログインしてください。`, toAcct: 'このアカウントを開く',
      err: { cancelled: 'ログインをキャンセルしました。', provider: 'ログインサービスで問題が起きました。しばらくしてからお試しください。', verify: 'ログインを確認できませんでした。もう一度お試しください。', expired: 'ログインの有効時間が過ぎたか、別のウィンドウで始めたログインです。もう一度お試しください。', auth: '先にログインしてください。', 'merge-conflict': 'この二つのアカウントは自動ではまとめられません。メールでご連絡ください。', 'merge-failed': 'アカウントをまとめられませんでした。しばらくしてからお試しください。', net: 'サーバーに接続できませんでした。接続を確認してもう一度お試しください。', changed: '別のタブでアカウントが変わりました。ページを読み込み直したので、もう一度確認してください。', reauth: 'ログイン方法をつなぐには、まずこのアカウントにもう一度ログインしてください。', 'reauth-other': '別のアカウントのログインだったため、何も変えていません。このアカウントにつながった方法でもう一度ログインしてください。', 'last-one': '最後のログイン方法は外せません。' },
      linked: (p) => `${p} をこのアカウントにつなぎました。どの方法でログインしても同じアカウントです。`,
      merged: (p) => `${p} で別に使っていたアカウントをこのアカウントにまとめました。履歴はここで見られます。そのアカウントでログインしていた端末はログアウトしました。`,
      fresh: 'もう一度ログインしました。10分以内にログイン方法をつなげます。', ra: { title: 'まずもう一度ログインしてください', lead: 'ログイン方法を追加するには、安全のため、このアカウントにつながった方法でもう一度ログインしてください。', with: (p) => `${p} でもう一度ログイン`, close: '閉じる' },
      noName: 'HyperSeven ユーザー', noMail: 'メールなし',
      devices: (n) => (n ? `${n} 台でログイン中` : 'まだどの端末でもログインしていません'),
      last: (d) => `最終利用 ${d}`, since: (d) => `初回ログイン ${d}`, joined: (d) => `${d} から利用`,
      open: '製品ページ', download: 'ダウンロード',
      here: 'このブラウザ', signout: 'ログアウト', linkBtn: 'つなぐ', unlink: '外す', linkedAt: (d) => `${d} につないだ`,
      unknownDevice: '名前のない端末', confirmUnlink: (p) => `${p} のログインを外しますか？ 今後 ${p} ではこのアカウントに入れません。`, unlinkSame: (m) => `このアカウントの別のログイン方法にも同じメール(${m})があるため、次にこの方法でログインすると、そのメールで再びこのアカウントにつながることがあります。`,
      confirmAll: 'すべての端末でログアウトしますか？ アプリでももう一度ログインが必要です。',
      st: { active: '利用中', trialing: '体験中', past_due: '支払い確認中', paused: '停止中', canceled: '解約済み', paid: '完了', refunded: '返金済み', revoked: '無効' }, until: (d) => `${d} まで`,
      seats: (n) => `${n} 台`, serialNo: 'シリアル',
      sw: { title: 'アプリから開いた HyperSeven アカウント', lead: 'このアカウントでウェブサイトにログインします。', current: (w) => `このブラウザは今 ${w} でログインしています。続けると上のアカウントに切り替わります。`, go: 'このアカウントで続ける', cancel: 'キャンセル', expired: 'アプリからのリンクの有効時間が過ぎました。アプリでもう一度押してください。' },
      mg: { title: '二つのアカウントをまとめますか？', lead: (p) => `いまつないだ ${p} のログインは、別に作った HyperSeven アカウントにつながっています。`, what: 'まとめると、そのアカウントのログイン方法・利用履歴がこのアカウントに移り、そのアカウントは閉じます。そのアカウントでログインしていた端末はログアウトされ、アプリでもう一度ログインするとこのアカウントに入ります。元に戻せません。', other: 'まとめるアカウント', dev: (n) => `端末 ${n} 台`, go: 'このアカウントにまとめる', cancel: 'まとめない', kept: (p) => `まとめませんでした。${p} のログインもつないでいません。` },
    },
  }[LANG];
  const PNAME = { apple: T.pApple, google: T.pGoogle, kakao: T.pKakao, email: T.pEmail, dev: T.pDev, naver: 'NAVER' };
  // 로그인 수단 순서: 앱과 같게 — 한국어는 카카오 먼저, 메일은 끝. 그 밖은 Apple·Google·메일·카카오 (docs/ACCOUNTS.md U3)
  const ORDER = LANG === 'ko' ? ['kakao', 'apple', 'google', 'email', 'dev'] : ['apple', 'google', 'email', 'kakao', 'dev'];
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

  // ───────── 앱 로그인을 마친 쪽 (/signed-in?app=office|cad|studio|design&r=ok|no|retry) ─────────
  // 앱의 127.0.0.1 받는 곳이 code 를 받은 뒤 브라우저를 여기로 보낸다 — 주소에 code·토큰은 없다 (12-13 로그인 통일)
  if (root.dataset.acctPage === 'signed-in') {
    const APP = { office: { ko: '하이퍼세븐 오피스', en: 'HyperSeven Office', ja: 'HyperSeven Office' }, cad: { ko: '하이퍼세븐 캐드', en: 'HyperSeven CAD', ja: 'HyperSeven CAD' }, studio: { ko: '하이퍼세븐 스튜디오', en: 'HyperSeven Studio', ja: 'HyperSeven Studio' }, design: { ko: '하이퍼세븐 디자인', en: 'HyperSeven Design', ja: 'HyperSeven Design' } };
    // '성공'은 앱이 토큰을 받아 저장한 뒤에 앱이 알린다 — 이 쪽은 '브라우저 쪽을 마쳤다'만 말한다 (주소만으로 열 수 있으니, 아스트라 6차 리뷰)
    const r = ['ok', 'no', 'retry'].includes(q.get('r')) ? q.get('r') : 'neutral';
    const name = (APP[q.get('app')] || {})[LANG];
    if (r === 'ok' && !name) return; // 앱 이름을 모르면 그냥 '앱으로 돌아가세요'
    if (name && LANG === 'ko' && q.get('app') !== 'design') root.querySelectorAll('[data-app]').forEach((x) => x.nextSibling && (x.nextSibling.textContent = x.nextSibling.textContent.replace(/^으로/, '로'))); // 디자인만 받침이 있다
    root.querySelectorAll('[data-done]').forEach((d) => (d.hidden = d.dataset.done !== r));
    if (name) root.querySelectorAll('[data-app]').forEach((x) => (x.textContent = name));
    cleanUrl();
    setTimeout(() => window.close(), 1500); // 스크립트가 연 창이 아니면 브라우저가 무시한다
    return;
  }

  // ───────── 로그인 쪽 ─────────
  if (root.dataset.acctPage === 'login') {
    const next = /^\/(?:(?:ko|en|ja)\/)?[a-z0-9-]{0,40}(?:\.html)?$/.test(q.get('next') || '') ? q.get('next') : PRE + '/account';
    const from = PRE + '/login';
    const msg = $('[data-acct-msg]');
    const err = q.get('error');
    if (err) say(msg, T.err[err] || T.err.provider);
    if (err) cleanUrl();
    const btns = $('[data-signin-btns]');
    // 인스타그램·스레드·페이스북·카카오톡 같은 앱 안에서 열린 화면(2027-01-01 본부): Google 은 이런 화면의 로그인을 막는다 → 바깥 브라우저로 여는 길을 보인다.
    // 단추는 잠그지 않는다(표식이 틀릴 수 있고, 애플과 카카오는 그대로 된다). 여는 것은 늘 이 로그인 쪽이다 — /api/web/start 를 열면 확인 쿠키가 다른 브라우저에 남는다.
    const ua = navigator.userAgent;
    const inApp = /Instagram|Barcelona|FBAN|FBAV|FB_IAB|KAKAOTALK|NAVER\(inapp|DaumApps|\bLine\/|musical_ly|trill_|BytedanceWebview|Snapchat|LinkedInApp|Twitter|MicroMessenger|; wv\)/i.test(ua) || (/\b(iPhone|iPad|iPod)\b/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua));
    const out = $('[data-inapp]');
    if (inApp && out) {
      const u = new URL(location.pathname, location.origin);
      if (next !== PRE + '/account') u.searchParams.set('next', next);
      if (q.get('s')) u.searchParams.set('s', q.get('s').slice(0, 20));
      const copy = out.querySelector('[data-copy]');
      copy.dataset.copy = out.querySelector('code').textContent = u.href;
      const line = new URL(u);
      line.searchParams.set('openExternalBrowser', '1');
      const go = /KAKAOTALK/i.test(ua) ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u.href) : /\bLine\//i.test(ua) ? line.href : /Android/i.test(ua) ? `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end` : '';
      const open = out.querySelector('[data-inapp-open]');
      if (go) open.href = go;
      open.hidden = !go;
      out.hidden = false;
    }
    for (const a of btns.querySelectorAll('a[data-provider]')) a.href = startUrl(a.dataset.provider, { next, from });
    // 앱의 '계정 관리'에서 넘어왔으면: 어느 계정으로 들어가는지 보이고 묻는다 (/api/web/switch)
    const switching = q.get('switch') === '1';
    if (switching) cleanUrl();
    const ask = switching ? api('/api/web/switch') : Promise.resolve(null);
    ask.then((sw) => {
      if (sw && sw.status === 200) return showSwitch(sw.j);
      if (sw) say(msg, T.err[sw.j.error] && sw.j.error !== 'expired' ? T.err[sw.j.error] : T.sw.expired);
      return normal(!switching);
    });
    function showSwitch(j) {
      const who = (a) => [a.name, a.email].filter(Boolean).join(' · ') || T.noName;
      const goBtn = h('button', { type: 'button', class: 'signin-btn go' }, T.sw.go);
      const no = h('button', { type: 'button', class: 'signin-link' }, T.sw.cancel);
      const card = h('div', { class: 'signin-switch' }, h('b', null, T.sw.title), h('p', { class: 'signin-who' }, who(j.account)), h('p', null, T.sw.lead), j.current ? h('p', { class: 'signin-warn' }, T.sw.current(who(j.current))) : null, goBtn, no);
      btns.hidden = true;
      btns.after(card);
      root.classList.add('ready');
      goBtn.addEventListener('click', async () => {
        goBtn.disabled = no.disabled = true;
        const r = await api('/api/web/switch', { go: true, ticket: j.ticket });
        if (r.status === 200 && r.j.switched) return location.replace(r.j.next || next);
        card.remove();
        if (r.status === 409) return changed();
        btns.hidden = false;
        say(msg, r.status === 0 ? T.err.net : T.sw.expired);
        normal(false);
      });
      no.addEventListener('click', async () => {
        goBtn.disabled = no.disabled = true;
        const r = await api('/api/web/switch', { cancel: true, ticket: j.ticket });
        card.remove();
        if (r.status === 409) return changed();
        btns.hidden = false;
        normal(false);
      });
    }
    // 그새 다른 탭에서 다른 넘기기 주소를 열었으면: 바뀐 계정을 다시 보이고 묻는다
    async function changed() {
      say(msg, T.err.changed);
      const again = await api('/api/web/switch');
      if (again.status === 200) return showSwitch(again.j);
      btns.hidden = false;
      normal(false);
    }
    // 앱이 '계정 관리'를 열지 못해 대신 연 로그인 쪽(?from=app): 이 브라우저가 이미 다른 웹 계정이면 저절로 넘어가지 않고 그 계정을 보인다 (아스트라 6차 리뷰)
    const fromApp = q.get('from') === 'app';
    function normal(autoNext) {
    api('/api/web/me').then(({ status, j }) => {
      if (status === 200 && fromApp) {
        const u = (j && j.user) || {};
        say(msg, T.fromApp([u.name, u.email].filter(Boolean).join(' · ') || T.noName));
        btns.hidden = true;
        msg.after(h('a', { class: 'signin-btn go', href: next }, T.toAcct));
        return root.classList.add('ready');
      }
      if (status === 200 && autoNext) return location.replace(next);
      if (status === 200) {
        for (const a of btns.querySelectorAll('a[data-provider]')) a.hidden = !(j.providers || []).includes(a.dataset.provider);
        return root.classList.add('ready');
      }
      const list = (j.detail && j.detail.providers) || [];
      if (status === 0) return say(msg, T.err.net);
      // 서버가 켠 방법만 보인다 (시험 서버의 'dev' 는 단추를 새로 만든다)
      for (const a of btns.querySelectorAll('a[data-provider]')) a.hidden = !list.includes(a.dataset.provider);
      if (list.includes('dev') && !btns.querySelector('[data-provider="dev"]')) btns.append(h('a', { class: 'signin-btn dev', 'data-provider': 'dev', href: startUrl('dev', { next, from }) }, T.dev));
      if (!list.length) say(msg, T.off);
      root.classList.add('ready');
    });
    }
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
    if (r.status === 409 && r.j.error === 'changed') {
      // 다른 탭에서 계정이 바뀌었다: 아무것도 하지 않았고, 지금 계정으로 다시 그린다
      say(msg, T.err.changed);
      load();
      return r;
    }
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
    const one = $('[data-acct-one]'); // 하나뿐이면 하나 더 잇기를 권한다 (2027-01-01, 메일 로그인과 함께 켜진다)
    if (one) one.hidden = have.size !== 1;
    const shown = ORDER.filter((p) => have.has(p) || v.providers.includes(p));
    for (const p of have.keys()) if (!shown.includes(p)) shown.push(p);
    $('[data-acct-ids]').replaceChildren(
      ...shown.map((p) => {
        const i = have.get(p);
        const btn = i
          ? h('button', { type: 'button', class: 'acct-btn', disabled: have.size < 2 || null, onclick: (e) => unlink(p, e.currentTarget) }, T.unlink)
          : v.fresh
            ? h('a', { class: 'acct-btn', href: startUrl(p, { link: '1', next: PRE + '/account', from: PRE + '/account' }) }, T.linkBtn)
            : h('button', { type: 'button', class: 'acct-btn', onclick: () => askReauth(v) }, T.linkBtn);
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

  // 로그인 방법 잇기는 이 브라우저에서 방금(10분 안) 로그인했을 때만 — 아니면 이 계정에 이어진 방법으로 다시 로그인을 먼저 묻는다
  function askReauth(v) {
    const mine = ORDER.filter((p) => v.identities.some((i) => i.provider === p) && v.providers.includes(p));
    const close = h('button', { type: 'button', class: 'acct-btn' }, T.ra.close);
    const d = h(
      'dialog',
      { class: 'acct-dialog' },
      h('h2', null, T.ra.title),
      h('p', null, T.ra.lead),
      h('div', { class: 'acct-reauth' }, ...mine.map((p) => h('a', { class: 'acct-btn', href: startUrl(p, { reauth: '1', next: PRE + '/account', from: PRE + '/account' }) }, T.ra.with(PNAME[p] || p)))),
      h('div', { class: 'acct-dialog-btns' }, close),
    );
    document.body.append(d);
    close.addEventListener('click', () => d.close());
    d.addEventListener('close', () => d.remove());
    d.showModal();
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
    // 메일로 계정을 잇는 규칙(같은 확인된 메일 = 같은 계정) 때문에 다시 이어질 수 있으면 그것도 말한다
    const mine = view.identities.find((i) => i.provider === p);
    const same = mine && mine.email && view.identities.some((i) => i.provider !== p && i.email && i.email.toLowerCase() === mine.email.toLowerCase());
    if (!confirm(T.confirmUnlink(PNAME[p] || p) + (same ? '\n\n' + T.unlinkSame(mine.email) : ''))) return;
    const r = await post('/api/web/unlink', { provider: p, user: view.user.id }, btn);
    if (r && r.status === 200) load();
  }
  async function signout(d, btn) {
    const r = await post('/api/web/signout', { id: d.id, user: view.user.id }, btn);
    if (r && r.status === 200) d.current ? location.replace(PRE + '/') : load();
  }

  $('[data-acct-logout]').addEventListener('click', async (e) => {
    const r = await post('/api/web/logout', {}, e.currentTarget);
    if (r && r.status === 200) location.replace(PRE + '/');
  });
  $('[data-acct-all]').addEventListener('click', async (e) => {
    if (!confirm(T.confirmAll)) return;
    const r = await post('/api/web/signout', { all: true, user: view.user.id }, e.currentTarget);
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
    const r = await post('/api/web/delete', { confirm: 'delete', user: view.user.id }, go);
    dlg.close();
    if (r && r.status === 200) location.replace(PRE + '/?deleted=1');
  });

  // 방금 이은 로그인 방법이 다른 계정에 이어져 있으면: 그 계정을 보이고 합칠지 묻는다 (/api/web/merge)
  async function askMerge() {
    const { status, j } = await api('/api/web/merge');
    if (status !== 200) return;
    const p = PNAME[j.provider] || j.provider;
    const o = j.other;
    const prods = (o.products || []).filter((x) => x.devices).map((x) => `${T[x.app] || x.app} ${T.mg.dev(x.devices)}`);
    const goBtn = h('button', { type: 'button', class: 'acct-btn fill' }, T.mg.go);
    const no = h('button', { type: 'button', class: 'acct-btn' }, T.mg.cancel);
    const d = h(
      'dialog',
      { class: 'acct-dialog' },
      h('h2', null, T.mg.title),
      h('p', null, T.mg.lead(p)),
      h('div', { class: 'acct-merge-who' }, h('span', null, T.mg.other), h('b', null, o.name || o.email || T.noName), h('span', null, [o.email && o.email !== o.name ? o.email : '', o.created ? T.joined(date(o.created)) : ''].filter(Boolean).join(' · ')), prods.length ? h('span', null, prods.join(' · ')) : null),
      h('p', null, T.mg.what),
      h('div', { class: 'acct-dialog-btns' }, no, goBtn),
    );
    document.body.append(d);
    d.showModal();
    goBtn.addEventListener('click', async () => {
      goBtn.disabled = no.disabled = true;
      const r = await post('/api/web/merge', { confirm: 'merge', ticket: j.ticket });
      d.close();
      if (r && r.status === 200 && r.j.merged) say(msg, T.merged(p), true);
      load();
    });
    no.addEventListener('click', async () => {
      goBtn.disabled = no.disabled = true;
      const r = await post('/api/web/merge', { cancel: true, ticket: j.ticket });
      d.close();
      if (r && r.status === 200) say(msg, T.mg.kept(p), true);
    });
  }

  const err = q.get('error');
  const linked = q.get('linked');
  const merge = q.get('merge') === '1';
  const reauth = q.get('reauth') === 'ok';
  if (err) say(msg, T.err[err] || T.err.provider);
  else if (linked) say(msg, T.linked(PNAME[linked] || linked), true);
  else if (reauth) say(msg, T.fresh, true);
  if (err || linked || merge || reauth) cleanUrl();
  load().then(() => merge && askMerge());
})();
