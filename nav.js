(function () {
  'use strict';

  function initMobileNav() {
    var navbar = document.querySelector('header.navbar');
    if (!navbar) return;

    var toggle = navbar.querySelector('.nav-toggle');
    var navLinks = navbar.querySelector('.nav-links');
    if (!toggle || !navLinks) return;

    var drawer = document.getElementById('mobile-nav-drawer');
    if (!drawer) {
      drawer = document.createElement('nav');
      drawer.id = 'mobile-nav-drawer';
      drawer.className = 'nav-drawer';
      drawer.setAttribute('aria-label', 'Mobile navigation');
      drawer.setAttribute('aria-hidden', 'true');

      var links = navLinks.querySelectorAll('a');
      links.forEach(function (link) {
        var item = document.createElement('a');
        item.href = link.getAttribute('href') || '#';
        item.className = 'nav-drawer-link' + (link.classList.contains('active') ? ' active' : '');
        item.textContent = link.textContent.trim();
        drawer.appendChild(item);
      });

      var bookBtn = navbar.querySelector('.book-btn');
      if (bookBtn) {
        var cta = document.createElement('a');
        cta.href = bookBtn.getAttribute('href') || 'contact.html';
        cta.className = 'nav-drawer-cta';
        cta.textContent = bookBtn.textContent.trim();
        drawer.appendChild(cta);
      }

      navbar.insertAdjacentElement('afterend', drawer);
    }

    function syncDrawerOffset() {
      var rect = navbar.getBoundingClientRect();
      drawer.style.setProperty('--nav-drawer-top', Math.round(rect.bottom) + 'px');
    }

    function setOpen(open) {
      if (open) syncDrawerOffset();
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      drawer.classList.toggle('is-open', open);
    }

    toggle.addEventListener('click', function () {
      var isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isOpen);
    });

    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        setOpen(false);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (
        toggle.getAttribute('aria-expanded') === 'true' &&
        !navbar.contains(e.target) &&
        !drawer.contains(e.target)
      ) {
        setOpen(false);
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 899 && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
      } else if (toggle.getAttribute('aria-expanded') === 'true') {
        syncDrawerOffset();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileNav);
  } else {
    initMobileNav();
  }
})();
