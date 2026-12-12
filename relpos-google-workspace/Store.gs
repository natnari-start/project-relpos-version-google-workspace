const SCHEMA = {
  Properties: 'property_id code team listing_type property_type project_name province district subdistrict road_or_soi land_sq_wa usable_area_sq_m price_sale_thb price_rent_thb status_relpos property_availability employer_code assigned_agent created_at updated_at source_response_id source_form_id contact_phone contact_name contact_role form_details intake_flags verified_at verified_by job_date',
  Form_Submissions: 'form_id response_id property_id status processed_at error_message raw_timestamp',
  Listings: 'listing_id property_id listing_type title content status channels listed_at created_at updated_at',
  Listing_Posts: 'post_id listing_id channel post_url posted_at posted_by notes withdrawal_at',
  Leads: 'lead_id property_id listing_id full_name phone source_channel status notes created_at updated_at',
  Employers: 'employer_id team name code contact_name phone email status created_at updated_at',
  Condition_Categories: 'category_id category_name code description sort_order is_active',
  Condition_Items: 'item_id category_id item_name code value_type unit is_required is_active sort_order',
  Employer_Conditions: 'id employer_id item_id value unit effective_from effective_to status notes created_at',
  RELPOS_Tasks: 'task_id property_id lead_id kind due_at status notes assigned_agent',
  RELPOS_History: 'event_id property_id entity_id action actor at notes',
  RELPOS_Attachments: 'attachment_id property_id file_id',
  RELPOS_Users: 'email role team active'
};

function config_(key) {
  return PropertiesService.getScriptProperties().getProperty(key) || '';
}

function book_() {
  return SpreadsheetApp.openById(config_('SPREADSHEET_ID'));
}

function locked_(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    return work();
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
}

function headers_(sheet) {
  return sheet.getLastColumn() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0] : [];
}

function table_(name) {
  const sheet = book_().getSheetByName(name);
  if (!sheet) throw new Error('ยังไม่ได้เตรียมแท็บ ' + name);
  const columns = headers_(sheet);
  const values = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, columns.length).getValues() : [];
  return { sheet, columns, rows: values.map((row, idx) => Object.assign(
    { rowNumber: idx + 2 }, Object.fromEntries(columns.map((key, i) => [
      key, row[i] instanceof Date ? Utilities.formatDate(row[i], 'Asia/Bangkok',
        /^(effective_|job_date)/.test(key) ? 'yyyy-MM-dd' : "yyyy-MM-dd'T'HH:mm:ssXXX") : row[i]
    ]))
  )) };
}

function write_(name, data, rowNumber) {
  const sheet = book_().getSheetByName(name);
  const columns = headers_(sheet);
  const row = rowNumber || sheet.getLastRow() + 1;
  if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), row - sheet.getMaxRows());
  const cellValue = value => typeof value === 'string' && /^[=+\-@']/.test(value) ? "'" + value : value;
  if (rowNumber) {
    for (const [key, value] of Object.entries(data)) {
      if (!columns.includes(key)) throw new Error('ไม่มีคอลัมน์ ' + key);
      const cell = sheet.getRange(row, columns.indexOf(key) + 1);
      if (typeof value === 'string') cell.setNumberFormat('@');
      cell.setValue(cellValue(value));
    }
  } else {
    const range = sheet.getRange(row, 1, 1, columns.length);
    range.setNumberFormats([columns.map(key => typeof data[key] === 'number' ? '0.##' : '@')]);
    range.setValues([columns.map(key => cellValue(data[key] ?? ''))]);
  }
}

function one_(name, key, id) {
  const row = table_(name).rows.find(item => item[key] === id && id);
  if (!row) throw new Error('ไม่พบรายการ');
  return row;
}

function uid_() { return Utilities.getUuid(); }
function now_() { return new Date().toISOString(); }
function day_(date = new Date()) { return Utilities.formatDate(date, 'Asia/Bangkok', 'yyyy-MM-dd'); }

function text_(value, required = false) {
  const result = String(value ?? '').trim();
  if ((required && !result) || result.length > 15000) throw new Error('กรุณาตรวจช่องข้อความ');
  return result;
}

function num_(value, positive = false) {
  const normalized = text_(value);
  if (!normalized && !positive) return '';
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(normalized)) throw new Error('กรุณากรอกตัวเลขให้ถูกต้อง');
  const amount = Number(normalized.replace(/,/g, ''));
  if (!Number.isSafeInteger(Math.round(amount * 100)) || (positive && amount <= 0)) throw new Error('กรุณาตรวจจำนวนเงินหรือขนาด');
  return amount;
}

function date_(value) {
  const day = text_(value, true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day) throw new Error('วันที่ไม่ถูกต้อง');
  return day;
}

function option_(value, options) {
  if (!options.includes(value)) throw new Error('ตัวเลือกไม่ถูกต้อง');
  return value;
}

function operator_() {
  const email = Session.getActiveUser().getEmail().toLowerCase();
  if (!email || email !== config_('SETUP_ADMIN_EMAIL').toLowerCase()) throw new Error('ต้องใช้บัญชีผู้ดูแลการติดตั้ง');
  return email;
}

function initializeRelpos() {
  const email = operator_();
  assertPrivateDrive_(config_('SPREADSHEET_ID'));
  locked_(() => {
    const book = book_();
    for (const [name, fields] of Object.entries(SCHEMA)) {
      const sheet = book.getSheetByName(name) || book.insertSheet(name);
      const existing = headers_(sheet);
      const additions = fields.split(' ').filter(field => !existing.includes(field));
      if (additions.length) {
        const last = existing.length + additions.length;
        if (last > sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(), last - sheet.getMaxColumns());
        sheet.getRange(1, existing.length + 1, 1, additions.length).setValues([additions]);
        sheet.setFrozenRows(1);
      }
    }
    if (!table_('RELPOS_Users').rows.some(row => row.email === email)) {
      write_('RELPOS_Users', { email, role: 'Admin', team: text_(config_('INTAKE_TEAM'), true), active: true });
    }
  });
}

function assertPrivateDrive_(id) {
  const file = DriveApp.getFileById(id);
  if (file.getSharingAccess() !== DriveApp.Access.PRIVATE) throw new Error('ต้องจำกัดการแชร์ Drive ก่อนใช้งาน');
  return file;
}

function actor_() {
  assertPrivateDrive_(config_('SPREADSHEET_ID'));
  const email = Session.getActiveUser().getEmail().toLowerCase();
  if (!email) throw new Error('Google ไม่ส่งอีเมลบัญชีผู้ใช้');
  const user = one_('RELPOS_Users', 'email', email);
  if (![true, 'TRUE'].includes(user.active) || !['Admin', 'Manager', 'Agent', 'Viewer'].includes(user.role) || !user.team) {
    throw new Error('บัญชีนี้ไม่มีสิทธิ์');
  }
  return user;
}

function visible_(user, row) { return user.role === 'Admin' || user.team === row.team; }

function access_(user, row) {
  if (!visible_(user, row)) throw new Error('ไม่มีสิทธิ์เข้าถึงทีมนี้');
  return row;
}

function roles_(user, roles) {
  if (!roles.includes(user.role)) throw new Error('บทบาทนี้ไม่มีสิทธิ์ทำรายการ');
}
