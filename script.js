/* =========================================================
   ECORPORATIVO INTEGRAL · script.js
   Todo el scroll se calcula aquí (sin animation-timeline): funciona igual en Chrome, Firefox y Zen.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- 1. CONSTANTES ---------- */
  const WHATSAPP_NUMBER = '529994965586'; // único lugar donde vive el número (con lada 52)

  /* ---------- 2. UTILIDADES ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  window.__ecoReady = true;
  root.classList.add('js');
  if (!reduce) root.classList.add('pins');
  const pins = !reduce;
  const vh = () => window.innerHeight;
  /* progreso 0→1 de una sección "pinned" (más alta que la ventana) */
  const prog = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - vh()));
  };

  /* ---------- 3. WHATSAPP ---------- */
  const waUrl = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  function initWhatsApp() {
    if (!WHATSAPP_NUMBER) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach((a) => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    const fl = $('#waFloat');
    if (fl && !reduce) {
      setTimeout(() => fl.classList.add('show'), 6000);
      setTimeout(() => fl.classList.remove('show'), 10000);
    }
  }

  /* ---------- 4. PALABRAS (titulares y frases) ---------- */
  function wrapWords(node, make) {
    const out = [];
    let idx = 0;
    const walk = (n) => {
      Array.from(n.childNodes).forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const el = make(p, idx++);
            out.push(el);
            frag.appendChild(el);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(node);
    return out;
  }
  function splitHeadings() {
    $$('[data-split]').forEach((h) => {
      h.classList.add('split');
      wrapWords(h, (word, i) => {
        const w = document.createElement('span');
        w.className = 'w';
        const s = document.createElement('span');
        s.style.setProperty('--wi', i);
        s.textContent = word;
        w.appendChild(s);
        return w;
      });
    });
  }
  const phraseWords = [];
  function splitPhrases() {
    $$('[data-words]').forEach((p) => {
      const words = wrapWords(p, (word) => {
        const s = document.createElement('span');
        s.className = 'mw';
        s.textContent = word;
        return s;
      });
      phraseWords.push({ el: p, words, fill: p.hasAttribute('data-fill') });
    });
  }

  /* ---------- 5. CARGADOR ---------- */
  let loaderDone = false;
  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    const ld = $('#loader');
    if (ld) {
      ld.classList.add('is-done');
      setTimeout(() => { ld.style.display = 'none'; }, 1000);
    }
    root.classList.remove('is-loading');
    startReveal();
  }
  function initLoader() {
    const ld = $('#loader');
    if (reduce || !ld) { finishLoader(); return; }
    const num = $('#ldNum'), bar = $('#ldBar'), msg = $('#ldMsg');
    const msgs = [[0, 'Calibrando equipos…'], [600, 'Verificando protocolos…'], [1250, 'Listo para operar']];
    const t0 = performance.now();
    const DUR = 1800;
    let last = -1;
    const tick = (now) => {
      const e = now - t0;
      const p = clamp(e / DUR);
      num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      bar.style.transform = `scaleX(${p})`;
      let m = 0;
      msgs.forEach((x, i) => { if (e >= x[0]) m = i; });
      if (m !== last) { msg.textContent = msgs[m][1]; last = m; }
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finishLoader, 150);
    };
    requestAnimationFrame(tick);
    setTimeout(finishLoader, 2400); // tope duro
  }

  /* ---------- 6. REVELADO CON RESPALDO ---------- */
  let revealItems = [];
  let revealStarted = false;
  const show = (el) => {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    $$('[data-count]', el).forEach(countUp);
    if (el.matches('[data-count]')) countUp(el);
  };
  function sweepReveal() {
    if (!revealStarted) return;
    const h = vh();
    revealItems.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.94 && r.bottom > 0) show(el);
    });
  }
  function startReveal() {
    if (revealStarted) return;
    revealStarted = true;
    revealItems = $$('.reveal, .split');
    revealItems.forEach((el) => {
      const d = parseInt(el.dataset.delay || '0', 10);
      if (d) el.style.setProperty('--d', d / 1000 + 's');
    });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      revealItems.forEach((el) => io.observe(el));
    } else {
      revealItems.forEach(show);
    }
    sweepReveal();
    setTimeout(sweepReveal, 2000);
    setTimeout(() => { /* a los 3.5 s: lo que ya esté en pantalla o por encima, visible sí o sí */
      const h = vh();
      revealItems.forEach((el) => { if (el.getBoundingClientRect().top < h * 1.05) show(el); });
    }, 3500);
  }

  /* ---------- 7. CONTADORES ---------- */
  function countUp(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = parseInt(el.dataset.count, 10);
    if (reduce || isNaN(target)) return;
    const t0 = performance.now(), D = 1400;
    const step = (now) => {
      const p = clamp((now - t0) / D);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step); else el.textContent = String(target);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  /* ---------- 8. ENCABEZADO Y MENÚ ---------- */
  const header = $('#header');
  const burger = $('#burger');
  const menu = $('#menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    root.classList.toggle('menu-open', open);
    if (open) header.classList.remove('is-hidden');
  }
  function initMenu() {
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- 9. LENIS + ANCLAS ---------- */
  let lenis = null;
  function initSmooth() {
    if (window.Lenis && !touch && !reduce) {
      try {
        lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
        root.classList.add('lenis');
      } catch (e) { lenis = null; }
    }
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const t = $(id);
        if (!t) return;
        if (lenis) { e.preventDefault(); lenis.scrollTo(t, { offset: 0, duration: 1.4 }); history.replaceState(null, '', id); }
      });
    });
  }

  /* ---------- 10. HERO: CANVAS ---------- */
  const pointer = { x: -9999, y: -9999, has: false };
  window.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.has = true; }, { passive: true });
  let heroVisible = true;
  let heroApi = null;
  function initHeroCanvas() {
    const hero = $('#inicio'), cv = $('#heroCanvas'), card = $('#insCard');
    if (!hero || !cv || !card || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0;
    const mults = [0.8, 1, 1.25, 1.55], widths = [9, 7, 5, 3], speeds = [0.09, -0.06, 0.075, -0.045];
    const rings = mults.map((m, i) => ({ i, w: widths[i], sp: speeds[i], a: Math.random() * 6.28, ca: Math.random() * 6.28, na: Math.random() * 6.28 }));
    const sparks = [];
    const segs = [[0, 1.2, 'rgba(242,183,5,.95)'], [2.1, 1.0, 'rgba(201,209,221,.85)'], [4.1, 0.7, 'rgba(242,183,5,.35)']];
    function makeSparks() {
      sparks.length = 0;
      const n = window.innerWidth < 700 ? 32 : 60;
      for (let i = 0; i < n; i++) sparks.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 8, vy: -(8 + Math.random() * 22), s: 0.8 + Math.random() * 1.8, ph: Math.random() * 6.28 });
    }
    function resize() {
      const r = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      makeSparks();
      draw(0, 0, 1);
    }
    function draw(t, dt, boost) {
      ctx.clearRect(0, 0, W, H);
      const cvr = cv.getBoundingClientRect(), cr = card.getBoundingClientRect();
      const cx = cr.left + cr.width / 2 - cvr.left;
      const cy = cr.top + cr.height / 2 - cvr.top;
      const side = Math.max(cr.width, 80);
      ctx.lineCap = 'round';
      rings.forEach((R) => {
        const r = side * 0.7 * mults[R.i];
        const dir = Math.sign(R.sp);
        R.a += R.sp * dt * boost;
        ctx.lineWidth = R.w;
        segs.forEach(([o, l, c]) => {
          ctx.strokeStyle = c;
          ctx.beginPath();
          ctx.arc(cx, cy, r, R.a + o, R.a + o + l);
          ctx.stroke();
        });
        /* cometa con cola */
        R.ca += dir * (0.5 + R.i * 0.12) * dt * boost;
        for (let k = 0; k < 18; k++) {
          const a1 = R.ca - dir * k * 0.045, a2 = R.ca - dir * (k + 1) * 0.045;
          ctx.strokeStyle = `rgba(255,226,140,${(0.9 * (1 - k / 18)).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, R.w * (1 - k / 22));
          ctx.beginPath();
          ctx.arc(cx, cy, r, Math.min(a1, a2), Math.max(a1, a2));
          ctx.stroke();
        }
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(R.ca) * r, cy + Math.sin(R.ca) * r, R.w * 0.55 + 1, 0, 6.283);
        ctx.fill();
        /* nodo que pulsa */
        R.na -= dir * 0.2 * dt * boost;
        const pul = 0.5 + 0.5 * Math.sin(t * 2 + R.i);
        const nx = cx + Math.cos(R.na) * r, ny = cy + Math.sin(R.na) * r;
        ctx.fillStyle = `rgba(242,183,5,${0.2 + 0.25 * pul})`;
        ctx.beginPath(); ctx.arc(nx, ny, 7 + 5 * pul, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#FFD764';
        ctx.beginPath(); ctx.arc(nx, ny, 3 + 2 * pul, 0, 6.283); ctx.fill();
      });
      /* chispas */
      const px = pointer.x - cvr.left, py = pointer.y - cvr.top;
      sparks.forEach((s) => {
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (pointer.has) {
          const dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy);
          if (d < 120 && d > 0.1) { const f = (1 - d / 120) * 160 * dt; s.x += (dx / d) * f; s.y += (dy / d) * f; }
        }
        if (s.y < -10) { s.y = H + 10; s.x = Math.random() * W; }
        if (s.x < -10) s.x = W + 10; else if (s.x > W + 10) s.x = -10;
        ctx.fillStyle = `rgba(255,215,100,${(0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + s.ph))).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 6.283); ctx.fill();
      });
    }
    heroApi = { draw, resize };
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { heroVisible = es[0].isIntersecting; }).observe(hero);
    }
    resize();
    setTimeout(resize, 600);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }

  /* ---------- 11. INCLINACIONES ---------- */
  const tilt = { rx: 0, ry: 0, crx: 0, cry: 0 };
  function tiltFrame() {
    if (reduce || touch) return;
    const insTilt = $('#insTilt');
    if (insTilt && heroVisible) {
      const tx = pointer.has ? (pointer.x / window.innerWidth - 0.5) * 24 : 0;
      const ty = pointer.has ? -(pointer.y / vh() - 0.5) * 24 : 0;
      tilt.ry = lerp(tilt.ry, tx, 0.08); tilt.rx = lerp(tilt.rx, ty, 0.08);
      insTilt.style.transform = `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`;
    }
    const cs = $('#certScene'), ct = $('#certTilt');
    if (cs && ct) {
      const r = cs.getBoundingClientRect();
      let ty = 0, tx = 0;
      if (r.bottom > 0 && r.top < vh() && pointer.has) {
        const nx = (pointer.x - (r.left + r.width / 2)) / Math.max(r.width, 1);
        const ny = (pointer.y - (r.top + r.height / 2)) / Math.max(r.height, 1);
        tx = clamp(nx, -1, 1) * 10; ty = -clamp(ny, -1, 1) * 8;
      }
      tilt.cry = lerp(tilt.cry, tx, 0.08); tilt.crx = lerp(tilt.crx, ty, 0.08);
      ct.style.transform = `rotateX(${tilt.crx.toFixed(2)}deg) rotateY(${tilt.cry.toFixed(2)}deg)`;
    }
  }

  /* ---------- 12. CURSOR Y EFECTOS DE PUNTERO ---------- */
  const cur = { x: 0, y: 0 };
  function initPointerFx() {
    if (!fine || reduce) return;
    const c = $('#cursor');
    document.addEventListener('mouseover', (e) => { c.classList.toggle('big', !!e.target.closest('a,button,summary,[data-lb]')); });
    window.addEventListener('pointermove', () => c.classList.add('on'), { once: true });
    document.addEventListener('mouseleave', () => c.classList.remove('on'));
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / r.width * 16, -8, 8);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / r.height * 16, -8, 8);
        b.style.translate = `${dx}px ${dy}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }
  function cursorFrame() {
    if (!fine || reduce) return;
    const c = $('#cursor');
    cur.x = lerp(cur.x, pointer.x, 0.18); cur.y = lerp(cur.y, pointer.y, 0.18);
    c.style.transform = `translate(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px)`;
  }
  function initTiles() {
    $$('.tile').forEach((t) => {
      t.addEventListener('pointermove', (e) => {
        const r = t.getBoundingClientRect();
        t.style.setProperty('--gx', (e.clientX - r.left) + 'px');
        t.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- 13. SCROLL: TODO LO LIGADO AL RECORRIDO ---------- */
  const mSec = $('#nosotros'), mStage = $('#mStage'), mPanel = $('#mPanel');
  const modelSec = $('#modelo'), steps = $$('#steps .step'), rings = $$('.ring'), modelCta = $('#modelCta');
  const svcWrap = $('#svcWrap'), svcs = $$('.svc'), railMarks = $$('#svcRail i'), svcNow = $('#svcNow');
  const timeline = $('#timeline'), nodes = $$('#timeline .node');
  const dc3 = $('#capacitacion'), bp1 = $('#bp1'), bp2 = $('#bp2');
  const field = $('#campo'), cols = $$('#wall .col');
  const loc = $('#ubicacion'), locPhoto = $('#locPhoto');
  const giant = $('#giant');
  const bar = $('#progressBar');
  const heroSec = $('#inicio'), insScene = $('#insScene'), marquee = $('#marquee'), tracks = $$('.mq-track');
  const dotLinks = $$('#dots a');
  const dotTargets = dotLinks.map((a) => $(a.getAttribute('href')));
  let lastY = -1, vel = 0, rate = 1, heroBoost = 1, svcIdx = -1;

  function setPhraseWords(words, t) {
    words.forEach((w, i) => w.style.setProperty('--wp', clamp(t - i).toFixed(3)));
  }

  function onScroll(y, d) {
    const h = vh();
    const docH = document.documentElement.scrollHeight;
    /* barra de progreso */
    bar.style.transform = `scaleX(${clamp(y / Math.max(1, docH - h)).toFixed(4)})`;
    /* encabezado */
    header.classList.toggle('is-solid', y > 40);
    if (!root.classList.contains('menu-open')) {
      if (d > 4 && y > 320) header.classList.add('is-hidden');
      else if (d < -2 || y < 320) header.classList.remove('is-hidden');
    }
    /* puntos de sección */
    let active = 0;
    dotTargets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= h * 0.5) active = i; });
    dotLinks.forEach((a, i) => a.classList.toggle('on', i === active));

    /* hero: insignia que se encoge y anillos más rápidos */
    const hp = clamp(y / h);
    insScene.style.setProperty('--s', (1 - 0.2 * hp).toFixed(3));
    heroBoost = 1 + hp * 3;
    /* marquee: velocidad e inclinación según el scroll */
    const sk = clamp(vel * 0.12, -6, 6);
    marquee.style.setProperty('--sk', sk.toFixed(2) + 'deg');
    const nr = 1 + Math.min(Math.abs(vel) * 0.25, 5);
    if (Math.abs(nr - rate) > 0.05) {
      rate = nr;
      tracks.forEach((t) => t.getAnimations().forEach((a) => { a.playbackRate = rate; }));
    }

    if (pins) {
      /* S2 manifiesto */
      const mp = prog(mSec);
      mStage.style.setProperty('--p', clamp(mp / 0.55).toFixed(4));
      const mw = phraseWords.find((x) => x.el.classList.contains('m-phrase'));
      if (mw) setPhraseWords(mw.words, clamp((mp - 0.35) / 0.55) * mw.words.length);
      const done = mp > 0.9;
      mPanel.classList.toggle('is-on', done);
      mStage.classList.toggle('is-done', done);

      /* S3 anillos */
      const rp = prog(modelSec);
      const idx = Math.min(3, Math.floor(rp * 4));
      rings.forEach((g, i) => {
        const r = clamp(rp * 4 - i);
        $('.rg', g).style.strokeDasharray = `${(45 * r).toFixed(2)} 200`;
        $('.rs', g).style.strokeDasharray = `${(35 * r).toFixed(2)} 200`;
        g.classList.toggle('is-active', i === idx);
      });
      steps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      modelCta.classList.toggle('is-on', rp > 0.92);

      /* S4 servicios */
      const sp = prog(svcWrap);
      const si = Math.min(6, Math.floor(sp * 7));
      if (si !== svcIdx) {
        svcIdx = si;
        svcs.forEach((s, i) => {
          s.classList.toggle('is-active', i === si);
          s.classList.toggle('is-before', i < si);
        });
        railMarks.forEach((m, i) => m.classList.toggle('on', i === si));
        svcNow.textContent = '0' + (si + 1);
      }
    }

    /* frases que se llenan con el scroll (misión y visión) */
    phraseWords.forEach((pw) => {
      if (!pw.fill) return;
      const r = pw.el.getBoundingClientRect();
      const p = clamp((h * 0.85 - r.top) / (r.height + h * 0.35));
      setPhraseWords(pw.words, p * pw.words.length * 1.15);
    });

    /* S5 línea de tiempo y fotos con parallax */
    const tr = timeline.getBoundingClientRect();
    const tp = clamp((h * 0.7 - tr.top) / tr.height);
    timeline.style.setProperty('--tp', tp.toFixed(3));
    nodes.forEach((n, i) => n.classList.toggle('on', tp > (i / (nodes.length - 1)) * 0.92 - 0.02));
    const dr = dc3.getBoundingClientRect();
    const dp = clamp((h - dr.top) / (h + dr.height));
    bp1.style.setProperty('--py', lerp(40, -40, dp).toFixed(1) + 'px');
    bp2.style.setProperty('--py', lerp(-30, 30, dp).toFixed(1) + 'px');

    /* S7 muro con parallax */
    const fr = field.getBoundingClientRect();
    const fp = clamp((h - fr.top) / (h + fr.height));
    cols.forEach((c) => {
      const f = parseFloat(c.dataset.from), t = parseFloat(c.dataset.to);
      c.style.transform = `translate3d(0,${(lerp(f, t, fp) / 100 * c.offsetHeight).toFixed(1)}px,0)`;
    });

    /* S10 foto de la sala con parallax inverso */
    const lr = loc.getBoundingClientRect();
    const lp = clamp((h - lr.top) / (h + lr.height));
    locPhoto.style.setProperty('--py', lerp(24, -24, lp).toFixed(1) + 'px');

    /* pie: rótulo que se llena de oro */
    const gr = giant.getBoundingClientRect();
    giant.style.setProperty('--fp', clamp((h - gr.top) / (gr.height + 30)).toFixed(3));

    sweepReveal();
  }

  /* ---------- 14. BUCLE PRINCIPAL ---------- */
  let lastT = 0, firstRun = true;
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    if (lenis) lenis.raf(t);
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
    lastT = t;
    const y = window.scrollY;
    const d = y - (lastY < 0 ? y : lastY);
    vel = Math.abs(vel) < 0.01 && d === 0 ? 0 : lerp(vel, d, 0.2);
    if (y !== lastY || vel !== 0 || firstRun) {
      onScroll(y, d);
      lastY = y;
      firstRun = false;
    }
    if (heroVisible && heroApi && !reduce) heroApi.draw(t / 1000, dt, heroBoost);
    tiltFrame();
    cursorFrame();
  }

  /* ---------- 15. LIGHTBOX ---------- */
  function initLightbox() {
    const dlg = $('#lightbox');
    if (!dlg) return;
    const btns = $$('[data-lb]');
    const img = $('#lbImg'), cap = $('#lbCap'), count = $('#lbCount');
    let cur = 0;
    const items = btns.map((b) => {
      const im = $('img', b);
      return { src: im.getAttribute('src'), alt: im.alt, cap: $('figcaption', b.parentElement).textContent };
    });
    const render = () => {
      const it = items[cur];
      img.src = it.src; img.alt = it.alt; cap.textContent = it.cap;
      count.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    };
    const open = (i) => {
      cur = i; render();
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    };
    const close = () => { if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); };
    const go = (n) => { cur = (cur + n + items.length) % items.length; render(); };
    btns.forEach((b, i) => b.addEventListener('click', () => open(i)));
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => go(-1));
    $('#lbNext').addEventListener('click', () => go(1));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'Escape') close();
    });
    let sx = null;
    dlg.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    dlg.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    });
  }

  /* ---------- 16. FAQ ---------- */
  function initFaq() {
    $$('#faqList details').forEach((d) => {
      $('summary', d).addEventListener('click', (e) => {
        e.preventDefault();
        if (d.classList.contains('is-open')) {
          d.classList.remove('is-open');
          setTimeout(() => { if (!d.classList.contains('is-open')) d.removeAttribute('open'); }, 580);
        } else {
          d.setAttribute('open', '');
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
        }
      });
    });
  }

  /* ---------- 17. FORMULARIO → WHATSAPP ---------- */
  function initForm() {
    const f = $('#contactForm');
    if (!f) return;
    const msg = $('#formMsg');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = f.nombre.value.trim();
      const empresa = f.empresa.value.trim();
      const servicio = f.servicio.value;
      const mensaje = f.mensaje.value.trim();
      if (!WHATSAPP_NUMBER) { msg.textContent = 'El envío por WhatsApp no está disponible por ahora.'; return; }
      if (!nombre) {
        msg.textContent = 'Por favor escribe tu nombre para poder atenderte.';
        f.nombre.setAttribute('aria-invalid', 'true');
        f.nombre.focus();
        return;
      }
      f.nombre.removeAttribute('aria-invalid');
      msg.textContent = '';
      const texto = `Hola, soy ${nombre}${empresa ? ' de la empresa ' + empresa : ''}. Me interesa: ${servicio}.${mensaje ? ' ' + mensaje : ''}`;
      window.open(waUrl(texto), '_blank', 'noopener');
    });
    f.nombre.addEventListener('input', () => { f.nombre.removeAttribute('aria-invalid'); msg.textContent = ''; });
  }

  /* ---------- ARRANQUE ---------- */
  function init() {
    initWhatsApp();
    splitHeadings();
    splitPhrases();
    initMenu();
    initSmooth();
    initHeroCanvas();
    initPointerFx();
    initTiles();
    initLightbox();
    initFaq();
    initForm();
    window.addEventListener('resize', () => { requestAnimationFrame(() => { firstRun = true; sweepReveal(); }); });
    window.addEventListener('scroll', () => { /* el bucle principal ya lo atiende; esto respalda cuando rAF está pausado */ sweepReveal(); }, { passive: true });
    requestAnimationFrame(frame);
    initLoader();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
