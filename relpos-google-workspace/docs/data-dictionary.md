# พจนานุกรมข้อมูล RELPOS (Google Sheets)

## แท็บระบบหลัก

### Properties (ทรัพย์)
| คอลัมน์ | ชนิด | คำอธิบาย |
|---------|------|----------|
| property_id | text | รหัสทรัพย์ภายใน (คงที่) |
| code | text | รหัสภายในที่แสดงให้คน |
| property_type | text | ประเภทอสังหาริมทรัพย์ |
| project_name | text | ชื่อโครงการ/อาคาร |
| province | text | จังหวัด |
| district | text | เขต/อำเภอ |
| subdistrict | text | แขวง/ตำบล |
| price_sale_thb | number | ราคาขาย (บาท) |
| contact_phone | text | เบอร์ติดต่อจากคำตอบฟอร์ม คงเลขศูนย์นำหน้า |
| price_rent_thb | number | ค่าเช่ารายเดือน (บาท) — ถ้ามี |
| listing_type | text | ขาย / เช่า / ทั้งสอง — ถ้ามีในฟอร์มต้นทาง |
| status_relpos | text | สถานะงาน RELPOS (pending_post, posted, has_leads, closed, withdrawn) |
| property_availability | text | สถานะทรัพย์ที่ผู้กรอกแจ้ง (แยกจากสถานะงาน) |
| employer_code | text | รหัสผู้ว่าจ้าง |
| assigned_agent | text | ผู้รับผิดชอบ |
| created_at | datetime | วันที่สร้างรายการ |
| updated_at | datetime | วันที่แก้ไขล่าสุด |

### Form_Submissions (การนำเข้าข้อมูลจากฟอร์ม)
| คอลัมน์ | ชนิด | คำอธิบาย |
|---------|------|----------|
| form_id | text | ID ฟอร์ม |
| response_id | text | ID คำตอบ |
| property_id | text | เชื่อมกับทรัพย์ที่สร้าง |
| status | text | pending / processed / error |
| processed_at | datetime | เวลาประมวลผลสำเร็จ |

### Listings + Listing_Posts
ตามโครงสร้างใน PRD (ร่างประกาศ, บันทึกช่องทาง, URL, วันที่, ผู้ลง)

### Leads (ผู้สนใจ)
ชื่อ, เบอร์, ช่องทางที่มา, สถานะ, เชื่อมทรัพย์/ประกาศ

### Employers + Condition Tables (4 ตาราง)
- Employers
- Condition_Categories
- Condition_Items
- Employer_Conditions (เก็บประวัติด้วย effective_from / effective_to)

### Form_Mapping
`Property Field`, `Question Title`, `Form Item ID` โดยใช้ Item ID จากฟอร์มที่ตั้งไว้ใน Script Properties

## กฎการแปลงข้อมูลสำคัญ
- ราคาขายจากฟอร์ม (ล้านบาท) × 1,000,000 → บาท
- เบอร์โทร/ช่องทางติดต่อ เก็บเป็นข้อความ คงเลขศูนย์นำหน้า
- ใช้ form_id + response_id เป็นคีย์กันซ้ำ
