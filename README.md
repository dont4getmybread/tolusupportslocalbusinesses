# ToluSupportsLocalBusinesses — Marketing website

**Source of truth:** `main` on this GitHub repository.  
**Vercel project:** `tolusupportslocalbusinesses`  
**Verified deployment URL:** https://tolusupportslocalbusinesses.vercel.app

The October design work and the newer full-layout branch were consolidated into `main` on 27 December 2026. Further changes should target `main`, rather than deploying an old branch separately.

## Public pages

- `/` — animated homepage, sticky introduction, cycling service cards, eight service accordions, podcast recommendations and audit CTA
- `/services.html` — eight areas of tailored business support
- `/audit.html` — Business Growth Audit enquiry
- `/about.html` — positioning and approach
- `/contact.html` — business enquiries
- `/privacy.html` and `/terms.html` — basic public notices

`/store.html` contains an earlier concept store. It is **not** linked from the main navigation and is marked `noindex` until the proposed products and launch details are confirmed.

## Approved visual elements preserved

- Background artwork: `assets/tslb-home-background.png`
- Homepage black overlay: **65%**
- Background drift: **3.6 seconds**, continuous
- SVG ripple: **2.4 seconds**
- Loading icon size: **88.3872px desktop**, **76.3344px mobile**
- Loading ring centred at 145% of the logo container, with a brighter stroke
- Opening animation has the existing click-to-pause behavior: the ring disappears while paused
- Frameless horizontal auto-cycling cards

## Enquiry flow — important operational limitation

Audit and contact forms are **email handoffs**, not server-backed lead capture. Submission opens a pre-addressed email with the completed form fields. Visitors must press **Send** in their mail app. A copy fallback is available when a mail client does not open.

Recipient addresses:
- `hello@tolusupportslocalbusinesses.com`
- `audit@tolusupportslocalbusinesses.com`

To capture leads directly in the browser without requiring an email client, add an approved email/form provider and server endpoint. Do not claim forms submit automatically until this has been tested.

## Custom domain setup

Both `tolusupportslocalbusinesses.com` and `www.tolusupportslocalbusinesses.com` are attached to the Vercel project. The `www` hostname redirects to the apex domain.

**Registrar DNS remains necessary** unless it is already configured:
- Apex (`@`): `A` record → `76.76.21.21`
- `www`: `CNAME` → `cname.vercel-dns.com`

Nameservers currently reported by Vercel are SpaceShip's `launch1.spaceship.net` and `launch2.spaceship.net`. Keep all mail-related MX, SPF, DKIM and DMARC records untouched.

After the custom domain is correctly routing, update canonical URLs and `sitemap.xml` to use the custom domain; resubmit the sitemap to search engines.

## Testing checklist

- Confirm desktop and mobile display: homepage, six informational pages, and 8 service anchors.
- Confirm the intro runs in a new browser session and can pause/resume; no loading overlay remains.
- Check homepage animation with `prefers-reduced-motion`.
- Test contact and audit email handoffs (including the copy fallback) with a real mail client.
- Test mobile navigation, service accordions, and podcast embed behavior.
- Verify SSL and hostname routing after registrar DNS is updated.

No public pricing or guaranteed performance claims are published. Copy and privacy/terms notices should be reviewed before accepting client enquiries.
