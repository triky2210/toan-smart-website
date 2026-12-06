-- Lớp học đơn giản: lớp, học sinh trong lớp, bài giao
-- Chạy trong Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS classes (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    grade TEXT DEFAULT '12',
    join_code TEXT UNIQUE,
    teacher_id UUID,
    is_archived BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_members (
    id BIGSERIAL PRIMARY KEY,
    class_id BIGINT REFERENCES classes(id) ON DELETE CASCADE,
    student_id UUID,
    student_name TEXT NOT NULL,
    username TEXT,
    student_email TEXT,
    initial_password TEXT,
    status TEXT DEFAULT 'active',
    joined_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_assignments (
    id BIGSERIAL PRIMARY KEY,
    class_id BIGINT REFERENCES classes(id) ON DELETE CASCADE,
    material_id BIGINT,
    title TEXT NOT NULL,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    due_at TIMESTAMPTZ,
    max_attempts INT DEFAULT 0,
    created_by UUID
);

CREATE INDEX IF NOT EXISTS idx_class_members_class ON class_members(class_id);
CREATE INDEX IF NOT EXISTS idx_class_assignments_class ON class_assignments(class_id);

ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_assignments ENABLE ROW LEVEL SECURITY;

-- Giống mô hình hiện tại của dự án (trang admin không bắt buộc đăng nhập Supabase).
-- Khi siết quyền admin thật, hãy đổi sang điều kiện auth.uid() = teacher_id.
DROP POLICY IF EXISTS "classes_all" ON classes;
DROP POLICY IF EXISTS "class_members_all" ON class_members;
DROP POLICY IF EXISTS "class_assignments_all" ON class_assignments;
CREATE POLICY "classes_all" ON classes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "class_members_all" ON class_members FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "class_assignments_all" ON class_assignments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
