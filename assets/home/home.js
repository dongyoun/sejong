;(() => {
  const root = document.documentElement
  const canvas = document.querySelector('#light')
  const apps = [...document.querySelectorAll('.app')]
  const hero = document.querySelector('.hero')
  const apex = hero.querySelector('.apex')
  const copy = hero.querySelector('.headline, .pitch')
  const header = document.querySelector('.top')
  const source = apex.querySelector('.source')
  const plates = [...apps,apex]
  const objects = apps.map(a => a.querySelector('.object'))
  const motion = document.querySelector('.motion')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const state = {
    time: 0, copyBounds: new Float32Array(3), radii: new Float32Array(4), source: new Float32Array(3),
    surge: 0, drops: new Float32Array(3*6*3), bounds: new Float32Array(12),
    plates: new Float32Array(16), objects: new Float32Array(12),
    tint: new Float32Array(3), pointer: new Float32Array([0,0,0,3])
  }
  let engine, frame, previous, nextDraw = 0, inside = true, paused = false, dirty = true
  let target = -1, speed = 0, lastRipple = 0, contact = false
  let x = 0, y = 0, started = false, merging = false, elapsed = 0
  const pulls = [1,1,1]
  const icons = apps.map(app => [...app.querySelectorAll('.art')].map(art => ({
    art, label: art.nextElementSibling
  })))
  const running = () => !paused && !reduce.matches
  const visible = () => inside && !document.hidden

  // Canvas coordinates stay fixed to the hero as the document scrolls.
  function measure() {
    dirty = false
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (engine && (w !== state.w || h !== state.h || devicePixelRatio !== state.dpr)) {
      state.w = w
      state.h = h
      state.dpr = devicePixelRatio
      engine.resize(w,h)
    }
    const origin = canvas.getBoundingClientRect()
    const caption = copy.lastElementChild.getBoundingClientRect()
    state.copyBounds.set([caption.right-origin.x,caption.bottom-origin.y,header.offsetHeight+12])
    const light = source.getBoundingClientRect()
    state.source.set([light.x-origin.x+light.width/2,light.y-origin.y+light.height/2,light.width])
    plates.forEach((el,i) => {
      // Slot 3 is always the Hyper AI source, even with a single product.
      if (el === apex) i = 3
      const r = el.getBoundingClientRect()
      state.radii[i] = parseFloat(getComputedStyle(el).borderTopLeftRadius)
      state.plates.set([r.x-origin.x+r.width/2,r.y-origin.y+r.height/2,r.width,r.height],i*4)
    })
    objects.forEach((el,i) => {
      const r = el.getBoundingClientRect()
      const size = Math.min(r.width,r.height)
      const cx = r.x+r.width/2, cy = r.y+r.height/2
      state.objects.set([cx-origin.x,cy-origin.y,size,(el.closest('.app').classList.contains('design') ? 2 : Number(el.closest('.app').classList.contains('cad') || i === 1))],i*4)
      // The caption stays in place, even while the artwork travels.
      for (const icon of icons[i]) {
        const cell = icon.art.parentElement.getBoundingClientRect()
        icon.size = parseFloat(getComputedStyle(icon.art).width)
        icon.dx = cell.x+cell.width/2-cx
        icon.dy = cell.y+icon.size/2-cy
      }
    })
  }
  function schedule() {
    if (engine && visible() && !frame) frame = requestAnimationFrame(tick)
  }
  function invalidate() { dirty = true; schedule() }
  function fallback(error) {
    engine = null
    root.classList.remove('live')
    motion.hidden = true
    settle()
    if (error) console.warn('Static view',error)
  }
  function tick(now) {
    frame = 0
    if (!visible() || !engine) return
    try {
      // On high-refresh screens keep the field near 60 Hz. Use an absolute
      // deadline so fractional refresh intervals don't halve the draw rate.
      if (!dirty && running() && now < nextDraw-2) return schedule()
      if (dirty) measure()
      if (running()) {
        const dt = previous ? Math.min(.06,(now-previous)/1000) : 0
        previous = now
        nextDraw = Math.max(now-8,nextDraw)+1000/60
        state.surge += (speed*.4-state.surge)*(1-Math.exp(-dt*10))
        state.time += dt*(1+state.surge*1.4)
        animateWork(dt)
        speed *= Math.exp(-dt*3.3)
        const p = state.pointer
        const ease = 1-Math.exp(-dt*8)
        p[0] += (x-p[0])*ease
        p[1] += (y-p[1])*ease
        p[2] += (Number(contact)-p[2])*(1-Math.exp(-dt*4))
        p[3] = Math.min(3,p[3]+dt)
        for(let i=0;i<apps.length;i++) state.tint[i] += (Number(i===target)-state.tint[i])*(1-Math.exp(-dt*2.45))
      }
      engine.draw(state)
      if (!root.classList.contains('live')) root.classList.add('live')
      if (running()) schedule()
    } catch (error) { fallback(error) }
  }
  function toggleLoop() {
    previous = nextDraw = 0
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    if (visible()) invalidate()
  }
  function motionChanged() {
    if (reduce.matches) {
      settle()
      speed = state.time = state.surge = 0
      leave()
      state.tint.fill(0)
      state.pointer.set([0,0,0,3])
      paused = false
    }
    motion.hidden = !engine || reduce.matches
    motion.classList.toggle('stopped',paused)
    motion.setAttribute('aria-label',paused ? motion.dataset.play : motion.dataset.pause)
    toggleLoop()
  }
  motion.addEventListener('click',() => { paused = !paused; motionChanged() })
  reduce.addEventListener('change',motionChanged)
  document.addEventListener('visibilitychange',toggleLoop)
  new IntersectionObserver(([entry]) => {
    inside = entry.isIntersecting
    toggleLoop()
  }).observe(hero)

  function point(e) {
    if (!engine || !running()) return
    x = e.pageX
    y = e.pageY
    const row = apps.indexOf(e.target.closest?.('.app'))
    if (row !== target && row >= 0 && !merging) pulls[row] = 0
    target = row
    if (!contact) state.pointer.set([x,y,0,0])
    contact = true
    const now = performance.now()
    if (e.type === 'pointerdown' || now-lastRipple>640) {
      state.pointer[3] = 0
      lastRipple = now
    }
  }
  function leave() { contact = false; target = -1 }
  hero.addEventListener('pointermove',point,{passive:true})
  hero.addEventListener('pointerdown',point,{passive:true})
  addEventListener('pointerup',e => { if (e.pointerType!=='mouse') leave() })
  addEventListener('pointercancel',leave)
  hero.addEventListener('pointerleave',leave)
  addEventListener('blur',leave)
  hero.addEventListener('wheel',e => {
    if (running()) speed = Math.min(1.25,speed+Math.abs(e.deltaY)*.007)
  },{passive:true})
  addEventListener('scroll',leave,{passive:true})
  addEventListener('resize',() => { settle(); invalidate() })
  const resize = new ResizeObserver(invalidate)
  for (const el of [hero,header,copy,source,...plates]) resize.observe(el)

  for (const app of apps) {
    const button = app.querySelector('.more')
    const info = app.querySelector('.identity p')
    if (!button) continue
    button.hidden = false
    button.addEventListener('click',() => {
      settle()
      const show = app.classList.toggle('show-info')
      info.hidden = !show
      button.setAttribute('aria-expanded',String(show))
      invalidate()
    })
    app.addEventListener('keydown',e => {
      if (e.key === 'Escape' && !info.hidden) button.click()
    })
  }

  const smooth = (a,b,t) => {
    const v = Math.max(0,Math.min(1,(t-a)/(b-a)))
    return v*v*(3-2*v)
  }
  function settle() {
    root.classList.remove('gathering')
    merging = false
    pulls.fill(1)
    state.bounds.fill(0)
    state.drops.fill(0)
    for (const row of icons) for (const {art,label} of row) {
      art.style.transform = art.style.opacity = label.style.opacity = ''
    }
  }

  // Positions are relative to the centre of the 88-unit brand drawing.
  // The upper stream joins the bar, the lower stream joins the folded stem.
  const banks = [[-.21,-.25],[.21,.15],[-.36,.04],[.23,-.4],[-.24,.36],[.37,.34]]
  function mergeRow(i) {
    const small = state.w <= 960
    const unit = state.objects[i*4+2]/88
    const width = state.plates[i*4+2]
    const t = elapsed-i*.09
    let x0 = -58, y0 = -58, x1 = 58, y1 = 58
    icons[i].forEach(({art,label,size,dx,dy},j) => {
      const slot = (i*6+j)*3
      const wave = t*3.6+j*2.6+i
      const start = .38+j*.19
      const progress = smooth(start,start+1.02,t)
      const u = small ? 1-(1-progress)**1.6 : progress
      // Keep the fan below the name in portrait. In landscape, place it
      // around the mark and leave the top right corner free for the button.
      const bx = small ? dx*.96/unit : banks[j][0]*width/unit
      const by = small ? (dy+4+(j%2)*13)/unit : banks[j][1]*88
      const top = small ? false : by<0
      const ax = top ? -23 : 7, ay = top ? -25 : 22
      const drift = small ? 3 : 4
      const px = ax+(bx-ax+drift*Math.cos(wave))*(1-u)
      const py = ay+(by-ay+drift*Math.sin(wave))*(1-u)
          + (small ? 23 : (top ? -5 : 5))*Math.sin(Math.PI*u)
      // A long flight must still have volume on contact. Collapse by
      // distance to the fold, independent of how far the drop started.
      const remaining = Math.hypot(px-ax,py-ay)*unit/size
      const radius = size/unit*(.53+.025*Math.sin(wave))*(1-.22*u)*smooth(0,.42,remaining)
      // The same centre drives both the SVG and the shader's smooth union.
      state.drops[slot] = px+34.955
      state.drops[slot+1] = py+34
      state.drops[slot+2] = radius
      x0 = Math.min(x0,px-radius-9)
      x1 = Math.max(x1,px+radius+9)
      y0 = Math.min(y0,py-radius-9)
      y1 = Math.max(y1,py+radius+9)
      const reveal = smooth(2.45+j*.045,2.82+j*.045,elapsed)
      if (u < 1) {
        const melt = 1-smooth(.21,.87,remaining)
        art.style.transform = 'translate3d('+(px*unit-dx)+'px,'+(py*unit-dy)+'px,0) rotate('
          +(Math.sin(wave)*10)+'deg) scale('+(.86-.55*melt)+')'
        art.style.opacity = 1-melt
      } else {
        art.style.transform = 'translate3d('+(-size*.52*(1-reveal))+'px,0,0) scale('+(.57+.43*reveal)+')'
        art.style.opacity = reveal
      }
      label.style.opacity = reveal
    })
    state.bounds.set([x0*unit,y0*unit,x1*unit,y1*unit],i*4)
  }
  function animateWork(dt) {
    if (merging) {
      elapsed += dt
      if (elapsed >= 3.05) return settle()
      for (let i=0;i<apps.length;i++) mergeRow(i)
      return
    }
    for (let i=0;i<apps.length;i++) {
      if (pulls[i]>=1) continue
      const t = pulls[i] = Math.min(1,pulls[i]+dt)
      icons[i].forEach(({art,dx,dy},j) => {
        const k = smooth(0,.31,t-j*.033)*(1-smooth(.31,.82,t-j*.033))
        const pull = k*Math.min(.18,(state.w <= 960 ? 16 : 12)/Math.max(1,Math.hypot(dx,dy)))
        art.style.transform = k ? 'translate3d('+(-dx*pull)+'px,'+(-dy*pull)+'px,0) scale('+(1-k*.09)+')' : ''
      })
    }
  }

  function init() {
    try {
      engine = createLight(canvas)
      if (!engine) return
      state.w = 0
      motionChanged()
      if (running() && !started && !scrollY) {
        started = true
        root.classList.add('gathering')
      }
      document.fonts.ready.then(() => {
        merging = root.classList.contains('gathering')
        invalidate()
      })
    } catch (e) { fallback(e) }
  }
  canvas.addEventListener('webglcontextlost',event => { event.preventDefault(); fallback() })
  canvas.addEventListener('webglcontextrestored',init)
  init()
})()
