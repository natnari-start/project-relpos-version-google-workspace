# คู่มือติดตั้งและ Deploy RELPOS Google Workspace

## ทรัพยากรที่ใช้

| รายการ | ค่า |
|--------|-----|
| Google Form ID | `1me1UslDtOMKxdyrEXVkICk1OEhOUvWIRly_iw0BdKXc` |
| Google Sheets ID | `1NScTiUrn46ABUzFnR4_hXvw8se1kSZXSv2HLB_3dwkA` |
| สาขาพัฒนา | `dev/relpos-gs-v1` |

## ขั้นตอนที่ 1: สร้าง Apps Script Project ใหม่

1. เปิด Google Sheets ข้อมูลทรัพย์
   - ลิงก์: https://docs.google.com/spreadsheets/d/1NScTiUrn46ABUzFnR4_hXvw8se1kSZXSv2HLB_3dwkA/edit
2. ไปที่ **Extensions → Apps Script**
3. ถ้ามีโค้ดเดิม ให้ลบทั้งหมด (สร้างโปรเจกต์ใหม่ ห้ามแก้โค้ดเดิม)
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
| `FORM_ID` | `1me1UslDtOMKxdyrEXVkICk1OEhOUvWIRly_iw0BdKXc` |
| `SPREADSHEET_ID` | `1NScTiUrn46ABUzFnR4_hXvw8se1kSZXSv2HLB_3dwkA` |

4. กด **Save script properties**

## ขั้นตอนที่ 3: สร้างแท็บระบบ

1. ใน Apps Script Editor เลือกฟังก์ชัน `initializeAllSystemSheets`
2. กด **Run**
3. อนุญาตสิทธิ์ถ้าถูกถาม (ครั้งแรก)
4. ตรวจในชีตว่ามีแท็บใหม่: `Properties`, `Form_Submissions`, `Listings`, `Listing_Posts`, `Leads`, `Employers`, `Condition_Categories`, `Condition_Items`, `Employer_Conditions`

## ขั้นตอนที่ 4: ตรวจ Form Item IDs

1. รันฟังก์ชัน `checkFormItemIds`
2. เปิด **Execution log** (ด้านล่าง)
3. นำผลไปเปรียบเทียบกับชื่อคำถามในแท็บ `Form_Mapping`
4. เติม Item ID ในคอลัมน์ `Form Item ID` ของแต่ละแถว
5. **ห้ามเดา ID** ถ้าชื่อคำถามไม่ตรงทั้งหมด ให้รัน `reportMappingGaps` ดูข้อเสนอแนะนำก่อน

## ขั้นตอนที่ 5: Deploy Web App

1. ใน Apps Script Editor คลิก **Deploy → New deployment**
2. เลือกประเภท: **Web app**
3. ตั้งค่า:
   - Description: `RELPOS Google Workspace v1`
   - Execute as: **Me**
   - Who has access: **Anyone within [your domain]** หรือ **Anyone** (ตามนโยบาย)
4. คลิก **Deploy**
5. คัดลอก **Web app URL** ไว้ใช้งาน

## ขั้นตอนที่ 6: ติดตั้งทริกเกอร์รับฟอร์ม (ทำเมื่อพร้อม)

1. ใน Apps Script Editor ไปที่ **Triggers** (เฟืองนาฬิกา)
2. คลิก **Add Trigger**
3. ตั้งค่า:
   - Function: `onFormSubmit`
   - Event source: **From form**
   - Event type: **On form submit**
4. เลือกฟอร์มที่ต้องการ
5. กด **Save**

**หมายเหตุ:** ให้ทดสอบกับสำเนาฟอร์ม+ชีตก่อนเปิดทริกเกอร์จริง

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
