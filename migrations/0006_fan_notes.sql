-- 0006_fan_notes.sql: บอร์ดโน้ตฝากข้อความจากแฟนคลับถึงเซวี่ (Fan Sticky Notes Wall)

CREATE TABLE IF NOT EXISTS fan_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_name TEXT NOT NULL,
  message TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'pink' CHECK (color IN ('pink', 'cream', 'blue', 'lavender', 'gold')),
  sticker TEXT NOT NULL DEFAULT 'rose' CHECK (sticker IN ('rose', 'butterfly', 'heart', 'skull', 'sparkle', 'ghost', 'ring', 'flame')),
  rotation REAL NOT NULL DEFAULT 0,
  likes_count INTEGER NOT NULL DEFAULT 0,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_hidden INTEGER NOT NULL DEFAULT 0,
  xevie_reply TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_fan_notes_visible
  ON fan_notes(is_hidden, is_pinned DESC, id DESC);
