/*
 * Site-wide behaviour, shared by every page.
 *   1. Mobile navigation (hamburger) toggle
 *   2. Scroll-reveal animation for section headings (GSAP + ScrollTrigger)
 *   3. Current year in the footer
 *
 * Each page's <head> adds the `js` class to <html> before render, which is what
 * hides `.revealUp` headings until they animate in. If the animation library is
 * unavailable, or the visitor prefers reduced motion, that class is removed so
 * the headings are simply shown.
 */
(function () {
  'use strict';

  var root = document.documentElement;

  // ---- 1. Mobile navigation ------------------------------------------------
  function initNavigation() {
    var toggle = document.querySelector('.hamburger');
    var menu = document.getElementById('nav-menu');
    if (!toggle || !menu) return;

    function setOpen(open) {
      toggle.classList.toggle('active', open);
      menu.classList.toggle('active', open);
      document.body.classList.toggle('stop-scrolling', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    toggle.addEventListener('click', function () {
      setOpen(!menu.classList.contains('active'));
    });

    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.classList.contains('active')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  // ---- 2. Scroll-reveal headings ---------------------------------------------
  function initReveal() {
    var reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !window.gsap || !window.ScrollTrigger) {
      root.classList.remove('js'); // show headings without animating them
      return;
    }

    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    function animateIn(elem) {
      gsap.fromTo(
        elem,
        { y: -60, autoAlpha: 0 },
        { duration: 1.25, y: 0, autoAlpha: 1, ease: 'back', overwrite: 'auto' }
      );
    }
    function fadeOut(elem) {
      gsap.fromTo(elem, { autoAlpha: 1 }, { autoAlpha: 0, overwrite: 'auto' });
    }

    gsap.utils.toArray('.revealUp').forEach(function (elem) {
      window.ScrollTrigger.create({
        trigger: elem,
        start: 'top 90%',
        end: 'bottom 10%',
        onEnter: function () { animateIn(elem); },
        onLeave: function () { fadeOut(elem); },
        onEnterBack: function () { animateIn(elem); },
        onLeaveBack: function () { fadeOut(elem); },
      });
    });
  }

  // ---- 3. Footer year ---------------------------------------------------------
  function initFooterYear() {
    document.querySelectorAll('[data-current-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  initNavigation();
  initFooterYear();
  initReveal();
})();
