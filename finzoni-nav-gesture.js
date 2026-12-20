/* Direct manipulation for the mobile tab lens; tab actions still use the existing buttons. */
(() => {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lensVars = ['--fz-lens-slot', '--fz-lens-alpha', '--fz-lens-tail', '--fz-lens-head', '--fz-lens-pull'];

  function lensGeometry(start, dx, step, count, width, direction, reduced = false) {
    const slot = clamp(start + dx / step, 0, count - 1);
    const phase = slot - Math.floor(slot);
    const pull = reduced || phase === 0 ? 0 : Math.sin(Math.PI * phase);
    const stretch = Math.min(26, step * .43) * pull;
    // Match the existing lens geometry, leaving the capsule inside its rounded rail.
    const left = 9 + (width - 14) * slot / count;
    const baseWidth = (width - 14) / count - 4;
    return {
      slot,
      left: Math.min(Math.max(0, left - 6), stretch * (direction > 0 ? .77 : .23)),
      right: Math.min(Math.max(0, width - 6 - left - baseWidth), stretch * (direction > 0 ? .23 : .77)),
      pull
    };
  }

  function bind(nav, activeTab, view = window) {
    const buttons = [...nav.querySelectorAll('.fz-bottom-item[data-fz-tab]')];
    if (buttons.length < 2) return;
    const compact = view.matchMedia('(max-width: 768px)');
    const quiet = view.matchMedia('(prefers-reduced-motion: reduce)');
    let drag = null;
    let suppressClick = false;

    function draw(x) {
      if (Math.abs(x - drag.lastX) > 1) drag.direction = Math.sign(x - drag.lastX);
      drag.lastX = x;
      const lens = lensGeometry(drag.start, x - drag.x, drag.step, buttons.length, drag.width, drag.direction, quiet.matches);
      drag.slot = lens.slot;
      nav.style.setProperty('--fz-lens-slot', lens.slot);
      nav.style.setProperty('--fz-lens-alpha', 1);
      nav.style.setProperty('--fz-lens-tail', lens.left + 'px');
      nav.style.setProperty('--fz-lens-head', lens.right + 'px');
      nav.style.setProperty('--fz-lens-pull', lens.pull);
    }

    function finish(commit) {
      const ending = drag;
      drag = null;
      if (!ending?.moving) return;
      suppressClick = true;
      // Start the settling transition at the last painted drag position.
      view.getComputedStyle(nav).getPropertyValue('--fz-lens-slot');
      nav.classList.remove('fz-lens-scrubbing');
      if (commit) {
        const button = buttons[Math.round(ending.slot)];
        if (button.dataset.fzTab !== activeTab()) button.click();
      }
      lensVars.forEach(name => nav.style.removeProperty(name));
    }

    nav.addEventListener('pointerdown', event => {
      if (nav.hasAttribute?.('data-fz-live-tabs') || !compact.matches || !event.isPrimary || event.button !== 0 || drag) return;
      suppressClick = false;
      const rect = buttons[0].getBoundingClientRect();
      const step = buttons[1].getBoundingClientRect().left - rect.left;
      if (step <= 0) return;
      const active = buttons.findIndex(button => button.dataset.fzTab === activeTab());
      const start = active < 0 ? clamp(Math.floor((event.clientX - rect.left) / step), 0, buttons.length - 1) : active;
      drag = {
        id:event.pointerId, x:event.clientX, y:event.clientY, lastX:event.clientX,
        start, slot:start, step, width:nav.getBoundingClientRect().width, direction:1, moving:false
      };
    });

    nav.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      if (!drag.moving) {
        const dx = Math.abs(event.clientX - drag.x);
        const dy = Math.abs(event.clientY - drag.y);
        if (dy >= 9 && dy > dx) { drag = null; return; }
        if (dx < 7 || dx < dy * 1.25) return;
        drag.moving = true;
        nav.classList.add('fz-lens-scrubbing');
        // Capturing only after horizontal intent leaves native vertical scrolling alone.
        try { nav.setPointerCapture(event.pointerId); } catch { /* pointer already ended */ }
      }
      if (event.cancelable) event.preventDefault();
      draw(event.clientX);
    }, {passive:false});

    nav.addEventListener('pointerup', event => {
      if (drag?.id !== event.pointerId) return;
      if (drag.moving) draw(event.clientX);
      finish(true);
    });
    const cancel = event => { if (drag?.id === event.pointerId) finish(false); };
    nav.addEventListener('pointercancel', cancel);
    nav.addEventListener('lostpointercapture', event => {
      // Transferring implicit touch capture from a child button is not a cancellation.
      if (event.target === nav) cancel(event);
    });
    nav.addEventListener('pointerleave', event => {
      if (drag?.id === event.pointerId && !drag.moving && event.pointerType === 'mouse') finish(false);
    });
    compact.addEventListener?.('change', () => finish(false));
    nav.addEventListener('click', event => {
      // A programmatic or keyboard click has detail 0 and should still work.
      if (suppressClick && event.detail !== 0) {
        suppressClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {lensGeometry, bind};
  } else {
    const nav = document.querySelector('.fz-bottom-nav');
    if (nav && window.PointerEvent) bind(nav, () => document.body.dataset.activeTab || 'dashboard');
  }
})();
