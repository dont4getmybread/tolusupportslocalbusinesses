import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const production = process.env.VERCEL_ENV === 'production';
const key = 'resources/' + (process.env.VERCEL_ENV || 'development') + '/subscribers.sqlite';
const access = 'private';

// Use the published, write-only mailing-list form, never the business audit.
const form = 'https://docs.google.com/forms/d/e/1FAIpQLSdVmn6ry9T6QxfT72zufIiUzz91eq4EWW5phwrjQC56MD_Nzw/';
const recordPrefix = 'tslb-75d5efb2b894d1993aea';
let fieldName;
async function signupField() {
  if (fieldName) return fieldName;
  const page = await fetch(form + 'viewform?hl=en', { redirect:'error', signal:AbortSignal.timeout(4500) });
  if (!page.ok) throw new Error('Form unavailable');
  const html = (await page.text()).replaceAll('&quot;', '"');
  if (!html.includes('TSLB Mailing List') || !html.includes('Website signup record')) {
    throw new Error('Unexpected form');
  }
  // Resolve the single published short-answer input. Fail closed if its schema changes.
  const names = new Set([...html.matchAll(/name="(entry\.\d+)(?:_sentinel)?"/g)].map(m => m[1]));
  const question = html.match(/"Website signup record",null,0,\[\[(\d+),/);
  if (question) names.add('entry.' + question[1]);
  if (names.size !== 1) throw new Error('Unexpected input');
  fieldName = [...names][0];
  return fieldName;
}

async function sendRecord({email, joined_at, removal}) {
  const field = await signupField();
  const joined = Date.parse(joined_at);
  if (!Number.isFinite(joined) || !validEmail(email)) throw new Error('Invalid signup');
  const response = await fetch(form + 'formResponse?hl=en', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(5000),
    // An opt-out cancels this exact signup, including any late or duplicate deliveries.
    body:new URLSearchParams({ [field]: recordPrefix + ' ' + joined + ' ' + email + (removal ? ' unsubscribe' : '') })
  });
  if (!response.ok || !/your response has been recorded|freebirdFormviewerViewResponseConfirmationMessage/i.test(await response.text())) {
    fieldName = undefined;
    throw new Error('Sync not confirmed');
  }
}

// The subscriber and delivery state share one ETag-protected SQLite snapshot.
// Never send to Sheets inside this retry loop, since a competing writer may win.
async function updateList(change) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const snapshot = await get(key, { access, useCache:false });
    if (snapshot && (!snapshot.blob.etag || snapshot.statusCode !== 200)) throw new Error('Unavailable snapshot');
    const dir = await mkdtemp(join(tmpdir(), 'resources-'));
    const file = join(dir, 'list.sqlite');
    try {
      if (snapshot) {
        const buffer = await new Response(snapshot.stream).arrayBuffer();
        await writeFile(file, new Uint8Array(buffer), { mode:0o600 });
      }
      const db = new DatabaseSync(file);
      let result;
      try {
        db.exec('CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, joined_at TEXT NOT NULL)');
        // An existing subscriber without a delivery entry is queued for backfill.
        db.exec('CREATE TABLE IF NOT EXISTS sheet_delivery (email TEXT PRIMARY KEY, joined_at TEXT NOT NULL, retry_at INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0)');
        db.exec('CREATE TABLE IF NOT EXISTS pending_removals (email TEXT NOT NULL, joined_at TEXT NOT NULL, retry_at INTEGER NOT NULL, PRIMARY KEY (email, joined_at))');
        result = change(db);
      } finally {
        db.close();
      }
      if (result.changed) {
        try {
          await put(key, await readFile(file), {
            access, addRandomSuffix:false, contentType:'application/vnd.sqlite3',
            ...(snapshot ? { ifMatch:snapshot.blob.etag } : { allowOverwrite:false })
          });
        } catch (error) {
          if (snapshot && !(error instanceof BlobPreconditionFailedError)) throw error;
          if (attempt === 4) throw error;
          await sleep((40 + Math.random() * 80) * (attempt + 1));
          continue;
        }
      }
      return result.rows;
    } finally {
      await rm(dir, { recursive:true, force:true });
    }
  }
}

const batchSize = 5;
const leaseMs = 5 * 60 * 1000;

// Remove membership and queue the matching Sheet event in the same conditional write.
// A later signup has a different timestamp, so even delayed retries cannot cancel it.
export async function leaveList(email) {
  let target;
  const rows = await updateList(db => {
    const signup = db.prepare('SELECT joined_at FROM subscribers WHERE email=?').get(email);
    if (!signup || (target && target !== signup.joined_at)) return { changed:false, rows:[] };
    target = signup.joined_at;
    db.prepare('DELETE FROM subscribers WHERE email=?').run(email);
    db.prepare('DELETE FROM sheet_delivery WHERE email=?').run(email);
    if (!production) return { changed:true, rows:[] };
    db.prepare('INSERT INTO pending_removals VALUES (?, ?, ?)').run(email, target, Date.now() + leaseMs);
    return { changed:true, rows:[{email, joined_at:target, removal:true}] };
  });
  // A failed delivery stays in the outbox for the existing scheduled worker.
  try { await synchronise(rows); } catch { console.warn('Mailing list opt-out sync pending'); }
}

function saveAndClaim(db, email) {
  const inserted = email && db.prepare('INSERT OR IGNORE INTO subscribers (email, joined_at) VALUES (?, ?)').run(email, new Date().toISOString()).changes;
  if (!production) return { changed:!!inserted, rows:[] };
  const now = Date.now();
  const removals = db.prepare('SELECT email, joined_at, 1 AS removal FROM pending_removals WHERE retry_at<=? ORDER BY retry_at LIMIT ?').all(now, batchSize);
  const reserve = db.prepare('UPDATE pending_removals SET retry_at=? WHERE email=? AND joined_at=?');
  for (const row of removals) reserve.run(now + leaseMs, row.email, row.joined_at);
  const rows = db.prepare(`
    SELECT s.email, s.joined_at FROM subscribers s
    LEFT JOIN sheet_delivery d ON d.email=s.email AND d.joined_at=s.joined_at
    WHERE d.email IS NULL OR (d.sent=0 AND d.retry_at<=?)
    ORDER BY (s.email=?) DESC, s.joined_at LIMIT ?
  `).all(now, email || '', batchSize - removals.length);
  const claim = db.prepare('INSERT OR REPLACE INTO sheet_delivery (email, joined_at, retry_at, sent) VALUES (?, ?, ?, 0)');
  for (const row of rows) claim.run(row.email, row.joined_at, now + leaseMs);
  return { changed:!!inserted || rows.length > 0 || removals.length > 0, rows:[...removals, ...rows] };
}

async function synchronise(rows) {
  if (!rows.length) return;
  // First delivery and retries always use the original timestamp. The private
  // sheet deduplicates identical records if a timeout follows a successful POST.
  await signupField();
  const results = await Promise.allSettled(rows.map(sendRecord));
  const sent = rows.filter((_,i) => results[i].status === 'fulfilled');
  if (sent.length) await updateList(db => {
    const mark = db.prepare('UPDATE sheet_delivery SET sent=1 WHERE email=? AND joined_at=?');
    const delivered = db.prepare('DELETE FROM pending_removals WHERE email=? AND joined_at=?');
    for (const row of sent) (row.removal ? delivered : mark).run(row.email, row.joined_at);
    return { changed:true };
  });
  if (sent.length !== rows.length) throw new Error('Retry pending');
}

// Reuse the same leases as signups and site visits. No address leaves the server
// until this worker has committed its claim to the private database.
export async function syncPendingSignups() {
  if (!production) throw new Error('Production only');
  const deadline = Date.now() + 45000;
  do {
    const rows = await updateList(db => saveAndClaim(db, null));
    await synchronise(rows);
    if (rows.length < batchSize) return;
  } while (Date.now() < deadline);
  throw new Error('Sync time budget reached');
}

export function validEmail(email) {
  if (email.length > 254 || /[\s\x00-\x1f\x7f]/.test(email)) return false;
  const [name, host, extra] = email.split('@');
  return Boolean(name && name.length <= 64 && host && extra === undefined &&
    /^[a-z0-9!#$%&'*+/=?^_{|}~.-]+$/.test(name) && !/^\.|\.\.|\.$/.test(name) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host));
}

// Cap bursts per warm function without persisting IP addresses in the mailing list.
const recent = new Map();
export function limited(ip) {
  const minute = Math.floor(Date.now() / 60000);
  if (recent.size > 2048) recent.clear();
  const last = recent.get(ip);
  const requests = last?.minute === minute ? last.requests + 1 : 1;
  recent.set(ip, { minute, requests });
  return requests > 12;
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok:false });
  }
  try {
    if (req.method === 'GET') {
      // Coalesce routine page loads at the CDN. No list size or address is returned.
      if (production) await synchronise(await updateList(db => saveAndClaim(db, null)));
      else if (process.env.VERCEL_ENV === 'preview') await signupField();
      res.setHeader('Vercel-CDN-Cache-Control', 'max-age=600, stale-while-revalidate=60');
      return res.status(200).json({ ok:true });
    }
    if (req.headers.origin && req.headers.origin !== 'https://' + req.headers.host) {
      return res.status(403).json({ ok:false });
    }
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
      return res.status(415).json({ ok:false });
    }
    if (Number(req.headers['content-length']) > 2048) return res.status(413).json({ ok:false });
    if (req.body?.website) return res.status(200).json({ ok:true });
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!validEmail(email)) return res.status(400).json({ ok:false });
    if (limited(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || 'local')) {
      return res.status(429).json({ ok:false });
    }
    const rows = await updateList(db => saveAndClaim(db, email));
    // The private database is authoritative even while Google is unavailable.
    try { await synchronise(rows); } catch { console.warn('Mailing list sync pending'); }
    return res.status(200).json({ ok:true });
  } catch (error) {
    console.error('Resource database or sync unavailable', error.name);
    return res.status(503).json({ ok:false });
  }
}
