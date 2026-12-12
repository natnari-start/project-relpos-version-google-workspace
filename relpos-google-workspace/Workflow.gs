const CHANNELS = ['Facebook Page', 'Facebook Group', 'LINE OA', 'PropertyHub', 'Renthub', 'Hipflat',
  'LivingInsider', 'DDproperty', 'FazWaz', 'Thailand-Property', 'Kaidee Property', 'BaanFinder', 'Prakard', 'อื่น ๆ'];

function doGet() {
  actor_();
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('RELPOS | จัดการงานลงประกาศ')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function relposRead(id) {
  const user = actor_();
  if (id) return detail_(user, access_(user, one_('Properties', 'property_id', id)));
  const properties = table_('Properties').rows.filter(row => visible_(user, row)).map(publicProperty_);
  const ids = new Set(properties.map(row => row.property_id));
  const listings = table_('Listings').rows.filter(row => ids.has(row.property_id));
  const byListing = new Map(listings.map(row => [row.listing_id, row.property_id]));
  const posts = table_('Listing_Posts').rows.filter(row => byListing.has(row.listing_id))
    .map(row => ({ property_id: byListing.get(row.listing_id), channel: row.channel }));
  const leads = table_('Leads').rows.filter(row => ids.has(row.property_id))
    .map(row => ({ property_id: row.property_id, channel: row.source_channel }));
  const tasks = table_('RELPOS_Tasks').rows.filter(row => ids.has(row.property_id) && row.status === 'open')
    .map(row => ({ property_id: row.property_id, kind: row.kind, due_at: row.due_at }));
  const employers = user.role === 'Viewer' ? [] : table_('Employers').rows.filter(row => visible_(user, row))
    .map(({ employer_id, code, name }) => ({ employer_id, code, name }));
  const staff = ['Admin','Manager'].includes(user.role) ? table_('RELPOS_Users').rows
    .filter(row => visible_(user, row) && [true,'TRUE'].includes(row.active))
    .map(({ email, role, team }) => ({ email, role, team })) : [];
  const categories = table_('Condition_Categories').rows.map(({ category_id, category_name, code }) => ({ category_id, category_name, code }));
  const items = table_('Condition_Items').rows.map(({ item_id, item_name, code, value_type }) => ({ item_id, item_name, code, value_type }));
  return { role: user.role, today: day_(), properties, listings: listings.map(({ listing_id, property_id, status }) =>
    ({ listing_id, property_id, status })), posts, leads, tasks, employers, staff, categories, items, channels: CHANNELS };
}

function publicProperty_(p) {
  const { property_id, code, listing_type, property_type, project_name, province, district, subdistrict,
    price_sale_thb, price_rent_thb, status_relpos, property_availability, usable_area_sq_m, land_sq_wa } = p;
  return { property_id, code, listing_type, property_type, project_name, province, district, subdistrict,
    price_sale_thb, price_rent_thb, status_relpos, property_availability, usable_area_sq_m, land_sq_wa };
}

function detail_(user, property) {
  const id = property.property_id;
  const restricted = user.role === 'Viewer';
  const listings = table_('Listings').rows.filter(row => row.property_id === id).map(row => {
    const channelList = String(row.channels || '').split('|').filter(Boolean);
    return { ...row, planned: channelList, content: restricted ? '' : row.content };
  });
  const listingIds = new Set(listings.map(row => row.listing_id));
  const posts = table_('Listing_Posts').rows.filter(row => listingIds.has(row.listing_id))
    .map(row => restricted ? { listing_id: row.listing_id, channel: row.channel, posted_at: row.posted_at, withdrawal_at: row.withdrawal_at } : row);
  for (const listing of listings) {
    listing.remaining = listing.planned.filter(channel => !posts.some(post => post.listing_id === listing.listing_id &&
      post.channel === channel && !post.withdrawal_at));
  }
  const leads = table_('Leads').rows.filter(row => row.property_id === id)
    .map(row => restricted ? { status: row.status, source_channel: row.source_channel } : row);
  const tasks = table_('RELPOS_Tasks').rows.filter(row => row.property_id === id)
    .map(row => restricted ? { kind: row.kind, status: row.status, due_at: row.due_at } : row);
  const history = restricted ? [] : table_('RELPOS_History').rows.filter(row => row.property_id === id);
  const attachments = restricted ? [] : table_('RELPOS_Attachments').rows.filter(row => row.property_id === id)
    .map(row => {
      try {
        assertPrivateDrive_(row.file_id);
        return 'https://drive.google.com/open?id=' + encodeURIComponent(row.file_id);
      } catch (error) {
        return '';
      }
    }).filter(Boolean);
  return { property: restricted ? publicProperty_(property) : property, listings, posts, leads, tasks, history, attachments };
}

function history_(user, p, entity, action, notes = '') {
  write_('RELPOS_History', { event_id: uid_(), property_id: p.property_id, entity_id: entity,
    actor: user.email, action, notes, at: now_() });
}

function relposWrite(action, data) {
  return locked_(() => {
    const user = actor_();
    roles_(user, ['Admin', 'Manager', 'Agent']);
      if (['employer', 'category', 'item', 'condition'].includes(action)) return employerWrite_(user, action, data);
    if (action === 'create') return createProperty_(user, data);
    const p = access_(user, one_('Properties', 'property_id', data.property_id));
    if (['closed', 'withdrawn'].includes(p.status_relpos)) throw new Error('งานนี้สิ้นสุดแล้ว');
    switch (action) {
      case 'update': return updateProperty_(user, p, data);
      case 'assign': return assign_(user, p, data);
      case 'verify': return verify_(user, p, data);
      case 'draft': return draft_(user, p, data);
      case 'review': return review_(user, p, data);
      case 'post': return post_(user, p, data);
      case 'lead': return lead_(user, p, data);
      case 'follow': return follow_(user, p, data);
      case 'completeTask': return completeTask_(user, p, data);
      case 'close': return close_(user, p, data);
      default: throw new Error('ไม่รู้จักคำสั่ง');
    }
  });
}

function propertyFields_(data) {
  const fields = {};
  for (const key of ['property_type','project_name','province','district','subdistrict','road_or_soi',
    'property_availability','contact_name','contact_phone','contact_role','employer_code']) {
    if (Object.hasOwn(data, key)) fields[key] = text_(data[key]);
  }
  for (const key of ['land_sq_wa','usable_area_sq_m','price_sale_thb','price_rent_thb']) {
    if (Object.hasOwn(data, key)) fields[key] = num_(data[key]);
  }
  if (data.listing_type) fields.listing_type = option_(data.listing_type, ['sale','rent','both']);
  if (data.job_date) fields.job_date = date_(data.job_date);
  return fields;
}

function createProperty_(user, data) {
  const id = uid_();
  const fields = propertyFields_(data);
  text_(fields.project_name || fields.property_type, true);
  if (fields.employer_code) access_(user, one_('Employers', 'code', fields.employer_code));
  write_('Properties', { ...fields, property_id: id, code: id.slice(0, 8), team: user.team,
    assigned_agent: user.email, job_date: fields.job_date || day_(), status_relpos: 'received', created_at: now_(), updated_at: now_() });
  write_('RELPOS_Tasks', { task_id: 'verify:' + id, property_id: id, kind: 'verify',
    due_at: day_(), status: 'open', assigned_agent: user.email });
  return id;
}

function updateProperty_(user, p, data) {
  const fields = propertyFields_(data);
  if (fields.employer_code) {
    const employer = access_(user, one_('Employers', 'code', fields.employer_code));
    if (employer.team !== p.team) throw new Error('ผู้ว่าจ้างอยู่คนละทีม');
  }
  const changed = Object.fromEntries(Object.entries(fields).filter(([key, value]) => String(p[key] ?? '') !== String(value)));
  if (!Object.keys(changed).length) return p.property_id;
  const listings = table_('Listings').rows.filter(row => row.property_id === p.property_id);
  for (const listing of listings.filter(row => row.status === 'approved')) {
    write_('Listings', { status: 'changes', updated_at: now_() }, listing.rowNumber);
    history_(user, p, listing.listing_id, 'property_changed');
  }
  write_('Properties', { ...changed, verified_at: '', verified_by: '', updated_at: now_(),
    status_relpos: ['posted','lead'].includes(p.status_relpos) ? p.status_relpos : 'received' }, p.rowNumber);
  const id = 'verify:' + p.property_id;
  const task = table_('RELPOS_Tasks').rows.find(row => row.task_id === id);
  write_('RELPOS_Tasks', { task_id: id, property_id: p.property_id, kind: 'verify',
    due_at: day_(), status: 'open', assigned_agent: p.assigned_agent }, task?.rowNumber);
  history_(user, p, p.property_id, 'updated');
  return p.property_id;
}

function assign_(user, p, data) {
  roles_(user, ['Admin','Manager']);
  const assignee = one_('RELPOS_Users', 'email', text_(data.assigned_agent, true).toLowerCase());
  if (assignee.team !== p.team || ![true,'TRUE'].includes(assignee.active) ||
      !['Admin','Manager','Agent'].includes(assignee.role)) throw new Error('มอบหมายได้เฉพาะผู้ปฏิบัติงานในทีม');
  write_('Properties', { assigned_agent: assignee.email, updated_at: now_() }, p.rowNumber);
  table_('RELPOS_Tasks').rows.filter(task => task.property_id === p.property_id && task.status === 'open')
    .forEach(task => write_('RELPOS_Tasks', { assigned_agent: assignee.email }, task.rowNumber));
  history_(user, p, p.property_id, 'assigned', assignee.email);
}

function verify_(user, p, data) {
  const notes = text_(data.notes, true);
  const outcome = option_(data.outcome, ['confirmed','follow_up']);
  const task = table_('RELPOS_Tasks').rows.find(row => row.task_id === 'verify:' + p.property_id);
  if (outcome === 'follow_up') {
    const due = date_(data.due_at);
    write_('RELPOS_Tasks', { task_id: 'verify:' + p.property_id, property_id: p.property_id,
      kind: 'verify', due_at: due, status: 'open', notes, assigned_agent: p.assigned_agent }, task?.rowNumber);
    history_(user, p, p.property_id, outcome, notes);
    return;
  }
  const fields = propertyFields_(data);
  const summary = { ...p, ...fields };
  text_(summary.property_type, true);
  text_(summary.province, true);
  text_(summary.property_availability, true);
  if (!(summary.usable_area_sq_m > 0 || summary.land_sq_wa > 0)) throw new Error('ต้องระบุขนาดที่ยืนยันแล้ว');
  const type = option_(summary.listing_type, ['sale','rent','both']);
  if (type !== 'rent') num_(summary.price_sale_thb, true);
  if (type !== 'sale') num_(summary.price_rent_thb, true);
  if (summary.employer_code) {
    const employer = access_(user, one_('Employers', 'code', summary.employer_code));
    if (employer.team !== p.team) throw new Error('ผู้ว่าจ้างอยู่คนละทีม');
  }
  updateProperty_(user, p, data);
  write_('Properties', { ...fields, verified_at: now_(), verified_by: user.email, intake_flags: '',
    status_relpos: ['posted','lead'].includes(p.status_relpos) ? p.status_relpos : 'verified', updated_at: now_() }, p.rowNumber);
  const activeTask = task || table_('RELPOS_Tasks').rows.find(row => row.task_id === 'verify:' + p.property_id);
  if (activeTask) write_('RELPOS_Tasks', { status: 'done' }, activeTask.rowNumber);
  history_(user, p, p.property_id, 'confirmed', notes);
}

function listingFor_(p, id) {
  const listing = one_('Listings', 'listing_id', id);
  if (listing.property_id !== p.property_id) throw new Error('ประกาศไม่ตรงกับทรัพย์');
  return listing;
}

function draftFacts_(p, type) {
  if (!p.verified_at || !(p.listing_type === 'both' || p.listing_type === type)) {
    throw new Error('กรุณายืนยันประเภท ราคา และข้อมูลทรัพย์ก่อนร่าง');
  }
  const price = num_(type === 'sale' ? p.price_sale_thb : p.price_rent_thb, true);
  return { title: [type === 'sale' ? 'ขาย' : 'ให้เช่า', p.property_type, p.project_name].filter(Boolean).join(' '),
    location: [p.district, p.province].filter(Boolean).join(' '),
    price: price.toLocaleString('th-TH') + (type === 'sale' ? ' บาท' : ' บาท/เดือน'),
    size: [p.usable_area_sq_m ? p.usable_area_sq_m + ' ตร.ม.' : '', p.land_sq_wa ? p.land_sq_wa + ' ตร.ว.' : ''].filter(Boolean).join(' / '),
    availability: p.property_availability };
}

function relposDraftPrompt(propertyId, type) {
  const user = actor_();
  roles_(user, ['Admin','Manager','Agent']);
  const property = access_(user, one_('Properties','property_id',propertyId));
  const facts = draftFacts_(property, option_(type, ['sale','rent']));
  return 'เขียนร่างประกาศภาษาไทยจากข้อมูลนี้เท่านั้น ห้ามเติมข้อมูลที่ไม่มี ให้ทีมยืนยันราคา ขนาด สถานะ และข้อมูลที่เผยแพร่ได้ก่อนอนุมัติ\n' +
    JSON.stringify(facts, null, 2);
}

function draft_(user, p, data) {
  const type = option_(data.listing_type, ['sale','rent']);
  const facts = draftFacts_(p, type);
  const existing = data.listing_id ? listingFor_(p, data.listing_id) : table_('Listings').rows.find(row =>
    row.property_id === p.property_id && row.listing_type === type && ['draft','changes'].includes(row.status));
  if (existing && (!['draft','changes'].includes(existing.status) || existing.listing_type !== type)) throw new Error('แก้ได้เฉพาะร่างประเภทเดิม');
  const planned = [...new Set(data.channels || [])].map(channel => option_(channel, CHANNELS));
  if (!planned.length) throw new Error('เลือกช่องทางเผยแพร่');
  const id = existing?.listing_id || uid_();
  write_('Listings', { listing_id: id, property_id: p.property_id, listing_type: type, title: facts.title,
    content: text_(data.content) || [facts.title,facts.location,facts.price,facts.size,facts.availability].filter(Boolean).join('\n'),
    status: 'draft', channels: planned.join('|'), created_at: existing?.created_at || now_(), updated_at: now_() }, existing?.rowNumber);
  history_(user, p, id, 'draft');
  return id;
}

function review_(user, p, data) {
  roles_(user, ['Admin','Manager']);
  const listing = listingFor_(p, data.listing_id);
  if (listing.status !== 'draft') throw new Error('ประกาศนี้ไม่อยู่ในสถานะร่าง');
  const result = option_(data.result, ['approved','changes']);
  const note = text_(data.notes, result === 'changes');
  if (result === 'approved') {
    draftFacts_(p, listing.listing_type);
    if (data.checked !== true) throw new Error('ยืนยันการตรวจราคา ขนาด สถานะ และข้อมูลที่จะเผยแพร่');
  }
  write_('Listings', { status: result, updated_at: now_() }, listing.rowNumber);
  history_(user, p, listing.listing_id, result, note);
}

function post_(user, p, data) {
  const listing = listingFor_(p, data.listing_id);
  if (!['approved','posted'].includes(listing.status)) throw new Error('ประกาศต้องผ่านการอนุมัติ');
  draftFacts_(p, listing.listing_type);
  const channel = option_(data.channel, String(listing.channels).split('|'));
  const url = text_(data.post_url, true);
  if (!/^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(url)) throw new Error('กรอก URL โพสต์จริง');
  const previous = table_('Listing_Posts').rows.find(row => row.listing_id === listing.listing_id && row.channel === channel && row.post_url === url);
  if (!previous) write_('Listing_Posts', { post_id: uid_(), listing_id: listing.listing_id, channel, post_url: url,
    posted_at: data.posted_at ? date_(data.posted_at) : now_(), posted_by: user.email, notes: text_(data.notes) });
  write_('Listings', { status: 'posted', listed_at: listing.listed_at || now_(), updated_at: now_() }, listing.rowNumber);
  write_('Properties', { status_relpos: p.status_relpos === 'lead' ? 'lead' : 'posted', updated_at: now_() }, p.rowNumber);
  if (!previous) history_(user, p, listing.listing_id, 'posted', channel);
}

function lead_(user, p, data) {
  const listing = listingFor_(p, data.listing_id);
  if (listing.status !== 'posted') throw new Error('ต้องมีประกาศที่ลงแล้ว');
  const id = uid_();
  const due = data.due_at ? date_(data.due_at) : day_();
  write_('Leads', { lead_id: id, property_id: p.property_id, listing_id: listing.listing_id,
    full_name: text_(data.full_name,true), phone: text_(data.phone,true), source_channel: option_(data.source_channel, CHANNELS),
    status: 'interested', notes: text_(data.notes), created_at: now_(), updated_at: now_() });
  write_('RELPOS_Tasks', { task_id: uid_(), property_id: p.property_id, lead_id: id, kind: 'follow_up',
    due_at: due, status: 'open', assigned_agent: p.assigned_agent });
  write_('Properties', { status_relpos: 'lead', updated_at: now_() }, p.rowNumber);
  history_(user, p, id, 'new_lead');
}

function follow_(user, p, data) {
  const lead = one_('Leads','lead_id',data.lead_id);
  if (lead.property_id !== p.property_id) throw new Error('ผู้สนใจไม่ตรงกับทรัพย์');
  const status = option_(data.status, ['interested','viewing','not_interested','won']);
  const due = status === 'viewing' || data.due_at ? date_(data.due_at) : '';
  const notes = text_(data.notes, true);
  table_('RELPOS_Tasks').rows.filter(row => row.lead_id === lead.lead_id && row.status === 'open')
    .forEach(task => write_('RELPOS_Tasks', { status: 'done' }, task.rowNumber));
  if (due && ['interested','viewing'].includes(status)) write_('RELPOS_Tasks', { task_id: uid_(), property_id: p.property_id,
    lead_id: lead.lead_id, kind: status === 'viewing' ? 'viewing' : 'follow_up', due_at: due, status: 'open',
    notes, assigned_agent: p.assigned_agent });
  write_('Leads', { status, updated_at: now_() }, lead.rowNumber);
  history_(user, p, lead.lead_id, status, notes);
}

function completeTask_(user, p, data) {
  const task = one_('RELPOS_Tasks','task_id',data.task_id);
  if (task.property_id !== p.property_id || task.kind === 'verify' || task.status !== 'open') throw new Error('งานนี้ปิดจากเมนูนี้ไม่ได้');
  const notes = text_(data.notes,true);
  write_('RELPOS_Tasks', { status:'done', notes }, task.rowNumber);
  history_(user,p,task.task_id,'task_done',notes);
}

function close_(user, p, data) {
  roles_(user, ['Admin','Manager']);
  const status = option_(data.status,['closed','withdrawn']);
  const notes = text_(data.notes,true);
  const listings = table_('Listings').rows.filter(row => row.property_id === p.property_id);
  const listingIds = new Set(listings.map(row => row.listing_id));
  const posts = table_('Listing_Posts').rows.filter(row => listingIds.has(row.listing_id) && !row.withdrawal_at);
  if (status === 'withdrawn' && posts.length && data.checked !== true) throw new Error('ยืนยันว่าถอนโพสต์จริงครบทุกช่องทาง');
  if (status === 'withdrawn') posts.forEach(row => write_('Listing_Posts',{ withdrawal_at:now_() },row.rowNumber));
  listings.forEach(row => write_('Listings',{ status, updated_at:now_() },row.rowNumber));
  table_('RELPOS_Tasks').rows.filter(row => row.property_id === p.property_id && row.status === 'open')
    .forEach(row => write_('RELPOS_Tasks',{ status:'cancelled' },row.rowNumber));
  write_('Properties',{ status_relpos:status, updated_at:now_() },p.rowNumber);
  history_(user,p,p.property_id,status,notes);
}
