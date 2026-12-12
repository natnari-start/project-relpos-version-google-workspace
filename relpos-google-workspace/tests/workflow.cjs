const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const context = vm.createContext({ console });
const sources = ['Store.gs','Intake.gs','Workflow.gs','Employers.gs']
  .map(file => fs.readFileSync(path.join(root,file),'utf8')).join('\n');

vm.runInContext(sources + `
const rows = Object.fromEntries(Object.keys(SCHEMA).map(name => [name, []]));
let email = 'manager@example.invalid';
let counter = 0;
let open = false;
let label = 'ราคาเดิม';
const properties = { FORM_ID:'TEST_FORM', SPREADSHEET_ID:'TEST_SHEET', INTAKE_ENABLED:'yes', INTAKE_TEAM:'a' };
function config_(key) { return properties[key] || ''; }
function locked_(work) { return work(); }
function table_(name) {
  return { rows: rows[name].map((row,index) => ({...row,rowNumber:index+2})) };
}
function write_(name,data,row) {
  for (const key of Object.keys(data)) if (!SCHEMA[name].split(' ').includes(key)) throw new Error('Unknown column ' + name + '.' + key);
  if (row) Object.assign(rows[name][row-2],data);
  else rows[name].push({...data});
}
function uid_() { return 'id-' + ++counter; }
function day_() { return '2026-12-12'; }
function assertPrivateDrive_(id) {
  if (open || id === 'PUBLIC_FILE') throw new Error('แชร์สาธารณะ');
}
function mapping_() {
  return [
    ['A','ราคาเดิม','Properties.price_sale_thb','11'],
    ['B','เบอร์','Property_Contacts.contact_channel','12'],
    ['C','ที่จอดช่องหนึ่ง','Properties.form_details.parking_spaces','13'],
    ['D','ที่จอดอีกช่อง','Properties.form_details.parking_capacity','14'],
    ['E','รูป','Attachments.photo_upload','15']
  ];
}
const Session = { getActiveUser:()=>({ getEmail:()=>email }) };
rows.RELPOS_Users.push(
  { email:'manager@example.invalid',role:'Manager',team:'a',active:true },
  { email:'agent@example.invalid',role:'Agent',team:'a',active:true },
  { email:'viewer@example.invalid',role:'Viewer',team:'a',active:true },
  { email:'other@example.invalid',role:'Agent',team:'b',active:true }
);
function event(id) {
  const answers=[['11','3.25'],['12','0812345678'],['13','1'],['14','2'],['15',['PRIVATE_FILE','PUBLIC_FILE']]];
  return {
    source:{getId:()=>properties.FORM_ID},
    response:{getId:()=>id,getTimestamp:()=>new Date('2026-12-12T01:00:00Z'),
      getItemResponses:()=>answers.map(([key,value])=>({
        getItem:()=>({getId:()=>key,getTitle:()=>label}),getResponse:()=>value
      }))}
  };
}
`,context);
const run = code => vm.runInContext(code,context);
const check = (code,expected) => assert.equal(run(code),expected,code);
const fails = (code,error) => assert.throws(()=>run(code),error);

run("const id=relposFormSubmit_(event('response-1')); label='เปลี่ยนป้าย'; const second=relposFormSubmit_(event('response-2'));");
check('rows.Properties[1].price_sale_thb',3250000);
check('rows.Properties[0].contact_phone','0812345678');
check("rows.Properties[0].intake_flags.includes('จำนวนที่จอดรถสองช่องต่างกัน')",true);
check('rows.Properties[0].listing_type',undefined);
run("rows.Properties[0].contact_phone='0899999999'; relposFormSubmit_(event('response-1'));");
check('rows.Properties.length',2);
check("rows.RELPOS_Tasks.filter(row=>row.property_id===id).length",1);
check('rows.Properties[0].contact_phone','0899999999');
check("relposRead(id).attachments.some(url=>url.includes('PUBLIC_FILE'))",false);
run("const mutate=(name,values)=>relposWrite(name,{property_id:id,...values});");
fails("mutate('draft',{listing_type:'rent',channels:['LINE OA']})",/ยืนยัน/);
fails("mutate('verify',{listing_type:'rent',property_type:'คอนโด',province:'นนทบุรี',property_availability:'ว่าง',usable_area_sq_m:25,outcome:'confirmed',notes:'โทรแล้ว'})",/ตัวเลข/);
run("mutate('verify',{listing_type:'sale',property_type:'คอนโด',province:'นนทบุรี',property_availability:'ว่าง',usable_area_sq_m:25,outcome:'confirmed',notes:'โทรแล้ว'});");
run("email='agent@example.invalid'; const listing=mutate('draft',{listing_type:'sale',channels:['LINE OA','Facebook Page']});");
fails("mutate('review',{listing_id:listing,result:'approved',checked:true})",/สิทธิ์/);
run("email='manager@example.invalid'; mutate('review',{listing_id:listing,result:'changes',notes:'ตรวจราคา'});");
check('rows.Listings[0].status','changes');
run("mutate('draft',{listing_id:listing,listing_type:'sale',channels:['LINE OA','Facebook Page']}); mutate('review',{listing_id:listing,result:'approved',checked:true});");
run("mutate('post',{listing_id:listing,channel:'LINE OA',post_url:'https://example.invalid/line'}); mutate('post',{listing_id:listing,channel:'Facebook Page',post_url:'https://example.invalid/facebook'}); mutate('post',{listing_id:listing,channel:'LINE OA',post_url:'https://example.invalid/line'});");
check('relposRead().listings.length',1);
check('relposRead().posts.length',2);
check('relposRead(id).listings[0].remaining.length',0);
run("mutate('lead',{listing_id:listing,source_channel:'LINE OA',full_name:'คนทดสอบ',phone:'0811111111'}); mutate('follow',{lead_id:rows.Leads[0].lead_id,status:'viewing',notes:'นัดแล้ว',due_at:'2026-12-13'});");
check("relposRead(id).tasks.find(t=>t.status==='open').kind",'viewing');
run("mutate('close',{status:'closed',notes:'จบงาน'});");
check('relposRead(id).property.status_relpos','closed');
check('relposRead().posts.length',2);
check('relposRead().listings.length',1);
run("email='viewer@example.invalid';");
check('relposRead(id).leads[0].phone',undefined);
check('relposRead(id).property.contact_phone',undefined);
check('relposRead(id).attachments.length',0);
fails("mutate('close',{})",/สิทธิ์/);
run("email='other@example.invalid';");
fails('relposRead(id)',/สิทธิ์/);
run("email='manager@example.invalid'; open=true;");
fails('relposRead(id)',/แชร์/);
run("open=false; const employer=relposWrite('employer',{code:'E1',name:'ผู้ว่าจ้างทดสอบ'}); rows.Condition_Items.push({item_id:'fee',item_name:'ค่าตอบแทน',value_type:'number'}); relposWrite('condition',{employer_id:employer,item_id:'fee',value:'100',effective_from:'2026-01-01'}); relposWrite('condition',{employer_id:employer,item_id:'fee',value:'200',effective_from:'2026-02-01'});");
check("relposConditions(employer,'2026-01-31').conditions[0].value",'100');
check("relposConditions(employer,'2026-02-01').conditions[0].value",'200');
fails("relposWrite('condition',{employer_id:employer,item_id:'fee',value:'300',effective_from:'2026-01-15'})",/ช่วงวันที่ซ้อน/);
console.log('PASS: intake replay, ID-only mapping, money and phone, rent guard, workflow, role/team and sharing guards, historical conditions');
