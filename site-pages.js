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
