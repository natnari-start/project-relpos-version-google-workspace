/**
 * Utility functions for RELPOS
 */

/**
 * แปลงราคาจากล้านบาทเป็นบาท
 * @param {number|string} millionValue เช่น 3.25
 * @returns {number|null}
 */
function convertMillionToBaht(millionValue) {
  if (millionValue === '' || millionValue === null || millionValue === undefined) return null;
  const num = parseFloat(String(millionValue).replace(/,/g, ''));
  if (isNaN(num) || num <= 0) return null;
  return Math.round(num * 1000000);
}

/**
 * เก็บเบอร์โทรเป็นข้อความ คงเลขศูนย์นำหน้า
 */
function normalizePhone(phone) {
  if (!phone) return '';
  return String(phone).trim();
}

/**
 * สร้างรหัสทรัพย์ภายในที่ไม่ซ้ำ
 */
function generatePropertyId() {
  const now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHHmmss');
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return 'PROP-' + now + '-' + rand;
}

/**
 * วันที่ปัจจุบัน Asia/Bangkok
 */
function nowBangkok() {
  return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
}

/**
 * อ่านชีตตาม config
 */
function getSpreadsheet() {
  const config = getConfig();
  if (!config.spreadsheetId) {
    throw new Error('SPREADSHEET_ID ยังไม่ได้ตั้งค่าใน Script Properties');
  }
  return SpreadsheetApp.openById(config.spreadsheetId);
}

/**
 * สร้างแท็บถ้ายังไม่มี
 */
function getOrCreateSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (headers && headers.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}
