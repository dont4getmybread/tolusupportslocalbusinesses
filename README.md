# ToluSupportsLocalBusinesses — Marketing website

**Source of truth:** `main` on this GitHub repository.  
**Vercel project:** `tolusupportslocalbusinesses`  
**Verified deployment URL:** https://tolusupportslocalbusinesses.vercel.app

The October design work and the newer full-layout branch were consolidated into `main` on 27 December 2026. Further changes should target `main`, rather than deploying an old branch separately.

## Public pages

- `/` — animated homepage, sticky introduction, eight rotating services, ecommerce resources, podcast recommendations and client references
- `/services.html` — eight areas of tailored business support
- `/audit.html` — Business Growth Audit enquiry
- `/about.html` — positioning and approach
- `/contact.html` — business enquiries
- `/privacy.html` and `/terms.html` — basic public notices

`/store.html` lists the five tools in development. It remains marked `noindex`. The homepage store actions stay disabled until those tools are available.

## Approved visual elements preserved

- Background artwork: `assets/tslb-home-background.png`
- Homepage black overlay: **65%**
- Background drift: **3.6 seconds**, continuous
- SVG ripple: **2.4 seconds**
- Loading icon size: **88.3872px desktop**, **76.3344px mobile**
- Opening logo kept at the approved size; the circular ring has been replaced with a slim white progress bar below the icon
- Opening animation retains click-to-pause behavior: the progress bar disappears while paused and resumes on the next click
- The carousel shows four silver objects at a time. A 6.5 second ring drives each advance. Keyboard navigation, the slideshow control and reduced motion pause autoplay.
- The hero heading and text buttons use a local copy of Newsreader (SIL OFL). Inter remains the body face.
- The nine live clocks use Space Grotesk labels and the original LED paths. The strip remains fixed during scrolling.

## Latest feedback implemented

- The source is the user-provided `First things first.docx` and its eight linked service tabs in the TSLB Google Doc.
- Wordmark replaced with the supplied futuristic TSLB reference, traced as `assets/tslb-wordmark-reference.svg` in white for dark backgrounds.
- Typography uses natural case, legible sizes and normal spacing; avoid tiny uppercase tracked labels or generic AI-styled formatting in future changes.
- All eight service descriptions have been shortened from their respective source tabs, including Local Customer Acquisition and bespoke Booking & Customer Management Systems.
- The user is handling the custom domain separately; do not alter registrar/email DNS without explicit request.

## Resource mailing list

The join form posts JSON to `/api/subscribe` on Node 24. A private Vercel Blob store supplies `BLOB_READ_WRITE_TOKEN` to the function. The first visit creates an empty SQLite file. Each environment has a separate object, with production at `resources/production/subscribers.sqlite`. The database contains the normalised email address and UTC signup time. Concurrent writes use the current ETag and retry on conflicts.

The public GET route returns only the count. A count of zero is hidden. Authorised project members can download the database from the private store in Vercel. Keep downloads private. Use conditional writes for corrections or removals so new signups are preserved. Storage records consent to resource updates. Sending campaigns and managing automatic unsubscribes require a separate mailing provider. The privacy page gives readers a contact address for removal requests.

## Enquiries

Audit and contact forms prepare email drafts. Submission opens a pre-addressed email with the completed form fields. Visitors must press **Send** in their mail app. A copy fallback is available when a mail client does not open.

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
- Test mobile navigation, the four visible service tabs, all five resource folders and podcast embeds.
- Verify SSL and hostname routing after registrar DNS is updated.

No public pricing or guaranteed performance claims are published. Copy and privacy/terms notices should be reviewed before accepting client enquiries.
