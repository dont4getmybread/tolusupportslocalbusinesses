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
  const face='<svg class="world-ticker__face" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.2"/><path class="world-ticker__hour" d="M12 12V7"/><path class="world-ticker__minute" d="M12 12V4.5"/></svg>';
  const entries=cities.map(([city],i)=>'<li class="world-ticker__city" data-clock-index="'+i+'">'+face+'<span class="world-ticker__name">'+city+'</span><time class="world-ticker__time">--:--:--</time></li>').join('');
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
  const displays=[...strip.querySelectorAll('[data-clock-index]')].map(el=>({index:Number(el.dataset.clockIndex),face:el.querySelector('svg'),time:el.querySelector('time')}));
  let timer;
  function update(){
    const now=new Date();
    const times=formatters.map(f=>Object.fromEntries(f.formatToParts(now).map(({type,value})=>[type,value])));
    displays.forEach(({index,face,time})=>{
      const {hour,minute,second}=times[index];
      const value=hour+':'+minute+':'+second;
      if(time.textContent!==value) time.textContent=value;
      time.dateTime=value;
      face.style.setProperty('--clock-hour',((Number(hour)%12)*30+Number(minute)/2)+'deg');
      face.style.setProperty('--clock-minute',(Number(minute)*6+Number(second)/10)+'deg');
    });
    clearTimeout(timer);
    if(!document.hidden)timer=setTimeout(update,1000-now.getMilliseconds()+12);
  }
  document.addEventListener('visibilitychange',update);
  update();
})();
