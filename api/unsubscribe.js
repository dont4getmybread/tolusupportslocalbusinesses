import { leaveList, limited, validEmail } from './subscribe.js';

// Serve a first-party form without scripts, trackers or email addresses in links.
// Link previews, mail scanners and GET requests never change a subscription.
function page(res, status, message = '', done = false) {
  const title = done ? 'Request received' : 'Unsubscribe';
  const body = done
    ? '<p>If this address was on the TSLB mailing list, it has been removed. You don’t need to do anything else.</p>'
    : `<p>Enter the email address you used to join the TSLB mailing list. We’ll stop sending you updates about tools, resources and events.</p>
       <form method="post" action="/unsubscribe">
         <label for="email">Email address</label>
         <input id="email" name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" required maxlength="254" placeholder="you@example.com">
         <input name="website" type="text" hidden tabindex="-1" autocomplete="off" aria-hidden="true">
         ${message ? '<p role="alert">' + message + '</p>' : ''}
         <button type="submit" name="intent" value="unsubscribe">Unsubscribe</button>
       </form>`;
  res.setHeader('Content-Type','text/html; charset=utf-8');
  return res.status(status).end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} — ToluSupportsLocalBusinesses</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="preload" href="/assets/newsreader.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/site-pages.css?v=mobile-footer-2">
  <style>
    body.optout { padding:0; min-height:100vh; min-height:100svh; display:grid; align-items:center; }
    .optout .tslb-home-image > img { filter:brightness(.44) saturate(1.16); }
    .optout main { width:min(100%,550px); min-width:0; margin:auto; padding:48px 28px; }
    .brand { display:inline-block; margin-bottom:clamp(48px,9vh,90px); }
    .brand img { display:block; width:clamp(128px,30vw,180px); height:auto; }
    h1 { font:440 clamp(36px,7vw,54px)/1.1 var(--display); letter-spacing:-.045em; margin:0 0 18px; }
    p { font-size:16px; line-height:1.65; color:#edf0ee; margin:0; }
    form { margin-top:34px; }
    label { display:block; font-size:14px; margin-bottom:10px; }
    input[type=email],button { width:100%; min-height:52px; border:1px solid #ffffff75; padding:14px 16px; font-size:16px; }
    input[type=email] { background:#0a0a0acc; color:white; }
    input::placeholder { color:#b9bcbd; }
    button { margin-top:14px; color:#0a0a0a; background:#edf0e4; font:700 18px/1.25 var(--display); }
    button:hover,button:focus-visible { background:white; }
    [role=alert] { margin-top:14px; font-size:15px; color:#ffe0ce; }
    nav { margin-top:36px; display:flex; gap:18px 26px; flex-wrap:wrap; }
    nav a { font-size:14px; text-decoration:underline; text-underline-offset:4px; }
    @media(max-width:480px) { .optout main { padding:36px 22px; } }
  </style>
</head>
<body class="optout">
  <div class="tslb-home-image" aria-hidden="true"><img src="/assets/tslb-home-background.png" alt="" width="1254" height="1254"></div>
  <main>
    <a class="brand" href="/" aria-label="TSLB home"><img src="/assets/tslb-wordmark-reference.svg" alt="TSLB" width="186" height="43"></a>
    <h1>${title}</h1>
    ${body}
    <nav aria-label="More from TSLB"><a href="/">Back to home</a><a href="/privacy#resources">Privacy policy</a></nav>
  </main>
</body></html>`);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  if (req.method === 'HEAD') return res.status(200).end();
  if (req.method === 'GET') return page(res, 200);
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, HEAD, POST');
    return res.status(405).end();
  }
  const headers = req.headers;
  if (headers.origin !== 'https://' + headers.host || (headers['sec-fetch-site'] && headers['sec-fetch-site'] !== 'same-origin')) {
    return page(res, 403, 'Please use this form to unsubscribe.');
  }
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(headers['content-type'] || '')) return res.status(415).end();
  if (Number(headers['content-length']) > 2048) return res.status(413).end();
  if (limited('leave:' + (headers['x-vercel-forwarded-for'] || headers['x-forwarded-for'] || 'local'))) {
    res.setHeader('Retry-After', '60');
    return page(res, 429, 'Please wait a minute before trying again.');
  }
  const fields = typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body;
  const email = typeof fields?.email === 'string' ? fields.email.trim().toLowerCase() : '';
  if (fields?.website || fields?.intent !== 'unsubscribe' || !validEmail(email)) {
    return page(res, 400, 'Check your email address and select Unsubscribe.');
  }
  try {
    await leaveList(email);
    // Same response for unknown, previously removed and newly removed addresses.
    return page(res, 200, '', true);
  } catch {
    console.error('Mailing list opt-out unavailable');
    return page(res, 503, 'We couldn’t process your request. Please try again in a moment.');
  }
}
