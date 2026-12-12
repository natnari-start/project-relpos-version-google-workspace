# ผลตรวจรับ RELPOS

สาขา `dev/relpos-gs-workflow` เริ่มจาก `origin/main` ที่ commit `1789c4e8ca70e54c97a90042e0c087b25c56ecc0` ตรวจรายการก่อนเริ่มพบ `README.md` เท่านั้น สาขา `dev/relpos-gs-v1` มีอยู่เดิม

| เกณฑ์ | ผลที่สังเกตได้ | สถานะทดสอบบน Google |
| --- | --- | --- |
| Git และการเชื่อมฟอร์ม | เปิดปุ่มดูในชีตจากฟอร์ม พบชีตที่ระบุและแท็บ การตอบแบบฟอร์ม 1 ที่ gid 1975627974 ฟอร์มแสดงคำตอบ 0 และยังไม่เผยแพร่ | ตรวจการเชื่อมจริงแล้ว |
| Form Mapping | หัวจริง 49 ช่อง + ประทับเวลา ตรงกับตารางตั้งต้น มี ID 48 แถว AX ลิงก์ Drive สำรองยังว่าง การเปลี่ยนป้ายผ่านข้อมูลจำลองคงการจับคู่ด้วย ID | สั่ง auditRelposMapping แล้ว Google แสดงหน้าขอสิทธิ์ การอ่าน ID ด้วย FormApp และเปลี่ยนป้ายในสำเนายังไม่ได้ทดสอบจริง |
| รับทรัพย์และส่งซ้ำ | ชุดทดสอบจำลองตรวจว่า Response ID สร้าง Property ID หนึ่งรายการและงานโทรหนึ่งรายการ การเล่นซ้ำรักษาเบอร์ที่แก้ภายหลัง | ยังไม่ได้ทดสอบจริง |
| ราคา เลขศูนย์ สิทธิ์ | จำลอง 3.25 ล้านเป็น 3,250,000 เบอร์คงศูนย์ Viewer ไม่รับเบอร์หรือ URL และคนต่างทีมถูกปฏิเสธ ตรวจ Drive ของชีตจริงพบ anyone/writer | การเก็บรูปแบบเซลล์และการปฏิเสธ Drive ด้วยอีกบัญชี ยังไม่ได้ทดสอบจริง |
| รับ → ยืนยัน → อนุมัติ → โพสต์สองช่องทาง → Lead → นัดชม → ปิด | ทดสอบผ่านบริการจัดการงานโดยจำลองชีต ผลรวมหนึ่งประกาศ สองโพสต์ ไม่มีโพสต์ซ้ำจาก URL เดิม | Web App และ E2E กับฟอร์มสำเนา ยังไม่ได้ทดสอบจริง |
| กรณีปฏิเสธและประวัติ | จำลองเช่าขาดค่าเช่า ส่งร่างกลับแก้ Agent อนุมัติไม่ได้ รายการข้ามทีมอ่านไม่ได้ และคืนค่าข้อตกลงต่างช่วงตามวัน | ยังไม่ได้ทดสอบจริง |
| สภาพใช้งาน | โปรเจกต์ Apps Script แยกบันทึกสคริปต์และ Index.html แล้ว ตั้งเวลา Bangkok และ Script Properties โดยปิด INTAKE_ENABLED ฟอร์มจริงยังไม่เผยแพร่และทริกเกอร์ใหม่ยังไม่ได้ติดตั้ง การแชร์ชีตจริงยังต้องจำกัด | การเผยแพร่ ทริกเกอร์ และการส่งฟอร์ม ยังไม่ได้ทดสอบจริง |

รันที่โฟลเดอร์โครงการด้วย `node tests/workflow.cjs` ผลล่าสุด `PASS: intake replay, ID-only mapping, money and phone, rent guard, workflow, role/team and sharing guards, historical conditions` ชุดทดสอบจำลองชั้นจัดเก็บและ Drive

ไฟล์ใหม่ทั้งหมดอยู่ใต้ `relpos-google-workspace/`

- `.claspignore`
- `appsscript.json`
- `Store.gs`
- `Intake.gs`
- `Workflow.gs`
- `Employers.gs`
- `Index.html`
- `script-properties.example.json`
- `docs/data-dictionary.md`
- `docs/installation.md`
- `docs/test-report.md`
- `tests/workflow.cjs`

GitHub Compare ยืนยันไฟล์สถานะ added ทั้ง 12 ไฟล์และไม่มี README.md ใน diff สำหรับการตรวจซ้ำ ใช้ `git diff --name-status origin/main...HEAD` หลัง commit ต้องได้สถานะ A ทั้ง 12 ไฟล์ และ `git diff origin/main...HEAD -- README.md` ไม่มีผลต่าง
