-- 0002_credits_image_url.sql: เพิ่มคอลัมน์ image_url ให้ตาราง credits ให้ตรงกับ API
ALTER TABLE credits ADD COLUMN image_url TEXT;
