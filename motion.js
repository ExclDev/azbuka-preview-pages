/* =========================================================
   Азбука Ремонта — слой движения (motion layer)
   GSAP 3 + ScrollTrigger + Lenis. Не меняет тексты и вёрстку:
   только добавляет движение поверх существующей страницы.
   С 06.12.2026 один язык движения (ревью award-design): появление блоков и строк заголовков ведёт CSS
   по view-timeline (base.css, раздел «Появление по прокрутке»), скриптов оно не ждёт. Здесь остались только
   эффекты, привязанные к прокрутке: уход первого экрана, параллакс фото, этапы, «Наши работы», шапка, подвал.
   ========================================================= */
(function () {
  'use strict';
  var root = document.documentElement;
  var pre = document.getElementById('moPre');

  /* Строки заголовков секций: маска .mo-line > .mo-in. Появление строк ведёт CSS (view-timeline), поэтому разметку
     ставим сразу, даже без GSAP и при reduced-motion (там CSS просто ничего не анимирует). */
  Array.prototype.forEach.call(document.querySelectorAll('.section-title, .consult-form-title, .sale-title'), function (h) {
    if (h.closest('.hero') || h.querySelector('.mo-line')) return;
    h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map(function (p) {
      return '<span class="mo-line"><span class="mo-in">' + p.trim() + '</span></span>';
    }).join('');
  });

  function bail() {
    clearTimeout(window.__moFailsafe);
    root.classList.remove('motion-pre');
    if (pre) pre.remove();
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    bail(); return;
  }

  /* Прогресс и надпись в подвале: где есть animation-timeline, их ведёт CSS (motion.css, editorial.css),
     где нет (Safari до 26, Firefox) — ScrollTrigger, как раньше. */
  var cssTl = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
  clearTimeout(window.__moFailsafe);
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('motion-on');

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------
     1. Инерционный скролл (Lenis) + синхронизация со ScrollTrigger
     --------------------------------------------------------- */
  var lenis = null;
  /* Lenis только там, где есть мышь или трекпад. На сенсорных экранах прокрутка родная: инерция пальца у системы своя,
     второй слой сглаживания поверх неё даёт рывки и лишнюю работу каждый кадр. */
  var touchOnly = window.matchMedia('(pointer: coarse), (hover: none)').matches;
  if (window.Lenis && !touchOnly) {
    lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 1,
      prevent: function (node) {
        // Внутри модалок и мобильного меню — родной скролл
        return !!(node && node.closest && node.closest(
          '.mobile-menu, .portfolio-modal, .popup, .popup-overlay, .modal, .lightbox, [data-lenis-prevent]'
        ));
      }
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);

    // Попапы сайта ставят html.scroll-locked — останавливаем инерцию
    new MutationObserver(function () {
      if (root.classList.contains('scroll-locked')) lenis.stop(); else lenis.start();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });

    // Плавные переходы по якорям сайта идут через Lenis
    var nativeScrollTo = window.scrollTo.bind(window);
    window.scrollTo = function (a, b) {
      if (a && typeof a === 'object' && a.behavior === 'smooth' && !root.classList.contains('scroll-locked')) {
        lenis.scrollTo(typeof a.top === 'number' ? a.top : window.pageYOffset, {
          duration: 1.5, easing: function (t) { return 1 - Math.pow(1 - t, 4); }
        });
        return;
      }
      return nativeScrollTo(a, b);
    };
  }

  /* ---------------------------------------------------------
     2. Первый экран: заголовок, плашки и кнопки стоят на месте с первой отрисовки
     --------------------------------------------------------- */
  var hero = $('.hero');
  var heroBg = $('.hero-bg-img');
  root.classList.remove('motion-pre');
  if (pre) pre.remove();

  /* --- Первый экран при прокрутке: уходит назад, «О компании» наезжает --- */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', function () {
    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: hero, start: 'top top', end: '+=100%',
        scrub: true, pin: true, pinSpacing: false, anticipatePin: 1
      }
    });
    tl.to(hero, { clipPath: 'inset(0% 2.5% 0% 2.5% round 22px)', ease: 'none' }, 0)
      .to(heroBg, { yPercent: 14, scale: 1.12, ease: 'none' }, 0)
      .to('.hero-content', { y: -140, opacity: 0, ease: 'none' }, 0);
    gsap.set(hero, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
  });
  mm.add('(max-width: 900px)', function () {
    gsap.to(heroBg, {
      yPercent: 18, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero-content', {
      y: -60, opacity: 0.2, ease: 'none',
      scrollTrigger: { trigger: hero, start: '30% top', end: 'bottom top', scrub: true }
    });
  });

  /* ---------------------------------------------------------
     5. «О компании»: фото медленно сдвигается внутри шторки (шторку и текст ведёт CSS)
     --------------------------------------------------------- */
  var aboutPic = $('.about-top .about-photo picture');
  if (aboutPic) {
    aboutPic.style.display = 'block';
    gsap.fromTo(aboutPic, { yPercent: -5 }, {
      yPercent: 5, ease: 'none',
      scrollTrigger: { trigger: '.about-top .about-photo', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  /* ---------------------------------------------------------
     8. Порядок работы: таймлайн с номерами, активная карточка,
        счётчик «шаг / 8» и шкала прогресса
     --------------------------------------------------------- */
  var procSec = $('.process');
  var steps = $$('.process-step');
  var stepsWrap = $('.process-steps');
  var drumCol = $('.ed-drum-col');
  var ticks = $$('.ed-ticks i');
  if (procSec && stepsWrap && steps.length) {
    procSec.classList.add('ed-steps');
    var tl = document.createElement('div');
    tl.className = 'ed-tl';
    tl.innerHTML = '<i></i>';
    stepsWrap.insertBefore(tl, stepsWrap.firstChild);
    steps.forEach(function (st) {
      var d = document.createElement('span');
      d.className = 'ed-dot';
      d.setAttribute('aria-hidden', 'true');
      d.textContent = st.getAttribute('data-num');
      st.appendChild(d);
    });
    gsap.to($('i', tl), {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: stepsWrap, start: 'top 55%', end: 'bottom 55%', scrub: true }
    });
    var cur = -1;
    var setStep = function (n) {
      if (n === cur) return;
      cur = n;
      steps.forEach(function (st, k) {
        st.classList.toggle('is-on', k === n);
        st.classList.toggle('is-done', k < n);
      });
      ticks.forEach(function (t, k) { t.classList.toggle('on', k <= n); });
      if (drumCol) gsap.to(drumCol, { yPercent: -100 / steps.length * n, duration: 0.9, ease: 'expo.out', overwrite: true });
    };
    steps.forEach(function (st, k) {
      /* карточка может ещё стоять со сдвигом появления: границы считаем от её итогового места */
      var edge = function (el, side) {
        return function () { return side + '-=' + gsap.getProperty(el, 'y') + ' 55%'; };
      };
      /* шаг длится до верха следующего: в зазоре между карточками переключение одно и то же вниз и вверх */
      var next = steps[k + 1];
      ScrollTrigger.create({
        trigger: st, start: edge(st, 'top'),
        endTrigger: next || st, end: next ? edge(next, 'top') : edge(st, 'bottom'),
        onToggle: function (self) { if (self.isActive) setStep(k); }
      });
    });
    setStep(0);
  }

  /* ---------------------------------------------------------
     Наши работы: эффект Hero Parallax на галерее
     --------------------------------------------------------- */
  var works = $('#edWorks');
  var rig = $('#edRig');
  var track = $('#edTrack');
  if (works && rig && track) {
    var wRows = $$('.ed-row', rig);
    var kf = function () { return window.innerWidth < 860 ? 0.55 : 1; };
    // 1) пока сцена въезжает в экран — ряды выпрямляются; к моменту закрепления плоские
    gsap.fromTo(rig,
      { rotateX: 15, rotateZ: 20, opacity: 0.2, y: function () { return -160 * kf(); } },
      { rotateX: 0, rotateZ: 0, opacity: 1, y: 0, ease: 'none',
        scrollTrigger: { trigger: track, start: 'top bottom', end: 'top top', scrub: 0.8, invalidateOnRefresh: true } });
    // 2) всё время, пока сцена в кадре и закреплена, ряды едут в разные стороны
    wRows.forEach(function (r) {
      var dir = +r.getAttribute('data-dir') || 1;
      gsap.fromTo(r, { x: function () { return -300 * kf() * dir; } }, {
        x: function () { return 900 * kf() * dir; }, ease: 'none',
        scrollTrigger: { trigger: track, start: 'top bottom', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true }
      });
    });
    window.addEventListener('ed-works-ready', function () { ScrollTrigger.refresh(); });
  }

  /* ---------------------------------------------------------
     9. Проект: параллакс фото (шторку ведёт CSS)
     --------------------------------------------------------- */
  var techImg = $('.tech-img');
  if (techImg) {
    var tImg = $('img', techImg);
    gsap.fromTo(tImg, { yPercent: -4, scale: 1.1 }, {
      yPercent: 4, scale: 1.1, ease: 'none',
      scrollTrigger: { trigger: techImg, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  /* ---------------------------------------------------------
     12. Прогресс прокрутки и шапка
     --------------------------------------------------------- */
  var bar = document.createElement('div');
  bar.className = 'mo-progress';
  document.body.appendChild(bar);
  var header = $('.header');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      if (!cssTl) bar.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')';
      if (!header) return;
      var y = self.scroll();
      var menuOpen = root.classList.contains('scroll-locked');
      if (y > 240 && self.direction === 1 && !menuOpen) header.classList.add('mo-hide');
      else if (self.direction === -1 || y <= 240) header.classList.remove('mo-hide');
    }
  });

  /* ---------------------------------------------------------
     Editorial: параллакс крупного заголовка и вордмарк в подвале
     --------------------------------------------------------- */
  mm.add('(min-width: 1025px)', function () {
    var at = $('#about-title');
    if (at) {
      // слова плывут навстречу друг другу поверх фото
      var aLines = $$('.mo-line', at);
      if (aLines[0]) gsap.fromTo(aLines[0], { x: '-8vw' }, { x: '4vw', ease: 'none',
        scrollTrigger: { trigger: '.about-top', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      if (aLines[1]) gsap.fromTo(aLines[1], { x: '8vw' }, { x: '-3vw', ease: 'none',
        scrollTrigger: { trigger: '.about-top', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    }
  });
  var wm = $('.ed-wordmark');
  function fitWm() {
    if (!wm) return;
    wm.style.fontSize = '100px';
    var cs = getComputedStyle(wm.parentElement);
    var avail = wm.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    wm.style.fontSize = (100 * avail / wm.scrollWidth * 0.995) + 'px';
  }
  fitWm();
  window.addEventListener('resize', fitWm);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitWm(); ScrollTrigger.refresh(); });
  /* заливку надписи ведёт CSS по шкале view() (editorial.css); без animation-timeline — ScrollTrigger, как раньше */
  if (wm && !cssTl) {
    var wmTl = gsap.timeline({ scrollTrigger: { trigger: wm, start: 'top 98%', end: 'bottom bottom', scrub: 1 } });
    wmTl.fromTo(wm, { '--wm': '100%' }, { '--wm': '0%', ease: 'none' }, 0)
        .fromTo(wm.lastElementChild, { '--wm2': '100%' }, { '--wm2': '0%', ease: 'none' }, 0.25);
  }

  /* ---------------------------------------------------------
     14. Пересчёт позиций, когда догружается контент
     --------------------------------------------------------- */
  /* закрепления создаются позже анимаций ниже них: без сортировки те не учитывают
     высоту закреплённых секций и срабатывают раньше, чем блок виден */
  ScrollTrigger.addEventListener('refreshInit', function () { ScrollTrigger.sort(); });
  var rt;
  function refreshSoon() { clearTimeout(rt); rt = setTimeout(function () { ScrollTrigger.refresh(); }, 200); }
  ['#arStack', '#portfolioPreviewGrid'].forEach(function (s) {
    var el = $(s);
    if (el) new MutationObserver(refreshSoon).observe(el, { childList: true });
  });
  window.addEventListener('load', refreshSoon);
  /* вёрстка выше по странице изменила высоту: границы триггеров устарели */
  if (window.ResizeObserver) {
    var pageH = document.body.offsetHeight;
    new ResizeObserver(function () {
      var h = document.body.offsetHeight;
      if (h !== pageH) { pageH = h; refreshSoon(); }
    }).observe(document.body);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshSoon);
})();
