const FORM_SUBMISSIONS_HEADERS = [
  'form_id', 'response_id', 'property_id', 'status', 'processed_at', 'error_message', 'raw_timestamp'
];
const FORM_MAPPING_HEADERS = ['Property Field', 'Question Title', 'Form Item ID'];
const FORM_FIELDS = {
  code: 'รหัสทรัพย์',
  listing_type: 'ประเภทประกาศ',
  property_type: 'ประเภททรัพย์',
  project_name: 'ชื่อโครงการ',
  province: 'จังหวัด',
  district: 'อำเภอ / เขต',
  subdistrict: 'ตำบล / แขวง',
  price_sale_thb: 'ราคาขาย (ล้านบาท)',
  price_rent_thb: 'ค่าเช่า (บาท/เดือน)',
  property_availability: 'สถานะทรัพย์',
  contact_phone: 'เบอร์โทรศัพท์',
  employer_code: 'รหัสผู้ว่าจ้าง'
};

function initFormMappingSheet_() {
  const ss = getSpreadsheet_();
  if (ss.getSheetByName('Form_Mapping')) {
    readFormMapping_();
    return;
  }
  const sheet = getOrCreateSheet_(ss, 'Form_Mapping', FORM_MAPPING_HEADERS);
  const rows = Object.entries(FORM_FIELDS).map(([field, title]) => [field, title, '']);
  sheet.getRange(2, 1, rows.length, FORM_MAPPING_HEADERS.length).setValues(rows);
}

function readFormMapping_() {
  const sheet = getSpreadsheet_().getSheetByName('Form_Mapping');
  if (!sheet) throw new Error('ไม่พบ Form_Mapping ให้รัน initializeAllSystemSheets ก่อน');
  const [headers, ...rows] = sheet.getDataRange().getDisplayValues();
  const legacyHeaders = ['ปลายทางที่เสนอ', 'หัวคอลัมน์จริง', 'Form Item ID'];
  const legacy = FORM_MAPPING_HEADERS.some(name => !headers.includes(name));
  const columns = (legacy ? legacyHeaders : FORM_MAPPING_HEADERS).map(name => headers.indexOf(name));
  if (columns.includes(-1)) throw new Error('ตรวจหัวตาราง Form_Mapping ตามคู่มือ');
  const fields = new Set();
  const ids = new Set();
  return rows.flatMap((row, index) => {
    const [destination, title, id] = columns.map(column => row[column].trim());
    if (!destination && !title && !id) return [];
    if (legacy && destination === 'Form_Submissions.submitted_at') return [];
    const field = destination === 'Property_Contacts.contact_channel' ? 'contact_phone'
      : legacy && destination.startsWith('Properties.') ? destination.slice('Properties.'.length) : destination;
    const supported = Object.prototype.hasOwnProperty.call(FORM_FIELDS, field);
    if ((!supported && !legacy) || (supported && fields.has(field)) || (id && ids.has(id))) {
      throw new Error('ตรวจฟิลด์หรือ Item ID ซ้ำใน Form_Mapping แถว ' + (index + 2));
    }
    if (supported) fields.add(field);
    if (id) ids.add(id);
    return [{field, title, id, supported, row: index + 2}];
  });
}

function getFormItems_() {
  const {formId} = getConfig_();
  if (!formId) throw new Error('ตั้งค่า FORM_ID ก่อน');
  return FormApp.openById(formId).getItems().map(item => ({
    title: item.getTitle().trim(), id: String(item.getId()), type: String(item.getType())
  }));
}

function checkFormItemIds() {
  requireRole_([ROLES.ADMIN]);
  const items = getFormItems_();
  Logger.log(JSON.stringify(items, null, 2));
  logMappingGaps_(items);
}

function reportMappingGaps() {
  requireRole_([ROLES.ADMIN]);
  logMappingGaps_(getFormItems_());
}

function logMappingGaps_(items) {
  const rows = readFormMapping_();
  const report = rows.map(entry => {
    const matches = items.filter(item => item.title === entry.title);
    const mapped = items.find(item => item.id === entry.id);
    return {...entry, mappedTitle: mapped ? mapped.title : null,
      suggestedId: matches.length === 1 ? matches[0].id : null,
      status: !entry.supported ? 'unsupported_destination' : !entry.id ? 'missing' : !mapped ? 'unknown_id' :
        mapped.title !== entry.title ? 'title_mismatch' : 'ok'};
  });
  Logger.log(JSON.stringify(report.filter(entry => entry.status !== 'ok'), null, 2));
}

function initFormSubmissionsSheet_() {
  getOrCreateSheet_(getSpreadsheet_(), 'Form_Submissions', FORM_SUBMISSIONS_HEADERS);
}

function mapFormAnswers_(mapping, answers) {
  for (const field of ['price_sale_thb', 'contact_phone']) {
    if (!mapping.some(entry => entry.field === field && entry.id)) {
      throw new Error('กรอก Item ID ของ ' + field + ' ใน Form_Mapping');
    }
  }
  const data = {};
  for (const {field, id, supported} of mapping) {
    if (supported && id && answers.has(id)) data[field] = answers.get(id);
  }
  if (data.price_sale_thb !== undefined && data.price_sale_thb !== '') {
    data.price_sale_thb = convertMillionToBaht_(data.price_sale_thb);
    if (data.price_sale_thb === null) throw new Error('ราคาขายต้องเป็นจำนวนล้านบาท');
  }
  data.contact_phone = normalizePhone_(data.contact_phone);
  return data;
}

function onFormSubmit(e) {
  if (!e || !e.triggerUid || !e.response || !e.source) throw new Error('ต้องเรียกจากทริกเกอร์ของฟอร์ม');
  const formId = e.source.getId();
  if (formId !== getConfig_().formId) throw new Error('ฟอร์มต้นทางไม่ตรงกับ FORM_ID');
  const responseId = e.response.getId();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getSpreadsheet_();
    const submissions = getOrCreateSheet_(ss, 'Form_Submissions', FORM_SUBMISSIONS_HEADERS);
    if (submissions.getDataRange().getValues().some(row => row[0] === formId && row[1] === responseId)) return;

    const mapping = readFormMapping_();
    const itemIds = new Set(e.source.getItems().map(item => String(item.getId())));
    if (mapping.some(entry => entry.supported && entry.id && !itemIds.has(entry.id))) {
      throw new Error('พบ Item ID ที่ไม่มีในฟอร์ม ให้รัน reportMappingGaps');
    }
    const answers = new Map(e.response.getItemResponses().map(answer => [
      String(answer.getItem().getId()), answer.getResponse()
    ]));
    const data = mapFormAnswers_(mapping, answers);
    const properties = ss.getSheetByName('Properties');
    const existing = properties && properties.getDataRange().getValues()
      .find(row => row[PROPERTIES_HEADERS.indexOf('source_response_id')] === responseId);
    const propertyId = existing ? existing[0] : createProperty_({
      ...data, source_response_id: responseId, status_relpos: 'pending_post'
    });
    submissions.appendRow([formId, responseId, propertyId, 'processed', nowBangkok_(), '', e.response.getTimestamp()]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function installFormSubmitTrigger() {
  requireRole_([ROLES.ADMIN]);
  const form = FormApp.openById(getConfig_().formId);
  const exists = ScriptApp.getProjectTriggers().some(trigger =>
    trigger.getHandlerFunction() === 'onFormSubmit' && trigger.getTriggerSourceId() === form.getId());
  if (!exists) ScriptApp.newTrigger('onFormSubmit').forForm(form).onFormSubmit().create();
}
