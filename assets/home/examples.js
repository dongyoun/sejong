(() => {
  for (const pane of document.querySelectorAll('[data-pane]')) {
    const pins = pane.querySelectorAll('[data-pin]');
    const mark = number => {
      for (const item of pins) item.classList.toggle('hot', item.dataset.pin === number);
    };
    for (const pin of pins) {
      pin.addEventListener('pointerenter', () => mark(pin.dataset.pin));
      pin.addEventListener('pointerleave', () => mark(null));
      pin.addEventListener('focus', () => mark(pin.dataset.pin));
      pin.addEventListener('blur', () => mark(null));
      pin.addEventListener('click', () => {
        for (const item of pins) {
          item.setAttribute('aria-pressed', String(pin.dataset.pin === item.dataset.pin));
        }
      });
    }
  }

  // 원본 이미지를 그대로 확대한다. 다음 장은 사용자가 선택할 때만 보인다.
  const dialog = document.querySelector('dialog');
  const preview = document.querySelector('#preview');
  const caption = document.querySelector('#caption');
  const slides = document.querySelector('#slides').content;
  const aiExamples = slides.querySelectorAll('[data-ai]');
  const collections = Array.from(slides.querySelectorAll('[data-group]'), el => el.children);
  let group, index, cover;
  function show(offset) {
    index = (index + offset + group.length) % group.length;
    const { dataset: { src: source }, textContent: label } = group[index];
    let view;
    // en/·ja/의 그림 주소도 ../로 시작한다. 카드 안의 두 그림만 복제한다.
    if (source === '.front' || source === '.back') {
      view = cover.querySelector(source).cloneNode(true);
      view.removeAttribute('class');
      view.removeAttribute('loading');
    } else {
      view = new Image();
      view.src = source;
      view.alt = label;
    }
    preview.replaceChildren(view);
    caption.textContent = label;
  }
  function openExamples(button, slides, start = 0) {
    cover = button;
    group = slides;
    index = start;
    show(0);
    dialog.showModal();
  }
  document.querySelectorAll('.cover').forEach((button, i) => {
    button.addEventListener('click', () => openExamples(button, collections[i]));
  });
  document.querySelectorAll('.prompt').forEach((button, i) => {
    button.addEventListener('click', () => openExamples(button, aiExamples, i));
  });
  document.querySelector('#previous').onclick = () => show(-1);
  document.querySelector('#next').onclick = () => show(1);
  document.querySelector('#close').onclick = () => dialog.close();
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(-1);
    if (e.key === 'ArrowRight') show(1);
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
})();
