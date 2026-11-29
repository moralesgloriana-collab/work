/* Gloriana Morales — portfolio interactions, v2 (no dependencies) */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var easeIO = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* ────────────────────────────────────────────────────────────────────────
     Threads: the site's motif. Lines arrive tangled and are combed straight
     by the visitor (cursor lens, scrolling, or choosing a step).
     modes: hero  — tangled on the left, ordered on the right
            calm  — mostly ordered, gentle swell
            panel — uniform, tangle eased toward a target
     ──────────────────────────────────────────────────────────────────────── */
  function Threads(canvas, opts) {
    var o = Object.assign({ mode: 'hero', count: 64, band: [.1, .9], amp: .3, brassEvery: 7, lens: .15 }, opts || {});
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = 1, running = false, visible = true, raf = 0;
    var self = this;
    this.tangle = o.mode === 'calm' ? 1 : 1;
    this.target = this.tangle;
    var m = { x: -9999, y: -9999, s: 0, on: false };
    var seeds = [];
    function seed(n) {
      seeds = [];
      for (var i = 0; i < n; i++) seeds.push([Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28, .7 + Math.random() * .6]);
    }
    var count = (window.innerWidth < 760) ? Math.round(o.count * .55) : o.count;
    seed(count);

    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw(performance.now());
    }

    function draw(t) {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      var n = seeds.length, y0 = H * o.band[0], y1 = H * o.band[1];
      var gap = (y1 - y0) / Math.max(1, n - 1);
      var A = H * o.amp, R = Math.max(W, H) * o.lens, R2 = 2 * R * R;
      var step = W < 700 ? 8 : 10;
      var gPearl = ctx.createLinearGradient(0, 0, W, 0);
      var gBrass = ctx.createLinearGradient(0, 0, W, 0);
      var clar = 1 - self.tangle;
      if (o.mode === 'hero') {
        gPearl.addColorStop(0, 'rgba(231,232,226,' + (.1 + .06 * clar) + ')');
        gPearl.addColorStop(.55, 'rgba(231,232,226,' + (.16 + .06 * clar) + ')');
        gPearl.addColorStop(1, 'rgba(231,232,226,.30)');
        gBrass.addColorStop(0, 'rgba(196,170,120,.28)');
        gBrass.addColorStop(1, 'rgba(196,170,120,.75)');
      } else {
        var a = o.mode === 'calm' ? .16 : .14 + .16 * clar;
        gPearl.addColorStop(0, 'rgba(231,232,226,' + a + ')');
        gPearl.addColorStop(1, 'rgba(231,232,226,' + (a + .06) + ')');
        gBrass.addColorStop(0, 'rgba(196,170,120,.45)');
        gBrass.addColorStop(1, 'rgba(196,170,120,.8)');
      }
      ctx.lineWidth = 1;
      for (var i = 0; i < n; i++) {
        var s = seeds[i], base = y0 + i * gap;
        var brass = o.brassEvery && (i % o.brassEvery === 3);
        ctx.strokeStyle = brass ? gBrass : gPearl;
        ctx.lineWidth = brass ? 1.25 : 1;
        ctx.beginPath();
        for (var x = -20; x <= W + 20; x += step) {
          var u = x / W, local;
          if (o.mode === 'hero') local = 1 - smooth(.26, .94, u);
          else if (o.mode === 'calm') local = .22 + .1 * Math.sin(u * 3 + t * .0002);
          else local = 1;
          if (m.s > .001) {
            var dx = x - m.x, dy = base - m.y;
            local *= 1 - .96 * m.s * Math.exp(-(dx * dx + dy * dy) / R2);
          }
          var T = (o.mode === 'calm' ? 1 : self.tangle) * local;
          var wave =
            .62 * Math.sin(u * 7.5 * s[3] + s[0] + t * .00042) +
            .44 * Math.sin(u * 15.0 + s[1] - t * .00061) +
            .34 * Math.sin(u * 3.1 + s[2] + t * .00023 + i * .05);
          var breath = 1.6 * Math.sin(u * 5 + t * .0007 + i * .32);
          var y = base + T * A * wave + breath;
          if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    function frame(t) {
      raf = 0;
      self.tangle = lerp(self.tangle, self.target, .06);
      m.s = lerp(m.s, m.on ? 1 : 0, .08);
      draw(t);
      if (running && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function start() { if (reduce) { draw(performance.now()); return; } running = true; if (!raf) raf = requestAnimationFrame(frame); }

    this.set = function (v, immediate) { self.target = v; if (immediate || reduce) { self.tangle = v; draw(performance.now()); } };

    var host = o.pointerHost || canvas.parentElement;
    host.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.on = true;
      if (reduce) { m.s = 1; draw(performance.now()); }
    });
    host.addEventListener('pointerleave', function () { m.on = false; if (reduce) { m.s = 0; draw(performance.now()); } });

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
    resize(); start();
  }
  window.Threads = Threads;

  /* ── Page transition curtain ───────────────────────────────────────── */
  var curtain = $('.curtain');
  if (curtain && !reduce) {
    try {
      if (sessionStorage.getItem('gm-curtain')) {
        sessionStorage.removeItem('gm-curtain');
        curtain.classList.add('is-held');
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          curtain.classList.remove('is-held'); curtain.classList.add('is-out');
        }); });
      }
    } catch (e) {}
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto|tel):/.test(href)) return;
      var url = new URL(a.href, location.href);
      if (url.protocol !== location.protocol || url.host !== location.host) return;
      if (url.pathname === location.pathname) return;
      e.preventDefault();
      try { sessionStorage.setItem('gm-curtain', '1'); } catch (err) {}
      curtain.classList.remove('is-out'); curtain.classList.add('is-in');
      setTimeout(function () { location.href = a.href; }, 520);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) curtain.className = 'curtain'; });
  }

  /* ── Header ────────────────────────────────────────────────────────── */
  var header = $('.site-header');
  function onScrollHeader() { if (header) header.classList.toggle('is-floating', window.scrollY > 30); }
  onScrollHeader();

  var nav = $('.nav'), pill = $('.nav-pill');
  function movePill(a) {
    if (!pill) return;
    if (!a) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1; pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  if (nav) {
    var navLinks = $$('a[href^="#"]', nav);
    var bySection = {};
    navLinks.forEach(function (a) { bySection[a.getAttribute('href').slice(1)] = a; });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting) {
            navLinks.forEach(function (l) { l.classList.remove('is-active'); });
            var a = bySection[en.target.id]; if (a) { a.classList.add('is-active'); movePill(a); }
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(bySection).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
      var opener = $('[data-opener]');
      if (opener) new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && es[0].intersectionRatio > .5) { navLinks.forEach(function (l) { l.classList.remove('is-active'); }); movePill(null); }
      }, { threshold: [.5] }).observe(opener);
    }
    var cur = $('.nav a.is-active'); if (cur) movePill(cur);
  }

  /* ── Hero: scroll to untangle ──────────────────────────────────────── */
  var heroCanvas = $('.hero .threads'), heroThreads = null;
  var pin = $('.hero-pin'), cueFill = $('.scrollcue-fill'), cueText = $('[data-cue-text]'), cueNum = $('[data-cue-num]');
  if (heroCanvas) heroThreads = new Threads(heroCanvas, { mode: 'hero', count: 70, band: [.06, .94], amp: .3, lens: .14, pointerHost: $('.hero') });
  function onScrollHero() {
    if (!pin || !heroThreads) return;
    var range = pin.offsetHeight - window.innerHeight;
    var p = range > 0 ? clamp((window.scrollY - pin.offsetTop) / range, 0, 1) : 0;
    heroThreads.set(1 - easeIO(p), reduce);
    if (cueFill) cueFill.style.transform = 'scaleX(' + p + ')';
    if (cueNum) cueNum.textContent = Math.round(p * 100) + '%';
    if (cueText) cueText.textContent = p > .97 ? 'Untangled' : 'Scroll to untangle';
  }

  /* ── Reading progress (case study) ─────────────────────────────────── */
  var progress = $('.progress');
  function onScrollProgress() {
    if (!progress) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (h > 0 ? window.scrollY / h : 0) + ')';
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; onScrollHeader(); onScrollHero(); onScrollProgress(); });
  }, { passive: true });
  onScrollHero(); onScrollProgress();

  /* ── Clocks ────────────────────────────────────────────────────────── */
  function tick() {
    var t = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Costa_Rica' }).format(new Date()).toLowerCase();
    $$('[data-clock]').forEach(function (el) { el.textContent = t; });
    var diff = (-new Date().getTimezoneOffset() + 360) / 60; // Costa Rica is UTC-6 all year
    var msg = diff === 0 ? 'Same time zone as you'
      : Math.abs(diff) + (Math.abs(diff) === 1 ? ' hour ' : ' hours ') + (diff > 0 ? 'behind you' : 'ahead of you');
    $$('[data-tzdiff]').forEach(function (el) { el.textContent = msg; });
  }
  tick(); setInterval(tick, 20000);
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ── Data sketches ─────────────────────────────────────────────────── */
  $$('.dots[data-n]').forEach(function (d) {
    var n = +d.getAttribute('data-n'), f = document.createDocumentFragment();
    for (var i = 0; i < n; i++) { var el = document.createElement('i'); el.style.setProperty('--i', i); f.appendChild(el); }
    d.appendChild(f);
  });
  var vizEls = $$('.viz');
  if ('IntersectionObserver' in window && !reduce) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); vio.unobserve(en.target); } });
    }, { threshold: .4 });
    vizEls.forEach(function (v) { vio.observe(v); });
  } else vizEls.forEach(function (v) { v.classList.add('is-in'); });

  /* ── Cursor label ──────────────────────────────────────────────────── */
  var cursor = $('.cursor');
  if (cursor && finePointer && !reduce) {
    var cx = 0, cy = 0, tx = 0, ty = 0, cRaf = 0;
    var loop = function () {
      cx = lerp(cx, tx, .2); cy = lerp(cy, ty, .2);
      cursor.style.transform = 'translate3d(' + (cx + 18) + 'px,' + (cy + 18) + 'px,0)';
      cRaf = (Math.abs(cx - tx) + Math.abs(cy - ty) > .3) ? requestAnimationFrame(loop) : 0;
    };
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!cRaf) cRaf = requestAnimationFrame(loop);
      var t = e.target.closest && e.target.closest('[data-cursor]');
      if (t) { cursor.firstChild.textContent = t.getAttribute('data-cursor'); cursor.classList.add('is-on'); }
      else cursor.classList.remove('is-on');
    });
    document.addEventListener('pointerleave', function () { cursor.classList.remove('is-on'); });
  }

  /* ── Work explorer ─────────────────────────────────────────────────── */
  var explorer = $('.explorer');
  if (explorer) {
    var grid = $('.projects', explorer), list = $('.plist', explorer);
    var cards = $$('.card', grid), seg = $('.seg', explorer), ind = $('.seg-ind', explorer);
    var segBtns = $$('button', seg), viewBtns = $$('.views button', explorer), note = $('[data-shown]', explorer);
    var arrow = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5"/></svg>';

    cards.forEach(function (c, i) {
      c.style.viewTransitionName = 'card-' + i;
      var a = $('a', c), li = document.createElement('li');
      li.className = 'prow'; li.setAttribute('data-cat', c.getAttribute('data-cat'));
      li.innerHTML = '<a href="' + a.getAttribute('href') + '" data-img="' + $('img', c).getAttribute('src') + '">' +
        '<span class="prow-title">' + $('.card-title', c).textContent + '</span>' +
        '<span class="prow-client">' + c.getAttribute('data-client') + '</span>' +
        '<span class="prow-cat">' + c.getAttribute('data-catlabel') + '</span>' + arrow + '</a>';
      list.appendChild(li);
    });
    var rows = $$('.prow', list);

    function placeInd() {
      var b = $('button[aria-pressed="true"]', seg); if (!b || !ind) return;
      ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + b.offsetLeft + 'px)';
    }
    function withTransition(fn) {
      if (document.startViewTransition && !reduce) document.startViewTransition(fn); else fn();
    }
    function applyFilter(f) {
      var shown = 0;
      cards.forEach(function (c) { var on = f === 'all' || c.getAttribute('data-cat') === f; c.hidden = !on; if (on) shown++; });
      rows.forEach(function (r) { r.hidden = !(f === 'all' || r.getAttribute('data-cat') === f); });
      grid.classList.toggle('is-all', f === 'all');
      grid.setAttribute('data-filter', f);
      if (note) note.textContent = 'Showing ' + shown + ' of ' + cards.length;
    }
    segBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-pressed') === 'true') return;
        segBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        placeInd();
        withTransition(function () { applyFilter(b.getAttribute('data-filter')); });
      });
    });
    viewBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        viewBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        withTransition(function () { explorer.classList.toggle('is-list', b.getAttribute('data-view') === 'list'); });
      });
    });
    placeInd();
    window.addEventListener('resize', placeInd);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeInd);

    // floating preview for list rows
    var prev = $('.preview'), pimg = prev && $('img', prev);
    if (prev && finePointer && !reduce) {
      var px = 0, py = 0, qx = 0, qy = 0, pRaf = 0;
      var ploop = function () {
        px = lerp(px, qx, .14); py = lerp(py, qy, .14);
        prev.style.transform = 'translate3d(' + (px + 28) + 'px,' + (py - 120) + 'px,0)';
        pRaf = (Math.abs(px - qx) + Math.abs(py - qy) > .3) ? requestAnimationFrame(ploop) : 0;
      };
      list.addEventListener('pointermove', function (e) {
        qx = e.clientX; qy = e.clientY;
        if (!prev.classList.contains('is-on')) { px = qx; py = qy; }
        if (!pRaf) pRaf = requestAnimationFrame(ploop);
        var a = e.target.closest('a[data-img]');
        if (a) { if (pimg.getAttribute('src') !== a.getAttribute('data-img')) pimg.src = a.getAttribute('data-img'); prev.classList.add('is-on'); }
        else prev.classList.remove('is-on');
      });
      list.addEventListener('pointerleave', function () { prev.classList.remove('is-on'); });
    }
  }

  /* ── Approach tabs ─────────────────────────────────────────────────── */
  var tablist = $('[role="tablist"]');
  if (tablist) {
    var tabs = $$('[role="tab"]', tablist);
    var stageCanvas = $('.stage canvas'), meter = $('.stage-meter i'), meterNum = $('[data-clarity]');
    var stageThreads = stageCanvas ? new Threads(stageCanvas, { mode: 'panel', count: 26, band: [.18, .86], amp: .26, brassEvery: 6, lens: .22 }) : null;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab, p = document.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
        if (p) { p.hidden = !on; if (on) { p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering'); } }
      });
      var lvl = +tab.getAttribute('data-tangle');
      if (stageThreads) stageThreads.set(lvl);
      if (meter) meter.style.transform = 'scaleX(' + (1 - lvl) + ')';
      if (meterNum) meterNum.textContent = Math.round((1 - lvl) * 100) + '%';
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, j = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % tabs.length;
        if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (k === 'Home') j = 0; if (k === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
    var first = $('[aria-selected="true"]', tablist) || tabs[0];
    if (stageThreads) stageThreads.set(+first.getAttribute('data-tangle'), true);
    select(first);
  }

  /* ── Ambient threads (contact, case study hero) ────────────────────── */
  $$('canvas.threads[data-calm]').forEach(function (c) {
    new Threads(c, { mode: 'calm', count: +(c.getAttribute('data-count') || 40), band: [.08, .92], amp: .22, brassEvery: 9, lens: .16 });
  });

  /* ── Copy email ────────────────────────────────────────────────────── */
  var toast = $('.toast'), toastT = 0;
  function showToast(msg) {
    if (!toast) return;
    toast.lastChild.textContent = msg; toast.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 2400);
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy');
      var done = function () { showToast('Email address copied'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(done, fallback); else fallback();
      function fallback() {
        var ta = document.createElement('textarea'); ta.value = v; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = 0;
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { showToast('Copy failed. The address is ' + v); }
        document.body.removeChild(ta);
      }
    });
  });

  /* ── Case study: section index ─────────────────────────────────────── */
  var toc = $('.toc');
  if (toc) {
    var tocLinks = $$('a', toc), body = $('.cs-body'), endEl = $('.next');
    var map = {}; tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    function tocVisibility() {
      var b = body.getBoundingClientRect(), e = endEl ? endEl.getBoundingClientRect() : { top: 1e9 };
      toc.classList.toggle('is-on', b.top < window.innerHeight * .55 && e.top > window.innerHeight * .8);
    }
    window.addEventListener('scroll', tocVisibility, { passive: true }); tocVisibility();
    var tocObserver = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        tocLinks.forEach(function (l) { l.classList.remove('is-active'); });
        var a = map[en.target.id];
        if (a) { a.classList.add('is-active'); toc.scrollTo({ left: a.offsetLeft - 40, behavior: reduce ? 'auto' : 'smooth' }); }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) tocObserver.observe(el); });
  }

  /* ── Scrollable mockup hint ────────────────────────────────────────── */
  $$('.scroller').forEach(function (s) {
    s.addEventListener('scroll', function () { s.parentElement.classList.toggle('is-scrolled', s.scrollTop > 40); }, { passive: true });
  });

  /* ── Lightbox ──────────────────────────────────────────────────────── */
  var lb = $('.lightbox');
  if (lb && lb.showModal) {
    var shots = $$('[data-zoom]'), idx = 0;
    var lbImg = $('.lb-stage img', lb), lbCap = $('[data-lb-cap]', lb), lbCount = $('[data-lb-count]', lb);
    function show(i) {
      idx = (i + shots.length) % shots.length;
      var img = $('img', shots[idx]);
      lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
      var fc = shots[idx].closest('figure'); var cap = fc && $('figcaption', fc);
      lbCap.textContent = cap ? Array.prototype.map.call(cap.children, function (c) { return c.textContent.trim(); }).join('. ').replace('..', '.') : img.alt;
      lbCount.textContent = (idx + 1) + ' of ' + shots.length;
      lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
    }
    shots.forEach(function (s, i) { s.addEventListener('click', function () { show(i); lb.showModal(); }); });
    $('[data-lb-close]', lb).addEventListener('click', function () { lb.close(); });
    $('[data-lb-prev]', lb).addEventListener('click', function () { show(idx - 1); });
    $('[data-lb-next]', lb).addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    });
    $('.lb-stage', lb).addEventListener('click', function (e) { if (e.target === e.currentTarget) lb.close(); });
  }
})();
