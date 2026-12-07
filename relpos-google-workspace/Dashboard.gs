/**
 * Dashboard Module
 */

/**
 * สรุปข้อมูลสำหรับ Dashboard
 * @returns {Object}
 */
function getDashboardSummary() {
  requireRole_([ROLES.ADMIN, ROLES.VIEWER]);
  const ss = getSpreadsheet_();
  const summary = {
    totalProperties: 0,
    byStatus: Object.create(null),
    totalListings: 0,
    totalPosts: 0,
    totalLeads: 0,
    generatedAt: nowBangkok_()
  };

  // นับทรัพย์ตามสถานะ
  const propSheet = ss.getSheetByName('Properties');
  if (propSheet && propSheet.getLastRow() > 1) {
    const data = propSheet.getDataRange().getValues();
    const statusCol = data[0].indexOf('status_relpos');
    summary.totalProperties = data.length - 1;
    for (let i = 1; i < data.length; i++) {
      const st = data[i][statusCol] || 'unknown';
      summary.byStatus[st] = (summary.byStatus[st] || 0) + 1;
    }
  }

  // นับประกาศ / โพสต์ / ผู้สนใจ
  ['Listings', 'Listing_Posts', 'Leads'].forEach(name => {
    const s = ss.getSheetByName(name);
    const count = s && s.getLastRow() > 1 ? s.getLastRow() - 1 : 0;
    if (name === 'Listings') summary.totalListings = count;
    if (name === 'Listing_Posts') summary.totalPosts = count;
    if (name === 'Leads') summary.totalLeads = count;
  });

  return summary;
}

/**
 * สร้างแท็บระบบทั้งหมด (รันครั้งเดียวเพื่อเริ่มต้น)
 */
function initializeAllSystemSheets() {
  requireRole_([ROLES.ADMIN]);
  initFormMappingSheet_();
  initPropertiesSheet_();
  initFormSubmissionsSheet_();
  initListingsSheets_();
  initLeadsSheet_();
  initEmployerSheets_();
  Logger.log('สร้างแท็บระบบทั้งหมดสำเร็จ');
}
