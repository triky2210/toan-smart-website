-- Bổ sung cấu hình làm bài toàn màn hình & nhật ký chống rời màn hình
-- Chạy trong Supabase SQL Editor (an toàn với dữ liệu cũ).

ALTER TABLE class_assignments
    ADD COLUMN IF NOT EXISTS require_fullscreen BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS max_violations INT DEFAULT 0;

ALTER TABLE assignment_submissions
    ADD COLUMN IF NOT EXISTS violation_count INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS violation_log JSONB DEFAULT '[]'::jsonb;
