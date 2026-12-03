-- 0005_gacha_system.sql: ระบบสุ่มกาชาวิญญาณเจ้าสาว (ตั๋วสุ่ม, ของรางวัล, การันตี Pity, ประวัติการสุ่ม และการรับของรางวัล)

CREATE TABLE IF NOT EXISTS gacha_prizes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tier TEXT NOT NULL CHECK (tier IN ('ssr', 'r', 'n')),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  reward_type TEXT NOT NULL DEFAULT 'physical' CHECK (reward_type IN ('physical', 'digital')),
  digital_file_key TEXT,
  digital_filename TEXT,
  weight INTEGER NOT NULL DEFAULT 100,
  stock INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gacha_prizes_tier_active
  ON gacha_prizes(tier, is_active, sort_order, id);

CREATE TABLE IF NOT EXISTS gacha_wallets (
  customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
  tickets INTEGER NOT NULL DEFAULT 0,
  pity_count INTEGER NOT NULL DEFAULT 0,
  total_pulls INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gacha_ticket_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topup_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  pack_label TEXT NOT NULL,
  tickets_count INTEGER NOT NULL,
  amount INTEGER NOT NULL DEFAULT 0,
  slip_file_key TEXT NOT NULL,
  customer_note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gacha_ticket_orders_customer
  ON gacha_ticket_orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gacha_ticket_orders_status
  ON gacha_ticket_orders(status, created_at DESC);

CREATE TABLE IF NOT EXISTS gacha_draws (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  prize_id INTEGER REFERENCES gacha_prizes(id) ON DELETE SET NULL,
  tier TEXT NOT NULL CHECK (tier IN ('ssr', 'r', 'n')),
  prize_name TEXT NOT NULL,
  prize_image_url TEXT NOT NULL DEFAULT '',
  reward_type TEXT NOT NULL DEFAULT 'physical' CHECK (reward_type IN ('physical', 'digital')),
  digital_file_key TEXT,
  digital_filename TEXT,
  claim_status TEXT NOT NULL DEFAULT 'unclaimed' CHECK (claim_status IN ('unclaimed', 'claimed', 'digital_ready')),
  claimed_order_code TEXT,
  pull_batch_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gacha_draws_customer
  ON gacha_draws(customer_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_gacha_draws_claim
  ON gacha_draws(customer_id, claim_status);

-- ข้อมูลของรางวัลเริ่มต้นอ้างอิงตามต้นแบบ Gacha.dc.html (สามารถเพิ่ม/ลบ/แก้ไขได้ในหน้า /admin)
INSERT OR IGNORE INTO gacha_prizes (
  id, tier, name, description, image_url, reward_type, weight, stock, sort_order, is_active, is_demo
) VALUES
  (1, 'ssr', 'สแตนดี้เซวี่ [รุ่นลิมิเต็ด]', 'สแตนดี้อะคริลิกเจ้าสาวผีรุ่นลิมิเต็ดเฉพาะตู้สุ่มวิญญาณ', '/art/chibi-standee.webp', 'physical', 60, 10, 1, 1, 1),
  (2, 'ssr', 'ภาพวาดเซ็นมือ [ชิ้นเดียว]', 'ภาพอาร์ตพร้อมลายเซ็นมือจากเซวี่ มีเพียงชิ้นเดียวในห้องหอ', '/art/promo-gothic-chains.webp', 'physical', 40, 1, 2, 1, 1),
  (3, 'r', 'พวงกุญแจกุหลาบ [ลายลับ]', 'พวงกุญแจอะคริลิกลายลับเฉพาะผู้ที่หัวใจเต้นตรงจังหวะ', '/art/chibi-keychain-1.webp', 'physical', 35, NULL, 3, 1, 1),
  (4, 'r', 'มูสแพด [ลายพิเศษ]', 'แผ่นรองเมาส์ลายพิเศษจากห้องหอเจ้าสาวผี', '/art/demo-mousepad.webp', 'physical', 30, NULL, 4, 1, 1),
  (5, 'r', 'ชุดสติกเกอร์ [ชุด B]', 'เซ็ตสติกเกอร์ไดคัทเซวี่ ชุด B สำหรับติดของสะสม', '/art/chibi-hearts.webp', 'physical', 35, NULL, 5, 1, 1),
  (6, 'n', 'วอลเปเปอร์ลับ [ชุด A]', 'ไฟล์วอลเปเปอร์ดิจิทัลความละเอียดสูง ดาวน์โหลดได้ทันทีหลังสุ่มได้', '/art/demo-wallpaper-desktop.webp', 'digital', 34, NULL, 6, 1, 1),
  (7, 'n', 'โปสการ์ดดิจิทัล [ใบที่ 1]', 'โปสการ์ดดิจิทัลที่ระลึกจากห้องหอ ดาวน์โหลดเก็บสะสมได้ทันที', '/art/gallery-cake-card.webp', 'digital', 33, NULL, 7, 1, 1),
  (8, 'n', 'ไอคอนโปรไฟล์ [ลายผี]', 'ไฟล์ภาพโปรไฟล์กรอบวิญญาณเจ้าสาวสำหรับใช้บนโซเชียล', '/art/chibi-bride-profile.webp', 'digital', 33, NULL, 8, 1, 1);
