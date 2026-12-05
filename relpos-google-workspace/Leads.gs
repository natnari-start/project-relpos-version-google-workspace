/**
 * Leads Module
 */

const LEADS_HEADERS = [
  'lead_id', 'property_id', 'listing_id', 'full_name', 'phone',
  'source_channel', 'status', 'notes', 'created_at', 'updated_at'
];

function initLeadsSheet() {
  const ss = getSpreadsheet();
  getOrCreateSheet(ss, 'Leads', LEADS_HEADERS);
  Logger.log('แท็บ Leads พร้อมใช้งาน');
}

function createLead(data) {
  const ss = getSpreadsheet();
  const sheet = getOrCreateSheet(ss, 'Leads', LEADS_HEADERS);
  const leadId = 'LEAD-' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHHmmss');
  const now = nowBangkok();
  sheet.appendRow([
    leadId,
    data.property_id || '',
    data.listing_id || '',
    data.full_name || '',
    normalizePhone(data.phone),
    data.source_channel || '',
    data.status || 'interested',
    data.notes || '',
    now,
    now
  ]);
  return leadId;
}
