# RELPOS — Google Workspace Version

Real Estate Listing Post Online System 
ฉบับ Google Workspace (Google Sheets + Apps Script Web App)

## โครงสร้างโปรเจกต์

```
relpos-google-workspace/
├── appsscript.json          # Manifest
├── Code.gs                   # เข้าสู่หลัก + Web App entry points
├── Config.gs                 # ค่าตั้งค่า (ใช้ Script Properties จริง)
├── FormIntake.gs             # ตัวรับคำตอบจากฟอร์ม + Mapping
├── Properties.gs             # จัดการทรัพย์ / เจ้าของ
├── Listings.gs              # ประกาศ + การลงโพสต์
├── Leads.gs                 # ผู้สนใจ + นัดชม
├── Employers.gs             # ผู้ว่าจ้าง + เงื่อนไข 4 ตาราง
├── Dashboard.gs             # สรุปข้อมูล Dashboard
├── Auth.gs                  # สิทธิ์ผู้ใช้ (Admin/Manager/Agent/Viewer)
├── Utils.gs                 # ฟังก์ชันช่วยเหลือ
├── Index.html               # Web App UI (ภาษาไทย)
├── docs/
│   ├── data-dictionary.md     # พจนานุกรมข้อมูล
│   ├── sheet-structure.md     # โครงสร้างแท็บระบบ
│   ├── roles.md               # ตารางสิทธิ์
│   └── installation.md        # คู่มือติดตั้ง
└── config/
    └── config.example.json     # ตัวอย่างการตั้งค่า (ใช้ค่าแทน)
```

## ทรัพยากรที่ใช้จริง

| ทรัพยากร | ID |
|---------|----|
| Google Form บันทึกข้อมูลทรัพย์ | `1me1UslDtOMKxdyrEXVkICk1OEhOUvWIRly_iw0BdKXc` |
| Google Sheets ข้อมูลทรัพย์ | `1NScTiUrn46ABUzFnR4_hXvw8se1kSZXSv2HLB_3dwkA` |

**หมายเหตุ:** เก็บ ID จริงไว้ใน Script Properties เท่านั้น ไฟล์ตัวอย่างใช้ค่าแทน

## สถานะพัฒนา

- สาขาพัฒนา: `dev/relpos-gs-v1`
- ห้าม push เข้า `main` โดยตรง
- เพิ่มเฉพาะไฟล์ในโฟลเดอร์นี้เท่านั้น
