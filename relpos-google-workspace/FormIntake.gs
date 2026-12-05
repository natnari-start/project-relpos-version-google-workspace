/**
 * Form Intake Module
 * รับคำตอบจาก Google Form → สร้างทรัพย์ในระบบ RELPOS
 */

/**
 * อ่าน Form Item IDs จริงจากฟอร์ม และเปรียบเทียบกับ Form_Mapping
 * ห้ามเดา ID เด็ดขาด
 */
function checkFormItemIds() {
  const config = getConfig();
  if (!config.formId) {
    Logger.log('ยังไม่ได้ตั้งค่า FORM_ID ใน Script Properties');
    return;
  }

  const form = FormApp.openById(config.formId);
  const items = form.getItems();
  const mapping = [];

  items.forEach(item => {
    mapping.push({
      title: item.getTitle(),
      id: item.getId(),
      type: item.getType().toString()
    });
  });

  Logger.log('Form Items ทั้งหมด:');
  Logger.log(JSON.stringify(mapping, null, 2));

  // TODO: เปรียบกับแท็บ Form_Mapping และรายงานช่องที่ยังไม่มี Item ID
  return mapping;
}

/**
 * ตัวรับคำตอบจากฟอร์ม (ติดตั้งเป็นทริกเกอร์เมื่อพร้อม)
 */
function onFormSubmit(e) {
  // TODO: ติดตั้งทริกเกอร์ onFormSubmit
  // ใช้ form_id + response_id เป็นคีย์กันซ้ำ
  Logger.log('ได้รับคำตอบจากฟอร์ม');
}
