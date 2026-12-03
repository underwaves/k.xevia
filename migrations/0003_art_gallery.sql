-- 0003_art_gallery.sql: ตารางคลังผลงานอาร์ตของเซวี่ (Official Art Archive) สำหรับแก้ไขหลังบ้าน

CREATE TABLE IF NOT EXISTS art_gallery_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'promo' CHECK (category IN ('promo', 'character', 'chibi', 'community')),
  image_url TEXT NOT NULL,
  fit TEXT NOT NULL DEFAULT 'cover' CHECK (fit IN ('cover', 'contain')),
  download_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_art_gallery_sort
  ON art_gallery_items(is_active, category, sort_order, id);
