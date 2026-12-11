/*
 * Site-wide behaviour, shared by every page.
 *   1. Mobile navigation (hamburger) toggle
 *   2. Image lightbox on case study pages
 *   3. Current year in the footer
 *
 * Everything here is an enhancement: without JavaScript the navigation is
 * still reachable on wide screens, and image links open the full image.
 */
(function () {
  'use strict';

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

  // ---- 2. Lightbox ------------------------------------------------------------
  function initLightbox() {
    var dialog = document.querySelector('.lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return; // links open the image instead

    var image = dialog.querySelector('img');
    var close = dialog.querySelector('.lightbox-close');

    document.querySelectorAll('a.zoom').forEach(function (link) {
      var thumb = link.querySelector('img');
      link.setAttribute('aria-label', 'Enlarge image: ' + (thumb ? thumb.alt : ''));
      link.addEventListener('click', function (event) {
        event.preventDefault();
        image.src = link.getAttribute('href');
        image.alt = thumb ? thumb.alt : '';
        dialog.showModal();
        dialog.scrollTop = 0;
        close.focus();
      });
    });

    close.addEventListener('click', function () {
      dialog.close();
    });
    // Clicking the dark backdrop (outside the dialog box) closes it.
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) {
        var box = dialog.getBoundingClientRect();
        var inside =
          event.clientX >= box.left && event.clientX <= box.right &&
          event.clientY >= box.top && event.clientY <= box.bottom;
        if (!inside) dialog.close();
      }
    });
    dialog.addEventListener('close', function () {
      image.removeAttribute('src');
    });
  }

  // ---- 3. Footer year ---------------------------------------------------------
  function initFooterYear() {
    document.querySelectorAll('[data-current-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  initNavigation();
  initLightbox();
  initFooterYear();
})();
