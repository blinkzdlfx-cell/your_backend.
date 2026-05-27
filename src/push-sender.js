import admin from 'firebase-admin';
import { createClient } from '@supabase/supabase-js';
import {
  NotificationEventNames,
  categoryFor,
  defaultRouteFor,
  priorityFor,
} from './notification-events.js';
import { buildNotificationPayloadFromEvent } from './notification-trigger-builder.js';

function envValue(name, fallback = '') {
  const raw = process.env[name];
  if (!raw) return fallback;
  let trimmed = raw.trim();
  if (trimmed.endsWith(',')) {
    trimmed = trimmed.slice(0, -1).trim();
  }
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

const SUPABASE_URL = envValue('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = envValue('SUPABASE_SERVICE_ROLE_KEY');
const FIREBASE_PROJECT_ID = envValue('FIREBASE_PROJECT_ID');
const FIREBASE_CLIENT_EMAIL = envValue('FIREBASE_CLIENT_EMAIL');
const FIREBASE_PRIVATE_KEY = envValue('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n');

let supabaseAdminClient = null;

export function initFirebaseAdmin() {
  if (admin.apps.length > 0) return admin.app();

  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    throw new Error(
      'Missing Firebase admin credentials. Check FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in your_backend/.env',
    );
  }

  return admin.initializeApp({
    credential: admin.credential.cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY,
    }),
  });
}

export function getSupabaseAdmin() {
  if (supabaseAdminClient) return supabaseAdminClient;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      'Missing Supabase admin credentials. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your_backend/.env',
    );
  }
  supabaseAdminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabaseAdminClient;
}

function normalizeString(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : fallback;
}

function normalizeObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value;
}

function expiresAtFor(priority, createdAt = new Date()) {
  const date = new Date(createdAt);
  if (priority === 'high' || priority === 'critical') {
    date.setDate(date.getDate() + 7);
  } else {
    date.setDate(date.getDate() + 1);
  }
  return date.toISOString();
}

function resolveAudience(input) {
  const userId = normalizeString(input.user_id || input.userId);
  const topic = normalizeString(input.topic);
  const deliveryMode = normalizeString(input.delivery_mode || input.deliveryMode, 'push');
  const isAdminBroadcast = Boolean(input.admin_broadcast);

  if (deliveryMode === 'local') {
    return { kind: 'local', target: null };
  }

  if (userId) {
    return { kind: 'topic', target: `user_${userId}` };
  }

  if (topic) {
    return { kind: 'topic', target: topic };
  }

  if (isAdminBroadcast) {
    return { kind: 'topic', target: 'admins' };
  }

  return { kind: 'topic', target: 'authenticated_users' };
}

async function saveNotificationRow(payload, resolved) {
  const supabase = getSupabaseAdmin();
  const eventName = normalizeString(payload.event_name || payload.eventName);
  const title = normalizeString(payload.title, 'Notification');
  const message = normalizeString(payload.message);
  const priority = normalizeString(payload.priority, priorityFor(eventName));
  const createdAt = payload.created_at || payload.createdAt || new Date().toISOString();
  const routePayload = normalizeObject(payload.route_payload || payload.routePayload);
  const routeName = normalizeString(payload.route_name || payload.routeName, defaultRouteFor(eventName) || '');

  const row = {
    user_id: normalizeString(payload.user_id || payload.userId),
    title,
    message,
    event_name: eventName,
    category: normalizeString(payload.category, categoryFor(eventName)),
    delivery_mode: normalizeString(payload.delivery_mode || payload.deliveryMode, 'push'),
    priority,
    route_name: routeName || null,
    route_payload: routePayload,
    is_read: false,
    created_at: createdAt,
    expires_at: payload.expires_at || payload.expiresAt || expiresAtFor(priority, createdAt),
    source_type: normalizeString(payload.source_type || payload.sourceType, 'system'),
    source_id: normalizeString(payload.source_id || payload.sourceId),
    topic: resolved.kind === 'topic' ? resolved.target : normalizeString(payload.topic),
    image_url: normalizeString(payload.image_url || payload.imageUrl),
  };

  const { data, error } = await supabase
    .from('notifications')
    .insert(row)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
}

function buildFcmMessage(payload, savedRow, resolved) {
  const eventName = normalizeString(payload.event_name || payload.eventName);
  const routeName = normalizeString(payload.route_name || payload.routeName, savedRow.route_name || defaultRouteFor(eventName) || '');
  const routePayload = normalizeObject(payload.route_payload || payload.routePayload);
  const title = normalizeString(payload.title, savedRow.title || 'Notification');
  const message = normalizeString(payload.message, savedRow.message || '');

  const data = {
    event_name: eventName,
    category: normalizeString(payload.category, savedRow.category || categoryFor(eventName)),
    delivery_mode: 'push',
    priority: normalizeString(payload.priority, savedRow.priority || priorityFor(eventName)),
    route_name: routeName,
    route_payload: JSON.stringify(routePayload),
    notification_id: savedRow.id || '',
    user_id: normalizeString(payload.user_id || payload.userId),
    source_type: normalizeString(payload.source_type || payload.sourceType, savedRow.source_type || 'system'),
    source_id: normalizeString(payload.source_id || payload.sourceId, savedRow.source_id || ''),
    topic: resolved.kind === 'topic' ? resolved.target : normalizeString(payload.topic, savedRow.topic || ''),
  };

  const messagePayload = {
    ...(resolved.kind === 'topic' ? { topic: resolved.target } : {}),
    notification: {
      title,
      body: message,
    },
    data,
  };

  if (payload.image_url || payload.imageUrl || savedRow.image_url) {
    const imageUrl = normalizeString(payload.image_url || payload.imageUrl, savedRow.image_url || '');
    if (imageUrl) {
      messagePayload.notification.imageUrl = imageUrl;
      messagePayload.data.image_url = imageUrl;
    }
  }

  return messagePayload;
}

export async function sendNotification(payload) {
  initFirebaseAdmin();
  const eventName = normalizeString(payload.event_name || payload.eventName);
  if (!Object.values(NotificationEventNames).includes(eventName)) {
    throw new Error(`Unsupported notification event: ${eventName}`);
  }

  const resolved = resolveAudience(payload);
  const savedRow = await saveNotificationRow(payload, resolved);
  const fcmMessage = buildFcmMessage(payload, savedRow, resolved);

  if (resolved.kind !== 'local') {
    await admin.messaging().send(fcmMessage);
  }

  return {
    savedRow,
    fcmMessage,
    deliveryMode: resolved.kind === 'local' ? 'local' : 'push',
    routeName: savedRow.route_name,
    category: savedRow.category,
  };
}

export async function sendTriggeredNotification(eventName, context = {}) {
  const payload = buildNotificationPayloadFromEvent(eventName, context);
  return sendNotification(payload);
}
