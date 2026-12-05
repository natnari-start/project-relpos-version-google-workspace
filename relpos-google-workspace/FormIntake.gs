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
  const formItems = items.map(item => ({
    title: item.getTitle().trim(),
    id: item.getId(),
    type: item.getType().toString()
  }));

  Logger.log('Form Items ทั้งหมด (' + formItems.length + ' รายการ):');
  Logger.log(JSON.stringify(formItems, null, 2));

  // เปรียบกับ Form_Mapping และรายงานช่องที่ยังไม่มี Item ID
  reportMappingGaps(formItems);
  return formItems;
}

/**
 * รายงานช่องใน Form_Mapping ที่ยังไม่มี Item ID
 */
function reportMappingGaps(formItems) {
  const ss = getSpreadsheet();
  const mapSheet = ss.getSheetByName('Form_Mapping');
  if (!mapSheet) {
    Logger.log('ไม่พบแท็บ Form_Mapping');
    return;
  }

  const data = mapSheet.getDataRange().getValues();
  const titleCol = 1; // หัวคอลัมน์จริง
  const idCol = 4;    // Form Item ID

  const unmatched = [];
  for (let i = 1; i < data.length; i++) {
    const sheetTitle = String(data[i][titleCol] || '').trim();
    const existingId = data[i][idCol];
    if (!existingId) {
      const match = formItems.find(fi => fi.title === sheetTitle);
      unmatched.push({
        row: i + 1,
        title: sheetTitle,
        suggestedId: match ? match.id : null
      });
    }
  }

  Logger.log('ช่องที่ยังไม่มี Item ID: ' + unmatched.length + ' รายการ');
  Logger.log(JSON.stringify(unmatched, null, 2));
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

    // อ่านคำตอบจริง
    const itemResponses = response.getItemResponses();
    const answers = {};
    itemResponses.forEach(ir => {
      answers[ir.getItem().getId()] = ir.getResponse();
    });

    // TODO: ใช้ Form_Mapping เพื่อแปลง Item ID → ข้อมูลทรัพย์
    // ตัวอย่างการแปลงราคา (ต้องมี Mapping ครบถ้วนก่อน)
    const priceSaleMillion = answers['PLACEHOLDER_PRICE_ITEM_ID']; // แทนด้วย ID จริง
    const priceSaleThb = convertMillionToBaht(priceSaleMillion);

    const propertyId = createProperty({
      source_response_id: responseId,
      price_sale_thb: priceSaleThb || '',
      status_relpos: 'pending_post',
      property_availability: answers['PLACEHOLDER_STATUS_ITEM_ID'] || ''
    });

    logFormSubmission(formId, responseId, propertyId, 'processed', '', timestamp);
    Logger.log('สร้างทรัพย์สำเร็จ: ' + propertyId + ' (ราคาบาท: ' + priceSaleThb + ')');

  } catch (err) {
    Logger.log('เกิดข้อผิดพลาดใน onFormSubmit: ' + err.message);
    // บันทึก error ถ้าต้องการ
  }
}
