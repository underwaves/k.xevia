-- 0007_daily_gacha_and_events.sql: เพิ่มสิทธิ์สุ่มกาชาฟรีรายวัน (1 ครั้ง/วัน) และโซนอีเว้นท์/คลิป/กิจกรรมแจกของ

ALTER TABLE gacha_wallets ADD COLUMN last_daily_free_date TEXT;

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'giveaway' CHECK (category IN ('giveaway', 'clip', 'event', 'announcement')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'upcoming', 'ended')),
  description TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  video_embed_url TEXT,
  external_url TEXT,
  external_label TEXT,
  event_date_label TEXT,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_active_sort
  ON events(is_active, is_pinned DESC, sort_order ASC, id DESC);
