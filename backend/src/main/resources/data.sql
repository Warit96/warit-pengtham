-- SQL Initialization Data for Second-Hand Goods Purchasing System (ระบบรับซื้อของเก่า)

-- Seed Categories if empty
INSERT IGNORE INTO category (category_id, category_name, description) VALUES 
(1, 'เฟอร์นิเจอร์', 'รับซื้อเฟอร์นิเจอร์ห้องนอน ห้องรับแขก โต๊ะ เก้าอี้ ตู้เสื้อผ้า และของตกแต่งบ้านทุกรูปแบบ'),
(2, 'เครื่องใช้ไฟฟ้า', 'รับซื้อเครื่องใช้ไฟฟ้าในบ้าน เครื่องใช้ไฟฟ้าขนาดเล็กและใหญ่ เช่น ตู้เย็น ทีวี เครื่องซักผ้า แอร์'),
(3, 'เบ็ดเตล็ด', 'รับซื้อสินค้าทั่วไป อุปกรณ์ออกกำลังกาย นาฬิกา สินค้าไอที เครื่องมือ และของสะสมมือสอง');

-- Seed Master Products under Categories (with initial reference price)
INSERT IGNORE INTO product (product_id, product_name, category_id, price) VALUES 
(101, 'เก้าอี้สำนักงานเพื่อสุขภาพ', 1, 1300.0),
(102, 'โต๊ะกินข้าวไม้แอชพรีเมียม', 1, 3500.0),
(103, 'เตียงนอนคิงไซส์สไตล์มินิมอล', 1, 5000.0),
(104, 'โซฟาผ้ากำมะหยี่ 3 ที่นั่ง', 1, 2500.0),
(105, 'ตู้เสื้อผ้าไม้แอชสไลด์ 180 ซม.', 1, 4000.0),
(201, 'ทีวี Smart TV 55 นิ้ว 4K', 2, 4500.0),
(202, 'ตู้เย็น Inverter 2 ประตู 14 คิว', 2, 3500.0),
(203, 'เครื่องฟอกอากาศ PureAir 200', 2, 1200.0),
(204, 'คอมเพรสเซอร์แอร์ 12,000 BTU', 2, 3000.0),
(301, 'ชุดดัมเบล 20 กก. พร้อมเคส', 3, 800.0),
(302, 'หม้อสแตนเลส (ชุด 3 ใบ)', 3, 350.0),
(303, 'ถุงมือผ้ากันความร้อน', 3, 80.0),
(304, 'ถังน้ำพลาสติก 20 ลิตร', 3, 120.0);

-- Seed Default Admin Account (password: adminsecure99)
-- Admin role: Admin
INSERT IGNORE INTO admin (admin_id, email, password, role) VALUES 
(1, 'admin@system.com', 'adminsecure99', 'Admin');

-- Seed Default Member Account (password: 12345)
INSERT IGNORE INTO members (member_id, first_name, last_name, email, phone_number, password) VALUES
(1, 'สมชาย', 'ใจดี', 'somchai.m@email.com', '0812345678', '12345');
