/**
 * Employers & Conditions Module
 * 4 ตาราง: Employers, Condition_Categories, Condition_Items, Employer_Conditions
 */

const EMPLOYERS_HEADERS = [
  'employer_id', 'name', 'code', 'contact_name', 'phone', 'email', 'status', 'created_at', 'updated_at'
];

const CONDITION_CATEGORIES_HEADERS = [
  'category_id', 'category_name', 'code', 'description', 'sort_order', 'is_active'
];

const CONDITION_ITEMS_HEADERS = [
  'item_id', 'category_id', 'item_name', 'code', 'value_type', 'unit', 'is_required', 'is_active', 'sort_order'
];

const EMPLOYER_CONDITIONS_HEADERS = [
  'id', 'employer_id', 'item_id', 'value', 'unit', 'effective_from', 'effective_to', 'status', 'notes', 'created_at'
];

function initEmployerSheets_() {
  const ss = getSpreadsheet_();
  getOrCreateSheet_(ss, 'Employers', EMPLOYERS_HEADERS);
  getOrCreateSheet_(ss, 'Condition_Categories', CONDITION_CATEGORIES_HEADERS);
  getOrCreateSheet_(ss, 'Condition_Items', CONDITION_ITEMS_HEADERS);
  getOrCreateSheet_(ss, 'Employer_Conditions', EMPLOYER_CONDITIONS_HEADERS);
  Logger.log('แท็บผู้ว่าจ้าง + เงื่อนไข 4 ตาราง พร้อมใช้งาน');
}

/**
 * ดึงเงื่อนไขของผู้ว่าจ้างตามวันที่รับงาน (รองรับการตรวจย้อนหลัง)
 */
function getEmployerConditionsAsOf_(employerId, asOfDate) {
  // TODO: พัฒนาเพื่อดึงเงื่อนไขที่มีผลตาม asOfDate
  Logger.log('ดึงเงื่อนไขของ employer: ' + employerId + ' ณ วันที่ ' + asOfDate);
  return [];
}
