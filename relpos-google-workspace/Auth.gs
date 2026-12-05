/**
 * Auth & Roles Module
 * ตรวจสิทธิ์ฝั่งเซิร์ฟเวอร์
 */

const ROLES = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  AGENT: 'Agent',
  VIEWER: 'Viewer'
};

/**
 * ดึงบทบาทของผู้ใช้ปัจจุบัน
 * TODO: เชื่อมกับแท็บ Users หรือ Script Properties
 */
function getCurrentUserRole() {
  const email = Session.getActiveUser().getEmail();
  // ตัวอย่าง: คืนบทบาท Admin สำหรับเจ้าของโปรเจกต์
  // ในการใช้งานจริงควรอ่านจากแท็บ Users
  Logger.log('ผู้ใช้ปัจจุบัน: ' + email);
  return ROLES.ADMIN; // ตัวยัง
}

/**
 * ตรวจสิทธิ์ก่อนทำงาน
 */
function requireRole(allowedRoles) {
  const role = getCurrentUserRole();
  if (!allowedRoles.includes(role)) {
    throw new Error('ไม่มีสิทธิ์ในการทำงานนี้');
  }
  return role;
}

/**
 * ตรวจสิทธิ์ดูข้อมูลติดต่อเจ้าของทรัพย์
 */
function canViewContactInfo() {
  const role = getCurrentUserRole();
  return [ROLES.ADMIN, ROLES.MANAGER, ROLES.AGENT].includes(role);
}
