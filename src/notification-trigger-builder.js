import {
  NotificationEventNames,
  categoryFor,
  defaultRouteFor,
  priorityFor,
} from './notification-events.js';

function normalizeString(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : fallback;
}

function normalizeObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value;
}

function titleCase(value) {
  const text = normalizeString(value);
  if (!text) return text;
  return text
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function buildListingPayload(input) {
  const entityType = normalizeString(input.entity_type || input.entityType, 'property');
  const entityId = normalizeString(input.entity_id || input.entityId);
  const title = normalizeString(input.title);
  return {
    route_name: 'marketplace',
    route_payload: {
      entity_type: entityType,
      entity_id: entityId,
    },
    title: title || 'Listing update',
    message: normalizeString(
      input.message,
      'A listing update is ready for review.',
    ),
    source_type: normalizeString(input.source_type || input.sourceType, 'admin'),
    source_id: entityId,
    topic: normalizeString(input.topic),
  };
}

function buildOpportunityPayload(input) {
  const area = normalizeString(input.area, 'marketplace');
  return {
    route_name: 'marketplace_or_kingdom',
    route_payload: {
      area,
      entity_type: normalizeString(input.entity_type || input.entityType),
      entity_id: normalizeString(input.entity_id || input.entityId),
    },
    title: normalizeString(input.title, 'New opportunity available'),
    message: normalizeString(
      input.message,
      'A new opportunity is ready to explore.',
    ),
    source_type: normalizeString(input.source_type || input.sourceType, 'system'),
    source_id: normalizeString(input.source_id || input.sourceId),
    topic: normalizeString(input.topic),
  };
}

function buildLearningPayload(input) {
  const contentType = normalizeString(input.content_type || input.contentType, 'article');
  const routeName = 'learning';
  return {
    route_name: routeName,
    route_payload: {
      content_type: contentType,
      content_id: normalizeString(input.content_id || input.contentId),
    },
    title: normalizeString(
      input.title,
      contentType === 'course' ? 'New course available' : 'New article available',
    ),
    message: normalizeString(
      input.message,
      contentType === 'course'
        ? 'A new course is ready in Learning.'
        : 'A new article is ready in Learning.',
    ),
    source_type: normalizeString(input.source_type || input.sourceType, 'content'),
    source_id: normalizeString(input.source_id || input.sourceId),
    topic: normalizeString(input.topic, 'learning'),
  };
}

function buildTrustPayload(input) {
  return {
    route_name: 'seller_dashboard',
    route_payload: {
      user_id: normalizeString(input.user_id || input.userId),
    },
    title: normalizeString(input.title, 'Trust update'),
    message: normalizeString(input.message, 'Your trust profile has been updated.'),
    source_type: normalizeString(input.source_type || input.sourceType, 'admin'),
    source_id: normalizeString(input.source_id || input.sourceId),
    topic: normalizeString(input.topic),
  };
}

function buildAnnouncementPayload(input) {
  return {
    route_name: 'notifications',
    route_payload: {
      announcement_id: normalizeString(input.announcement_id || input.announcementId),
    },
    title: normalizeString(input.title, 'New announcement'),
    message: normalizeString(
      input.message,
      'There is a new announcement for you.',
    ),
    source_type: normalizeString(input.source_type || input.sourceType, 'admin'),
    source_id: normalizeString(input.source_id || input.sourceId),
    topic: normalizeString(input.topic),
  };
}

function buildReminderPayload(input) {
  return {
    route_name: 'daily_portion',
    route_payload: normalizeObject(input.route_payload || input.routePayload),
    title: normalizeString(input.title, 'Daily Portion Reminder'),
    message: normalizeString(
      input.message,
      'Your daily devotional is ready.',
    ),
    source_type: normalizeString(input.source_type || input.sourceType, 'system'),
    source_id: normalizeString(input.source_id || input.sourceId),
    topic: normalizeString(input.topic),
  };
}

function buildAdminPayload(input) {
  return {
    route_name: 'admin',
    route_payload: normalizeObject(input.route_payload || input.routePayload),
    title: normalizeString(input.title, 'Admin message'),
    message: normalizeString(input.message, 'A new admin message is ready.'),
    source_type: normalizeString(input.source_type || input.sourceType, 'admin'),
    source_id: normalizeString(input.source_id || input.sourceId),
    topic: normalizeString(input.topic),
  };
}

function buildDefaultPayload(input) {
  return {
    route_name: normalizeString(input.route_name || input.routeName) || defaultRouteFor(input.event_name || input.eventName),
    route_payload: normalizeObject(input.route_payload || input.routePayload),
    title: normalizeString(input.title, titleCase(input.event_name || input.eventName) || 'Notification'),
    message: normalizeString(input.message, 'You have a new notification.'),
    source_type: normalizeString(input.source_type || input.sourceType, 'system'),
    source_id: normalizeString(input.source_id || input.sourceId),
    topic: normalizeString(input.topic),
  };
}

export function buildNotificationPayloadFromEvent(eventName, input = {}) {
  const name = normalizeString(eventName);

  if (!Object.values(NotificationEventNames).includes(name)) {
    throw new Error(`Unsupported notification event: ${name}`);
  }

  let payload;
  switch (name) {
    case NotificationEventNames.dailyPortionReminder:
      payload = buildReminderPayload(input);
      break;
    case NotificationEventNames.dailyPortionPublished:
      payload = {
        ...buildReminderPayload(input),
        title: normalizeString(input.title, 'Daily Portion Available'),
        message: normalizeString(input.message, 'A new daily portion is ready.'),
      };
      break;
    case NotificationEventNames.sellerVerificationApproved:
      payload = {
        ...buildTrustPayload(input),
        title: normalizeString(input.title, 'Verification Approved'),
        message: normalizeString(input.message, 'Your seller verification has been approved.'),
      };
      break;
    case NotificationEventNames.sellerVerificationRejected:
      payload = {
        ...buildTrustPayload(input),
        title: normalizeString(input.title, 'Verification Needs Attention'),
        message: normalizeString(input.message, 'Your seller verification needs updates.'),
      };
      break;
    case NotificationEventNames.listingApproved:
      payload = {
        ...buildListingPayload(input),
        title: normalizeString(input.title, 'Listing Approved'),
        message: normalizeString(input.message, 'Your listing is now live.'),
      };
      break;
    case NotificationEventNames.listingRejected:
      payload = {
        ...buildListingPayload(input),
        title: normalizeString(input.title, 'Listing Needs Changes'),
        message: normalizeString(input.message, 'Your listing needs edits before it can go live.'),
      };
      break;
    case NotificationEventNames.listingFeatured:
      payload = {
        ...buildListingPayload(input),
        title: normalizeString(input.title, 'Listing Featured'),
        message: normalizeString(input.message, 'Your listing has been featured.'),
      };
      break;
    case NotificationEventNames.announcementPublished:
      payload = {
        ...buildAnnouncementPayload(input),
        title: normalizeString(input.title, 'New Announcement'),
        message: normalizeString(input.message, 'A new announcement has been published.'),
      };
      break;
    case NotificationEventNames.trustProfileUpdated:
      payload = {
        ...buildTrustPayload(input),
        title: normalizeString(input.title, 'Trust Profile Updated'),
        message: normalizeString(input.message, 'Your trust profile has been updated.'),
      };
      break;
    case NotificationEventNames.savedListingUpdated:
      payload = {
        ...buildListingPayload(input),
        title: normalizeString(input.title, 'Saved Listing Updated'),
        message: normalizeString(input.message, 'A saved listing has been updated.'),
      };
      break;
    case NotificationEventNames.newOpportunityAdded:
      payload = buildOpportunityPayload(input);
      break;
    case NotificationEventNames.listingPriceChanged:
      payload = {
        ...buildListingPayload(input),
        title: normalizeString(input.title, 'Listing Price Updated'),
        message: normalizeString(input.message, 'A listing price has changed.'),
      };
      break;
    case NotificationEventNames.listingStatusChanged:
      payload = {
        ...buildListingPayload(input),
        title: normalizeString(input.title, 'Listing Status Updated'),
        message: normalizeString(input.message, 'A listing status has changed.'),
      };
      break;
    case NotificationEventNames.articlePublished:
      payload = {
        ...buildLearningPayload(input),
        title: normalizeString(input.title, 'New Article Available'),
        message: normalizeString(input.message, 'A new article is ready in Learning.'),
      };
      break;
    case NotificationEventNames.coursePublished:
      payload = {
        ...buildLearningPayload(input),
        title: normalizeString(input.title, 'New Course Available'),
        message: normalizeString(input.message, 'A new course is ready in Learning.'),
      };
      break;
    case NotificationEventNames.adminMessage:
      payload = {
        ...buildAdminPayload(input),
        title: normalizeString(input.title, 'Admin Message'),
        message: normalizeString(input.message, 'You have a new admin message.'),
      };
      break;
    case NotificationEventNames.sellerSubmittedForReview:
      payload = {
        ...buildTrustPayload(input),
        route_name: 'admin',
        title: normalizeString(input.title, 'Seller Submitted for Review'),
        message: normalizeString(input.message, 'A seller has submitted a trust profile for review.'),
      };
      break;
    case NotificationEventNames.listingAwaitingReview:
      payload = {
        ...buildListingPayload(input),
        route_name: 'admin',
        title: normalizeString(input.title, 'Listing Awaiting Review'),
        message: normalizeString(input.message, 'A listing is awaiting review.'),
      };
      break;
    case NotificationEventNames.announcementDraftSaved:
      payload = {
        ...buildAnnouncementPayload(input),
        route_name: 'admin',
        title: normalizeString(input.title, 'Announcement Draft Saved'),
        message: normalizeString(input.message, 'An announcement draft has been saved.'),
      };
      break;
    case NotificationEventNames.dailyPortionEditPending:
      payload = {
        ...buildReminderPayload(input),
        route_name: 'admin',
        title: normalizeString(input.title, 'Daily Portion Edit Pending'),
        message: normalizeString(input.message, 'A daily portion edit is pending review.'),
      };
      break;
    case NotificationEventNames.trustReportReceived:
      payload = {
        ...buildTrustPayload(input),
        route_name: 'admin',
        title: normalizeString(input.title, 'Trust Report Received'),
        message: normalizeString(input.message, 'A new trust report has been received.'),
      };
      break;
    default:
      payload = buildDefaultPayload(input);
      break;
  }

  return {
    event_name: name,
    category: normalizeString(input.category, categoryFor(name)),
    delivery_mode: normalizeString(input.delivery_mode || input.deliveryMode, 'push'),
    priority: normalizeString(input.priority, priorityFor(name)),
    route_name: normalizeString(payload.route_name, defaultRouteFor(name) || ''),
    route_payload: normalizeObject(payload.route_payload || {}),
    title: normalizeString(payload.title),
    message: normalizeString(payload.message),
    source_type: normalizeString(payload.source_type),
    source_id: normalizeString(payload.source_id),
    topic: normalizeString(payload.topic),
    user_id: normalizeString(input.user_id || input.userId),
    admin_broadcast: Boolean(input.admin_broadcast),
    image_url: normalizeString(input.image_url || input.imageUrl),
    expires_at: input.expires_at || input.expiresAt || null,
  };
}

