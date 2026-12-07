const ROLES = { ADMIN: 'Admin', MANAGER: 'Manager', AGENT: 'Agent', VIEWER: 'Viewer' };

function getCurrentUserRole_() {
  const email = Session.getActiveUser().getEmail().toLowerCase();
  if (!email) return null;
  if (email === Session.getEffectiveUser().getEmail().toLowerCase()) return ROLES.ADMIN;

  const value = PropertiesService.getScriptProperties().getProperty('WEB_ALLOWED_EMAILS') || '';
  const allowed = value.split(',').map(entry => entry.trim().toLowerCase());
  return allowed.includes(email) ? ROLES.VIEWER : null;
}

function requireRole_(allowedRoles) {
  const role = getCurrentUserRole_();
  if (!allowedRoles.includes(role)) throw new Error('ไม่มีสิทธิ์ในการทำงานนี้');
  return role;
}
