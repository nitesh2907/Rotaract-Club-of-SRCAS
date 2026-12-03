/* ==========================================================
   Page transitions — Rotaract Club of SRCAS (Royal Navy & Gold, fast)
   1) "Golden Gear Iris" — between pages of the site:
        • Click a link  → a gold-edged navy GEAR spins out from the
          point you clicked and covers the screen, the Rotary wheel
          spins in the middle with the name of the page you're going to.
        • New page opens → the gear spins back and shrinks into the
          centre, revealing the page.
   2) "Forge & Rise" intro video — only when someone opens a page
      directly (typing the URL, a shared link, refresh). Skippable.
   Load in <head> WITHOUT defer so the page never flashes before the overlay.
   To send someone to a page from JavaScript with the transition: ptGo('events.html')
   ========================================================== */
(function () {
  var BASE = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^\/]*$/, '') : '';
  })();
  var VIDEO = BASE + 'assets/transition/forge-intro'; // .mp4 + .webm
  var POSTER = BASE + 'assets/transition/forge-poster.jpg';
  var GEAR = BASE + 'assets/gear-cursor-logo.png';     // gold Rotary wheel
  var MAX_MS = 9000; // video safety net
  var Z = 999990;     // just below the gear cursor
  var KEY = 'rt-pt-next';

  // 👉 Names shown during the transition. Add new pages here.
  var NAMES = {
    'index': 'Home', '': 'Home', 'about': 'About Us', 'team': 'Our Team',
    'events': 'Events', 'courses': 'Courses', 'games': 'Games',
    'donate': 'Donate', 'join': 'Join Us',
    'arrow-puzzle': 'Arrow Puzzle', 'ball-sort-puzzle': 'Ball Sort'
  };

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ---------- the gear shape (24 teeth, like the Rotary wheel) ---------- */
  var TEETH = 24, TOOTH = 0.09;          // tooth height as a share of the radius
  function gearClip(cx, cy, r, rot) {
    if (r <= 0.5) return 'circle(0px at ' + cx + 'px ' + cy + 'px)';
    var pts = [], step = Math.PI * 2 / TEETH, rIn = r * (1 - TOOTH);
    for (var i = 0; i < TEETH; i++) {
      var a = rot + i * step;
      var q = [[a, rIn], [a + step * 0.18, r], [a + step * 0.5, r], [a + step * 0.68, rIn]];
      for (var j = 0; j < 4; j++)
        pts.push((cx + Math.cos(q[j][0]) * q[j][1]).toFixed(1) + 'px ' + (cy + Math.sin(q[j][0]) * q[j][1]).toFixed(1) + 'px');
    }
    return 'polygon(' + pts.join(',') + ')';
  }
  // smooth in-out (quartic)
  function ease(t) { return t < .5 ? 8 * t * t * t * t : 1 - 8 * Math.pow(1 - t, 4); }
  function tween(dur, delay, fn) {
    return new Promise(function (res) {
      var t0 = null;
      function f(now) {
        if (t0 === null) t0 = now + delay;
        var k = Math.min(1, Math.max(0, (now - t0) / dur));
        fn(ease(k));
        if (k < 1) requestAnimationFrame(f); else res();
      }
      requestAnimationFrame(f);
    });
  }

  var css =
    'html.pt-cover{background:#070d1c}' +
    'html.pt-cover body{visibility:hidden}' +
    /* video intro */
    '.pt-overlay{position:fixed;inset:0;z-index:' + Z + ';background:#070d1c;opacity:1;transition:opacity .8s ease;visibility:visible}' +
    '.pt-overlay.pt-hide{opacity:0;pointer-events:none}' +
    '.pt-overlay video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;background:#070d1c}' +
    '.pt-skip{position:absolute;right:22px;bottom:22px;font:600 12px/1 Jost,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#f3dca0;background:rgba(0,0,0,.35);border:1px solid rgba(243,220,160,.55);padding:10px 16px;border-radius:999px;cursor:pointer;backdrop-filter:blur(4px);transition:background .2s}' +
    '.pt-skip:hover{background:rgba(243,220,160,.18)}' +
    /* gear iris */
    '.gi{position:fixed;inset:0;z-index:' + Z + ';pointer-events:all;overflow:hidden;visibility:visible}' +
    '.gi-gear{position:absolute;inset:0;clip-path:circle(0px at 50% 50%)}' +
    '.gi-gold{background:linear-gradient(135deg,#f7dc8a,#c9a227 40%,#9a7614 65%,#e8c26a)}' +
    '.gi-navy{background:radial-gradient(circle at 50% 50%,#1e3260 0%,#1a2a4f 18%,#0f1a33 32%,#070d1c 48%)}' +
    '.gi-navy::after{content:"";position:absolute;inset:0;opacity:.5;' +
      'background:repeating-radial-gradient(circle at 50% 50%,transparent 0 46px,rgba(232,194,106,.07) 46px 47px)}' +
    '.gi-stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;pointer-events:none}' +
    '.gi-wheel{position:relative;width:clamp(110px,16vmin,170px);aspect-ratio:1}' +
    '.gi-wheel img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 18px rgba(232,194,106,.45));animation:gi-spin 2.4s linear infinite}' +
    '.gi-wheel::before{content:"";position:absolute;inset:-22%;border-radius:50%;border:1px dashed rgba(232,194,106,.55);animation:gi-spin 9s linear infinite reverse}' +
    '.gi-wheel::after{content:"";position:absolute;inset:-36%;border-radius:50%;border:1px solid rgba(232,194,106,.18)}' +
    '.gi-eyebrow{font:600 11px/1 Jost,system-ui,sans-serif;letter-spacing:.42em;text-transform:uppercase;color:#e8c26a;opacity:.85;margin-top:18px}' +
    '.gi-name{font:italic 600 clamp(30px,5.4vw,58px)/1.05 "Playfair Display",Georgia,serif;color:#f6f1e4;letter-spacing:.01em;display:flex;white-space:pre}' +
    '.gi-name span{display:inline-block}' +
    '.gi-line{width:clamp(120px,18vw,220px);height:1px;background:rgba(232,194,106,.22);position:relative;overflow:hidden}' +
    '.gi-line::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,#e8c26a,transparent);transform:translateX(-100%);animation:gi-load 1.1s ease-in-out infinite}' +
    '@keyframes gi-spin{to{transform:rotate(360deg)}}' +
    '@keyframes gi-load{to{transform:translateX(100%)}}';
  var st = document.createElement('style');
  st.id = 'pt-style';
  st.textContent = css;
  (document.head || root).appendChild(st);

  /* ---------- helpers ---------- */
  function pageKey(url) {
    var path = url.pathname.replace(/\/+$/, '/');
    var file = path.split('/').pop();
    return decodeURIComponent(file.replace(/\.html?$/i, '')).toLowerCase();
  }
  function nameFor(url, fallback) {
    var k = pageKey(url);
    if (NAMES.hasOwnProperty(k)) return NAMES[k];
    return (fallback || k || 'Home').trim().slice(0, 28);
  }
  function anim(el, frames, opts) {
    if (!el.animate) { var last = frames[frames.length - 1]; for (var p in last) el.style[p] = last[p]; return { finished: Promise.resolve() }; }
    return el.animate(frames, opts);
  }

  // Builds the overlay. cx/cy = centre of the gear in px, size = so the gear covers the screen
  function buildIris(label, cx, cy) {
    var w = innerWidth, h = innerHeight;
    var far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy));
    var R = Math.ceil(far / (1 - TOOTH) * 1.06);       // valleys still clear the far corner

    var o = document.createElement('div');
    o.className = 'gi';
    o.setAttribute('aria-hidden', 'true');

    function gear(cls, scale) {
      var g = document.createElement('div');
      g.className = 'gi-gear ' + cls;
      g._r = R * scale;
      g.set = function (k, rot) {            // k: 0 → closed, 1 → full screen
        var c = gearClip(cx, cy, g._r * k, rot);
        g.style.clipPath = c; g.style.webkitClipPath = c;
      };
      o.appendChild(g);
      return g;
    }
    var gold = gear('gi-gold', 1.0);
    var violet = gear('gi-navy', 0.985);
    violet.style.background = 'radial-gradient(circle at ' + cx + 'px ' + cy + 'px,#1e3260 0,#1a2a4f 12%,#0f1a33 30%,#070d1c 55%)';

    var stage = document.createElement('div');
    stage.className = 'gi-stage';
    stage.innerHTML =
      '<div class="gi-wheel"><img alt="" src="' + GEAR + '"></div>' +
      '<div class="gi-eyebrow">Rotaract Club of SRCAS</div>' +
      '<div class="gi-name"></div>' +
      '<div class="gi-line"></div>';
    var nameEl = stage.querySelector('.gi-name');
    var letters = [];
    String(label).split('').forEach(function (ch) {
      var s = document.createElement('span');
      s.textContent = ch;
      nameEl.appendChild(s);
      letters.push(s);
    });
    o.appendChild(stage);
    document.body.appendChild(o);

    return {
      el: o, gold: gold, violet: violet, stage: stage, letters: letters,
      wheel: stage.querySelector('.gi-wheel'),
      rest: [stage.querySelector('.gi-eyebrow'), stage.querySelector('.gi-line')]
    };
  }

  /* ---------- LEAVE: click → gear spins out from the click ---------- */
  var leaving = false;
  function leave(href, label, x, y) {
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem(KEY, JSON.stringify({ label: label, t: Date.now() })); } catch (e) {}

    var go = function () { location.href = href; };
    if (reduce || !document.body) return go();

    if (x == null) { x = innerWidth / 2; y = innerHeight / 2; }
    var I = buildIris(label, x, y);

    I.gold.set(0, 0); I.violet.set(0, 0);
    tween(420, 0, function (k) { I.gold.set(k, -2.4 * (1 - k)); });
    tween(420, 60, function (k) { I.violet.set(k, -2.8 * (1 - k)); });

    anim(I.wheel, [{ opacity: 0, transform: 'scale(.3) rotate(-180deg)' }, { opacity: 1, transform: 'scale(1) rotate(0)' }],
      { duration: 360, delay: 220, easing: 'cubic-bezier(.2,.9,.25,1.15)', fill: 'both' });
    I.rest.forEach(function (el, i) {
      anim(el, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, delay: 300 + i * 60, easing: 'ease-out', fill: 'both' });
    });
    I.letters.forEach(function (s, i) {
      anim(s, [{ opacity: 0, transform: 'translateY(.55em) rotate(8deg)' }, { opacity: 1, transform: 'none' }],
        { duration: 280, delay: 300 + i * 18, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
    });

    // navigate once the screen is covered and the name has landed
    setTimeout(go, Math.min(800, 560 + I.letters.length * 18));
  }
  window.ptGo = function (href) {
    var u = new URL(href, location.href);
    leave(u.href, nameFor(u));
  };

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.target && a.target !== '_self') return;          // opens a new tab
    if (a.hasAttribute('download') || a.hasAttribute('data-no-transition')) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#' || /^(mailto|tel|javascript|sms|whatsapp):/i.test(raw)) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin) return;               // external site
    if (!/(\.html?$|\/$)/i.test(u.pathname)) return;         // PDFs, images, etc.
    if (u.pathname === location.pathname && u.search === location.search && u.hash) return; // same page anchor
    e.preventDefault();
    leave(u.href, nameFor(u, a.textContent), e.clientX || null, e.clientY || null);
  }, true);

  /* ---------- ARRIVE: gear spins back into the centre ---------- */
  var arriving = null;
  try {
    var raw = sessionStorage.getItem(KEY);
    if (raw) {
      sessionStorage.removeItem(KEY);
      var d = JSON.parse(raw);
      if (d && Date.now() - d.t < 15000) arriving = d;
    }
  } catch (e) {}

  if (reduce) { /* show page straight away */ }
  else {
    var seen = false; try { seen = sessionStorage.getItem('rt-intro-seen') === '1'; sessionStorage.setItem('rt-intro-seen','1'); } catch (e) {}
    var start = arriving ? arrive : (seen ? null : playIntro);
    if (!start) { /* intro already watched this visit: show page at once */ }
    else { root.classList.add('pt-cover'); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
  }
  function uncover() { root.classList.remove('pt-cover'); }

  function arrive() {
    var I = buildIris(arriving.label, innerWidth / 2, innerHeight / 2);
    I.gold.set(1, 0); I.violet.set(1, 0);
    uncover();
    var t0 = Date.now(), fired = false;
    function out() {
      if (fired) return; fired = true;
      var wait = Math.max(0, 120 - (Date.now() - t0));     // let the name be read for a moment
      setTimeout(function () {
        I.letters.forEach(function (s, i) {
          anim(s, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-.5em) rotate(-6deg)' }],
            { duration: 220, delay: i * 12, easing: 'ease-in', fill: 'both' });
        });
        I.rest.forEach(function (el) { anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }); });
        anim(I.wheel, [{ transform: 'scale(1) rotate(0)', opacity: 1 }, { transform: 'scale(.15) rotate(300deg)', opacity: 0 }],
          { duration: 380, delay: 60, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'both' });

        tween(480, 120, function (k) { I.violet.set(1 - k, 3 * k); });
        tween(480, 180, function (k) { I.gold.set(1 - k, 2.6 * k); }).then(function () {
          if (I.el.parentNode) I.el.parentNode.removeChild(I.el);
        });
        setTimeout(function () { I.el.style.pointerEvents = 'none'; }, 350);
        setTimeout(function () { if (I.el.parentNode) I.el.parentNode.removeChild(I.el); }, 2500); // safety
      }, wait);
    }
    // reveal as soon as the page is ready (photos keep loading underneath)
    out();
  }

  /* ---------- Direct visit: "Forge & Rise" intro video ---------- */
  function playIntro() {
    var o = document.createElement('div');
    o.className = 'pt-overlay';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Rise of Resurgence intro');

    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.autoplay = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('autoplay', '');
    v.preload = 'auto';
    v.poster = POSTER;
    [['mp4', 'video/mp4'], ['webm', 'video/webm']].forEach(function (t) {
      var so = document.createElement('source');
      so.src = VIDEO + '.' + t[0]; so.type = t[1];
      v.appendChild(so);
    });

    var skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'pt-skip'; skip.textContent = 'Skip Intro';

    o.appendChild(v); o.appendChild(skip);
    document.body.appendChild(o);
    uncover();

    var done = false;
    function finish() {
      if (done) return; done = true;
      document.removeEventListener('keydown', onKey);
      o.classList.add('pt-hide');
      setTimeout(function () {
        try { v.pause(); } catch (e) {}
        if (o.parentNode) o.parentNode.removeChild(o);
      }, 850);
    }
    function onKey(e) { if (e.key === 'Escape') finish(); }

    skip.addEventListener('click', function (e) { e.stopPropagation(); finish(); });
    o.addEventListener('click', finish);
    document.addEventListener('keydown', onKey);
    v.addEventListener('ended', finish);
    var lastSrc = v.querySelector('source:last-of-type');
    if (lastSrc) lastSrc.addEventListener('error', finish);
    v.addEventListener('error', finish);

    var p = v.play();
    if (p && p.catch) p.catch(finish);
    setTimeout(finish, MAX_MS);
  }

  // Back/forward button: clear any leftover overlay
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    leaving = false;
    uncover();
    var list = document.querySelectorAll('.pt-overlay, .gi');
    for (var i = 0; i < list.length; i++) list[i].parentNode.removeChild(list[i]);
  });
})();
