import http from 'node:http';
import 'dotenv/config';

import { cleanupExpiredNotifications } from './cleanup-job.js';
import { sendNotification, sendTriggeredNotification } from './push-sender.js';

const PORT = Number(process.env.PORT || 8787);
const CLEANUP_INTERVAL_MS = Number(process.env.NOTIFICATION_CLEANUP_INTERVAL_MS || 1000 * 60 * 60);

function hasValue(name) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim().length > 0;
}

function looksQuoted(name) {
  const value = process.env[name];
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  );
}

function json(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(payload, null, 2));
}

function notFound(res) {
  json(res, 404, { ok: false, error: 'Not found' });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

async function runCleanup(res) {
  const deleted = await cleanupExpiredNotifications();
  return json(res, 200, { ok: true, deleted });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      });
      return res.end();
    }

    if (req.method === 'GET' && req.url === '/health') {
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && req.url === '/cleanup-notifications') {
      return runCleanup(res);
    }

    if (req.method === 'POST' && req.url === '/send-notification') {
      const payload = await readBody(req);
      const result = await sendNotification(payload);
      return json(res, 200, { ok: true, ...result });
    }

    if (req.method === 'POST' && req.url === '/trigger-event') {
      const payload = await readBody(req);
      const eventName = payload.event_name || payload.eventName;
      const result = await sendTriggeredNotification(eventName, payload);
      return json(res, 200, { ok: true, ...result });
    }

    return notFound(res);
  } catch (error) {
    return json(res, 500, {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

server.listen(PORT, () => {
  console.log(`Notification sender listening on port ${PORT}`);
  console.log(
    `Env check: SUPABASE_URL=${hasValue('SUPABASE_URL')} ` +
      `SUPABASE_SERVICE_ROLE_KEY=${hasValue('SUPABASE_SERVICE_ROLE_KEY')} ` +
      `FIREBASE_PROJECT_ID=${hasValue('FIREBASE_PROJECT_ID')} ` +
      `FIREBASE_CLIENT_EMAIL=${hasValue('FIREBASE_CLIENT_EMAIL')} ` +
      `FIREBASE_PRIVATE_KEY=${hasValue('FIREBASE_PRIVATE_KEY')} ` +
      `FIREBASE_PRIVATE_KEY_QUOTED=${looksQuoted('FIREBASE_PRIVATE_KEY')}`,
  );

  setInterval(async () => {
    try {
      const deleted = await cleanupExpiredNotifications();
      if (deleted > 0) {
        console.log(`Cleanup job deleted ${deleted} expired notification(s)`);
      }
    } catch (error) {
      console.error('Cleanup job failed:', error);
    }
  }, CLEANUP_INTERVAL_MS).unref();
});
