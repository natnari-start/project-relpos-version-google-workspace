/**
 * RELPOS — Google Workspace Version
 * Main entry points for Web App and system initialization
 */

const CONFIG = {
  TIMEZONE: 'Asia/Bangkok',
  // ค่าจริงจะถูกอ่านจาก Script Properties
};

/**
 * Web App entry point (doGet)
 */
function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('RELPOS — ระบบจัดการลงประกาศอสังหาริมทรัพย์')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * อ่านค่าจาก Script Properties
 */
function getConfig() {
  const props = PropertiesService.getScriptProperties();
  return {
    formId: props.getProperty('FORM_ID'),
    spreadsheetId: props.getProperty('SPREADSHEET_ID'),
    timezone: CONFIG.TIMEZONE
  };
}

/**
 * ตั้งค่าเริ่มต้น (รันครั้งเดียวในตัวแก้ไข)
 */
function setupInitialConfig() {
  const props = PropertiesService.getScriptProperties();
  // ตัวอย่าง — แก้ใส่ค่าจริงก่อนใช้งาน
  props.setProperty('FORM_ID', 'YOUR_FORM_ID');
  props.setProperty('SPREADSHEET_ID', 'YOUR_SPREADSHEET_ID');
  Logger.log('ตั้งค่าเริ่มต้นแล้ว — กรุณาแก้ไข่ค่าจริงใน Script Properties');
}
