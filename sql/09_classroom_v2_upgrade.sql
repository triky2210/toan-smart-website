-- Nâng cấp giao bài v2: chế độ Luyện tập / Kiểm tra, đồng hồ đếm ngược, hẹn giờ mở đề,
-- khóa nộp muộn, chính sách hiện đáp án cho học sinh, và bộ câu hỏi tự chọn từ NHCH.
-- Chạy trong Supabase SQL Editor (an toàn với dữ liệu cũ).

ALTER TABLE class_assignments
    ADD COLUMN IF NOT EXISTS mode TEXT DEFAULT 'practice',
    ADD COLUMN IF NOT EXISTS available_from TIMESTAMPTZ DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS time_limit_minutes INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS allow_late BOOLEAN DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS show_answers_mode TEXT DEFAULT 'immediate',
    ADD COLUMN IF NOT EXISTS custom_questions JSONB DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS batch_group_id TEXT DEFAULT NULL;
