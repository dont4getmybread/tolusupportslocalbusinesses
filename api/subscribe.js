import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

// The SQLite file lives only in private Blob storage and a per-request temp directory.
// Every write compares the previous ETag so overlapping signups cannot replace each other.
const key = 'resources/' + (process.env.VERCEL_ENV || 'development') + '/subscribers.sqlite';
const access = 'private';
const table = 'CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, joined_at TEXT NOT NULL)';

async function updateList(email) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const snapshot = await get(key, { access, useCache: false });
    if (snapshot && (!snapshot.blob.etag || snapshot.statusCode !== 200)) throw new Error('Unavailable snapshot');
    const dir = await mkdtemp(join(tmpdir(), 'resources-'));
    const file = join(dir, 'list.sqlite');
    try {
      if (snapshot) {
        const buffer = await new Response(snapshot.stream).arrayBuffer();
        await writeFile(file, new Uint8Array(buffer), { mode: 0o600 });
      }
      const db = new DatabaseSync(file);
      let count, changed = false;
      try {
        if (!snapshot) db.exec(table);
        if (email) {
          const insert = db.prepare('INSERT OR IGNORE INTO subscribers (email, joined_at) VALUES (?, ?)');
          changed = insert.run(email, new Date().toISOString()).changes > 0;
        }
        count = db.prepare('SELECT COUNT(*) AS total FROM subscribers').get().total;
      } finally {
        db.close();
      }
      // Provision the empty table on first access. Existing GETs and duplicates are read-only.
      if (!snapshot || changed) {
        const bytes = await readFile(file);
        try {
          await put(key, bytes, {
            access, addRandomSuffix: false, contentType: 'application/vnd.sqlite3',
            ...(snapshot ? { ifMatch: snapshot.blob.etag } : { allowOverwrite: false })
          });
        } catch (error) {
          // A competing first write may also return an "already exists" conflict.
          if (snapshot && !(error instanceof BlobPreconditionFailedError)) throw error;
          if (attempt === 4) throw error;
          await sleep((40 + Math.random() * 80) * (attempt + 1));
          continue;
        }
      }
      return count;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}

function validEmail(email) {
  if (email.length > 254 || /[\s\x00-\x1f\x7f]/.test(email)) return false;
  const [name, host, extra] = email.split('@');
  return Boolean(name && name.length <= 64 && host && extra === undefined &&
    /^[a-z0-9!#$%&'*+/=?^_{|}~.-]+$/.test(name) && !/^\.|\.\.|\.$/.test(name) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host));
}

// Cap bursts per warm function without persisting IP addresses in the mailing list.
const recent = new Map();
function limited(ip) {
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
    return res.status(405).json({ ok: false });
  }
  try {
    if (req.method === 'GET') {
      const subscribers = await updateList(null);
      res.setHeader('Vercel-CDN-Cache-Control', 'max-age=30, stale-while-revalidate=30');
      return res.status(200).json({ subscribers });
    }
    if (req.headers.origin && req.headers.origin !== 'https://' + req.headers.host) {
      return res.status(403).json({ ok: false });
    }
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
      return res.status(415).json({ ok: false });
    }
    if (Number(req.headers['content-length']) > 2048) return res.status(413).json({ ok: false });
    if (req.body?.website) return res.status(200).json({ ok: true });
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!validEmail(email)) return res.status(400).json({ ok: false });
    if (limited(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || 'local')) {
      return res.status(429).json({ ok: false });
    }
    await updateList(email);
    // Respond identically to a repeat signup, with no subscriber details or email in the URL.
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Resource database unavailable', error.name);
    return res.status(503).json({ ok: false });
  }
}
