export const NotificationEventNames = {
  dailyPortionReminder: 'daily_portion_reminder',
  dailyPortionPublished: 'daily_portion_published',
  sellerVerificationApproved: 'seller_verification_approved',
  sellerVerificationRejected: 'seller_verification_rejected',
  listingApproved: 'listing_approved',
  listingRejected: 'listing_rejected',
  listingFeatured: 'listing_featured',
  announcementPublished: 'announcement_published',
  trustProfileUpdated: 'trust_profile_updated',
  savedListingUpdated: 'saved_listing_updated',
  newOpportunityAdded: 'new_opportunity_added',
  listingPriceChanged: 'listing_price_changed',
  listingStatusChanged: 'listing_status_changed',
  articlePublished: 'article_published',
  coursePublished: 'course_published',
  adminMessage: 'admin_message',
  sellerSubmittedForReview: 'seller_submitted_for_review',
  listingAwaitingReview: 'listing_awaiting_review',
  announcementDraftSaved: 'announcement_draft_saved',
  dailyPortionEditPending: 'daily_portion_edit_pending',
  trustReportReceived: 'trust_report_received',
};

export const NotificationEventCategories = {
  reminder: 'reminder',
  trust: 'trust',
  listing: 'listing',
  announcement: 'announcement',
  learning: 'learning',
  admin: 'admin',
  content: 'content',
  system: 'system',
};

export function categoryFor(eventName) {
  switch (eventName) {
    case NotificationEventNames.dailyPortionReminder:
      return NotificationEventCategories.reminder;
    case NotificationEventNames.dailyPortionPublished:
      return NotificationEventCategories.content;
    case NotificationEventNames.articlePublished:
    case NotificationEventNames.coursePublished:
      return NotificationEventCategories.learning;
    case NotificationEventNames.sellerVerificationApproved:
    case NotificationEventNames.sellerVerificationRejected:
    case NotificationEventNames.trustProfileUpdated:
    case NotificationEventNames.sellerSubmittedForReview:
    case NotificationEventNames.trustReportReceived:
      return NotificationEventCategories.trust;
    case NotificationEventNames.listingApproved:
    case NotificationEventNames.listingRejected:
    case NotificationEventNames.listingFeatured:
    case NotificationEventNames.listingPriceChanged:
    case NotificationEventNames.listingStatusChanged:
    case NotificationEventNames.savedListingUpdated:
    case NotificationEventNames.newOpportunityAdded:
    case NotificationEventNames.listingAwaitingReview:
      return NotificationEventCategories.listing;
    case NotificationEventNames.announcementPublished:
    case NotificationEventNames.announcementDraftSaved:
      return NotificationEventCategories.announcement;
    case NotificationEventNames.adminMessage:
      return NotificationEventCategories.admin;
    default:
      return NotificationEventCategories.system;
  }
}

export function defaultRouteFor(eventName) {
  switch (eventName) {
    case NotificationEventNames.dailyPortionReminder:
    case NotificationEventNames.dailyPortionPublished:
      return 'daily_portion';
    case NotificationEventNames.sellerVerificationApproved:
    case NotificationEventNames.sellerVerificationRejected:
    case NotificationEventNames.trustProfileUpdated:
      return 'seller_dashboard';
    case NotificationEventNames.listingApproved:
    case NotificationEventNames.listingRejected:
    case NotificationEventNames.listingFeatured:
    case NotificationEventNames.listingPriceChanged:
    case NotificationEventNames.listingStatusChanged:
    case NotificationEventNames.savedListingUpdated:
      return 'marketplace';
    case NotificationEventNames.newOpportunityAdded:
      return 'marketplace_or_kingdom';
    case NotificationEventNames.articlePublished:
    case NotificationEventNames.coursePublished:
      return 'learning';
    case NotificationEventNames.announcementPublished:
    case NotificationEventNames.adminMessage:
      return 'notifications';
    case NotificationEventNames.sellerSubmittedForReview:
    case NotificationEventNames.listingAwaitingReview:
    case NotificationEventNames.announcementDraftSaved:
    case NotificationEventNames.dailyPortionEditPending:
    case NotificationEventNames.trustReportReceived:
      return 'admin';
    default:
      return null;
  }
}

export function priorityFor(eventName) {
  const category = categoryFor(eventName);
  if (category === NotificationEventCategories.admin || category === NotificationEventCategories.trust) {
    return 'high';
  }
  if (category === NotificationEventCategories.reminder) {
    return 'normal';
  }
  return 'normal';
}

