/**
 * RED SWITCH - Custom Neon-Red Glowing Cursor & Ambient Spotlight System
 * 
 * - Precision black arrow pointer outlined with intense glowing neon-red stroke (#ff0033 / #e60026)
 * - Interactive ambient red radial torch light following with fluid rAF easing (zero video lag)
 * - Safe on mobile/touchscreens with (hover: hover) and (pointer: fine) detection
 * - Sub-pixel accuracy with pointer-events: none
 */

(function () {
  'use strict';

  // Guard: Touchscreens and mobile devices retain standard OS touch behavior
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return;
  }

  function initCursor() {
    // Flag document as custom cursor enabled
    document.documentElement.classList.add('has-custom-cursor');

    // 1. Ambient Red Torch Light
    let glow = document.querySelector('.cursor-ambient-glow');
    if (!glow) {
      glow = document.createElement('div');
      glow.className = 'cursor-ambient-glow';
      document.body.appendChild(glow);
    }

    // 2. Custom Glowing Arrow Cursor
    let cursor = document.querySelector('.custom-cursor');
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.className = 'custom-cursor';
      document.body.appendChild(cursor);
    }

    // Inject the SVG arrow pointer: solid #000000 interior, #ff0033 glowing border
    cursor.innerHTML = `
      <svg class="cursor-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path class="cursor-arrow" d="M2 2L2 19.5L6.5 15.5L10.5 23L13.2 21.6L9.4 14.4L16 14.4Z" 
              fill="#000000" 
              stroke="#ff0033" 
              stroke-width="1.8" 
              stroke-linejoin="round" 
              stroke-linecap="round"/>
      </svg>
    `;

    // Coordinates & Motion State
    let mouseX = -500;
    let mouseY = -500;
    let glowX = -500;
    let glowY = -500;
    let isVisible = false;
    let isHovering = false;
    let rafId = null;

    // Fluid Easing for Ambient Torch Light (decays to 0% CPU when mouse is still)
    function updateGlow() {
      const dx = mouseX - glowX;
      const dy = mouseY - glowY;

      glowX += dx * 0.15;
      glowY += dy * 0.15;

      const radius = isHovering ? 110 : 90;
      glow.style.transform = 'translate3d(' + (glowX - radius) + 'px, ' + (glowY - radius) + 'px, 0)';

      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        rafId = requestAnimationFrame(updateGlow);
      } else {
        rafId = null;
      }
    }

    // Position updates
    function onPointerMove(e) {
      mouseX = e.clientX;
      mouseY = e.clientY;

      // Align tip of arrow directly with pointer coordinates
      cursor.style.left = (mouseX - 1) + 'px';
      cursor.style.top = (mouseY - 1) + 'px';

      if (!isVisible) {
        cursor.classList.add('visible');
        glow.classList.add('visible');
        isVisible = true;
      }

      if (!rafId) {
        rafId = requestAnimationFrame(updateGlow);
      }
    }

    // Hover detection via event delegation
    const interactiveSelector = 'a, button, .book-btn, .submit-btn, .service-card, .deliverable-card, .pipeline-card, .create-card, .project-card, .filter-btn, .gallery-item, .cinematic-card, .team-card, .option-card, .tag, [role="button"], input, textarea, select';

    function onPointerOver(e) {
      const target = e.target.closest(interactiveSelector);
      if (target) {
        cursor.classList.add('active');
        glow.classList.add('hovering');
        isHovering = true;
        if (!rafId) {
          rafId = requestAnimationFrame(updateGlow);
        }
      }
    }

    function onPointerOut(e) {
      const target = e.target.closest(interactiveSelector);
      if (target) {
        const related = e.relatedTarget ? e.relatedTarget.closest(interactiveSelector) : null;
        if (!related) {
          cursor.classList.remove('active');
          glow.classList.remove('hovering');
          isHovering = false;
          if (!rafId) {
            rafId = requestAnimationFrame(updateGlow);
          }
        }
      }
    }

    // Visibility handlers for window enter/leave
    function onMouseLeave() {
      cursor.classList.remove('visible');
      glow.classList.remove('visible');
      isVisible = false;
    }

    function onMouseEnter() {
      cursor.classList.add('visible');
      glow.classList.add('visible');
      isVisible = true;
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseover', onPointerOver, { passive: true });
    document.addEventListener('mouseout', onPointerOut, { passive: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave);
    document.documentElement.addEventListener('mouseenter', onMouseEnter);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCursor);
  } else {
    initCursor();
  }
})();
