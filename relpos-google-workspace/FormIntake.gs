/**
 * Form Intake Module
 * รับคำตอบจาก Google Form → สร้างทรัพย์ในระบบ RELPOS
 */

const FORM_SUBMISSIONS_HEADERS = [
  'form_id', 'response_id', 'property_id', 'status', 'processed_at', 'error_message', 'raw_timestamp'
];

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

  Logger.log('Form Items ทั้งหมด (' + items.length + ' รายการ):');
  Logger.log(JSON.stringify(mapping, null, 2));

  // TODO: เขียน Item ID ลงในแท็บ Form_Mapping ตามชื่อคำถาม
  return mapping;
}

/**
 * สร้างแท็บ Form_Submissions ถ้ายังไม่มี
 */
function initFormSubmissionsSheet() {
  const ss = getSpreadsheet();
  getOrCreateSheet(ss, 'Form_Submissions', FORM_SUBMISSIONS_HEADERS);
  Logger.log('แท็บ Form_Submissions พร้อมใช้งาน');
}

/**
 * ตรวจว่า response_id ถูกประมวลผลไปแล้วหรือไม่ (กันซ้ำ)
 */
function isResponseAlreadyProcessed(formId, responseId) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Form_Submissions');
  if (!sheet) return false;

  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === formId && data[i][1] === responseId) {
      return true;
    }
  }
  return false;
}

/**
 * บันทึกสถานะการนำเข้า
 */
function logFormSubmission(formId, responseId, propertyId, status, errorMsg, rawTimestamp) {
  const ss = getSpreadsheet();
  const sheet = getOrCreateSheet(ss, 'Form_Submissions', FORM_SUBMISSIONS_HEADERS);
  sheet.appendRow([
    formId,
    responseId,
    propertyId || '',
    status,
    nowBangkok(),
    errorMsg || '',
    rawTimestamp || ''
  ]);
}

/**
 * ตัวรับคำตอบจากฟอร์ม (ติดตั้งเป็นทริกเกอร์เมื่อพร้อม)
 * ใช้ form_id + response_id เป็นคีย์กันซ้ำ
 */
function onFormSubmit(e) {
  try {
    const response = e.response;
    const formId = e.source.getId();
    const responseId = response.getId();
    const timestamp = response.getTimestamp();

    if (isResponseAlreadyProcessed(formId, responseId)) {
      Logger.log('ข้าม response ที่ประมวลผลแล้ว: ' + responseId);
      return;
    }

    // TODO: อ่านคำตอบตาม Item ID จาก Form_Mapping และแปลงข้อมูล
    // TODO: แปลงราคาขายล้าน→บาท, เบอร์โทร, แยกสถานะทรัพย์กับสถานะงาน

    const propertyId = createProperty({
      source_response_id: responseId,
      status_relpos: 'pending_post'
    });

    logFormSubmission(formId, responseId, propertyId, 'processed', '', timestamp);
    Logger.log('สร้างทรัพย์สำเร็จ: ' + propertyId);

  } catch (err) {
    Logger.log('เกิดข้อผิดพลาดใน onFormSubmit: ' + err.message);
  }
}
