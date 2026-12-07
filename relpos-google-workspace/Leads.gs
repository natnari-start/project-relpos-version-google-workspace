/**
 * Leads Module
 */

const LEADS_HEADERS = [
  'lead_id', 'property_id', 'listing_id', 'full_name', 'phone',
  'source_channel', 'status', 'notes', 'created_at', 'updated_at'
];

function initLeadsSheet_() {
  const ss = getSpreadsheet_();
  getOrCreateSheet_(ss, 'Leads', LEADS_HEADERS);
  Logger.log('แท็บ Leads พร้อมใช้งาน');
}

function createLead_(data) {
  const ss = getSpreadsheet_();
  const sheet = getOrCreateSheet_(ss, 'Leads', LEADS_HEADERS);
  const leadId = 'LEAD-' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHHmmss');
  const now = nowBangkok_();
  sheet.appendRow([
    leadId,
    data.property_id || '',
    data.listing_id || '',
    data.full_name || '',
    data.phone ? "'" + normalizePhone_(data.phone) : '',
    data.source_channel || '',
    data.status || 'interested',
    data.notes || '',
    now,
    now
  ]);
  return leadId;
}
