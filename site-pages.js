'use strict';
(function () {
  document.querySelectorAll('[data-year]').forEach(function (node) { node.textContent = String(new Date().getFullYear()); });
  // Let links from the Services page preselect the appropriate audit category.
  try {
    var requested = new URLSearchParams(window.location.search).get('service');
    var select = document.getElementById('audit-service');
    if (select && requested && Array.prototype.some.call(select.options, function (option) { return option.value === requested; })) select.value = requested;
  } catch (error) {}

  // The icons have no configured destination yet; never invent a business social URL.
  document.querySelectorAll('[data-contact-social]').forEach(function (button) {
    button.addEventListener('click', function () {
      var service = button.getAttribute('data-contact-social');
      var status = button.closest('.contact-popover')?.querySelector('.contact-social-status');
      var url = window.TSLB_SITE?.socialLinks?.[service];
      if (typeof url === 'string' && /^https:\/\//i.test(url)) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else if (status) {
        status.textContent = service + ' link is not configured yet.';
      }
    });
  });
  function makeMessage(form, title) {
    var lines = [title, ''];
    new FormData(form).forEach(function (value, key) {
      if (!String(value).trim() || key === 'website-trap') return;
      lines.push(key.replace(/[_-]/g,' ').replace(/\b\w/g, function (s) { return s.toUpperCase(); }) + ': ' + String(value).trim());
    });
    return lines.join('\n');
  }
  document.querySelectorAll('form[data-email-request]').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (form.querySelector('[name="website-trap"]')?.value) return;
      var target = form.getAttribute('data-email-request');
      var kind = form.getAttribute('data-kind') || 'Enquiry';
      var text = makeMessage(form, kind + ' — ToluSupportsLocalBusinesses');
      var subject = encodeURIComponent(kind + ' — TSLB');
      var status = form.querySelector('.form-result');
      var copy = form.querySelector('.copy-fallback');
      var url = 'mailto:' + target + '?subject=' + subject + '&body=' + encodeURIComponent(text);
      if (status) status.textContent = 'Your email app should open with your request prepared. Please press Send there to submit it. Nothing has been sent automatically.';
      if (copy) {
        copy.hidden = false;
        copy.onclick = async function () {
          try { await navigator.clipboard.writeText('To: ' + target + '\nSubject: ' + kind + ' — TSLB\n\n' + text); if (status) status.textContent = 'Request copied. Paste it into an email to ' + target + ' and send.'; }
          catch { if (status) status.textContent = 'Copy not available. Email your request to ' + target + '.'; }
        };
      }
      window.location.href = url;
    });
  });
})();

/* Local times are derived from the visitor's clock using IANA time zones. */
(() => {
  const header = document.querySelector('.site-header, .page-header');
  const nav = header?.querySelector('.site-nav, .page-nav');
  if (!nav || header.querySelector('.nav-clocks')) return;
  const cities = [["Lagos","Africa/Lagos"],["Accra","Africa/Accra"],["Nairobi","Africa/Nairobi"],["Cape Town","Africa/Johannesburg"],["Freetown","Africa/Freetown"],["Monrovia","Africa/Monrovia"],["Banjul","Africa/Banjul"],["Mbabane","Africa/Mbabane"],["London","Europe/London"]];
  const clocks = cities.map(([city, zone]) => ({
    city, zone,
    formatter: new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    })
  }));
  const face = '<svg class="nav-clock__face" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle class="nav-clock__rim" cx="12" cy="12" r="10.6"/><path class="nav-clock__marks" d="M12 3v1.4M21 12h-1.4M12 21v-1.4M3 12h1.4"/><path class="nav-clock__hour" d="M12 12V7"/><path class="nav-clock__minute" d="M12 12V4.5"/><path class="nav-clock__second" d="M12 14V3.4"/><circle class="nav-clock__pin" cx="12" cy="12" r="1"/></svg>';
  const widget = document.createElement('div');
  widget.className = 'nav-clocks';
  widget.innerHTML = '<button type="button" class="nav-clocks__toggle" aria-expanded="false" aria-controls="nav-clock-list" aria-label="World clocks">' + face + '<span class="nav-clock__reading"><span class="nav-clock__city">Lagos</span><time class="nav-clock__time">--:--</time></span><svg class="nav-clocks__chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg></button><ul class="nav-clocks__list" id="nav-clock-list" aria-label="Local time in nine cities">' + clocks.map(({city}) => '<li class="nav-clock"><span class="nav-clock__reading">' + face + '<time class="nav-clock__time">--:--</time></span><span class="nav-clock__city">' + city + '</span></li>').join('') + '</ul>';
  header.classList.add('has-world-clocks');
  header.insertBefore(widget, nav);
  const toggle = widget.querySelector('.nav-clocks__toggle');
  const entries = [...widget.querySelectorAll('.nav-clock')];
  const summary = { face: toggle.querySelector('.nav-clock__face'), time: toggle.querySelector('time') };
  const displays = entries.map(entry => ({face: entry.querySelector('.nav-clock__face'), time: entry.querySelector('time')}));
  const setOpen = open => {
    widget.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('pointerdown', e => { if (!widget.contains(e.target)) setOpen(false); });
  widget.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  function render(display, hour, minute, second) {
    const text = hour + ':' + minute;
    if (display.time.textContent !== text) display.time.textContent = text;
    display.time.dateTime = text + ':' + second;
    display.face.style.setProperty('--clock-hour', ((Number(hour) % 12) * 30 + Number(minute) / 2) + 'deg');
    display.face.style.setProperty('--clock-minute', (Number(minute) * 6 + Number(second) / 10) + 'deg');
    display.face.style.setProperty('--clock-second', (Number(second) * 6) + 'deg');
  }
  let timer;
  function update() {
    const now = new Date();
    clocks.forEach(({formatter}, index) => {
      const parts = Object.fromEntries(formatter.formatToParts(now).map(({type,value}) => [type,value]));
      render(displays[index], parts.hour, parts.minute, parts.second);
      if (index === 0) render(summary, parts.hour, parts.minute, parts.second);
    });
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(update, 1000 - now.getMilliseconds() + 12);
  }
  document.addEventListener('visibilitychange', update);
  update();
})();
