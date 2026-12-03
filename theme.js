/* ==========================================================
   Theme helpers — Rotaract Club of SRCAS
   - Section reveal on scroll (fade + rise)
   - Polished mobile menu (animated icon, backdrop, Esc/outside to close)
   - Highlights the current page in the menu
   ========================================================== */
(function(){
  var root = document.documentElement;
  try { localStorage.removeItem('srcas-theme'); } catch(e){}
  root.removeAttribute('data-theme');

  function ready(fn){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fn); else fn(); }

  ready(function(){
    /* ---- Current page in menu ---- */
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('nav ul a').forEach(function(a){
      var href = (a.getAttribute('href')||'').split('#')[0].toLowerCase();
      if((href && href===page) || (page==='index.html' && (a.getAttribute('href')==='#top'))) a.classList.add('is-current');
    });

    /* ---- Mobile menu polish ---- */
    var nav = document.querySelector('nav'), ul = nav && nav.querySelector('ul'), btn = nav && nav.querySelector('.nav-toggle');
    if(nav && ul && btn){
      var bd = document.createElement('div'); bd.className='nav-backdrop'; document.body.appendChild(bd);
      btn.setAttribute('aria-expanded','false');
      var sync = function(){
        var open = ul.classList.contains('open');
        btn.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        bd.classList.toggle('show', open);
      };
      new MutationObserver(sync).observe(ul,{attributes:true, attributeFilter:['class']});
      var close = function(){ ul.classList.remove('open'); };
      bd.addEventListener('click', close);
      document.addEventListener('keydown', function(e){ if(e.key==='Escape') close(); });
      ul.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', close); });
      window.addEventListener('resize', function(){ if(window.innerWidth>860) close(); });
    }

    /* ---- Section reveal ---- */
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce || !('IntersectionObserver' in window)) return;
    var targets = document.querySelectorAll('section, .slogan-band, .page-header > *, footer .footer-box');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('rv-in'); io.unobserve(en.target); } });
    },{ threshold:0.08, rootMargin:'0px 0px -6% 0px' });
    targets.forEach(function(el){
      var r = el.getBoundingClientRect();
      if(r.top < window.innerHeight*0.95) return;      /* already on screen: show at once */
      el.classList.add('rv'); io.observe(el);
    });
    /* safety net: never leave anything hidden */
    setTimeout(function(){ document.querySelectorAll('.rv:not(.rv-in)').forEach(function(el){
      if(el.getBoundingClientRect().top < window.innerHeight) el.classList.add('rv-in'); }); }, 2500);
  });
})();
