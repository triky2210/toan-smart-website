-- Bảng lưu bài nộp & điểm của học sinh cho các bài tập được giao trong lớp
-- Chạy trong Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS assignment_submissions (
    id BIGSERIAL PRIMARY KEY,
    assignment_id BIGINT REFERENCES class_assignments(id) ON DELETE CASCADE,
    class_id BIGINT REFERENCES classes(id) ON DELETE CASCADE,
    material_id BIGINT,
    student_id UUID,
    student_name TEXT NOT NULL,
    username TEXT,
    status TEXT DEFAULT 'submitted',
    score NUMERIC(4,1) DEFAULT 0,
    correct_count INT DEFAULT 0,
    total_questions INT DEFAULT 0,
    total_attempts INT DEFAULT 0,
    duration_seconds INT DEFAULT 0,
    attempt_number INT DEFAULT 1,
    answers_json JSONB DEFAULT '[]'::jsonb,
    submitted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON assignment_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_class ON assignment_submissions(class_id);

ALTER TABLE assignment_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "assignment_submissions_all" ON assignment_submissions;
CREATE POLICY "assignment_submissions_all"
    ON assignment_submissions FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);
