/* Mohamed Azouz - portfolio. Motion, navigation, clock, booking, lightbox. */
(function () {
  'use strict';

  var d = document, root = d.documentElement, body = d.body;
  var cfg = window.SITE_CONFIG || {};
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, SplitText = window.SplitText;
  var motion = !reduced && !!gsap && !!ScrollTrigger;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lenis = null;
  var curtain = d.querySelector('.curtain');
  var nav = d.querySelector('[data-nav]');

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  if (!motion) {
    root.classList.remove('motion', 'show-preloader', 'from-nav');
    root.classList.add('theme-static');
  } else {
    gsap.registerPlugin(ScrollTrigger);
    if (SplitText) gsap.registerPlugin(SplitText);
  }

  /* ---------------- local time ---------------- */
  function initClock() {
    var els = $$('[data-clock]');
    if (!els.length || !window.Intl) return;
    var tz = cfg.TIME_ZONE || 'America/Los_Angeles', place = cfg.PLACE || 'San Jose, CA';
    var wh = cfg.WORK_HOURS || [9, 18], show, parts;
    try {
      show = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
      parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23', weekday: 'short' });
    } catch (err) { return; }
    function tick() {
      var now = new Date(), p = {};
      parts.formatToParts(now).forEach(function (x) { p[x.type] = x.value; });
      var h = parseInt(p.hour, 10) % 24;
      var weekday = p.weekday !== 'Sat' && p.weekday !== 'Sun';
      var inHours = weekday && h >= wh[0] && h < wh[1];
      var text = place + ' · ' + show.format(now);
      els.forEach(function (el) {
        el.setAttribute('data-state', inHours ? 'in' : 'out');
        $('[data-clock-text]', el).textContent = text;
        var hint = $('[data-clock-hint]', el);
        if (hint) hint.textContent = inHours ? 'Working hours' : 'Outside working hours';
      });
    }
    tick();
    setTimeout(function () { tick(); setInterval(tick, 60000); }, 60000 - (Date.now() % 60000) + 40);
  }

  /* ---------------- booking embed (lazy) ---------------- */
  function embedUrl(raw) {
    if (!raw) return '';
    var u;
    try { u = new URL(raw); } catch (err) { return ''; }
    if (u.protocol !== 'https:') return '';
    var h = u.hostname.replace(/^www\./, '');
    if (h === 'calendar.google.com') { if (!u.searchParams.has('gv')) u.searchParams.set('gv', 'true'); return u.href; }
    if (h === 'calendly.com') {
      u.searchParams.set('embed_domain', location.hostname || 'localhost');
      u.searchParams.set('embed_type', 'Inline'); u.searchParams.set('hide_gdpr_banner', '1'); return u.href;
    }
    if (h === 'cal.com' || /\.cal\.com$/.test(h)) { u.searchParams.set('embed', 'true'); return u.href; }
    if (h === 'calendar.app.google') return ''; /* short share links cannot be framed */
    return u.href;
  }
  function initBooking() {
    var link = $('[data-book-link]');
    var open = cfg.BOOKING_LINK || cfg.BOOKING_URL || '';
    if (link && /^https:\/\//.test(open)) {
      link.href = open;
      if (!/google/.test(open)) link.firstChild.nodeValue = 'Open the booking page ';
      link.hidden = false;
    }
    var box = $('[data-book]');
    if (!box) return;
    var status = $('[data-book-status]', box), url = embedUrl(cfg.BOOKING_URL);
    if (!url) {
      status.textContent = 'By email for now';
      $('.h3', box).textContent = 'Online booking opens here soon.';
      $('.book__ph-foot .muted', box).textContent = 'Until then, send me an email and I will reply with a few times.';
      return;
    }
    var done = false;
    function load() {
      if (done) return; done = true;
      status.textContent = 'Loading the calendar';
      var f = d.createElement('iframe');
      f.title = 'Book a 30-minute meeting with Mohamed Azouz';
      f.setAttribute('data-pending', '');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.addEventListener('load', function () {
        f.removeAttribute('data-pending'); box.classList.add('is-loaded'); status.textContent = 'Live calendar';
      });
      f.src = url;
      ($('[data-book-view]', box) || box).appendChild(f);
      setTimeout(function () { if (!box.classList.contains('is-loaded')) status.textContent = 'Slow to load: use the button'; }, 12000);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); load(); }
      }, { rootMargin: '500px 0px' });
      io.observe(box);
    } else { load(); }
  }

  /* ---------------- smooth scroll + anchors ---------------- */
  function initLenis() {
    if (!motion || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.105, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function goTo(hash, immediate) {
    var el;
    try { el = hash && hash.length > 1 ? $(hash) : null; } catch (err) { el = null; }
    if (!el) return false;
    var off = el.id === 'main' ? 0 : -56;
    if (lenis) lenis.scrollTo(el, { offset: off, immediate: !!immediate, duration: 1.3 });
    else window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset + off);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    return true;
  }
  function norm(p) { return p.replace(/index\.html$/, ''); }

  function closeDD(except) {
    $$('[data-dd]').forEach(function (x) {
      if (x === except) return;
      x.classList.remove('is-open');
      var b = $('[data-dd-btn]', x); if (b) b.setAttribute('aria-expanded', 'false');
    });
  }

  function initDropdowns() {
    $$('[data-dd]').forEach(function (x) {
      var b = $('[data-dd-btn]', x);
      b.addEventListener('click', function () {
        var on = !x.classList.contains('is-open');
        closeDD(x);
        x.classList.toggle('is-open', on);
        b.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
      x.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && x.classList.contains('is-open')) { ev.stopPropagation(); closeDD(); b.focus(); }
      });
      x.addEventListener('focusout', function (ev) {
        if (ev.relatedTarget && !x.contains(ev.relatedTarget) && !root.classList.contains('menu-open')) closeDD();
      });
    });
    d.addEventListener('click', function (ev) {
      if (!ev.target.closest || !ev.target.closest('[data-dd]')) closeDD();
    });
  }

  function setMenu(on) {
    if (!on) closeDD();
    root.classList.toggle('menu-open', on);
    var b = $('[data-menu]'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (lenis) { if (on) lenis.stop(); else lenis.start(); }
  }

  function initLinks() {
    var mb = $('[data-menu]');
    if (mb) mb.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    d.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && root.classList.contains('menu-open')) setMenu(false); });

    d.addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.protocol !== location.protocol || url.host !== location.host) return;
      var same = norm(url.pathname) === norm(location.pathname);
      if (same && url.hash) {
        ev.preventDefault(); setMenu(false);
        if (goTo(url.hash)) { try { history.pushState(null, '', url.hash); } catch (err) {} }
        return;
      }
      if (same || !motion || !curtain) return;
      ev.preventDefault(); setMenu(false);
      try { sessionStorage.setItem('nav', '1'); } catch (err) {}
      if (lenis) lenis.stop();
      gsap.fromTo(curtain, { y: 0, yPercent: 101 }, { yPercent: 0, duration: 0.6, ease: 'power3.inOut', onComplete: function () { location.href = url.href; } });
    });
    window.addEventListener('pageshow', function (ev) {
      if (ev.persisted && motion && curtain) {
        gsap.set(curtain, { y: 0, yPercent: 101 });
        try { sessionStorage.removeItem('nav'); } catch (err) {}
        if (lenis) lenis.start();
      }
    });
  }

  /* ---------------- nav state ---------------- */
  function initNav() {
    if (!nav) return;
    var bar = $('[data-progress]'), ticking = false, spy = [];
    if (d.body.getAttribute('data-page') === 'home') {
      $$('[data-spy]', nav).forEach(function (el) {
        el.getAttribute('data-spy').split(' ').forEach(function (id) {
          var s = d.getElementById(id); if (s) spy.push([s, el]);
        });
      });
    }
    function update() {
      ticking = false;
      var y = window.pageYOffset, max = Math.max(1, root.scrollHeight - window.innerHeight);
      nav.classList.toggle('is-scrolled', y > 30);
      if (bar) bar.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';
      if (spy.length) {
        var line = window.innerHeight * 0.4, cur = null, best = -Infinity;
        spy.forEach(function (m) {
          var t = m[0].getBoundingClientRect().top;
          if (t <= line && t > best) { best = t; cur = m[1]; }
        });
        if (y >= max - 4) spy.forEach(function (m) { if (m[0].id === 'contact') cur = m[1]; });
        spy.forEach(function (m) { if (m[1] !== cur) m[1].classList.remove('is-current'); });
        if (cur) cur.classList.add('is-current');
      }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------------- custom cursor (desktop only) ---------------- */
  function initCursor() {
    var c = $('.cursor');
    if (!c || !motion || !finePointer) return;
    root.classList.add('has-cursor');
    var ring = $('.cursor__ring', c), dot = $('.cursor__dot', c);
    var rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });
    var dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
    c.classList.add('is-hidden');
    window.addEventListener('mousemove', function (ev) {
      c.classList.remove('is-hidden');
      rx(ev.clientX); ry(ev.clientY); dx(ev.clientX); dy(ev.clientY);
    }, { passive: true });
    d.addEventListener('mouseover', function (ev) {
      var t = ev.target;
      if (!t.closest) return;
      var view = t.closest('[data-cursor="view"]');
      var inner = t.closest('.card--end, .tags');
      c.classList.toggle('is-view', !!view && !inner);
      c.classList.toggle('is-link', !view && !!t.closest('a, button, [role="button"]'));
    });
    d.addEventListener('mouseleave', function () { c.classList.add('is-hidden'); });
    $$('iframe').forEach(function () {});
  }

  /* ---------------- hero instrument ---------------- */
  function initHud() {
    var cv = $('[data-hud]');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, mx = 0, my = 0, roll = 0, pitch = 0;
    var t0 = performance.now(), running = false, onScreen = true;
    var AMBER = '#f2a93b', DEG = Math.PI / 180;
    function ink(a) { return 'rgba(232,229,222,' + a + ')'; }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    function draw(now) {
      var t = (now - t0) / 1000, wide = W > 760;
      var cx = wide ? W * 0.8 : W * 0.5, cy = wide ? H * 0.47 : H * 0.345;
      var R = Math.min(W * (wide ? 0.16 : 0.26), H * (wide ? 0.27 : 0.15));
      var tr = (mx * 9 + Math.sin(t * 0.33) * 2.6) * DEG, tp = my * 9 + Math.sin(t * 0.24) * 3.5;
      roll += (tr - roll) * 0.045; pitch += (tp - pitch) * 0.045;
      var hdg = (87 + t * 1.8 + window.pageYOffset * 0.04) % 360, ppd = R / 34, i, a, r1, r2;
      ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.translate(cx, cy); ctx.lineWidth = 1;
      ctx.font = '500 10.5px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

      /* compass ring */
      r1 = R * 1.26;
      ctx.strokeStyle = ink(0.12); ctx.beginPath(); ctx.arc(0, 0, r1, 0, 6.2832); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R * 1.62, 0, 6.2832); ctx.setLineDash([2, 9]); ctx.stroke(); ctx.setLineDash([]);
      ctx.save(); ctx.rotate(-hdg * DEG);
      for (i = 0; i < 72; i++) {
        a = i * 5 * DEG; r2 = r1 - (i % 6 === 0 ? 13 : i % 2 === 0 ? 7 : 4);
        ctx.strokeStyle = ink(i % 6 === 0 ? 0.6 : 0.24);
        line(Math.sin(a) * r1, -Math.cos(a) * r1, Math.sin(a) * r2, -Math.cos(a) * r2);
        if (i % 6 === 0) {
          ctx.save(); ctx.rotate(a); ctx.fillStyle = i % 18 === 0 ? ink(0.9) : ink(0.5);
          ctx.fillText(i === 0 ? 'N' : i === 18 ? 'E' : i === 36 ? 'S' : i === 54 ? 'W' : ('0' + i / 2).slice(-2), 0, -r1 - 13);
          ctx.restore();
        }
      }
      ctx.restore();
      ctx.fillStyle = AMBER; ctx.beginPath(); ctx.moveTo(0, -r1 + 2); ctx.lineTo(-5, -r1 - 8); ctx.lineTo(5, -r1 - 8); ctx.closePath(); ctx.fill();

      /* attitude ball */
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.clip();
      ctx.rotate(-roll);
      var hy = pitch * ppd;
      ctx.fillStyle = 'rgba(242,169,59,0.055)'; ctx.fillRect(-2 * R, hy, 4 * R, 3 * R);
      ctx.strokeStyle = ink(0.75); line(-2 * R, hy, 2 * R, hy);
      for (i = -30; i <= 30; i += 5) {
        if (i === 0) continue;
        var y = hy - i * ppd, half = i % 10 === 0 ? R * 0.2 : R * 0.09;
        ctx.strokeStyle = ink(i % 10 === 0 ? 0.5 : 0.25);
        line(-half, y, -R * 0.05, y); line(R * 0.05, y, half, y);
        if (i % 10 === 0) { ctx.fillStyle = ink(0.45); ctx.fillText(String(Math.abs(i)), half + 14, y); ctx.fillText(String(Math.abs(i)), -half - 14, y); }
      }
      ctx.restore();
      ctx.strokeStyle = ink(0.34); ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.stroke();

      /* roll scale and pointer */
      [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60].forEach(function (k) {
        var b = k * DEG, len = k % 30 === 0 ? 11 : 6;
        ctx.strokeStyle = ink(0.5);
        line(Math.sin(b) * (R + 4), -Math.cos(b) * (R + 4), Math.sin(b) * (R + 4 + len), -Math.cos(b) * (R + 4 + len));
      });
      ctx.save(); ctx.rotate(-roll); ctx.fillStyle = ink(0.85);
      ctx.beginPath(); ctx.moveTo(0, -R + 3); ctx.lineTo(-5, -R + 12); ctx.lineTo(5, -R + 12); ctx.closePath(); ctx.fill(); ctx.restore();

      /* aircraft symbol */
      ctx.strokeStyle = AMBER; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-R * 0.46, 0); ctx.lineTo(-R * 0.17, 0); ctx.lineTo(-R * 0.17, 9);
      ctx.moveTo(R * 0.46, 0); ctx.lineTo(R * 0.17, 0); ctx.lineTo(R * 0.17, 9); ctx.stroke();
      ctx.fillStyle = AMBER; ctx.fillRect(-2.5, -2.5, 5, 5);

      /* flight path vector */
      var fx = Math.sin(t * 0.5) * R * 0.1 + mx * R * 0.12, fy = hy * 0.55 + Math.cos(t * 0.4) * R * 0.04;
      ctx.lineWidth = 1.2; ctx.strokeStyle = ink(0.8);
      ctx.beginPath(); ctx.arc(fx, fy, 6, 0, 6.2832); ctx.stroke();
      line(fx - 16, fy, fx - 6, fy); line(fx + 6, fy, fx + 16, fy); line(fx, fy - 6, fx, fy - 12);

      ctx.restore();

      /* readouts, top right */
      if (wide) {
        var rd = function (v) { v = Math.round(v); return (v < 0 ? '-' : '+') + ('0' + Math.abs(v)).slice(-2); };
        var px = W - Math.max(20, Math.min(64, W * 0.04)) - 30;
        ctx.font = '500 10.5px "JetBrains Mono", monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink(0.5);
        ctx.fillText('HDG ' + ('00' + Math.round(hdg)).slice(-3) + '   ROLL ' + rd(roll / DEG) + '   PITCH ' + rd(-pitch), px, 93);
      }
    }
    function loop(now) {
      if (!running) return;
      draw(now); requestAnimationFrame(loop);
    }
    function setRun() {
      var want = motion && onScreen && !d.hidden;
      if (want && !running) { running = true; requestAnimationFrame(loop); }
      else if (!want) running = false;
    }
    size(); draw(performance.now());
    window.addEventListener('resize', function () { size(); draw(performance.now()); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { draw(performance.now()); });
    if (!motion) return;
    window.addEventListener('mousemove', function (ev) { mx = ev.clientX / window.innerWidth * 2 - 1; my = ev.clientY / window.innerHeight * 2 - 1; }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; setRun(); }).observe(cv);
    d.addEventListener('visibilitychange', setRun);
    setRun();
  }

  /* ---------------- scroll-driven motion ---------------- */
  function initMotion() {
    var mm = gsap.matchMedia();

    /* headings: masked line reveal */
    $$('[data-split]').forEach(function (el) {
      gsap.set(el, { visibility: 'visible' });
      if (!SplitText) return;
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true,
        onSplit: function (self) {
          return gsap.from(self.lines, { yPercent: 112, duration: 1.1, ease: 'power4.out', stagger: 0.09,
            scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
        }
      });
    });

    /* statement: words fill in as you read */
    $$('[data-words]').forEach(function (el) {
      if (!SplitText) return;
      SplitText.create(el, {
        type: 'words', wordsClass: 'w', autoSplit: true,
        onSplit: function (self) {
          return gsap.fromTo(self.words, { opacity: 0.13 }, { opacity: 1, ease: 'none', stagger: 0.1,
            scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true } });
        }
      });
    });

    /* generic fades */
    $$('[data-tl]').forEach(function (tl) {
      var fill = $('[data-tl-fill]', tl);
      if (fill) gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 72%', end: 'bottom 62%', scrub: true } });
    });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 92%', once: true,
      onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.07, overwrite: true }); }
    });

    /* picture wipes */
    $$('[data-clip]').forEach(function (el) {
      var im = $('img', el);
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      tl.to(el, { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'power4.inOut' });
      if (im) tl.to(im, { scale: 1, duration: 1.6, ease: 'power3.out', clearProps: 'transform' }, 0.1);
    });

    /* counters */
    $$('[data-count]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-count').split('.')[1] || '').length;
      var pad = parseInt(el.getAttribute('data-pad') || '0', 10), o = { v: 0 };
      function put() { var s = o.v.toFixed(dec); while (s.length < pad) s = '0' + s; el.textContent = s; }
      gsap.to(o, { v: target, duration: 1.6, ease: 'power2.out', onUpdate: put, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* hero leaves */
    var hero = $('[data-hero]');
    if (hero) {
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
        .to('.hero__name', { yPercent: -18, ease: 'none' }, 0)
        .to('.hero__canvas', { yPercent: 14, scale: 1.12, opacity: 0.25, ease: 'none' }, 0)
        .to('.hero__line, .hero__meta, .hero__tag', { opacity: 0, ease: 'none' }, 0);
    }

    /* experience: the picture follows the role being read */
    var xp = $('[data-xp]');
    if (xp) {
      var slides = $$('[data-slide]', xp), roles = $$('[data-role]', xp);
      /* One pinned timeline. Each step is one group: the picture wipes, and the words, the caption and
         the counter change at the middle of that wipe. When the scroll stops it settles on a state. */
      mm.add('(min-width: 901px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)', function () {
        xp.classList.add('is-pin');
        var list = $('.xp__list', xp), metas = $$('[data-meta]', xp);
        var tallest = Math.max.apply(null, roles.map(function (r) { return r.firstElementChild.offsetHeight; }));
        if (tallest > list.clientHeight) { xp.classList.remove('is-pin'); return; }
        var navH = parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 68;
        var hid = 'inset(100% 0% 0% 0%)', open = 'inset(0% 0% 0% 0%)', E = 'power2.inOut';
        var parts = roles.map(function (r) { return Array.prototype.slice.call(r.firstElementChild.children); });
        var steps = slides.length - 1, timer = 0;
        $$('img', $('.xp__visual', xp)).forEach(function (im) {
          im.loading = 'eager';
          if (im.decode) im.decode().catch(function () {});
        });
        gsap.set(roles, { autoAlpha: 0 });
        gsap.set(roles[0], { autoAlpha: 1 });
        gsap.set(metas, { autoAlpha: 0 });
        gsap.set(metas[0], { autoAlpha: 1 });

        function settle(self) {
          if (!self.isActive) return;
          var at = self.progress * steps, near = Math.round(at), off = at - near;
          /* go on in the direction of travel once the scroll has clearly left a state */
          var k = Math.abs(off) < 0.08 ? near : (self.direction > 0 ? Math.ceil(at) : Math.floor(at));
          var y = self.start + (k / steps) * (self.end - self.start);
          if (Math.abs(y - self.scroll()) < 2) return;
          if (lenis) lenis.scrollTo(y, { duration: 0.45, easing: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; } });
          else window.scrollTo({ top: y, behavior: 'smooth' });
        }

        var tl = gsap.timeline({
          defaults: { ease: E },
          scrollTrigger: {
            trigger: xp, start: 'top top+=' + (navH + 24), pin: true, scrub: 0.5, anticipatePin: 1,
            end: function () { return '+=' + Math.round(window.innerHeight * 0.55 * steps); },
            onUpdate: function (self) { clearTimeout(timer); timer = setTimeout(function () { settle(self); }, 130); },
            onToggle: function (self) { xp.classList.toggle('is-moving', self.isActive); if (!self.isActive) clearTimeout(timer); }
          }
        });
        for (var k = 1; k <= steps; k++) {
          var t = k - 1, s = slides[k], media = s.firstElementChild;
          tl.addLabel('s' + (k - 1), t)
            .fromTo(s, { clipPath: hid }, { clipPath: open, duration: 0.6 }, t + 0.2)
            .fromTo(media, { scale: 1.06 }, { scale: 1, duration: 0.6 }, t + 0.2)
            .set(metas[k - 1], { autoAlpha: 0 }, t + 0.5)
            .set(metas[k], { autoAlpha: 1 }, t + 0.5);
          if (k % 2 === 0) {                       /* a new role: its words change with its logo */
            var from = roles[k / 2 - 1], to = roles[k / 2];
            tl.to(from.firstElementChild, { autoAlpha: 0, y: -22, duration: 0.28, ease: 'power2.in' }, t + 0.2)
              .set(from, { autoAlpha: 0 }, t + 0.5)
              .set(to, { autoAlpha: 1 }, t + 0.5)
              .fromTo(parts[k / 2], { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.02, ease: 'power2.out' }, t + 0.5);
          }
        }
        tl.addLabel('s' + steps, steps);
        return function () { clearTimeout(timer); xp.classList.remove('is-pin', 'is-moving'); };
      });
    }

    /* reel: a small window opens to the full screen */
    var reel = $('[data-reel]');
    if (reel) {
      var media = $('[data-reel-media]', reel), small = window.innerWidth < 760;
      gsap.timeline({ scrollTrigger: { trigger: reel, start: 'top 55%', end: 'bottom bottom', scrub: true } })
        .fromTo(media, { clipPath: small ? 'inset(30% 9% 30% 9% round 8px)' : 'inset(24% 30% 24% 30% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power1.inOut' }, 0)
        .fromTo($('img', media), { scale: 1.3 }, { scale: 1, ease: 'none' }, 0)
        .fromTo('.reel__text', { yPercent: 30 }, { yPercent: -20, ease: 'none' }, 0)
        .fromTo('.reel__cap', { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.2 }, 0.75);
    }

    /* projects: vertical scroll drives a horizontal track */
    var work = $('[data-work]');
    if (work) {
      mm.add('(min-width: 901px)', function () {
        var track = $('[data-track]', work), bar = $('[data-work-bar]', work);
        var dist = function () {
          var last = track.lastElementChild, pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
          return Math.max(0, last.offsetLeft + last.offsetWidth + pad - window.innerWidth);
        };
        var tween = gsap.to(track, { x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: { trigger: work, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: true, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: function (self) { if (bar) bar.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')'; } } });
        $$('.card__media', track).forEach(function (m) {
          var el = m.querySelector('img, svg');
          if (el) gsap.fromTo(el, { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: m, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        });
        return function () { gsap.set(track, { clearProps: 'transform' }); };
      });
    }

    /* light zone: the whole page changes colour */
    $$('[data-theme-zone]').forEach(function (zone) {
      ScrollTrigger.create({ trigger: zone, start: 'top 55%', end: 'bottom 55%',
        onToggle: function (self) { if (self.isActive) body.setAttribute('data-theme', zone.getAttribute('data-theme-zone')); else body.removeAttribute('data-theme'); } });
    });

    /* project cover parallax */
    $$('[data-cover]').forEach(function (c) {
      var im = $('img', c);
      if (!im || c.classList.contains('p-cover--light')) return;
      gsap.fromTo(im, { yPercent: 0 }, { yPercent: -16.6, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from(c, { clipPath: 'inset(12% 6% 12% 6% round 8px)', duration: 1.4, ease: 'power4.inOut', delay: 0.15 });
    });

    /* footer name */
    var big = $('.foot__big');
    if (big) gsap.from(big, { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: big, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* ---------------- intro: preloader or page curtain ---------------- */
  function heroIn(delay) {
    var name = $('[data-hero-name]');
    if (!name) return;
    var fades = $$('[data-hero-fade]');
    gsap.set([name].concat(fades), { visibility: 'visible' });
    var tl = gsap.timeline({ delay: delay || 0 });
    if (SplitText) {
      var sp = SplitText.create(name, { type: 'chars', mask: 'chars' });
      tl.from(sp.chars, { yPercent: 115, duration: 1.15, ease: 'power4.out', stagger: 0.035 }, 0);
    } else {
      tl.from(name, { yPercent: 20, opacity: 0, duration: 1 }, 0);
    }
    tl.from(fades, { opacity: 0, y: 22, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.35)
      .from('.hero__canvas', { opacity: 0, scale: 0.92, duration: 1.6, ease: 'power3.out' }, 0.1);
  }
  function intro() {
    if (!motion) return;
    var pre = $('.preloader');
    if (root.classList.contains('show-preloader') && pre) {
      var count = $('.preloader__count', pre), o = { v: 0 };
      if (lenis) lenis.stop();
      gsap.timeline({ onComplete: function () { root.classList.remove('show-preloader'); gsap.set(pre, { clearProps: 'all' }); if (lenis) lenis.start(); } })
        .to(o, { v: 100, duration: 0.8, ease: 'power2.inOut', onUpdate: function () { count.textContent = ('00' + Math.round(o.v)).slice(-3); } }, 0)
        .to('.preloader__bar i', { scaleX: 1, duration: 0.8, ease: 'power2.inOut' }, 0)
        .to('.preloader__inner', { yPercent: -40, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0.82)
        .to(pre, { yPercent: -100, duration: 0.75, ease: 'power4.inOut' }, 0.9)
        .add(function () { heroIn(0); }, 1.05);
    } else if (root.classList.contains('from-nav') && curtain) {
      gsap.fromTo(curtain, { y: 0, yPercent: 0 }, { yPercent: -101, duration: 0.75, ease: 'power4.inOut', delay: 0.05,
        onComplete: function () { root.classList.remove('from-nav'); gsap.set(curtain, { y: 0, yPercent: 101 }); } });
      heroIn(0.3);
    } else {
      heroIn(0.05);
    }
    if (curtain && !root.classList.contains('from-nav')) gsap.set(curtain, { y: 0, yPercent: 101 });
  }

  /* ---------------- backgrounds: hero video and faint section pictures ---------------- */
  function initBackgrounds() {
    var bgs = $$('[data-bg]');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-near'); io.unobserve(en.target); } });
      }, { rootMargin: '60% 0px' });
      bgs.forEach(function (b) { io.observe(b); });
    } else { bgs.forEach(function (b) { b.classList.add('is-near'); }); }

    var box = $('[data-hero-bg]'), v = box && $('video', box);
    var conn = navigator.connection || {};
    /* The poster stays on its own for reduced motion, Save-Data and phones. */
    if (!v || reduced || conn.saveData || window.innerWidth < 760 || !v.canPlayType) return;
    function start() {
      ['webm', 'mp4'].forEach(function (t) {
        var src = d.createElement('source');
        src.src = v.getAttribute('data-' + t); src.type = 'video/' + t;
        v.appendChild(src);
      });
      v.addEventListener('playing', function () { box.classList.add('is-playing'); }, { once: true });
      v.load();
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    var later = function () { setTimeout(start, 900); };
    if (d.readyState === 'complete') later(); else window.addEventListener('load', later);
  }

  /* ---------------- lightbox ---------------- */
  function initLightbox() {
    var dlg = $('[data-lightbox]'), btns = $$('[data-lb]');
    if (!dlg || !btns.length || !dlg.showModal) return;
    var im = $('[data-lb-img]', dlg), cap = $('[data-lb-cap]', dlg), idx = 0;
    function show(i) {
      idx = (i + btns.length) % btns.length;
      var b = btns[idx], th = b.querySelector('img');
      im.src = b.getAttribute('data-lb'); im.alt = th ? th.alt : (b.getAttribute('data-alt') || '');
      cap.textContent = (idx + 1) + ' / ' + btns.length + '  ' + b.getAttribute('data-cap');
    }
    btns.forEach(function (b, i) { b.addEventListener('click', function () { show(i); dlg.showModal(); if (lenis) lenis.stop(); }); });
    $('[data-lb-close]', dlg).addEventListener('click', function () { dlg.close(); });
    $('[data-lb-prev]', dlg).addEventListener('click', function () { show(idx - 1); });
    $('[data-lb-next]', dlg).addEventListener('click', function () { show(idx + 1); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg || ev.target.classList.contains('lb__stage')) dlg.close(); });
    dlg.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') show(idx - 1); if (ev.key === 'ArrowRight') show(idx + 1); });
    dlg.addEventListener('close', function () { if (lenis) lenis.start(); btns[idx].focus(); });
  }

  /* ---------------- 3D pages in news posts: loaded only when asked for ---------------- */
  function initEmbeds() {
    $$('[data-embed-btn]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        var box = b.parentNode, f = d.createElement('iframe');
        f.src = box.getAttribute('data-embed');
        f.title = box.getAttribute('data-title');
        box.setAttribute('data-lenis-prevent', '');
        box.appendChild(f);
        b.remove();
        f.focus();
      });
    });
  }

  /* ---------------- start ---------------- */
  initClock();
  initLenis();
  initLinks();
  initNav(); initDropdowns();
  initBooking();
  initLightbox();
  initEmbeds();
  initBackgrounds();
  initHud();
  if (motion) {
    initMotion();
    initCursor();
    intro();
    window.addEventListener('load', function () {
      ScrollTrigger.refresh();
      if (location.hash) setTimeout(function () { goTo(location.hash, true); }, 60);
    });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  } else if (location.hash) {
    window.addEventListener('load', function () { goTo(location.hash, true); });
  }
  window.__siteReady = true;
})();
