'use strict';
(function () {
  document.querySelectorAll('[data-current-year]').forEach(node => {
    node.textContent = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Africa/Lagos' }).format(new Date());
  });

  // Let links from the Services page preselect the appropriate audit category.
  try {
    var requested = new URLSearchParams(window.location.search).get('service');
    var select = document.getElementById('audit-service');
    if (select && requested && Array.prototype.some.call(select.options, function (option) { return option.value === requested; })) select.value = requested;
  } catch (error) {}

  const contact = document.querySelector('.contact-nav');
  if (contact) {
    const trigger = contact.querySelector('button');
    const menu = contact.querySelector('.contact-popover');
    function toggle(open) {
      trigger.setAttribute('aria-expanded', String(open));
      menu.hidden = !open;
      trigger.setAttribute('aria-label', open ? 'Close contact options' : 'Contact us');
    }
    trigger.addEventListener('click', () => toggle(menu.hidden));
    document.addEventListener('click', event => {
      if (!contact.contains(event.target)) toggle(false);
    });
    contact.addEventListener('focusout', event => {
      if (event.relatedTarget && !contact.contains(event.relatedTarget)) toggle(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !menu.hidden) {
        toggle(false);
        trigger.focus();
      }
    });
  }

  // Keep the actual link and button labels in a single accessible text node.
  function wrapLabel(element, style) {
    const label = document.createElement('span');
    label.className = style + '-label';
    label.append(...element.childNodes);
    element.append(label);
    element.classList.add(style);
  }
  document.querySelectorAll('.page-btn,.glass-button,.tslb-service-showcase__cta').forEach(button => {
    wrapLabel(button, 'action');
    if (!button.querySelector('svg')) return;
    // Touch browsers can delay :active until the finger lifts. Give the arrow
    // immediate feedback without delaying navigation or capturing scroll gestures.
    let release;
    button.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0) return;
      clearTimeout(release);
      button.setAttribute('data-pressed', '');
    });
    button.addEventListener('pointerup', () => {
      if (button.hasAttribute('data-pressed')) {
        release = setTimeout(() => button.removeAttribute('data-pressed'), 180);
      }
    });
    button.addEventListener('pointercancel', () => button.removeAttribute('data-pressed'));
  });
  document.querySelectorAll('a[href],.nav-link').forEach(link => {
    if (link.matches('.action,.contact-icon,.icon-button,.footer-social') || !link.textContent.trim() || link.querySelector('img')) return;
    wrapLabel(link, 'line-link');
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

/* Live IANA local times in a seamless repeating ticker. */
(() => {
  const header = document.querySelector('.site-header, .page-header');
  if (!header || document.querySelector('.world-ticker')) return;
  const cities = [["Lagos","Africa/Lagos"],["Accra","Africa/Accra"],["Nairobi","Africa/Nairobi"],["Cape Town","Africa/Johannesburg"],["Freetown","Africa/Freetown"],["Monrovia","Africa/Monrovia"],["Banjul","Africa/Banjul"],["Mbabane","Africa/Mbabane"],["London","Europe/London"]];
  const formatters = cities.map(([,zone]) => new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
  // One closed outline per numeral, with a full-width crossbar on 4 and no seams on 7.
  // At 48 × 8 each stroke is one CSS pixel. Extra space separates the three pairs.
  const digitPaths = [
    'M0 0H10V16H0ZM2 2V14H8V2Z',
    'M1 3L5 0H6V14H10V16H0V14H4V3L1 5Z',
    'M0 0H10V9H2V14H10V16H0V7H8V2H0Z',
    'M0 0H10V16H0V14H8V9H1V7H8V2H0Z',
    'M0 0H2V7H8V0H10V16H8V9H0Z',
    'M0 0H10V2H2V7H10V16H0V14H8V9H0Z',
    'M0 0H10V2H2V7H10V16H0ZM2 9V14H8V9Z',
    'M0 0H10V16H8V2H0Z',
    'M0 0H10V16H0ZM2 2V7H8V2ZM2 9V14H8V9Z',
    'M0 0H10V16H0V14H8V9H0ZM2 2V7H8V2Z'
  ];
  const digitPositions = [0, 14, 36, 50, 72, 86];
  const led='<svg class="world-ticker__led" viewBox="0 0 96 16" aria-hidden="true" focusable="false">'+
    digitPositions.map((x,i)=>'<path class="digit" data-led-digit="'+i+'" transform="translate('+x+' 0)" d=""/>').join('')+
    '<path class="colon" d="M29 4h2v2h-2zM29 10h2v2h-2zM65 4h2v2h-2zM65 10h2v2h-2z"/></svg>';
  const entries=cities.map(([city],i)=>'<li class="world-ticker__city" data-clock-index="'+i+'"><span class="world-ticker__name">'+city+'</span><time class="world-ticker__time">'+led+'<span class="world-ticker__spoken">--:--:--</span></time></li>').join('');
  const strip=document.createElement('div');
  strip.className='world-ticker';
  strip.setAttribute('role','region');
  strip.setAttribute('aria-label','Local times across nine cities');
  strip.innerHTML='<div class="world-ticker__window"><div class="world-ticker__track"><ul class="world-ticker__group">'+entries+'</ul><ul class="world-ticker__group" aria-hidden="true">'+entries+'</ul></div></div>';
  header.before(strip);
  const updateTheme = () => strip.classList.toggle('is-scrolled', window.scrollY > 0);
  window.addEventListener('scroll', updateTheme, { passive: true });
  updateTheme();
  const displays=[...strip.querySelectorAll('[data-clock-index]')].map(el=>({index:Number(el.dataset.clockIndex),time:el.querySelector('time'),spoken:el.querySelector('.world-ticker__spoken'),digits:[...el.querySelectorAll('[data-led-digit]')]}));
  let timer;
  function update(){
    const now=new Date();
    const times=formatters.map(f=>Object.fromEntries(f.formatToParts(now).map(({type,value})=>[type,value])));
    displays.forEach(({index,time,spoken,digits})=>{
      const {hour,minute,second}=times[index];
      const value=hour+':'+minute+':'+second;
      if(spoken.textContent!==value) spoken.textContent=value;
      time.dateTime=value;
      const numbers=hour+minute+second;
      digits.forEach((node,i)=>{
        const n=numbers[i];
        if(node.dataset.value===n)return;
        node.dataset.value=n;
        node.setAttribute('d',digitPaths[Number(n)]);
      });
    });
    clearTimeout(timer);
    if(!document.hidden)timer=setTimeout(update,1000-now.getMilliseconds()+12);
  }
  document.addEventListener('visibilitychange',update);
  update();
})();
