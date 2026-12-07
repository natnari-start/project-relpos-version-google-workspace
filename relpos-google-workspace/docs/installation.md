# คู่มือติดตั้งและ Deploy RELPOS Google Workspace

ใช้สาขา `dev/relpos-gs-v1` และโฟลเดอร์ `relpos-google-workspace/` เก็บ ID ที่ได้รับสำหรับการติดตั้งไว้ใน Script Properties ของโปรเจกต์แต่ละสภาพแวดล้อม

## ขั้นตอนที่ 1: สร้าง Apps Script Project ใหม่

1. เปิด Google Sheets “ข้อมูลทรัพย์” ตรวจชื่อแท็บคำตอบและการเชื่อมโยงเดิมจากหน้าจอ
2. ใช้ [Apps Script](https://script.google.com/home) → **New project** สร้างโปรเจกต์แยก เพื่อใช้กับชีตที่มีอยู่ผ่าน `SPREADSHEET_ID`
3. ตั้งชื่อโปรเจกต์ใหม่ เช่น `RELPOS Google Workspace`
4. สร้างไฟล์ต่อไปนี้ในโปรเจกต์ Apps Script:

| ชื่อไฟล์ใน GitHub | ชื่อไฟล์ใน Apps Script |
|-------------------|-------------------|
| `Code.gs` | `Code.gs` |
| `Utils.gs` | `Utils.gs` |
| `FormIntake.gs` | `FormIntake.gs` |
| `Properties.gs` | `Properties.gs` |
| `Listings.gs` | `Listings.gs` |
| `Leads.gs` | `Leads.gs` |
| `Employers.gs` | `Employers.gs` |
| `Dashboard.gs` | `Dashboard.gs` |
| `Auth.gs` | `Auth.gs` |
| `Index.html` | `Index.html` |
| `appsscript.json` | แก้ไข้ใน Project Settings → Show appsscript.json manifest file แล้ววาง |

5. คัดลอกเนื้อหาจาก GitHub สาขา `dev/relpos-gs-v1` มาวางในไฟล์ที่สร้างไว้

## ขั้นตอนที่ 2: ตั้งค่า Script Properties

1. ใน Apps Script Editor ไปที่ **Project Settings** (เฟืองจักรที่ซ้าย)
2. เลื่อนลงไปที่ **Script properties**
3. คลิก **Add script property** แล้วเพิ่ม 2 รายการ:

| Property | Value |
|----------|-------|
| `FORM_ID` | ID ฟอร์มที่ระบุในคำสั่งติดตั้ง |
| `SPREADSHEET_ID` | ID ชีตที่ระบุในคำสั่งติดตั้ง |

4. กด **Save script properties** แล้วเปิดหน้าตั้งค่าอีกครั้งเพื่อตรวจสองค่า หากจะให้ผู้ใช้ในโดเมนดูแดชบอร์ด ให้ระบุอีเมลที่อนุญาตคั่นด้วยจุลภาคใน `WEB_ALLOWED_EMAILS`

## ขั้นตอนที่ 3: สร้างแท็บระบบ

1. ใน Apps Script Editor เลือกฟังก์ชัน `initializeAllSystemSheets`
2. กด **Run**
3. อนุญาตสิทธิ์ถ้าถูกถาม (ครั้งแรก)
4. ตรวจในชีตว่ามีแท็บใหม่: `Properties`, `Form_Submissions`, `Listings`, `Listing_Posts`, `Leads`, `Employers`, `Condition_Categories`, `Condition_Items`, `Employer_Conditions` และ `Form_Mapping`

ระบบอ่าน `Form_Mapping` เดิมจากหัวคอลัมน์ `หัวคอลัมน์จริง`, `ปลายทางที่เสนอ` และ `Form Item ID` หรือใช้ `Property Field`, `Question Title` และ `Form Item ID` เมื่อสร้างใหม่ เก็บโครงสร้างเดิมไว้และตรวจรายการ `unsupported_destination` ใน Execution log ซึ่งเป็นฟิลด์ที่รุ่นนี้ยังไม่ได้นำเข้า เบอร์โทรหรือช่องทางติดต่อจาก `Property_Contacts.contact_channel` จะบันทึกใน `Properties.contact_phone`

## ขั้นตอนที่ 4: ตรวจ Form Item IDs

1. รันฟังก์ชัน `checkFormItemIds`
2. เปิด **Execution log** (ด้านล่าง)
3. นำผลไปเปรียบเทียบกับชื่อคำถามในแท็บ `Form_Mapping`
4. เติม Item ID ในคอลัมน์ `Form Item ID` ของแต่ละแถว
5. หากชื่อคำถามไม่ตรง ให้รัน `reportMappingGaps()` จาก Editor และตรวจชื่อกับฟอร์มจริง ตรวจ `Question Title` หรือ `หัวคอลัมน์จริง` ให้ตรงแล้วคัดลอก Item ID จาก Execution log ตรวจเป็นพิเศษที่ `price_sale_thb` และ `contact_phone` หากชื่อซ้ำ ให้ตรวจประเภทและตำแหน่งของคำถามจากฟอร์มก่อนเลือก

## ขั้นตอนที่ 5: Deploy Web App

1. ใน Apps Script Editor คลิก **Deploy → New deployment**
2. เลือกประเภท: **Web app**
3. ตั้งค่า:
   - Description: `RELPOS Google Workspace v1`
   - Execute as: **Me**
   - Who has access: ขอให้เจ้าของเลือกระดับก่อนกด Deploy ใช้ **Only myself** สำหรับเจ้าของ หรือ **Anyone within [your domain]** ตามที่บัญชีรองรับและอนุมัติ ร่วมกับ `WEB_ALLOWED_EMAILS` ตัวเลือก **Anyone** อาจเปิด URL ถึงคนนอกโดเมน แอปจะปฏิเสธผู้ใช้ที่ Google ไม่ส่งอีเมลให้
4. คลิก **Deploy**
5. คัดลอก **Web app URL** และตรวจด้วยบัญชีเจ้าของ รวมถึงบัญชีอื่นตามระดับที่เลือก

## ขั้นตอนที่ 6: ติดตั้งทริกเกอร์รับฟอร์ม (ทำเมื่อพร้อม)

1. สร้างโปรเจกต์ทดสอบแยก ตั้ง Script Properties เป็น ID ของสำเนาฟอร์มและชีตทดสอบ และตรวจ Item ID ของสำเนาจาก Execution log
2. ให้เจ้าของอนุญาต OAuth เมื่อ Google แสดงหน้าจอยืนยัน จาก Editor ของโปรเจกต์ทดสอบเลือก `installFormSubmitTrigger` และกด Run ฟังก์ชันจะผูกกับฟอร์มตาม `FORM_ID`
3. เปิด **Triggers** ตรวจ `onFormSubmit` → **From form** → **On form submit** แล้วส่งข้อมูลสมมติจากหน้าผู้ตอบฟอร์ม สำรวจ **Executions**, `Form_Submissions` และ `Properties`
4. ตรวจคอลัมน์ `price_sale_thb` เป็นตัวเลข 3250000 และ `contact_phone` แสดงเลข 0 นำหน้า ติดตั้งทริกเกอร์ฟอร์มจริงด้วยฟังก์ชันเดิมหลังผ่านการทดสอบและได้รับการยืนยันเท่านั้น

## สิ่งที่ต้องตรวจก่อนใช้งานจริง

- [ ] Script Properties ตั้งค่าถูกต้อง
- [ ] แท็บระบบถูกสร้างครบ
- [ ] Form_Mapping มี Item ID ครบถ้วน (หรือรายงานช่องที่ยังไม่มี)
- [ ] สิทธิ์การแชร์ชีตและไฟล์แนบถูกจำกัดเฉพาะผู้ที่ได้รับอนุญาต
- [ ] ทดสอบส่งข้อมูลสมมติผ่านฟอร์มแล้วตรวจว่า Property ID ถูกสร้าง
- [ ] ตรวจการแปลงราคา 3.25 ล้าน → 3,250,000 บาท
- [ ] ตรวจเบอร์โทรคงเลข 0 นำหน้า

## หมายเหตุสำคัญ

- **ห้าม** แก้ไข้แท็บ "การตอบแบบฟอร์ม 1" ที่มีอยู่แล้ว
- **ห้าม** ถอดการเชื่อมฟอร์มกับชีตเดิม
- เก็บค่าลับและข้อมูลจริงไว้ใน Script Properties เท่านั้น ห้าม commit ลง Git
