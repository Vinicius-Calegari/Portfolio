(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 60) : ms));

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const meta = $('meta[name="theme-color"]');
  const paint = () => { if (meta) meta.content = root.dataset.theme === 'dark' ? '#121210' : '#efece5'; };
  paint();
  const themeBtn = $('.theme');
  if (themeBtn) {
    const label = () => themeBtn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
    label();
    themeBtn.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
      paint(); label();
    });
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => {
    let saved = null; try { saved = localStorage.getItem('theme'); } catch (_) {}
    if (!saved) { root.dataset.theme = e.matches ? 'dark' : 'light'; paint(); }
  });

  /* ---------- pause looping animations while off-screen ---------- */
  const idle = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-idle', !e.isIntersecting));
  }, { rootMargin: '120px 0px' });
  $$('.ticker, .rig, .fsm').forEach((el) => { el.classList.add('is-idle'); idle.observe(el); });

  /* ---------- hero letters ---------- */
  let i = 0;
  $$('.split').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    for (const c of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i++);
      s.textContent = c;
      el.appendChild(s);
    }
  });
  const ready = () => requestAnimationFrame(() => document.documentElement.classList.add('is-loaded'));
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, sleep(900)]).then(ready);
  } else ready();

  /* ---------- reveal on scroll ---------- */
  const groups = new Map();
  $$('.reveal').forEach((el) => {
    const p = el.parentElement;
    const n = groups.get(p) || 0;
    el.style.setProperty('--d', `${Math.min(n, 4) * 90}ms`);
    groups.set(p, n + 1);
  });
  // A fully clipped element never reports an intersection, so clipped titles
  // are watched through their parent.
  const targets = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      (targets.get(e.target) || []).forEach((el) => el.classList.add('in'));
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  const watch = (key, el) => {
    if (!targets.has(key)) { targets.set(key, []); io.observe(key); }
    targets.get(key).push(el);
  };
  $$('.reveal').forEach((el) => watch(el, el));
  $$('.reveal-clip').forEach((el) => watch(el.parentElement, el));

  /* ---------- progress + header ---------- */
  const bar = $('.progress span');
  const top = $('.top');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const h = document.documentElement;
      const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      bar.style.setProperty('--p', p.toFixed(4));
      top.classList.toggle('is-scrolled', h.scrollTop > 8);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- active nav ---------- */
  const links = $$('.nav a');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-active', a.hash === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['projetos', 'sobre', 'trajetoria', 'contato'].forEach((id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

  /* ---------- mobile menu ---------- */
  const menu = $('.menu');
  const nav = $('#nav');
  const setMenu = (open) => {
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('.sr').textContent = open ? 'Fechar menu' : 'Abrir menu';
    nav.classList.toggle('open', open);
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- fig 1: H-bridge supply ---------- */
  const rig = $('.rig');
  if (rig) {
    const state = $('.rig__state', rig);
    const volt = $('.volt-label', rig);
    const msg = {
      5: 'Motores sem força: a energia não basta para girar os quatro.',
      12: 'Na entrada de 12 V, os quatro motores giram.',
    };
    $$('.switch button', rig).forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.v;
      rig.dataset.volt = v;
      $$('.switch button', rig).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      state.textContent = msg[v];
      volt.textContent = `${v} V`;
    }));
  }

  /* ---------- fig 2: gate state machine ---------- */
  const fsm = $('.fsm');
  if (fsm) {
    const now = $('.fsm__now', fsm);
    const car = $('.car', fsm);
    const sA = $('.sensor--a', fsm);
    const sB = $('.sensor--b', fsm);
    const items = $$('.states li', fsm);
    const runBtns = $$('[data-run="ab"], [data-run="ba"]', fsm);
    const obstBtn = $('[data-run="obst"]', fsm);
    let obstacle = null;

    const set = (s) => {
      fsm.dataset.state = s;
      now.textContent = s === 'DETECTADO' ? 'SENTIDO DETECTADO' : s;
      items.forEach((li) => li.classList.toggle('on', li.dataset.s === s));
    };
    const drive = (from, to, ms) => {
      const a = car.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: reduce ? 1 : ms, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
      return a.finished;
    };
    const waitOrObstacle = (ms) => new Promise((res) => {
      const t = setTimeout(() => { obstacle = null; res(false); }, reduce ? 60 : ms);
      obstacle = () => { clearTimeout(t); obstacle = null; res(true); };
    });

    const run = async (dir) => {
      runBtns.forEach((b) => (b.disabled = true));
      const ab = dir === 'ab';
      const [start, stop, end] = ab ? [-60, 0, 330] : [330, 172, -60];
      const first = ab ? sA : sB;
      const second = ab ? sB : sA;
      set('FECHADA');
      await drive(start, stop, 1200);
      first.classList.add('on');
      set('DETECTADO');
      await sleep(700);
      set('ABRINDO');
      await sleep(1150);
      set('ABERTA');
      first.classList.remove('on');
      const passing = drive(stop, end, 1900);
      await sleep(1250);
      second.classList.add('on');
      await sleep(350);
      second.classList.remove('on');
      await passing;
      await sleep(500);
      // closing, with obstacle check
      for (;;) {
        set('FECHANDO');
        obstBtn.disabled = false;
        const hit = await waitOrObstacle(1700);
        obstBtn.disabled = true;
        if (!hit) break;
        sA.classList.add('on'); sB.classList.add('on');
        set('ABRINDO');
        await sleep(1150);
        set('ABERTA');
        await sleep(900);
        sA.classList.remove('on'); sB.classList.remove('on');
        await sleep(400);
      }
      set('FECHADA');
      car.getAnimations().forEach((a) => a.cancel());
      car.style.transform = 'translateX(-60px)';
      runBtns.forEach((b) => (b.disabled = false));
    };

    car.style.transform = 'translateX(-60px)';
    set('FECHADA');
    runBtns.forEach((b) => b.addEventListener('click', () => run(b.dataset.run)));
    obstBtn.addEventListener('click', () => obstacle && obstacle());
  }

  /* ---------- web list: screenshot that follows the cursor ---------- */
  const peek = $('.peek');
  if (peek && matchMedia('(hover: hover) and (min-width: 821px)').matches) {
    const img = $('.peek__img img', peek);
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
    const W = 340, H = 240;
    const tick = () => {
      const dx = tx - x;
      x += dx * (reduce ? 1 : 0.18); y += (ty - y) * (reduce ? 1 : 0.18);
      const r = reduce ? 0 : Math.max(-6, Math.min(6, dx * 0.08));
      peek.style.setProperty('--x', x + 'px');
      peek.style.setProperty('--y', y + 'px');
      peek.style.setProperty('--r', r + 'deg');
      raf = (on || Math.abs(dx) > 0.5) ? requestAnimationFrame(tick) : 0;
    };
    const aim = (e) => {
      // Right of the cursor on the left half, left of it on the right half,
      // so the preview never covers the links the cursor is heading to.
      tx = e.clientX < innerWidth * 0.55 ? e.clientX + 32 : e.clientX - W - 32;
      ty = Math.max(16, Math.min(e.clientY - H / 2, innerHeight - H - 16));
    };
    $$('.wrow').forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        img.src = row.dataset.img;
        aim(e);
        if (!on) { x = tx; y = ty; }
        on = true; peek.classList.add('is-on');
        if (!raf) raf = requestAnimationFrame(tick);
      });
      row.addEventListener('mousemove', aim);
      row.addEventListener('mouseleave', () => { on = false; peek.classList.remove('is-on'); });
    });
  }
})();
