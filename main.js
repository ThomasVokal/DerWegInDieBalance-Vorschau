const root = document.documentElement;
const $ = s => document.querySelector(s);

// Handy-Menü: Knopf öffnet und schließt das Vollbild-Menü, Esc und ein Klick auf einen Link schließen es
const menuBtn = $('.menu-btn'), menu = $('#menu');
if (menuBtn && menu) {
  const setMenu = open => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    root.classList.toggle('menu-open', open);
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
}

// Kopfzeile: nach dem ersten Stück Scrollen heller Balken; beim Runterscrollen weg, beim Hochscrollen wieder da
const bar = $('.bar');
if (bar) {
  let lastY = scrollY;
  const onScroll = () => {
    const y = Math.max(scrollY, 0);
    bar.classList.toggle('is-solid', y > 40);
    if (Math.abs(y - lastY) < 6) return; // kleines Zittern ignorieren
    bar.classList.toggle('is-hidden', y > lastY && y > innerHeight * 0.5);
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  bar.addEventListener('focusin', () => bar.classList.remove('is-hidden'));
  onScroll();
}

// shortcut: Formular verschickt im Entwurf nichts, Versand (PHP bei world4you) kommt beim Go-live
const form = $('.form');
form?.addEventListener('submit', e => {
  e.preventDefault();
  form.querySelector('.form-status').textContent = 'Danke für Ihre Nachricht! (Entwurf: Der Versand wird beim Go-live aktiviert.)';
});

// Bewegung mit GSAP. Fehlt GSAP oder ist „Bewegung reduzieren“ aktiv, bleibt alles sofort sichtbar und scrollt normal.
if (!window.gsap || !window.ScrollTrigger || !window.SplitText || !window.ScrollSmoother || matchMedia('(prefers-reduced-motion: reduce)').matches) {
  root.classList.remove('anim');
} else {
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
  gsap.defaults({ ease: 'expo.out', duration: 1.4 });
  const all = sel => gsap.utils.toArray(sel);
  const scrub = (trigger, start = 'top bottom', end = 'bottom top') => ({ trigger, start, end, scrub: true });
  const enter = (trigger, start = 'top 85%') => ({ trigger, start, once: true });

  // Am Handy (Touch) keine scrollgebundenen Effekte: der Browser scrollt dort selbst, und jede Verschiebung per Skript
  // kommt einen Frame zu spät und ruckelt. Dort nur Einblendungen beim Erscheinen und natives Scrollen.
  const touch = matchMedia('(pointer: coarse)').matches;
  // Ein- und ausfahrende Adressleiste am Handy ändert die Fensterhöhe: nicht jedes Mal alle Scroll-Effekte neu berechnen (sonst springen sie)
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Weiches Nachgleiten nur mit Maus und Trackpad
  const smoother = touch ? null : ScrollSmoother.create({ wrapper: '#smooth-wrapper', content: '#smooth-content', smooth: 0.5 } /* kleiner = direkter; 1+ wirkt beim Trackpad träge */);

  // Sprungmarken auf derselben Seite (Menü, „Zum Inhalt springen“, index.html#angebot auf der Startseite) über den Smoother anfahren
  const page = url => url.pathname.replace(/index\.html$/, '');
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]');
    const target = a && a.hash && page(a) === page(location) && document.querySelector(a.hash);
    if (!target || !smoother) return; // am Handy übernimmt der Browser den Sprung
    e.preventDefault();
    smoother.scrollTo(a.hash === '#top' ? 0 : target, true, 'top top');
    if (target.id === 'inhalt') target.focus({ preventScroll: true });
  });
  // Ankunft von einer Unterseite mit Sprungmarke, z. B. index.html#angebot
  if (smoother && location.hash && $(location.hash)) addEventListener('load', () => smoother.scrollTo(location.hash, false, 'top top'));

  // Text fährt Zeile für Zeile hinter einer Maske hoch
  const lines = (el, vars) => SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true,
    onSplit(self) {
      gsap.set(el, { opacity: 1 });
      return gsap.from(self.lines, { yPercent: 110, duration: 1.6, stagger: 0.09, ...vars });
    }
  });

  // Startbild: Bild kommt zur Ruhe, Titel und Zeilen folgen. Beim Scrollen gleitet der Text schneller
  // nach oben als das Bild, das Bild bleibt zurück: Tiefe statt Folienwechsel.
  if ($('.hero-img')) {
    gsap.from('.hero-img', { scale: 1.15, duration: 2.8, ease: 'power2.out' });
    if (!touch) gsap.to('.hero-img', { yPercent: 22, ease: 'none', scrollTrigger: scrub('.hero', 'top top') });
  }
  gsap.from('.header', { opacity: 0, y: -16, delay: 0.3 });
  lines($('.hero h1'), { delay: 0.4, stagger: 0.12 });
  if ($('.hero-bottom')) {
    gsap.set('.hero-bottom', { opacity: 1 });
    gsap.from('.hero-bottom > *', { opacity: 0, y: 24, stagger: 0.12, delay: 1.1 });
  }
  gsap.from('.page-title .eyebrow, .hero-sub', { opacity: 0, y: 24, stagger: 0.12, delay: 0.9 });
  if (!touch) gsap.to(all('.hero #top, .hero-bottom, .page-title'), { y: () => -innerHeight * 0.3, opacity: 0, ease: 'none', scrollTrigger: { ...scrub('.hero', 'top top'), invalidateOnRefresh: true } });

  // Leitsatz: Logo dreht sich sanft ein, die Wörter hellen sich im Takt des Scrollens auf
  if ($('.motto')) {
    gsap.from('.motto .logo', { scale: 0.8, rotate: -8, opacity: 0, ease: 'none', scrollTrigger: scrub('.motto', 'top 95%', 'top 45%') });
    const words = SplitText.create('.motto blockquote p', { type: 'words', wordsClass: 'word' });
    gsap.fromTo(words.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: scrub('.motto blockquote', 'top 85%', 'bottom 50%') });
  }

  // Überschriften und Leitsätze
  all('.head h2, .about h2, .lead, .footer-name').forEach(el => lines(el, { scrollTrigger: enter(el) }));

  // Bilder: der Rahmen steht fest und bündig, nur das Bild darin wandert langsamer als die Seite
  if (!touch) all('.pic').forEach(pic => gsap.fromTo(pic.querySelector('img'),
    { yPercent: -7, scale: 1.18 }, { yPercent: 7, scale: 1.18, ease: 'none', scrollTrigger: scrub(pic) }));

  // Übrige Blöcke steigen leise nach (Rechtliches bleibt ruhig stehen)
  const up = all('.card > :not(.pic), .offers-end > *, .bio > *, .contact-list li, .contact-actions, .badges, .prose > :not(.lead), .facts, .next a, .form');
  // Sichtbarkeit meldet der Browser selbst (IntersectionObserver): zuverlässiger als ScrollTrigger.batch, das am Handy nach Sprungmarken hängen blieb
  gsap.set(up, { opacity: 0, y: 50 });
  const io = new IntersectionObserver(entries => {
    const shown = entries.filter(e => e.isIntersecting).map(e => e.target);
    shown.forEach(el => io.unobserve(el));
    if (shown.length) gsap.to(shown, { opacity: 1, y: 0, stagger: 0.08, overwrite: true });
  }, { rootMargin: '0px 0px -8% 0px' });
  up.forEach(el => io.observe(el));
}
