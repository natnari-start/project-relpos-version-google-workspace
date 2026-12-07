/**
 * Properties Module
 * จัดการข้อมูลทรัพย์ในแท็บ Properties
 */

const PROPERTIES_HEADERS = [
  'property_id', 'code', 'listing_type', 'property_type', 'project_name',
  'province', 'district', 'subdistrict', 'price_sale_thb', 'price_rent_thb',
  'status_relpos', 'property_availability', 'employer_code', 'assigned_agent',
  'created_at', 'updated_at', 'source_response_id', 'contact_phone'
];

/**
 * สร้างแท็บ Properties ถ้ายังไม่มี
 */
function initPropertiesSheet_() {
  const ss = getSpreadsheet_();
  getOrCreateSheet_(ss, 'Properties', PROPERTIES_HEADERS);
  Logger.log('แท็บ Properties พร้อมใช้งาน');
}

/**
 * สร้างทรัพย์ใหม่จากข้อมูลที่แปลงแล้ว
 * @param {Object} data
 * @returns {string} property_id
 */
function createProperty_(data) {
  const ss = getSpreadsheet_();
  const sheet = getOrCreateSheet_(ss, 'Properties', PROPERTIES_HEADERS);

  const existingHeaders = sheet.getRange(1, 1, 1, PROPERTIES_HEADERS.length - 1).getValues()[0];
  if (existingHeaders.some((value, index) => value !== PROPERTIES_HEADERS[index])) {
    throw new Error('ตรวจหัวตาราง Properties ตามลำดับคอลัมน์ของระบบ');
  }
  const phoneColumn = PROPERTIES_HEADERS.indexOf('contact_phone') + 1;
  const header = sheet.getRange(1, phoneColumn);
  if (!header.getValue() && sheet.getLastColumn() === phoneColumn - 1) {
    header.setValue('contact_phone');
  }
  if (header.getValue() !== 'contact_phone') throw new Error('ตรวจหัวคอลัมน์ contact_phone');
  const propertyId = generatePropertyId_();
  const now = nowBangkok_();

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
    data.source_response_id || '',
    ''
  ];

  row[phoneColumn - 1] = data.contact_phone ? "'" + normalizePhone_(data.contact_phone) : '';
  sheet.appendRow(row.map(value => typeof value === 'string' && value.startsWith('=')
    ? "'" + value : value));
  return propertyId;
}

/**
 * ค้นหาทรัพย์ตาม property_id
 */
function findPropertyById_(propertyId) {
  const ss = getSpreadsheet_();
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
