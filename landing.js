'use strict';

(() => {
  const config = window.TSLB_SITE || {};
  const dialog = document.getElementById('site-dialog');
  const dialogTitle = document.getElementById('site-dialog-title');
  const dialogContent = document.getElementById('site-dialog-content');
  const referenceSubject = 'Reference Request – ToluSupportsLocalBusinesses';
  const referenceBody = "Hello,\n\nI came across Motley Consultancy on the ToluSupportsLocalBusinesses website.\n\nI'm considering working with them and would appreciate hearing about your experience.\n\nWould you recommend their services?\n\nThank you.";

  function showInformation(title, message, includeReference = false) {
    if (!dialog) return;
    dialogTitle.textContent = title;
    dialogContent.replaceChildren();
    const paragraph = document.createElement('p');
    paragraph.textContent = message;
    dialogContent.append(paragraph);
    if (includeReference) {
      const template = document.createElement('pre');
      template.className = 'email-template';
      template.textContent = `Subject: ${referenceSubject}\n\n${referenceBody}`;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'glass-button';
      copy.textContent = 'Copy email text';
      const status = document.createElement('p');
      status.className = 'dialog-status';
      status.setAttribute('role', 'status');
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(template.textContent);
          status.textContent = 'Email text copied.';
        } catch {
          status.textContent = 'Select the email text above to copy it.';
        }
      });
      dialogContent.append(template, copy, status);
    }
    dialog.showModal();
  }

  dialog?.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  const safeHttps = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
    catch { return null; }
  };

  document.querySelectorAll('[data-motley]').forEach(button => {
    button.addEventListener('click', () => {
      if (button.dataset.motley === 'website') {
        const url = safeHttps(config.motleyWebsite);
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
        else showInformation('Motley Consultancy', 'The client’s website link will be available here shortly.');
      } else {
        const email = config.motleyReferenceEmail;
        if (typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(referenceSubject)}&body=${encodeURIComponent(referenceBody)}`;
        } else {
          showInformation('Contact for recommendation', 'The client’s public reference email address will be available here shortly.', true);
        }
      }
    });
  });

  document.querySelectorAll('[data-social]').forEach(button => {
    button.addEventListener('click', () => {
      const service = button.dataset.social;
      const url = safeHttps(config.socialLinks?.[service]);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else showInformation(service, `Our ${service} profile will be linked here soon.`);
    });
  });

  document.querySelectorAll('[data-policy]').forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.policy;
      const url = safeHttps(config.policies?.[key]);
      if (url) location.href = url;
      else showInformation(key === 'terms' ? 'Terms' : 'Privacy', key === 'terms'
        ? 'Our terms of use will be published here before the store opens.'
        : 'Our privacy policy will be published here before subscriptions and the store open.');
    });
  });

  document.querySelectorAll('[data-current-year]').forEach(node => {
    node.textContent = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Africa/Lagos' }).format(new Date());
  });

  const player = document.getElementById('featured-podcast');
  if (!player) return;

  fetch('/podcasts.json').then(response => {
    if (!response.ok) throw new Error('Podcast recommendations unavailable');
    return response.json();
  }).then(shows => {
    if (!Array.isArray(shows) || !shows.length) return;
    // Select a different show each day, with the day starting at 06:00 Lagos time.
    // Native show embeds fetch the publisher's current episodes from Spotify.
    let selected = Math.floor((Date.now() - 5 * 60 * 60 * 1000) / 86400000) % shows.length;
    const counter = document.getElementById('podcast-counter');
    const label = document.getElementById('podcast-label');
    const link = document.getElementById('featured-podcast-link');
    const status = document.getElementById('podcast-status');

    function embedUrl(show) {
      if (!/^[a-zA-Z0-9]{22}$/.test(show.showId)) return null;
      return `https://open.spotify.com/embed/show/${show.showId}?utm_source=generator`;
    }

    function selectShow(index, announce = true) {
      selected = (index + shows.length) % shows.length;
      const show = shows[selected];
      const src = embedUrl(show);
      if (!src || !safeHttps(show.showUrl)) return;
      player.src = src;
      player.title = `${show.show} on Spotify`;
      link.href = show.showUrl;
      label.textContent = `${show.region} · ${show.show}`;
      counter.textContent = `${String(selected + 1).padStart(2, '0')} / ${String(shows.length).padStart(2, '0')}`;
      if (announce) status.textContent = `Now showing ${show.show}.`;
    }

    selectShow(selected, false);
    document.getElementById('podcast-prev').addEventListener('click', () => selectShow(selected - 1));
    document.getElementById('podcast-next').addEventListener('click', () => selectShow(selected + 1));

    const directory = document.querySelector('.podcast-directory');
    directory.addEventListener('toggle', () => {
      const list = document.getElementById('podcast-directory');
      if (!directory.open || list.childElementCount) return;
      shows.forEach(show => {
        const src = embedUrl(show);
        if (!src || !safeHttps(show.showUrl)) return;
        const item = document.createElement('div');
        item.className = 'podcast-directory-item';
        const iframe = document.createElement('iframe');
        iframe.className = 'spotify-frame';
        iframe.src = src;
        iframe.title = `${show.show} on Spotify`;
        iframe.loading = 'lazy';
        iframe.height = '152';
        iframe.width = '100%';
        iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
        const external = document.createElement('a');
        external.className = 'text-link';
        external.href = show.showUrl;
        external.target = '_blank';
        external.rel = 'noopener noreferrer';
        external.textContent = `${show.show} ↗`;
        item.append(iframe, external);
        list.append(item);
      });
    });
  }).catch(() => {
    // The initial native Spotify player and its listening link remain usable.
    document.getElementById('podcast-prev').hidden = true;
    document.getElementById('podcast-next').hidden = true;
    document.querySelector('.podcast-directory').hidden = true;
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

  const paintProgress = () => {
    rings[active].style.strokeDashoffset = String(100 * (1 - Math.min(elapsed / duration, 1)));
  };
  const stopClock = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
  };
  const updatePlayback = () => {
    pause.setAttribute('aria-label', paused ? 'Play image slideshow' : 'Pause image slideshow');
    pause.title = paused ? 'Play slideshow' : 'Pause slideshow';
    stopClock();
    if (!paused && !keyboardFocus && !document.hidden && inView && !switching) {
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

  const select = async index => {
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
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      keyboardFocus = true;
      tabs[next].focus();
      select(next);
    });
  });

  pause.addEventListener('click', () => {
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
