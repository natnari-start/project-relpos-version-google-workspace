function relposConditions(employerId, date) {
  const user = actor_();
  roles_(user,['Admin','Manager','Agent']);
  const employer = access_(user, one_('Employers','employer_id',employerId));
  const asOf = date_(date);
  const items = new Map(table_('Condition_Items').rows.map(row => [row.item_id,row.item_name]));
  return { employer: employer.name, date: asOf, conditions: table_('Employer_Conditions').rows.filter(row =>
    row.employer_id === employerId && ['active','expired'].includes(row.status) && row.effective_from <= asOf &&
    (!row.effective_to || asOf <= row.effective_to)).map(row => ({ ...row, item_name:items.get(row.item_id) || row.item_id })) };
}

function employerWrite_(user, action, data) {
  roles_(user, ['Admin','Manager']);
  if (action === 'condition') return addCondition_(user,data);
  if (action !== 'employer') roles_(user,['Admin']);
  const code = text_(data.code,true);
  const name = text_(data.name,true);
  const tables = { employer:'Employers', category:'Condition_Categories', item:'Condition_Items' };
  const table = tables[action];
  if (table_(table).rows.some(row => row.code === code)) throw new Error('รหัสนี้มีอยู่แล้ว');
  const id = uid_();
  if (action === 'employer') {
    write_(table,{ employer_id:id, team:user.team, name, code, contact_name:text_(data.contact_name),
      phone:text_(data.phone), email:text_(data.email), status:'active', created_at:now_(), updated_at:now_() });
  } else if (action === 'category') {
    write_(table,{ category_id:id, category_name:name, code, description:text_(data.notes), is_active:true });
  } else {
    const category = one_('Condition_Categories','category_id',data.category_id);
    write_(table,{ item_id:id, category_id:category.category_id, item_name:name, code,
      unit:text_(data.unit), value_type:option_(data.value_type,['text','number','boolean','date','json']), is_active:true });
  }
  return id;
}

function addCondition_(user,data) {
  const employer = access_(user,one_('Employers','employer_id',data.employer_id));
  const item = one_('Condition_Items','item_id',data.item_id);
  const from = date_(data.effective_from);
  const to = data.effective_to ? date_(data.effective_to) : '';
  if (to && to < from) throw new Error('วันสิ้นสุดอยู่ก่อนวันเริ่ม');
  const value = text_(data.value,true);
  if (item.value_type === 'number') num_(value);
  if (item.value_type === 'boolean') option_(value,['true','false']);
  if (item.value_type === 'date') date_(value);
  if (item.value_type === 'json') JSON.parse(value);
  const entries = table_('Employer_Conditions').rows.filter(row => row.employer_id === employer.employer_id &&
    row.item_id === item.item_id && ['active','expired'].includes(row.status));
  const overlaps = entries.filter(row => (!to || row.effective_from <= to) && (!row.effective_to || from <= row.effective_to));
  const previous = overlaps.find(row => !row.effective_to && row.effective_from < from);
  if (overlaps.some(row => row !== previous)) throw new Error('ช่วงวันที่ซ้อนกับเงื่อนไขที่มีอยู่');
  const id = uid_();
  if (previous) {
    const end = new Date(from + 'T00:00:00Z');
    end.setUTCDate(end.getUTCDate() - 1);
    write_('Employer_Conditions', { effective_to:end.toISOString().slice(0,10) },previous.rowNumber);
  }
  write_('Employer_Conditions',{ id, employer_id:employer.employer_id, item_id:item.item_id, value,
    unit:text_(data.unit) || item.unit, effective_from:from, effective_to:to, status:'active', notes:text_(data.notes), created_at:now_() });
  return id;
}
