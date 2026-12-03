-- 0004_allow_download.sql: เพิ่มสวิตช์เปิด-ปิดอนุญาตให้บุคคลภายนอกดาวน์โหลดภาพรายชิ้น (ค่าเริ่มต้นปิดไว้ = 0)

ALTER TABLE products ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 0;
ALTER TABLE art_gallery_items ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 0;
