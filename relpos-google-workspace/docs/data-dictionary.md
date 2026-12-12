# โครงสร้างและสิทธิ์ RELPOS

คอลัมน์ระบบทั้งหมดอยู่ใน `SCHEMA` ของ Store.gs ตัวติดตั้งเติมเฉพาะหัวคอลัมน์ที่ขาด แถวเดิมที่ไม่มี team จะเข้าถึงได้ผ่าน Admin ให้ตรวจแล้วระบุทีมในชีตโดยผู้ดูแล

| แท็บ | คีย์และข้อมูล |
| --- | --- |
| Properties | property_id คีย์ทรัพย์, code สำหรับอ่าน, team ขอบเขตทีม, listing_type ขาย/เช่า/ทั้งคู่, property_type ชนิดทรัพย์, ที่อยู่และขนาด, price_sale_thb และ price_rent_thb เป็นบาท, property_availability สถานะจากผู้ให้ข้อมูล, status_relpos สถานะงาน, employer_code ผู้ว่าจ้าง, job_date วันที่รับงาน, assigned_agent อีเมลผู้รับผิดชอบ, contact_* ข้อความติดต่อ, form_details รายละเอียดจากฟอร์มแบบ JSON, intake_flags ข้อควรตรวจ, source_form_id และ source_response_id แหล่งคำตอบ, verified_* ผู้ยืนยันและเวลา |
| Form_Submissions | form_id และ response_id คีย์คู่, property_id คีย์ทรัพย์, status สถานะนำเข้า, raw_timestamp เวลาส่งคำตอบ, processed_at เวลานำเข้า, error_message ข้อความสำหรับกู้รายการ |
| Listings | listing_id, property_id, listing_type, title, content, status, channels รายชื่อช่องคั่นด้วย &#124;, listed_at วันที่เริ่มลง |
| Listing_Posts | post_id, listing_id, channel, post_url, posted_at, posted_by, notes, withdrawal_at วันที่บันทึกการถอน |
| Leads | lead_id, property_id, listing_id, full_name, phone แบบข้อความ, source_channel, status, notes |
| Employers | employer_id, team, code รหัสไม่ซ้ำ, name, contact_name, phone, email, status |
| Condition_Categories | category_id, category_name, code รหัสไม่ซ้ำ, description, sort_order, is_active |
| Condition_Items | item_id, category_id, item_name, code รหัสไม่ซ้ำ, value_type, unit, is_required, is_active, sort_order |
| Employer_Conditions | id, employer_id, item_id, value, unit, effective_from/to วันเริ่มและสิ้นสุดแบบรวมวัน, status, notes, created_at เก็บรุ่นใหม่ในแถวใหม่ |
| RELPOS_Tasks | task_id, property_id, lead_id เมื่อเป็นงานติดตามผู้สนใจ, kind, due_at, status, notes, assigned_agent |
| RELPOS_History | event_id, property_id, entity_id, action, actor, at, notes |
| RELPOS_Attachments | attachment_id, property_id, file_id เก็บรหัส Drive และเปิดลิงก์ภายใต้สิทธิ์ Drive ของผู้ใช้ |
| RELPOS_Users | email อักษรเล็ก, role, team, active เป็น Boolean |

| งาน | Admin | Manager | Agent | Viewer |
| --- | --- | --- | --- | --- |
| เปิดทรัพย์และ Dashboard | ทุกทีม | ทีมตน | ทีมตน | ทีมตน |
| ดูข้อมูลติดต่อ ประวัติ ไฟล์แนบ และข้อตกลง | ตามขอบเขต | ทีมตน | ทีมตน | ปฏิเสธ |
| แก้ทรัพย์ โทรยืนยัน ร่าง บันทึกโพสต์และติดตาม | ได้ | ทีมตน | ทีมตน | ปฏิเสธ |
| อนุมัติ ส่งกลับแก้ มอบหมาย ปิดหรือถอน | ได้ | ทีมตน | ปฏิเสธ | ปฏิเสธ |
| เพิ่มผู้ว่าจ้างและข้อตกลง | ได้ | ทีมตน | ปฏิเสธ | ปฏิเสธ |
| จัดการบัญชีและทีมในชีต เพิ่มหมวดและรายการเงื่อนไข | ได้ | ปฏิเสธ | ปฏิเสธ | ปฏิเสธ |

## Mapping

รายการเต็มอยู่ใน `Form_Mapping` ที่เชื่อมกับฟอร์มจริง เวลานำเข้าใช้เฉพาะ Form Item ID กติกาจากปลายทางในคอลัมน์ `ปลายทางที่เสนอ` มีดังนี้

| ต้นทาง | ปลายทาง | แปลงและตรวจ |
| --- | --- | --- |
| ประทับเวลา | Form_Submissions.raw_timestamp | ใช้เวลาจาก FormResponse |
| ประเภททรัพย์ ชื่อโครงการ จังหวัด อำเภอ ตำบล ถนน รหัสผู้ว่าจ้าง | Properties | ข้อความ |
| ช่องสถานะทรัพย์ | Properties.property_availability | คงข้อมูลต้นทาง สถานะงานเริ่มที่ received |
| พื้นที่ดินและพื้นที่ใช้สอย | Properties.land_sq_wa, usable_area_sq_m | ตัวเลข |
| ราคาขาย (ล้านบาท) | Properties.price_sale_thb | คูณ 1,000,000 |
| ประเภทประกาศและค่าเช่ารายเดือนเมื่อเพิ่มในฟอร์ม | Properties.listing_type, price_rent_thb | รองรับ sale/rent/both และบาทต่อเดือน หากขาดให้เจ้าหน้าที่ยืนยัน |
| รายละเอียดทรัพย์และที่จอดรถ | Properties.form_details | เก็บแยกคีย์และแจ้งเตือนเมื่อจำนวนสองช่องต่างกัน |
| ชื่อและช่องทางผู้ติดต่อ | Properties.contact_name, contact_phone, contact_role | เก็บข้อความเพื่อรักษาเลขศูนย์นำหน้า |
| รูปอัปโหลดและลิงก์ Drive สำรอง | RELPOS_Attachments.file_id | แยกรหัสและตรวจแชร์ Restricted เก็บแยกจากข้อมูลเผยแพร่ |
