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

/* Live IANA local times in a seamless repeating ticker. */
(() => {
  const header = document.querySelector('.site-header, .page-header');
  if (!header || document.querySelector('.world-ticker')) return;
  const cities = [["Lagos","Africa/Lagos"],["Accra","Africa/Accra"],["Nairobi","Africa/Nairobi"],["Cape Town","Africa/Johannesburg"],["Freetown","Africa/Freetown"],["Monrovia","Africa/Monrovia"],["Banjul","Africa/Banjul"],["Mbabane","Africa/Mbabane"],["London","Europe/London"]];
  const formatters = cities.map(([,zone]) => new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
  // Seven-segment LED digits, rendered as crisp vectors rather than an external font.
  const segments={
    a:'M2.7 0.4H8.3L9.5 1.6 8.3 2.8H2.7L1.5 1.6Z',
    b:'M9.8 2.3 11 3.5V7.1L9.8 8.3 8.6 7.1V3.5Z',
    c:'M9.8 9.7 11 10.9V14.5L9.8 15.7 8.6 14.5V10.9Z',
    d:'M2.7 15.2H8.3L9.5 16.4 8.3 17.6H2.7L1.5 16.4Z',
    e:'M1.2 9.7 2.4 10.9V14.5L1.2 15.7 0 14.5V10.9Z',
    f:'M1.2 2.3 2.4 3.5V7.1L1.2 8.3 0 7.1V3.5Z',
    g:'M2.7 7.8H8.3L9.5 9 8.3 10.2H2.7L1.5 9Z'
  };
  const digitSegments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
  const digitPositions=[0,12,29,41,58,70];
  const led='<svg class="world-ticker__led" viewBox="0 0 81 18" aria-hidden="true" focusable="false">'+
    digitPositions.map((x,i)=>'<g data-led-digit="'+i+'" transform="translate('+x+' 0)">'+Object.entries(segments).map(([key,d])=>'<path data-segment="'+key+'" class="segment" d="'+d+'"/>').join('')+'</g>').join('')+
    '<path class="colon" d="M25 5h2v2h-2zM25 11h2v2h-2zM54 5h2v2h-2zM54 11h2v2h-2z"/></svg>';
  const entries=cities.map(([city],i)=>'<li class="world-ticker__city" data-clock-index="'+i+'"><span class="world-ticker__name">'+city+'</span><time class="world-ticker__time">'+led+'<span class="world-ticker__spoken">--:--:--</span></time></li>').join('');
  const pauseIcon='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z"/></svg>';
  const playIcon='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l6 4-6 4z"/></svg>';
  const strip=document.createElement('div');
  strip.className='world-ticker';
  strip.setAttribute('role','region');
  strip.setAttribute('aria-label','Local times across nine cities');
  strip.innerHTML='<div class="world-ticker__window"><div class="world-ticker__track"><ul class="world-ticker__group">'+entries+'</ul><ul class="world-ticker__group" aria-hidden="true">'+entries+'</ul></div></div><button class="world-ticker__pause" type="button" aria-label="Pause world clock motion" title="Pause world clock motion">'+pauseIcon+'</button>';
  header.before(strip);
  const pause=strip.querySelector('.world-ticker__pause');
  pause.addEventListener('click',()=>{
    const paused=strip.classList.toggle('is-paused');
    pause.innerHTML=paused?playIcon:pauseIcon;
    const label=paused?'Resume world clock motion':'Pause world clock motion';
    pause.setAttribute('aria-label',label);pause.title=label;
  });
  const displays=[...strip.querySelectorAll('[data-clock-index]')].map(el=>({index:Number(el.dataset.clockIndex),time:el.querySelector('time'),spoken:el.querySelector('.world-ticker__spoken'),digits:[...el.querySelectorAll('[data-led-digit]')].map(g=>({node:g,segments:[...g.querySelectorAll('[data-segment]')]}))}));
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
      digits.forEach(({node,segments},i)=>{
        const n=numbers[i];
        if(node.dataset.value===n)return;
        node.dataset.value=n;
        const lit=digitSegments[Number(n)];
        segments.forEach(s=>s.classList.toggle('is-lit',lit.includes(s.dataset.segment)));
      });
    });
    clearTimeout(timer);
    if(!document.hidden)timer=setTimeout(update,1000-now.getMilliseconds()+12);
  }
  document.addEventListener('visibilitychange',update);
  update();
})();
