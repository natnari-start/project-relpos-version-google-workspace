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
  requireRole_([ROLES.ADMIN, ROLES.VIEWER]);
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('RELPOS — ระบบจัดการลงประกาศอสังหาริมทรัพย์');
}

/**
 * อ่านค่าจาก Script Properties
 */
function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  return {
    formId: props.getProperty('FORM_ID'),
    spreadsheetId: props.getProperty('SPREADSHEET_ID'),
    timezone: CONFIG.TIMEZONE
  };
}
