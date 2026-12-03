-- 0001_initial.sql: โครงสร้างฐานข้อมูลร้าน Xevie (เซวี่)

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  zone TEXT NOT NULL CHECK (zone IN ('preorder', 'giveaway', 'sale')),
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  price INTEGER NOT NULL DEFAULT 0,
  images_json TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  options_json TEXT NOT NULL DEFAULT '[]',
  stock INTEGER,
  preorder_close_at TEXT,
  estimated_ship_at TEXT,
  download_file_key TEXT,
  download_filename TEXT,
  device_tag TEXT CHECK (device_tag IN ('mobile', 'desktop', 'both') OR device_tag IS NULL),
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_zone_active ON products(zone, is_active);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'ที่อยู่หลัก',
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line TEXT NOT NULL,
  province TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON customer_addresses(customer_id);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_last4 TEXT NOT NULL,
  address_line TEXT NOT NULL,
  province TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  note TEXT,
  subtotal INTEGER NOT NULL DEFAULT 0,
  shipping_fee INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  has_preorder INTEGER NOT NULL DEFAULT 0,
  slip_file_key TEXT,
  status TEXT NOT NULL DEFAULT 'received' CHECK (
    status IN ('received', 'slip_verified', 'preparing', 'shipped', 'delivered', 'slip_invalid', 'cancelled')
  ),
  carrier_name TEXT,
  tracking_number TEXT,
  admin_note TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_code_last4 ON orders(order_code, phone_last4);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  product_slug TEXT NOT NULL,
  product_name TEXT NOT NULL,
  zone TEXT NOT NULL,
  selected_options_json TEXT NOT NULL DEFAULT '{}',
  unit_price INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  image_url TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS credits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,
  artist_name TEXT,
  profile_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_type TEXT NOT NULL CHECK (user_type IN ('admin', 'customer')),
  user_id INTEGER NOT NULL,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL
);

-- ============================================================================
-- ข้อมูลเริ่มต้น (หมวดหมู่ + สินค้าตัวอย่างติดป้าย "ตัวอย่าง" + เครดิตรอข้อมูล + ออเดอร์ตัวอย่าง)
-- ============================================================================

INSERT OR IGNORE INTO categories (id, name, slug, sort_order) VALUES
  (1, 'Wallpaper', 'wallpaper', 1),
  (2, 'แผ่นรองเมาส์', 'mousepad', 2),
  (3, 'สแตนดี้', 'standee', 3),
  (4, 'พวงกุญแจ', 'keychain', 4);

-- สินค้าตัวอย่าง 6 ชิ้น ครบทั้ง 3 โซน (ทุกชิ้นติด is_demo = 1 และระบุคำว่า "ตัวอย่าง" ชัดเจน)
INSERT OR IGNORE INTO products (
  id, slug, name, zone, category_id, price, images_json, description,
  options_json, stock, preorder_close_at, estimated_ship_at,
  download_file_key, download_filename, device_tag, is_featured, is_active, is_demo
) VALUES
(
  1,
  'demo-mousepad-veil',
  '[ตัวอย่าง] แผ่นรองเมาส์เจ้าสาวผี ลายผ้าคลุมหน้า',
  'preorder',
  2,
  0,
  '["placeholder:mousepad"]',
  'รายการสินค้าตัวอย่างสำหรับทดสอบระบบพรีออเดอร์ (รอภาพ ราคาจริง วันปิดรับ และกำหนดจัดส่งจากลูกค้า)',
  '[{"name":"ขนาด (ตัวอย่าง)","required":true,"choices":["ขนาดมาตรฐาน (รอระบุขนาดจริง)","ขนาดใหญ่ (รอระบุขนาดจริง)"]}]',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  1,
  1,
  1
),
(
  2,
  'demo-standee-arch-closed',
  '[ตัวอย่าง] สแตนดี้อะคริลิกซุ้มเจ้าสาว (ตัวอย่างปิดรับแล้ว)',
  'preorder',
  3,
  0,
  '["placeholder:standee"]',
  'รายการสินค้าตัวอย่างสำหรับทดสอบสถานะพรีออเดอร์ที่เลยวันปิดรับแล้ว (ปุ่มสั่งซื้อจะถูกปิดอัตโนมัติ)',
  '[{"name":"ลาย (ตัวอย่าง)","required":true,"choices":["ลาย A (ตัวอย่าง)"]}]',
  NULL,
  '2025-01-01T23:59:59+07:00',
  NULL,
  NULL,
  NULL,
  NULL,
  0,
  1,
  1
),
(
  3,
  'demo-keychain-bow',
  '[ตัวอย่าง] พวงกุญแจอะคริลิกโบว์เซวี่',
  'sale',
  4,
  0,
  '["placeholder:keychain"]',
  'รายการสินค้าตัวอย่างสำหรับทดสอบโซนพร้อมส่ง (ราคา 0 บาทชั่วคราว รอราคาและจำนวนสต็อกจริงจากลูกค้า)',
  '[{"name":"ลาย (ตัวอย่าง)","required":true,"choices":["ลายโบว์ชมพู (ตัวอย่าง)","ลายดวงไฟสีฟ้า (ตัวอย่าง)"]}]',
  15,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  1,
  1,
  1
),
(
  4,
  'demo-standee-soldout',
  '[ตัวอย่าง] สแตนดี้เซวี่รุ่นพิเศษ (ตัวอย่างสินค้าหมด)',
  'sale',
  3,
  0,
  '["placeholder:standee-soldout"]',
  'รายการสินค้าตัวอย่างสำหรับทดสอบกรณีสินค้าคงเหลือ 0 ชิ้น จะขึ้นป้าย "สินค้าหมด" และไม่สามารถสั่งซื้อได้',
  '[]',
  0,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  0,
  1,
  1
),
(
  5,
  'demo-wallpaper-mobile',
  '[ตัวอย่าง] Wallpaper เซวี่ สำหรับมือถือ',
  'giveaway',
  1,
  0,
  '["placeholder:wallpaper-mobile"]',
  'การ์ดตัวอย่างโซนแจกฟรีสำหรับมือถือ (รอไฟล์ Wallpaper ตัวจริงจากลูกค้า — สามารถอัปโหลดไฟล์ได้ในหน้าผู้ดูแลร้าน)',
  '[]',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  'mobile',
  1,
  1,
  1
),
(
  6,
  'demo-wallpaper-desktop',
  '[ตัวอย่าง] Wallpaper เซวี่ สำหรับคอมพิวเตอร์',
  'giveaway',
  1,
  0,
  '["placeholder:wallpaper-desktop"]',
  'การ์ดตัวอย่างโซนแจกฟรีสำหรับคอมพิวเตอร์ (รอไฟล์ Wallpaper ตัวจริงจากลูกค้า — สามารถอัปโหลดไฟล์ได้ในหน้าผู้ดูแลร้าน)',
  '[]',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  'desktop',
  1,
  1,
  1
);

-- เครดิตนักวาดเริ่มต้น (ไม่ใส่ชื่อสมมติ แสดงเป็นช่องรอข้อมูลชัดเจน)
INSERT OR IGNORE INTO credits (id, role, artist_name, profile_url, sort_order) VALUES
  (1, 'ออกแบบตัวละคร (Character Design)', NULL, NULL, 1),
  (2, 'ริกและเคลื่อนไหว (Live2D Rigging)', NULL, NULL, 2),
  (3, 'ภาพประกอบสินค้า (Merch Illustration)', NULL, NULL, 3),
  (4, 'ออกแบบ Wallpaper', NULL, NULL, 4),
  (5, 'ออกแบบโลโก้และกราฟิก (Logo & Graphic)', NULL, NULL, 5);

-- ออเดอร์ตัวอย่าง 1 รายการสำหรับทดสอบหน้าติดตามพัสดุ (รหัส XV-DEMO01 เบอร์ท้าย 1234)
INSERT OR IGNORE INTO orders (
  id, order_code, customer_id, customer_name, phone, phone_last4,
  address_line, province, postal_code, note,
  subtotal, shipping_fee, total, has_preorder, slip_file_key,
  status, carrier_name, tracking_number, admin_note, is_demo
) VALUES (
  1,
  'XV-DEMO01',
  NULL,
  '[ลูกค้าตัวอย่าง]',
  '0800001234',
  '1234',
  '[ที่อยู่ตัวอย่างสำหรับทดสอบระบบ]',
  'กรุงเทพมหานคร',
  '10110',
  'ออเดอร์ตัวอย่างสำหรับทดสอบหน้าติดตามพัสดุ',
  0,
  50,
  50,
  0,
  NULL,
  'shipped',
  '[ชื่อขนส่งตัวอย่าง]',
  '[เลขพัสดุตัวอย่าง]',
  'ออเดอร์ตัวอย่าง — สามารถลบหรือเปลี่ยนสถานะทดสอบได้ในหน้าผู้ดูแลร้าน',
  1
);

INSERT OR IGNORE INTO order_items (
  id, order_id, product_id, product_slug, product_name, zone,
  selected_options_json, unit_price, quantity, image_url
) VALUES (
  1,
  1,
  3,
  'demo-keychain-bow',
  '[ตัวอย่าง] พวงกุญแจอะคริลิกโบว์เซวี่',
  'sale',
  '{"ลาย (ตัวอย่าง)":"ลายโบว์ชมพู (ตัวอย่าง)"}',
  0,
  1,
  'placeholder:keychain'
);
