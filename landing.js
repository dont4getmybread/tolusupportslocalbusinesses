'use strict';

(() => {
  document.querySelectorAll('[data-current-year]').forEach(node => {
    node.textContent = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Africa/Lagos' }).format(new Date());
  });

  const signup = document.getElementById('resource-signup');
  if (!signup) return;
  const result = document.getElementById('signup-status');
  const submit = signup.querySelector('button');
  const count = document.getElementById('resource-count');
  async function refreshCount() {
    try {
      const response = await fetch('/api/subscribe');
      if (!response.ok) return;
      const { subscribers } = await response.json();
      if (Number.isSafeInteger(subscribers) && subscribers > 0) {
        count.textContent = subscribers.toLocaleString('en') + (subscribers === 1 ? ' subscriber' : ' subscribers');
        count.hidden = false;
      }
    } catch { /* The form works independently of the public total. */ }
  }
  refreshCount();
  signup.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !signup.reportValidity()) return;
    submit.disabled = true;
    result.textContent = 'Saving your email…';
    try {
      const response = await fetch(signup.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(signup)))
      });
      if (response.status === 400) {
        result.textContent = 'Check your email address and try again.';
        return;
      }
      if (!response.ok || !(await response.json()).ok) throw new Error();
      signup.reset();
      result.textContent = 'You’re on the list for resources, announcements and event alerts.';
      refreshCount();
    } catch {
      result.textContent = 'We couldn’t save your email. Please try again in a moment.';
    } finally {
      submit.disabled = false;
    }
  });
})();

(() => {
  let player = document.getElementById('featured-podcast');
  if (!player) return;
  const prev = document.getElementById('podcast-prev');
  const next = document.getElementById('podcast-next');
  const label = document.getElementById('podcast-label');
  const link = document.getElementById('featured-podcast-link');
  const counter = document.getElementById('podcast-counter');
  const status = document.getElementById('podcast-status');
  fetch('/podcasts.json?v=episodes-1').then(response => response.json()).then(episodes => {
    let selected = Math.floor((Date.now() - 5 * 3600000) / 86400000) % episodes.length;
    function choose(index, announce = true) {
      selected = (index + episodes.length) % episodes.length;
      const item = episodes[selected];
      if (!/^[a-zA-Z0-9]{22}$/.test(item.episodeId)) return;
      const src = 'https://open.spotify.com/embed/episode/' + item.episodeId;
      // Chrome can retain the first lazy iframe navigation when its src changes
      // before it enters the viewport. Give each selection a fresh frame.
      if (player.src !== src) {
        const frame = player.cloneNode(false);
        frame.title = item.episode + ' on Spotify';
        frame.loading = announce ? 'eager' : 'lazy';
        frame.src = src;
        player.replaceWith(frame);
        player = frame;
      }
      link.href = 'https://open.spotify.com/episode/' + item.episodeId;
      label.textContent = item.episode;
      counter.textContent = String(selected + 1).padStart(2, '0') + ' / ' + String(episodes.length).padStart(2, '0');
      if (announce) status.textContent = item.episode + ' from ' + item.show;
    }
    choose(selected, false);
    prev.addEventListener('click', () => choose(selected - 1));
    next.addEventListener('click', () => choose(selected + 1));
  }).catch(() => {
    // The HTML still provides the first episode.
    prev.parentElement.hidden = true;
    counter.hidden = true;
  });
})();

/* Hero image selector: one clock drives the active ring and image changes. */
(() => {
  const showcase = document.querySelector('.tslb-service-showcase');
  if (!showcase) return;
  const tabs = [...showcase.querySelectorAll('[role="tab"]')];
  const rings = tabs.map(tab => tab.querySelector('.tslb-service-showcase__progress-fill'));
  const panel = showcase.querySelector('[role="tabpanel"]');
  const media = showcase.querySelector('.tslb-service-showcase__media');
  const caption = showcase.querySelector('.tslb-service-showcase__caption');
  const pause = showcase.querySelector('.tslb-service-showcase__pause');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 6500;
  const loads = new Map();
  let scene = media.querySelector('.tslb-service-showcase__scene');
  let active = 0;
  let paused = motion.matches;
  let keyboardFocus = false;
  let inView = true;
  let switching = false;
  let elapsed = paused ? duration : 0;
  let previousTime = null;
  let frame = 0;
  let selectionRequest = 0;
  let animations = [];
  let outgoing = null;

  // Four positions form a moving window onto the eight real tabs.
  const rail = showcase.querySelector('[role="tablist"]');
  const placeTabs = (index, animate = false) => {
    const length = tabs.length;
    const forward = (index - active + length) % length;
    const steps = forward > length / 2 ? forward - length : forward;
    tabs.forEach((tab, i) => {
      tab.getAnimations().forEach(animation => animation.cancel());
      const slot = (i - index + length) % length;
      const visible = slot < 4;
      const previous = (i - active + length) % length;
      const wasVisible = previous < 4;
      const from = wasVisible ? previous : slot + steps;
      const to = visible ? slot : previous - steps;
      const position = n => 'translate3d(' + (n * 100) + '%,0,0)';
      tab.style.transform = position(to);
      tab.toggleAttribute('data-offstage', !visible);
      if (animate && !motion.matches && (visible || wasVisible)) {
        tab.animate([{ transform: position(from), visibility: 'visible' },
          { transform: position(to), visibility: 'visible' }],
          { duration: 560, easing: 'cubic-bezier(.22,.61,.36,1)' });
      }
    });
  };
  placeTabs(0);
  const freezeIcons = () => rail.classList.toggle('is-still', paused || !inView || keyboardFocus || document.hidden);

  // Preview a service without changing the selected image or resetting its ring.
  const details = panel.querySelector('.service-benefits');
  const previews = [...details.children];
  let previewIndex = -1;
  let previewSource = '';
  let dismissTimer;
  function preview(index, source) {
    clearTimeout(dismissTimer);
    previewIndex = index;
    previewSource = source;
    previews.forEach((card, i) => { card.hidden = index !== i; });
    details.setAttribute('aria-hidden', 'false');
    panel.classList.add('has-preview');
    stopClock();
    if (source === 'touch') dismissTimer = window.setTimeout(dismissPreview, duration);
  }
  function dismissPreview() {
    clearTimeout(dismissTimer);
    if (previewIndex < 0) return;
    previewIndex = -1;
    previewSource = '';
    // Keep the last card populated until it has slid out of the picture.
    details.setAttribute('aria-hidden', 'true');
    panel.classList.remove('has-preview');
    updatePlayback();
  }
  function leaveIcon() {
    if (previewSource !== 'pointer') return;
    clearTimeout(dismissTimer);
    dismissTimer = window.setTimeout(dismissPreview, 65);
  }
  document.addEventListener('pointerdown', event => {
    if (!rail.contains(event.target)) dismissPreview();
  }, { passive: true });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismissPreview();
  });

  const paintProgress = () => {
    rings[active].style.strokeDashoffset = String(100 * (1 - Math.min(elapsed / duration, 1)));
  };
  const stopClock = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
  };
  const updatePlayback = () => {
    freezeIcons();
    pause.setAttribute('aria-label', paused ? 'Play image slideshow' : 'Pause image slideshow');
    pause.title = paused ? 'Play slideshow' : 'Pause slideshow';
    stopClock();
    if (!paused && previewIndex < 0 && !keyboardFocus && !document.hidden && inView && !switching) {
      frame = window.requestAnimationFrame(tick);
    }
  };
  const tick = time => {
    frame = 0;
    if (document.documentElement.classList.contains('tslb-opening')) {
      previousTime = null;
    } else {
      if (previousTime !== null) elapsed += time - previousTime;
      previousTime = time;
      paintProgress();
      if (elapsed >= duration) {
        select((active + 1) % tabs.length);
        return;
      }
    }
    frame = window.requestAnimationFrame(tick);
  };
  const loadImage = src => {
    if (!loads.has(src)) {
      loads.set(src, new Promise(resolve => {
        const preload = new Image();
        preload.onload = () => resolve(true);
        preload.onerror = () => resolve(false);
        preload.src = src;
      }));
    }
    return loads.get(src);
  };
  const settleTransition = () => {
    animations.forEach(animation => animation.cancel());
    animations = [];
    outgoing?.remove();
    outgoing = null;
    scene.removeAttribute('aria-hidden');
  };

  const select = async (index, focusTab = false) => {
    const request = ++selectionRequest;
    stopClock();
    settleTransition();
    switching = true;
    // Leave the last complete picture in place until the next asset is ready.
    const loaded = await loadImage(tabs[index].dataset.src);
    if (request !== selectionRequest) return;
    if (!loaded || index === active) {
      switching = false;
      elapsed = paused && motion.matches ? duration : 0;
      paintProgress();
      updatePlayback();
      return;
    }

    const previous = scene;
    const next = scene.cloneNode(true);
    const image = next.querySelector('.tslb-service-showcase__image');
    image.src = tabs[index].dataset.src;
    image.alt = tabs[index].dataset.alt;
    image.removeAttribute('fetchpriority');
    previous.setAttribute('aria-hidden', 'true');
    media.append(next);
    scene = next;
    outgoing = previous;
    placeTabs(index, true);
    active = index;
    elapsed = 0;
    caption.textContent = tabs[index].dataset.caption;
    panel.setAttribute('aria-labelledby', tabs[index].id);
    tabs.forEach((tab, position) => {
      const selected = position === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      rings[position].style.strokeDashoffset = '100';
    });
    if (focusTab && rail.contains(document.activeElement)) tabs[index].focus({ preventScroll: true });
    if (paused && motion.matches) elapsed = duration;
    paintProgress();

    if (!motion.matches && typeof next.animate === 'function') {
      const options = { duration: 560, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' };
      animations = [
        previous.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], options),
        next.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], options)
      ];
      await Promise.allSettled(animations.map(animation => animation.finished));
      if (request !== selectionRequest) return;
    }
    settleTransition();
    switching = false;
    updatePlayback();
  };

  tabs.forEach((tab, index) => {
    loadImage(tab.dataset.src);
    tab.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') preview(index, 'pointer');
    });
    tab.addEventListener('pointerleave', leaveIcon);
    tab.addEventListener('pointercancel', leaveIcon);
    tab.addEventListener('focus', () => {
      if (tab.matches(':focus-visible')) preview(index, 'keyboard');
    });
    tab.addEventListener('blur', () => {
      if (previewSource === 'keyboard') dismissPreview();
    });
    tab.addEventListener('click', event => {
      if (event.pointerType === 'touch' || (event.detail && window.matchMedia('(hover: none)').matches)) {
        if (previewSource === 'touch' && previewIndex === index) {
          dismissPreview();
          return;
        }
        preview(index, 'touch');
      }
      select(index);
    });
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      keyboardFocus = true;
      select(next, true);
    });
  });

  pause.addEventListener('click', () => {
    dismissPreview();
    paused = !paused;
    keyboardFocus = false;
    if (!paused && elapsed >= duration) elapsed = 0;
    paintProgress();
    updatePlayback();
  });
  // Pointer interaction can keep cycling, as in the reference. Keyboard browsing pauses.
  showcase.addEventListener('focusin', event => {
    if (event.target !== pause && event.target.matches(':focus-visible')) {
      keyboardFocus = true;
      updatePlayback();
    }
  });
  showcase.addEventListener('focusout', () => window.setTimeout(() => {
    if (!showcase.contains(document.activeElement)) {
      keyboardFocus = false;
      updatePlayback();
    }
  }, 0));
  showcase.addEventListener('pointerdown', () => {
    keyboardFocus = false;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  motion.addEventListener('change', () => {
    if (motion.matches) {
      paused = true;
      settleTransition();
      elapsed = duration;
      paintProgress();
    }
    updatePlayback();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      updatePlayback();
    }, { threshold: 0 }).observe(panel);
  }
  paintProgress();
  updatePlayback();
})();

/* Let the sticky intro card follow scroll input with a small spring bounce. */
(() => {
  const panel = document.querySelector('.home-finish .intro-panel');
  if (!panel) return;

  // Keep the sticky card centred on the opening headline, image and closing copy.
  // Only remeasure on layout changes. Scrolling still drives the spring below.
  const columns = window.matchMedia('(min-width: 761px)');
  const headline = document.querySelector('.hero-content h1');
  const summary = document.querySelector('.hero-content .hero-copy');
  function alignIntro() {
    if (!columns.matches) {
      panel.style.removeProperty('--intro-position');
      return;
    }
    const top = headline.getBoundingClientRect().top + window.scrollY;
    const bottom = summary.getBoundingClientRect().bottom + window.scrollY;
    const centred = (top + bottom - panel.offsetHeight) / 2;
    const limit = window.innerHeight - panel.offsetHeight - 16;
    panel.style.setProperty('--intro-position', Math.max(36, Math.min(centred, limit)) + 'px');
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(alignIntro);
    [panel, headline, summary, document.querySelector('.tslb-service-showcase'),
      document.querySelector('.site-header')].forEach(element => observer.observe(element));
  }
  window.addEventListener('resize', alignIntro);
  document.fonts.ready.then(alignIntro);
  alignIntro();
  const motion = window.matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
  let lastScrollY = window.scrollY;
  let displacement = 0;
  let velocity = 0;
  let frame = 0;

  const tick = () => {
    if (!motion.matches) {
      displacement = 0;
      velocity = 0;
      panel.style.removeProperty('--scroll-bounce');
      frame = 0;
      return;
    }
    velocity = (velocity - displacement * .16) * .75;
    displacement = Math.max(-18, Math.min(18, displacement + velocity));
    if (Math.abs(displacement) + Math.abs(velocity) < .12) {
      panel.style.removeProperty('--scroll-bounce');
      displacement = 0;
      velocity = 0;
      frame = 0;
      return;
    }
    panel.style.setProperty('--scroll-bounce', displacement.toFixed(2) + 'px');
    frame = window.requestAnimationFrame(tick);
  };

  window.addEventListener('scroll', () => {
    const nextScrollY = window.scrollY;
    const delta = nextScrollY - lastScrollY;
    lastScrollY = nextScrollY;
    if (!motion.matches || !delta) return;
    velocity = Math.max(-9, Math.min(9, velocity + delta * .11));
    if (!frame) frame = window.requestAnimationFrame(tick);
  }, { passive: true });
})();
