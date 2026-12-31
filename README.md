# ToluSupportsLocalBusinesses — Marketing website

**Source of truth:** `main` on this GitHub repository.  
**Vercel project:** `tolusupportslocalbusinesses`  
**Public website** https://tolusupportslocalbusinesses.com

**Vercel deployment** https://tolusupportslocalbusinesses.vercel.app

The October design work and the newer full-layout branch were consolidated into `main` on 27 December 2026. Further changes should target `main`, rather than deploying an old branch separately.

## Public pages

- `/` — animated homepage, sticky introduction, eight rotating services, ecommerce resources, podcast recommendations and client references
- `/portfolio` — searchable client portfolio with references and website links

The old HTML files are excluded from deployment. Their addresses redirect through `vercel.json`.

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


## Resource mailing list

The join form posts JSON to `/api/subscribe` on Node 24. A private Vercel Blob store supplies `BLOB_READ_WRITE_TOKEN` to the function. The first signup creates the SQLite database. Each environment has a separate object, with production at `resources/production/subscribers.sqlite`. The database contains the normalised email address and UTC signup time. Concurrent writes use the current ETag and retry on conflicts.

The site sends confirmed production signups to the separate TSLB Mailing List form. A private Google Sheet receives the raw records. Its Subscribers tab displays the email and original signup time in Lagos, with identical retries shown once. Keep the editor, response summary and spreadsheet private. If the form changes, verify the published URL, question name and sheet formula before switching over.

The existing GET request returns only service status. It retries pending deliveries on site visits with a ten-minute CDN cache. Submissions also drain pending records. A five-minute lease prevents concurrent workers from sending the same batch. Preview signups are isolated from the real list. The mailing list stores consent for resource updates. It does not send campaigns.

Vercel Schedules calls `GET /api/sync-mailing-list` every half hour, even without site visits. On Hobby, Vercel spreads the start time over a 15-minute window. The handler requires the production-only sensitive environment variable `CRON_SECRET` and accepts Vercel’s bearer token. It drains pending records in batches using the same five-minute leases as signups. Run it from the project’s Schedules page to retry immediately. No subscriber details appear in responses or logs.

## Enquiries

Both audit links open the published TSLB Business Growth Audit. Google Forms collects verified email addresses, limits submissions to one per Google account and records responses in the linked private spreadsheet. Keep that spreadsheet private. Only the public responder link belongs in this project.

The project button on both pages uses the Cal.com popup for [the 30-minute event](https://cal.com/dont4getmybread/30min). Its link also works directly when the embed script is unavailable. When a destination changes, update the corresponding redirect in `vercel.json`.

## Custom domain setup

Both `tolusupportslocalbusinesses.com` and `www.tolusupportslocalbusinesses.com` are attached to the Vercel project. The `www` hostname redirects to the apex domain.

Spaceship website records
- Apex (`@`): `A` record → `76.76.21.21`
- `www`: `CNAME` → `cname.vercel-dns.com`

Nameservers currently reported by Vercel are SpaceShip's `launch1.spaceship.net` and `launch2.spaceship.net`. Keep all mail-related MX, SPF, DKIM and DMARC records untouched.

Both canonical URLs and the two sitemap entries use the apex domain.

## Testing checklist

- Confirm desktop and mobile display: homepage, eight service tabs and portfolio.
- Confirm the intro runs in a new browser session and can pause/resume; no loading overlay remains.
- Check homepage animation with `prefers-reduced-motion`.
- Check Cal availability on both pages and verify that both audit links open the same published Google Form.
- Test mobile navigation, the four visible service tabs, all five resource folders and podcast embeds.
- Verify SSL and hostname routing after registrar DNS is updated.

No public pricing or guaranteed performance claims are published.
