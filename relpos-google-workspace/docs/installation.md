# คู่มือติดตั้ง RELPOS Google Workspace

## 1. สร้าง Apps Script Project ใหม่
1. เปิด Google Sheets ข้อมูลทรัพย์
2. Extensions → Apps Script
3. คัดลอกโค้ดที่มีอยู่เดิม (ถ้ามี)
4. วางไฟล์ทั้งหมดจากโฟลเดอร์ `relpos-google-workspace/` ลงในโปรเจกต์

## 2. ตั้งค่า Script Properties
ใน Apps Script Editor:
- Project Settings → Script Properties
- เพิ่ม:
  - `FORM_ID` = ID ฟอร์มจริง
  - `SPREADSHEET_ID` = ID ชีตจริง

## 3. ตรวจ Form Item IDs
รันฟังก์ชัน `checkFormItemIds()` แล้วนำผลไปอัปเดตในแท็บ `Form_Mapping`

## 4. ติดตั้งทริกเกอร์ (เมื่อพร้อม)
- ใช้สำเนาฟอร์ม + ชีตทดสอบก่อน
- ติดตั้งทริกเกอร์ onFormSubmit ในโปรเจกต์ใหม่เท่านั้น

## 5. Deploy Web App
- Deploy → New deployment → Web app
- Execute as: Me
- Who has access: ตามนโยบายที่ต้องการ

## สิ่งที่ต้องตรวจก่อนใช้งานจริง
- สิทธิ์การแชร์ชีตและไฟล์แนบใน Drive
- Form_Mapping มี Item ID ครบถ้วน
- ทดสอบการแปลงข้อมูล (ราคาล้าน→บาท, เบอร์คง 0 นำหน้า)
- ป้องกันข้อมูลซ้ำหากส่งซ้ำ
