# ระบบรับซื้อของเก่า (Second-Hand Goods Purchasing System) v3.6

โปรเจกต์เว็บแอปพลิเคชันระบบรับซื้อและบริหารจัดการสินค้ามือสองแบบครบวงจร แยกส่วนพัฒนาอย่างชัดเจนระหว่าง **Frontend (Next.js)** และ **Backend (Spring Boot)** ตามเอกสาร SRS v3.6 มหาวิทยาลัยแม่โจ้

---

## 📁 สรุปการแยกโฟลเดอร์ทำงาน (Independent Architecture)

| ส่วนของระบบ | โฟลเดอร์ | เทคโนโลยีหลัก | พอร์ตทำงาน |
| :--- | :--- | :--- | :--- |
| **Backend API** | `\backend` | Java 21, Spring Boot 3.2.3, MySQL, Spring Security | `http://localhost:8080` |
| **Frontend UI** | `\frontend` | Next.js 14, React 18, TypeScript, Tailwind CSS | `http://localhost:3000` |

---

## 📂 โครงสร้างโฟลเดอร์แยกตามหน้าที่ (Folder Structure)

```text
Second-HandPurchase/
│
├── 🟢 backend/                      [ส่วนงานเซิร์ฟเวอร์ Java & ฐานข้อมูล MySQL เท่านั้น]
│   ├── src/main/java/com/secondhand/purchase/
│   │   ├── config/                  # ตั้งค่า Security & CORS Config
│   │   ├── controller/              # REST Controller APIs (Auth, Category, Product, SaleRequest, etc.)
│   │   ├── dto/                     # Request / Response Data Transfer Objects
│   │   ├── entity/                  # JPA Entities Mapping MySQL (Member, Admin, Product, etc.)
│   │   ├── repository/              # Spring Data JPA Repositories
│   │   ├── security/                # JWT Token Generation & Verification Filter
│   │   └── service/                 # Business Logic Services
│   └── src/main/resources/
│       ├── application.properties   # ตั้งค่า MySQL Port 3307 & JPA Config
│       ├── schema.sql               # สร้างตารางข้อมูล MySQL DDL
│       └── data.sql                 # ข้อมูลเริ่มต้น (Admin & สมาชิก)
│
└── 🔵 frontend/                     [ส่วนงานหน้าเว็บ Next.js & UI เท่านั้น]
    └── src/
        ├── app/                     # Next.js App Router Pages
        │   ├── page.tsx             # หน้าแรก Landing Page
        │   ├── login/               # หน้าเข้าสู่ระบบ (Member / Admin)
        │   ├── register/            # หน้าสมัครสมาชิก
        │   ├── categories/          # หน้าหมวดหมู่รับซื้อ
        │   ├── sell/                # หน้าเสนอลงขายสินค้ามือสอง
        │   ├── member/              # หน้ารายการลงขาย & นัดหมายของสมาชิก
        │   └── admin/               # หน้าจัดการและประเมินราคาสำหรับแอดมิน
        ├── components/              # Navbar & Footer
        ├── context/                 # Auth Context (จัดการล็อกอิน/โทเคน)
        └── services/                # Axios Client สำหรับเชื่อมต่อ Spring Boot API
```

---

## 🚀 วิธีการรันโปรเจกต์แยกตามส่วน (How to Run Separately)

### 1. ฐานข้อมูล (MySQL Database)
- สร้าง Database ชื่อ `secondhand_db` ใน MySQL Server (พอร์ต `3307`, รหัสผ่าน `1234`)

### 2. วิธีรัน Backend (Spring Boot API)
เปิด Terminal หรือ Command Prompt แล้วพิมพ์:
```powershell
cd backend
.\mvnw clean spring-boot:run
```

> ⚠️ **หมายเหตุสำคัญ (Java 21)**:
> - ต้องใช้ `clean` เสมอ เพื่อหลีกเลี่ยง `ClassFormatError` จาก bytecode เก่า
> - หากขึ้น **"Port 8080 already in use"** ให้รันคำสั่งนี้ก่อน แล้วค่อยรัน backend ใหม่:
> ```powershell
> Stop-Process -Name "java" -Force -ErrorAction SilentlyContinue
> ```

---

### 3. วิธีรัน Frontend (Next.js App)
เปิด Terminal หรือ Command Prompt อีกหน้าต่าง แล้วพิมพ์:
```bash
cd frontend
npm run dev
```

---

## 🔑 บัญชีผู้ใช้สำหรับทดสอบ (Demo Accounts)

- **สมาชิกทั่วไป (Member)**:
  - Email: `somchai.m@email.com`
  - Password: `12345`
- **ผู้ดูแลระบบ (Admin)**:
  - Email: `admin@system.com`
  - Password: `adminsecure99`
