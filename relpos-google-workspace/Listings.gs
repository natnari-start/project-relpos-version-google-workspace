/**
 * Listings & Posts Module
 */

const LISTINGS_HEADERS = [
  'listing_id', 'property_id', 'title', 'content', 'status', 'created_at', 'updated_at'
];

const LISTING_POSTS_HEADERS = [
  'post_id', 'listing_id', 'channel', 'post_url', 'posted_at', 'posted_by', 'notes'
];

function initListingsSheets_() {
  const ss = getSpreadsheet_();
  getOrCreateSheet_(ss, 'Listings', LISTINGS_HEADERS);
  getOrCreateSheet_(ss, 'Listing_Posts', LISTING_POSTS_HEADERS);
  Logger.log('แท็บ Listings และ Listing_Posts พร้อมใช้งาน');
}

function createListing_(propertyId, title, content) {
  const ss = getSpreadsheet_();
  const sheet = getOrCreateSheet_(ss, 'Listings', LISTINGS_HEADERS);
  const listingId = 'LIST-' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHHmmss');
  const now = nowBangkok_();
  sheet.appendRow([listingId, propertyId, title || '', content || '', 'draft', now, now]);
  return listingId;
}

function recordPost_(listingId, channel, postUrl, postedBy, notes) {
  const ss = getSpreadsheet_();
  const sheet = getOrCreateSheet_(ss, 'Listing_Posts', LISTING_POSTS_HEADERS);
  const postId = 'POST-' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHHmmss');
  sheet.appendRow([postId, listingId, channel, postUrl || '', nowBangkok_(), postedBy || '', notes || '']);
  return postId;
}
