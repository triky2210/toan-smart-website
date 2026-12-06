-- ==============================================================================
-- SQL MIGRATION: BỔ SUNG CỘT PHƯƠNG PHÁP GIẢI / GỢI Ý SƯ PHẠM (TOÁN SMART)
-- ==============================================================================
-- Hướng dẫn: Mở Supabase Dashboard -> chọn mục "SQL Editor" ở cột trái
--            -> nhấn "New Query" -> dán toàn bộ mã này vào và nhấn "Run".
-- ==============================================================================

ALTER TABLE questions
    ADD COLUMN IF NOT EXISTS pedagogical_hints JSONB DEFAULT '[]'::jsonb;
