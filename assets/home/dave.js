// 게임 소개 쪽의 영상 둘 (2026-12-24): 눈에 보일 때만 받아서 튼다. 휴대폰처럼 세로로 긴 화면은 세로 영상만 받는다.
// 머리글의 멈춤 단추는 둘을 함께 멈추고, 게임 영상은 눌러서 따로 멈춘다. 움직임을 줄인 기기나 자동 재생이 막힌 곳에서는 첫 장과 재생 막대가 보인다.
(() => {
  const films = [...document.querySelectorAll('video[data-film]')], button = document.querySelector('.motion');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), tall = matchMedia('(max-aspect-ratio: 4/5)');
  const seen = new Set(), held = new Set();
  let paused = false;
  const wake = () => {
    if (button) { button.hidden = calm.matches; button.classList.toggle('stopped', paused); button.setAttribute('aria-label', paused ? button.dataset.play : button.dataset.pause); }
    for (const v of films) {
      const main = !v.dataset.tall;
      if (calm.matches) { if (main) v.controls = true; else v.pause(); continue; }
      if (paused || document.hidden || held.has(v) || !seen.has(v)) { v.pause(); continue; }
      const src = (tall.matches && v.dataset.tall) || v.dataset.film;
      if (v.getAttribute('src') !== src) { v.classList.remove('on'); v.src = src; }
      v.muted = true;
      if (main) v.controls = false;
      v.play().then(() => v.classList.add('on'), (e) => { if (main && e.name === 'NotAllowedError') v.controls = true; });
    }
  };
  const sight = new IntersectionObserver((x) => { for (const e of x) seen[e.isIntersecting ? 'add' : 'delete'](e.target); wake(); }, { rootMargin: '120px' });
  for (const v of films) {
    sight.observe(v);
    if (!v.dataset.tall) v.addEventListener('click', () => { if (v.controls) return; if (v.paused) { held.delete(v); paused = false; } else held.add(v); wake(); });
  }
  button?.addEventListener('click', () => { paused = !paused; if (!paused) held.clear(); wake(); });
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake); tall.addEventListener('change', wake);
  wake();
})();
