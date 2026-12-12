function mapping_() {
  const sheet = book_().getSheetByName('Form_Mapping');
  const data = sheet.getDataRange().getDisplayValues();
  const header = data.shift();
  const indexes = ['คอลัมน์ต้นทาง', 'หัวคอลัมน์จริง', 'ปลายทางที่เสนอ', 'Form Item ID'].map(key => header.indexOf(key));
  if (indexes.includes(-1)) throw new Error('หัวตาราง Form_Mapping ไม่ครบ');
  return data.map(row => indexes.map(index => String(row[index]).trim())).filter(row => row[2]);
}

function mapReport_() {
  const form = FormApp.openById(config_('FORM_ID'));
  const book = book_();
  const raw = book.getSheetByName('การตอบแบบฟอร์ม 1');
  const rawHeaders = raw ? headers_(raw) : [];
  const structural = ['IMAGE', 'VIDEO', 'SECTION_HEADER', 'PAGE_BREAK'];
  const items = form.getItems().filter(item => !structural.includes(String(item.getType())));
  const byId = new Map(items.map(item => [String(item.getId()), item]));
  const mappings = mapping_();
  const fields = mappings.filter(row => row[2] !== 'Form_Submissions.submitted_at');
  const report = fields.map(([column, title, destination, id]) => {
    const item = byId.get(id);
    const suggestions = items.filter(candidate => candidate.getTitle().trim() === title);
    const index = [...column].reduce((value, letter) => value * 26 + letter.charCodeAt(0) - 64, 0) - 1;
    let status = 'ok';
    if (!id) status = 'missing_id';
    else if (!item) status = 'unknown_id';
    else if (fields.filter(row => row[3] === id).length !== 1 ||
        fields.filter(row => row[2] === destination).length !== 1) status = 'duplicate';
    return { column, title, destination, id, status, liveTitle: item ? item.getTitle() : '',
      labelChanged: Boolean(item && item.getTitle().trim() !== title),
      headerMatches: (rawHeaders[index] || '').trim() === title,
      candidates: suggestions.map(candidate => ({ id: String(candidate.getId()), type: String(candidate.getType()) })) };
  });
  return { destinationMatches: form.getDestinationId() === book.getId(), rawTabPresent: Boolean(raw),
    rawUnmappedHeaders: rawHeaders.slice(1).filter(title => !fields.some(row => row[1] === title.trim())),
    unmappedLiveItems: items.filter(item => !fields.some(row => row[3] === String(item.getId()))).map(item =>
      ({ id: String(item.getId()), title: item.getTitle(), type: String(item.getType()) })),
    report };
}

function auditRelposMapping() {
  operator_();
  const result = mapReport_();
  console.log(JSON.stringify(result));
  return result;
}

function installRelposIntake() {
  operator_();
  locked_(() => {
    assertPrivateDrive_(config_('SPREADSHEET_ID'));
    const report = mapReport_();
    if (config_('INTAKE_ENABLED') !== 'yes' || !report.destinationMatches || !report.rawTabPresent ||
        !report.report.length || report.report.some(row => row.status !== 'ok') ||
        report.rawUnmappedHeaders.length || report.unmappedLiveItems.length) throw new Error('ตรวจ Mapping และเปิด INTAKE_ENABLED ก่อน');
    const form = FormApp.openById(config_('FORM_ID'));
    const installed = ScriptApp.getProjectTriggers().some(trigger => trigger.getHandlerFunction() === 'relposFormSubmit_' &&
      trigger.getTriggerSourceId() === form.getId());
    if (!installed) ScriptApp.newTrigger('relposFormSubmit_').forForm(form).onFormSubmit().create();
  });
}

function unpack_(answers, mapping) {
  const property = {};
  const details = {};
  const files = new Set();
  const flags = [];
  for (const [, , destination, id] of mapping) {
    if (!id || !answers.has(id)) continue;
    const answer = answers.get(id);
    const value = text_(Array.isArray(answer) ? answer.join(', ') : answer);
    const [table, key, nested] = destination.split('.');
    if (!value) continue;
    if (key === 'form_details') details[nested] = value;
    else if (table === 'Properties' && [
      'employer_code', 'property_type', 'project_name', 'province', 'district', 'subdistrict', 'road_or_soi',
      'property_availability', 'land_sq_wa', 'usable_area_sq_m', 'price_sale_thb', 'price_rent_thb', 'listing_type'
    ].includes(key)) {
      if (['price_sale_thb', 'price_rent_thb', 'land_sq_wa', 'usable_area_sq_m'].includes(key)) {
        try {
          const amount = num_(value);
          property[key] = key === 'price_sale_thb' ? Math.round(amount * 100000000) / 100 : amount;
        } catch (error) {
          flags.push('ตรวจตัวเลข ' + key);
        }
      } else if (key === 'listing_type') {
        const types = { 'ขาย': 'sale', 'เช่า': 'rent', 'ให้เช่า': 'rent', 'ขายและให้เช่า': 'both', sale:'sale', rent:'rent', both:'both' };
        if (Object.hasOwn(types, value)) property[key] = types[value];
        else flags.push('ตรวจประเภทประกาศ');
      } else property[key] = value;
    } else if (table === 'Property_Contacts') {
      const contacts = { contact_channel: 'contact_phone', contact_name: 'contact_name', contact_role: 'contact_role' };
      if (Object.hasOwn(contacts, key)) property[contacts[key]] = value;
    } else if (table === 'Attachments') {
      for (const entry of (Array.isArray(answer) ? answer : [answer])) {
        const input = String(entry).trim();
        const match = input.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{10,})(?:[/?&#].*)?$/);
        if (match) files.add(match[1]);
        else if (key === 'photo_upload' && /^[\w-]{10,}$/.test(input)) files.add(input);
        else flags.push('ตรวจลิงก์ไฟล์แนบ');
      }
    }
  }
  if (details.parking_spaces && details.parking_capacity &&
      Number(details.parking_spaces) !== Number(details.parking_capacity)) flags.push('จำนวนที่จอดรถสองช่องต่างกัน');
  if (!property.listing_type || (property.listing_type !== 'sale' && !property.price_rent_thb)) {
    flags.push('ข้อมูลเช่ายังไม่ครบ กรุณายืนยันประเภทและค่าเช่าก่อนร่าง');
  }
  return { property, details, files, flags };
}

function relposFormSubmit_(event) {
  if (config_('INTAKE_ENABLED') !== 'yes' || !event?.response || event.source.getId() !== config_('FORM_ID')) return;
  const formId = event.source.getId();
  const responseId = event.response.getId();
  if (!responseId) throw new Error('ไม่มี Response ID');
  return locked_(() => {
    assertPrivateDrive_(config_('SPREADSHEET_ID'));
    const submission = table_('Form_Submissions').rows.find(row => row.form_id === formId && row.response_id === responseId);
    if (submission?.status === 'processed') return submission.property_id;
    const legacy = table_('Properties').rows.filter(row => row.source_response_id === responseId &&
      (!row.source_form_id || row.source_form_id === formId));
    if (legacy.length > 1) throw new Error('พบทรัพย์เดิมซ้ำ โปรดตรวจทะเบียน');
    const propertyId = submission?.property_id || legacy[0]?.property_id || uid_();
    const entry = { form_id: formId, response_id: responseId, property_id: propertyId, status: 'processing',
      raw_timestamp: event.response.getTimestamp().toISOString() };
    if (!submission) write_('Form_Submissions', entry);
    const row = submission || table_('Form_Submissions').rows.find(item => item.form_id === formId && item.response_id === responseId);
    try {
      const answers = new Map(event.response.getItemResponses().map(answer => [String(answer.getItem().getId()), answer.getResponse()]));
      const { property, details, files, flags } = unpack_(answers, mapping_());
      const privateFiles = [];
      for (const file of files) {
        try { assertPrivateDrive_(file); privateFiles.push(file); }
        catch (error) { flags.push('ไฟล์แนบต้องตรวจสิทธิ์ Drive'); }
      }
      if (!table_('Properties').rows.some(item => item.property_id === propertyId)) {
        write_('Properties', { ...property, property_id: propertyId, code: propertyId.slice(0, 8),
          team: text_(config_('INTAKE_TEAM'), true), status_relpos: 'received', created_at: now_(), updated_at: now_(),
          job_date: day_(event.response.getTimestamp()), source_form_id: formId, source_response_id: responseId,
          form_details: JSON.stringify(details), intake_flags: [...new Set(flags)].join(' / ') });
      } else if (legacy[0] && !legacy[0].team) {
        write_('Properties', { team: text_(config_('INTAKE_TEAM'), true) }, legacy[0].rowNumber);
      }
      const attachments = table_('RELPOS_Attachments').rows;
      for (const file of privateFiles) {
        const id = propertyId + ':' + file;
        if (!attachments.some(item => item.attachment_id === id)) {
          write_('RELPOS_Attachments', { attachment_id: id, property_id: propertyId, file_id: file });
        }
      }
      const taskId = 'verify:' + propertyId;
      if (!table_('RELPOS_Tasks').rows.some(task => task.task_id === taskId)) {
        write_('RELPOS_Tasks', { task_id: taskId, property_id: propertyId, kind: 'verify', due_at: day_(), status: 'open' });
      }
      write_('Form_Submissions', { status: 'processed', processed_at: now_(), error_message: '' }, row.rowNumber);
      return propertyId;
    } catch (error) {
      write_('Form_Submissions', { status: 'failed', error_message: 'ตรวจการตั้งค่าและลองประมวลผลใหม่' }, row.rowNumber);
      throw new Error('นำเข้าล้มเหลว กรุณาตรวจการตั้งค่าและสิทธิ์');
    }
  });
}

function retryRelposSubmission() {
  operator_();
  const form = FormApp.openById(config_('FORM_ID'));
  const id = text_(config_('RETRY_RESPONSE_ID'), true);
  return relposFormSubmit_({ source: form, response: form.getResponse(id) });
}
