/**
 * Properties Module
 * จัดการข้อมูลทรัพย์ในแท็บ Properties
 */

const PROPERTIES_HEADERS = [
  'property_id', 'code', 'listing_type', 'property_type', 'project_name',
  'province', 'district', 'subdistrict', 'price_sale_thb', 'price_rent_thb',
  'status_relpos', 'property_availability', 'employer_code', 'assigned_agent',
  'created_at', 'updated_at', 'source_response_id'
];

/**
 * สร้างแท็บ Properties ถ้ายังไม่มี
 */
function initPropertiesSheet() {
  const ss = getSpreadsheet();
  getOrCreateSheet(ss, 'Properties', PROPERTIES_HEADERS);
  Logger.log('แท็บ Properties พร้อมใช้งาน');
}

/**
 * สร้างทรัพย์ใหม่จากข้อมูลที่แปลงแล้ว
 * @param {Object} data
 * @returns {string} property_id
 */
function createProperty(data) {
  const ss = getSpreadsheet();
  const sheet = getOrCreateSheet(ss, 'Properties', PROPERTIES_HEADERS);

  const propertyId = generatePropertyId();
  const now = nowBangkok();

  const row = [
    propertyId,
    data.code || '',
    data.listing_type || '',
    data.property_type || '',
    data.project_name || '',
    data.province || '',
    data.district || '',
    data.subdistrict || '',
    data.price_sale_thb || '',
    data.price_rent_thb || '',
    data.status_relpos || 'pending_post',
    data.property_availability || '',
    data.employer_code || '',
    data.assigned_agent || '',
    now,
    now,
    data.source_response_id || ''
  ];

  sheet.appendRow(row);
  return propertyId;
}

/**
 * ค้นหาทรัพย์ตาม property_id
 */
function findPropertyById(propertyId) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Properties');
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const idCol = headers.indexOf('property_id');

  for (let i = 1; i < data.length; i++) {
    if (data[i][idCol] === propertyId) {
      const obj = {};
      headers.forEach((h, idx) => obj[h] = data[i][idx]);
      return obj;
    }
  }
  return null;
}
