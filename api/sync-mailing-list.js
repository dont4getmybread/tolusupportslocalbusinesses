import { timingSafeEqual } from 'node:crypto';
import { syncPendingSignups } from './subscribe.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }

  const secret = process.env.CRON_SECRET;
  const header = req.headers.authorization;
  if (!secret || process.env.VERCEL_ENV !== 'production' || typeof header !== 'string') {
    return res.status(401).end();
  }
  const expected = Buffer.from('Bearer ' + secret);
  const supplied = Buffer.from(header);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return res.status(401).end();
  }

  try {
    await syncPendingSignups();
    console.info('Scheduled mailing-list sync completed');
    return res.status(200).json({ ok:true });
  } catch {
    console.error('Scheduled mailing-list sync incomplete');
    return res.status(503).json({ ok:false });
  }
}
