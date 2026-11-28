/* ==========================================================
   Анимации сайта: GSAP + ScrollTrigger + SplitText (CDN, см. <head>).
   Работают, только если на <html> есть класс motion — его ставит
   скрипт в <head>, когда не включено prefers-reduced-motion.
   Без JS или без GSAP сайт показывается целиком и без движения.
   ========================================================== */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('motion')) return;
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) {
    root.classList.remove('motion');
    return;
  }
  window.__motionStarted = true;

  gsap.registerPlugin(ScrollTrigger, SplitText);

  var EASE = 'expo.out';

  // Буквы режем после загрузки шрифтов, иначе размеры посчитаются по запасному шрифту.
  // Если шрифты задерживаются, ждём не дольше 1,5 с.
  Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(function (r) { setTimeout(r, 1500); })
  ]).then(init);

  function init() {
    heroIntro();
    heroParallax();
    revealBlocks();
    countStats();
    ornament();
    writeScript('.script');
    smoothAnchors();
  }

  /* ---------- Первый экран: буквы слова, фото, тексты, подпись ---------- */
  function heroIntro() {
    var word = document.querySelector('.hero__word');

    // Без маски: у узкой антиквы буквы выше строки, маска срезала бы их
    SplitText.create(word, {
      type: 'chars', aria: 'none', autoSplit: true,
      onSplit: function (self) {
        gsap.set(word, { autoAlpha: 1 });
        return gsap.from(self.chars, {
          yPercent: 45, autoAlpha: 0, duration: 1.4, ease: EASE,
          stagger: { each: .05, from: 'center' }, delay: .1
        });
      }
    });

    gsap.fromTo('.hero__person',
      { autoAlpha: 0, y: 70 },
      { autoAlpha: 1, y: 0, duration: 1.8, ease: EASE, delay: .45 });

    gsap.fromTo('.hero__in',
      { autoAlpha: 0, y: 20 },
      { autoAlpha: 1, y: 0, duration: 1.2, ease: EASE, stagger: .1, delay: .8 });

    writeScript('.signature', 1.4);
  }

  /* Рукописный текст «пишется» слева направо (clip-path).
     delay задан — играет сразу (первый экран); не задан — при появлении на экране.
     У рукописного шрифта хвосты букв выходят за блок, поэтому маска с запасом
     по всем сторонам, а после анимации снимается совсем. */
  function writeScript(selector, delay) {
    var el = document.querySelector(selector);
    if (!el) return;
    gsap.set(el, { autoAlpha: 1 });
    var vars = {
      clipPath: 'inset(-30% -20% -30% -10%)', duration: 1.8, ease: 'power2.inOut',
      clearProps: 'clipPath'
    };
    if (delay !== undefined) vars.delay = delay;
    else vars.scrollTrigger = { trigger: el, start: 'top 88%', once: true };
    gsap.fromTo(el, { clipPath: 'inset(-30% 100% -30% -10%)' }, vars);
  }

  /* ---------- Параллакс: слово и фото уходят медленнее страницы, фото «тонет» за рамкой ---------- */
  function heroParallax() {
    var st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero__word', { yPercent: 30, ease: 'none', scrollTrigger: st });
    gsap.to('.hero__person img', { y: 60, ease: 'none', scrollTrigger: st });
  }

  /* ---------- Блоки: мягкое появление пачками, лесенкой ---------- */
  function revealBlocks() {
    var items = gsap.utils.toArray('.reveal');
    gsap.set(items, { autoAlpha: 0, y: 28 });
    ScrollTrigger.batch(items, {
      start: 'top 90%', once: true,
      onEnter: function (batch) {
        gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.1, ease: EASE, stagger: .08, overwrite: true });
      }
    });
  }

  /* ---------- Цифры в «Обо мне» считаются от нуля ---------- */
  function countStats() {
    gsap.utils.toArray('.stat__num').forEach(function (el, i) {
      var end = parseInt(el.textContent, 10);
      var counter = { v: 0 };
      el.textContent = '0';
      gsap.to(counter, {
        v: end, duration: 2.2, ease: 'power3.out', delay: .2 + i * .12,
        onUpdate: function () { el.textContent = Math.round(counter.v); },
        scrollTrigger: { trigger: '.stats', start: 'top 92%', once: true }
      });
    });
  }

  /* ---------- Орнамент между «Подходом» и «Компетенциями»: дуга прорисовывается, звезда вращается ---------- */
  function ornament() {
    var box = document.querySelector('.ornament');
    if (!box || getComputedStyle(box).display === 'none') return;
    var st = { trigger: box, start: 'top 85%', end: 'bottom 55%', scrub: .6 };
    gsap.fromTo('.ornament__arc', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: st });
    gsap.fromTo('.ornament__star', { rotate: -90, scale: .4 }, { rotate: 90, scale: 1, ease: 'none', scrollTrigger: st });
    gsap.from('.ornament__text', {
      autoAlpha: 0, y: 20, duration: 1.2, ease: EASE,
      scrollTrigger: { trigger: box, start: 'top 75%', once: true }
    });
  }

  /* ---------- Плавный переход по якорям, фокус переносится в раздел ---------- */
  function smoothAnchors() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link || link.classList.contains('skip-link')) return;
      var target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', link.hash);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  }
})();
