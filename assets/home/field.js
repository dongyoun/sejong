// 새 홈 (2026-12-22): 12-08 홈의 여백에 살아 있는 붉은 빛을 켠다. 빛은 오른쪽 여백에서 피어 프로그램 판 뒤로 흐르고,
// 판은 투명해서 그 색이 비친다. 붉은 빛은 산호·장미·살구 사이를 천천히 오가고, 왼쪽으로는 옅은 라일락에서 하늘빛으로 식는다.
// 식은 빛은 판(.v-glass)이 놓인 높이를 따라 둘레에 깔린다 — 흰 바탕에 흰 판이 묻히지 않게. 진하게가 아니라 옅게.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ── 앱 판: 아이콘을 누르면 그 앱의 한 장으로 바뀐다. 넓은 화면에는 늘 한 장이 열려 있고, 좁은 화면에서는 다시 누르면 접힌다
  const panel = document.querySelector('.v-panel');
  if (panel) {
    const tabs = [...panel.querySelectorAll('.v-tab')], narrow = matchMedia('(max-width: 1000px)');
    const show = (id) => { panel.classList.remove('fresh'); for (const b of tabs) { const on = b.dataset.app === id; b.setAttribute('aria-expanded', on); document.getElementById(b.getAttribute('aria-controls')).classList.toggle('on', on); } };
    const now = () => tabs.find((b) => b.getAttribute('aria-expanded') === 'true')?.dataset.app;
    // 좁은 화면은 처음에 모두 접혀 있다(field.css 의 .fresh). 읽어 주는 상태도 그에 맞춘다
    const settle = () => { if (narrow.matches && panel.classList.contains('fresh')) show(''); else if (!narrow.matches && !now()) show(tabs[0].dataset.app); };
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('.v-tab'); if (!b) return;
      const y = b.getBoundingClientRect().top;
      show(narrow.matches && b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.app);
      if (narrow.matches) scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' });   // 위 칸이 접혀도 누른 줄은 제자리
    });
    settle(); narrow.addEventListener('change', settle);
    // 주소로 앱을 고른다: /#cad. 예전 주소 /#mobile 은 오피스의 모바일 한 줄로
    const from = () => { const k = location.hash.slice(1), id = k === 'mobile' ? 'office' : k; if (tabs.some((b) => b.dataset.app === id)) { show(id); panel.scrollIntoView({ block: 'start' }); } };
    from(); addEventListener('hashchange', from);
  }

  // ── 강의: 띠에서 누르면 그 자리에서 펼쳐져 재생된다. 누르기 전에는 유튜브를 부르지 않고, 접으면 소리도 멈춘다
  const lecs = document.querySelector('#lectures');
  if (lecs) {
    const box = lecs.querySelector('.v-lecs-play'), items = [...lecs.querySelectorAll('a[data-video]')];
    const mark = (a) => items.forEach((x) => (x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
    const fold = () => { lecs.classList.remove('on'); box.replaceChildren(); mark(null); };
    items.forEach((a) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault(); if (a.hasAttribute('aria-current')) return fold();   // 다시 누르면 접힌다
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0&playsinline=1`;
      f.title = a.querySelector('b').textContent; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
      box.replaceChildren(f); mark(a);
      if (!lecs.classList.contains('on')) { lecs.classList.add('on'); lecs.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); }
    }));
    // 넘기는 단추: 한 번에 보이는 만큼(세 편) 움직이고, 끝에 닿으면 꺼진다. 다 보이면 단추를 두지 않는다
    const row = lecs.querySelector('ul'), turn = [...lecs.querySelectorAll('[data-lec]')];
    const ends = () => { const max = row.scrollWidth - row.clientWidth; turn.forEach((b) => { b.hidden = max < 4; b.disabled = b.dataset.lec < 0 ? row.scrollLeft < 4 : row.scrollLeft > max - 4; }); };
    turn.forEach((b) => b.addEventListener('click', () => row.scrollBy({ left: b.dataset.lec * row.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' })));
    row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();
    lecs.querySelector('[data-fold]').addEventListener('click', () => { const a = items.find((x) => x.hasAttribute('aria-current')); fold(); a?.focus({ preventScroll: true }); });
  }

  // ── 빛
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  // S: 자리의 크기(1000px 단위), L: 빛 다섯까지(가로·세로·반지름·세기. 세기가 음수면 식은 빛), P: 손끝, B: 판이 놓인 높이(위·아래)와 그 둘레 빛의 세기
  const FS = `precision highp float;varying vec2 v;uniform vec2 S;uniform float T,E;uniform vec4 L[5];uniform vec3 P,B;
  float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return .62*n2(p)+.27*n2(p*2.03+7.1)+.11*n2(p*4.1+3.7);}
  void main(){vec2 p=vec2(v.x,1.-v.y)*S;float t=T*.05;
    vec2 q=mat2(.79,.61,-.61,.79)*p;
    vec2 w=vec2(fb(q*1.7+vec2(t,-t*1.3)),fb(q*1.7+vec2(5.2-t,1.3+t)))-.5;
    vec2 g=p-P.xy;float near=P.z*exp(-dot(g,g)*9.);p-=g*near*.3;
    vec2 s=mat2(.86,.50,-.50,.86)*(p+w*.34);
    float l=fb(vec2(s.x*1.3+t*2.,s.y*5.4-t*1.4)),f=0.,cool=0.;           // 비스듬히 번진 결
    for(int i=0;i<5;i++){float a=abs(L[i].w);if(a<.01)continue;
      float fi=float(i);vec2 c=L[i].xy+vec2(.05*sin(T*.17+fi*2.),.04*sin(T*.23+fi));
      vec2 d=mat2(.86,.50,-.50,.86)*(p-c+w*L[i].z*.95)/L[i].z;d.y*=1.42;
      float e=a*exp(-dot(d,d)*2.3);if(L[i].w<0.)cool=max(cool,e);else f=1.-(1.-f)*(1.-e);}
    float by=p.y+w.y*.12;cool=max(cool,B.z*smoothstep(B.x-.19,B.x-.01,by)*(1.-smoothstep(B.y+.01,B.y+.19,by))*(.8+.4*l));
    f*=.80+.40*l;f+=near*.10*smoothstep(.02,.3,f);
    float hue=n2(q*1.3+vec2(-t*1.6,t*2.))+.22*sin(T*.16);                  // 살구(조금) ↔ 산호 ↔ 장미
    vec3 core=mix(vec3(1.,.56,.27),mix(vec3(1.,.35,.21),vec3(.99,.33,.42),smoothstep(.50,.84,hue)),smoothstep(.06,.34,hue));
    vec3 body=mix(vec3(1.,.76,.62),vec3(1.,.655,.62),smoothstep(.08,.6,hue)),pale=vec3(1.,.905,.895),cold=vec3(.958,.942,1.);
    vec3 o=mix(vec3(1.),cold,smoothstep(.0,.07,f));o=mix(o,pale,smoothstep(.05,.22,f));   // 가장자리는 옅은 라일락으로 식는다
    o=mix(o,body,smoothstep(.10,.44,f));o=mix(o,core,smoothstep(.36,.92,f)*.92);
    o=mix(o,mix(vec3(.898,.904,1.),vec3(.922,.900,.998),smoothstep(.0,.62,v.x)),min(cool,1.)*(1.-smoothstep(.0,.3,f)));   // 왼쪽 하늘빛 → 라일락
    float edge=smoothstep(0.,.26,v.y*S.y)*mix(1.,smoothstep(0.,.24,p.y),E);o=mix(vec3(1.),o,edge);
    gl_FragColor=vec4(o+(h2(gl_FragCoord.xy)-.5)*.012,1.);}`;
  let time = 40, mx = 0, my = 0, on = 0, paused = false, raf = 0, last = 0, then = 0;
  const layer = (canvas) => {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; }
      gl.attachShader(pr, o);
    }
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['S', 'T', 'E', 'L', 'P', 'B'].map((n) => [n, gl.getUniformLocation(pr, n)]));
    const A = { canvas, seen: false, p: [0, 0, 0] };
    A.size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, r = Math.min(1, 820 / Math.max(w, h));
      canvas.width = Math.max(2, Math.round(w * r)); canvas.height = Math.max(2, Math.round(h * r)); gl.viewport(0, 0, canvas.width, canvas.height);
      // 자리는 "가로(폭의 비율), 세로(px. 1보다 작으면 높이의 비율), 반지름(폭의 비율), 세기" — 좁은 화면은 data-light-s
      const rows = (w < 700 && canvas.dataset.lightS ? canvas.dataset.lightS : canvas.dataset.light).split(';').map((x) => x.split(',').map(Number));
      const v = new Float32Array(20); rows.forEach(([x, y, rad, k], i) => v.set([(x * w) / 1000, (y > 1 ? y : y * h) / 1000, (rad * Math.min(w, 1700)) / 1000, k], i * 4));
      gl.uniform4fv(u.L, v); gl.uniform1f(u.E, canvas.closest('.hero') ? 0 : 1);   // 첫 화면 말고는 위쪽도 흰 바탕에서 스며 나온다
      gl.uniform2f(u.S, w / 1000, h / 1000);
      const top = canvas.getBoundingClientRect().top, box = [...canvas.parentElement.querySelectorAll('.v-glass')].map((x) => x.getBoundingClientRect());
      gl.uniform3f(u.B, ...(box.length ? [(Math.min(...box.map((r) => r.top)) - top) / 1000, (Math.max(...box.map((r) => r.bottom)) - top) / 1000, w > 1000 ? 0.5 : 0.74] : [0, 0, 0]));
    };
    A.draw = () => { gl.uniform1f(u.T, time); gl.uniform3f(u.P, A.p[0] / 1000, A.p[1] / 1000, A.p[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    canvas.addEventListener('webglcontextlost', () => { canvas.style.visibility = 'hidden'; layers.splice(layers.indexOf(A), 1); });
    return A;
  };
  const layers = [...document.querySelectorAll('.v-light')].map(layer).filter(Boolean);
  if (!layers.length) return;
  const button = document.querySelector('.motion');
  const step = (dt) => { const k = 1 - Math.exp(-dt * 2.6); for (const A of layers) if (A.seen) { const r = A.canvas.getBoundingClientRect(); A.p[0] += (mx - r.left - A.p[0]) * k; A.p[1] += (my - r.top - A.p[1]) * k; A.p[2] += (on - A.p[2]) * k * 0.7; } };
  const paint = () => { for (const A of layers) if (A.seen) A.draw(); };
  const running = () => !paused && !calm.matches && !document.hidden && layers.some((A) => A.seen);
  const tick = (t) => {
    raf = 0; if (!running()) return;
    if (t - last > 30) { const dt = Math.min(0.1, (t - (then || t)) / 1000); then = last = t; time += dt; step(dt); paint(); }
    raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    document.documentElement.toggleAttribute('data-still', paused);
    if (button) { button.hidden = calm.matches; button.classList.toggle('stopped', paused); button.setAttribute('aria-label', paused ? button.dataset.play : button.dataset.pause); }
    if (!raf && running()) { then = 0; raf = requestAnimationFrame(tick); }
  };
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; if (!on) for (const A of layers) { const r = A.canvas.getBoundingClientRect(); A.p[0] = mx - r.left; A.p[1] = my - r.top; } on = e.pointerType === 'touch' ? 0 : 1; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { on = 0; });
  const sizes = new ResizeObserver((x) => { for (const { target } of x) { const A = layers.find((q) => q.canvas === target); if (A) { A.size(); A.draw(); } } });
  const sight = new IntersectionObserver((x) => { for (const e of x) { const A = layers.find((q) => q.canvas === e.target); if (A) A.seen = e.isIntersecting; } paint(); wake(); }, { rootMargin: '80px' });
  for (const A of layers) { A.size(); A.draw(); sizes.observe(A.canvas); sight.observe(A.canvas); }
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
  button?.addEventListener('click', () => { paused = !paused; wake(); });
  wake();
})();

// 휴대폰 화면(서명 → 놓인 서명 → PDF): 눈에 들어올 때 처음부터 돌고, 누르면 지금 보이는 화면이 커진다
(() => {
  const phone = document.querySelector('.dev.phone');
  if (!phone || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => phone.classList.toggle('on', e.isIntersecting), { threshold: .4 }).observe(phone);
  phone.addEventListener('click', () => {
    const now = [...phone.querySelectorAll('img')].filter((i) => +getComputedStyle(i).opacity > .5).pop();
    if (now) phone.href = now.src;
  }, true);
})();
