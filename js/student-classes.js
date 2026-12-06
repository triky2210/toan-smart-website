// Trang Bài tập lớp học dành cho Học sinh
(function () {
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (d) => d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : 'Vô thời hạn';

    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
        $('dbNotice').textContent = 'Chưa kết nối Supabase (js/config.js).';
        $('dbNotice').style.display = 'block';
        return;
    }
    const db = supabaseClient;

    let currentUser = null;
    let currentFilter = 'all';
    let itemsCache = [];

    $('btnGoLogin').onclick = () => {
        sessionStorage.setItem('redirectAfterLogin', window.location.href);
    };

    $('btnLogout').onclick = async () => {
        await db.auth.signOut();
        localStorage.removeItem('demo_admin_user');
        localStorage.removeItem('demo_student_user');
        window.location.reload();
    };

    document.querySelectorAll('.filter-pill').forEach(btn => {
        btn.onclick = () => {
            currentFilter = btn.dataset.filter;
            document.querySelectorAll('.filter-pill').forEach(b => b.classList.toggle('active', b === btn));
            renderAssignments();
        };
    });

    async function init() {
        const { data: { session } } = await db.auth.getSession();
        if (!session || !session.user) {
            $('loginGate').style.display = 'block';
            return;
        }
        currentUser = session.user;
        const displayName = currentUser.user_metadata?.full_name || currentUser.email.split('@')[0];
        $('studentBadge').textContent = displayName;
        $('studentBadge').style.display = '';
        $('btnLogout').style.display = '';
        $('mainView').style.display = '';

        // Hỗ trợ tự tham gia lớp qua URL ?join=CODE
        const urlJoin = new URLSearchParams(window.location.search).get('join');
        if (urlJoin) {
            await joinByCode(urlJoin);
            history.replaceState({}, '', 'student-classes.html');
        }

        await loadStudentData();
    }

    async function joinByCode(rawCode) {
        const code = String(rawCode || '').trim().toUpperCase();
        if (!code) return alert('Nhập mã lớp.');
        const { data: cls, error } = await db.from('classes').select('*').eq('join_code', code).eq('is_archived', false).maybeSingle();
        if (error) return alert('Lỗi tìm lớp: ' + error.message);
        if (!cls) return alert('Không tìm thấy lớp với mã: ' + code);

        const { data: existing } = await db.from('class_members')
            .select('id, status')
            .eq('class_id', cls.id)
            .or(`student_id.eq.${currentUser.id},student_email.eq.${currentUser.email}`)
            .maybeSingle();

        if (existing && existing.status === 'active') {
            return alert(`Bạn đã ở trong lớp ${cls.name}.`);
        }
        if (existing) {
            await db.from('class_members').update({ status: 'active', student_id: currentUser.id }).eq('id', existing.id);
        } else {
            const name = currentUser.user_metadata?.full_name || currentUser.email.split('@')[0];
            const username = currentUser.user_metadata?.username || currentUser.email.split('@')[0];
            await db.from('class_members').insert({
                class_id: cls.id,
                student_id: currentUser.id,
                student_name: name,
                username: username,
                student_email: currentUser.email,
                status: 'active'
            });
        }
        $('joinCodeInput').value = '';
        await loadStudentData();
    }

    $('btnJoinClass').onclick = () => joinByCode($('joinCodeInput').value);

    async function loadStudentData() {
        const { data: memberships, error: mErr } = await db.from('class_members')
            .select('class_id')
            .eq('status', 'active')
            .or(`student_id.eq.${currentUser.id},student_email.eq.${currentUser.email}`);

        if (mErr) {
            $('dbNotice').textContent = 'Lỗi tải lớp học: ' + mErr.message;
            $('dbNotice').style.display = 'block';
            return;
        }

        const classIds = [...new Set((memberships || []).map(m => m.class_id).filter(Boolean))];
        if (!classIds.length) {
            $('myClassChips').innerHTML = '<span style="font-size:0.8rem;color:#94A3B8">Bạn chưa tham gia lớp nào. Nhập mã lớp bên cạnh để tham gia.</span>';
            itemsCache = [];
            updateKpis();
            renderAssignments();
            return;
        }

        const [clsRes, asgnRes, subRes] = await Promise.all([
            db.from('classes').select('id, name, grade').in('id', classIds).eq('is_archived', false),
            db.from('class_assignments').select('*').in('class_id', classIds).order('assigned_at', { ascending: false }),
            db.from('assignment_submissions').select('*').in('class_id', classIds).eq('student_id', currentUser.id)
        ]);

        if (subRes.error && /relation .* does not exist|schema cache/i.test(subRes.error.message)) {
            $('dbNotice').innerHTML = 'Chưa tạo bảng <code>assignment_submissions</code> trên Supabase. Hãy chạy file <code>sql/08_assignment_submissions.sql</code> trong Supabase SQL Editor để lưu điểm làm bài.';
            $('dbNotice').style.display = 'block';
        }

        const classesMap = Object.fromEntries((clsRes.data || []).map(c => [c.id, c]));
        $('myClassChips').innerHTML = (clsRes.data || []).map(c =>
            `<span class="pill indigo">${esc(c.name)} (Khối ${esc(c.grade)})</span>`
        ).join('');

        const assignments = asgnRes.data || [];
        const submissions = subRes.data || [];

        // Tra cứu courseId & lessonId cho từng material_id để mở đúng link study.html
        const matIds = [...new Set(assignments.map(a => a.material_id).filter(Boolean))];
        const routeMap = {};
        if (matIds.length) {
            const { data: mats } = await db.from('materials').select('id, lesson_id').in('id', matIds);
            const lessonIds = [...new Set((mats || []).map(m => m.lesson_id).filter(Boolean))];
            let lessonsMap = {};
            let chaptersMap = {};
            if (lessonIds.length) {
                const { data: lessons } = await db.from('lessons').select('id, chapter_id').in('id', lessonIds);
                lessonsMap = Object.fromEntries((lessons || []).map(l => [l.id, l.chapter_id]));
                const chIds = [...new Set((lessons || []).map(l => l.chapter_id).filter(Boolean))];
                if (chIds.length) {
                    const { data: chapters } = await db.from('chapters').select('id, course_id').in('id', chIds);
                    chaptersMap = Object.fromEntries((chapters || []).map(ch => [ch.id, ch.course_id]));
                }
            }
            (mats || []).forEach(m => {
                const chId = lessonsMap[m.lesson_id];
                const courseId = chId ? chaptersMap[chId] : null;
                routeMap[m.id] = { courseId: courseId || 1, lessonId: m.lesson_id };
            });
        }

        const now = Date.now();
        itemsCache = assignments.map(a => {
            const subs = submissions.filter(s => s.assignment_id === a.id);
            const bestScore = subs.length ? Math.max(...subs.map(s => Number(s.score) || 0)) : null;
            const isOverdue = Boolean(a.due_at && new Date(a.due_at).getTime() < now);
            const hasSubmitted = subs.length > 0;
            const status = hasSubmitted ? 'done' : (isOverdue ? 'overdue' : 'todo');
            const route = routeMap[a.material_id] || { courseId: 1, lessonId: '' };
            return { a, cls: classesMap[a.class_id], subs, bestScore, isOverdue, hasSubmitted, status, route };
        });

        updateKpis();
        renderAssignments();
    }

    function updateKpis() {
        const total = itemsCache.length;
        const done = itemsCache.filter(x => x.hasSubmitted).length;
        const todo = total - done;
        const scored = itemsCache.filter(x => x.bestScore !== null);
        const avg = scored.length ? (scored.reduce((s, x) => s + x.bestScore, 0) / scored.length).toFixed(1) : '—';
        $('kpiTotal').textContent = total;
        $('kpiTodo').textContent = todo;
        $('kpiDone').textContent = done;
        $('kpiAvg').textContent = avg;
    }

    function renderAssignments() {
        const list = itemsCache.filter(x => currentFilter === 'all' || x.status === currentFilter);
        if (!list.length) {
            $('assignmentList').innerHTML = '<div class="empty">Không có bài tập nào trong mục này.</div>';
            return;
        }
        $('assignmentList').innerHTML = list.map(x => {
            const { a, cls, subs, bestScore, isOverdue, hasSubmitted, route } = x;
            const maxAtt = Number(a.max_attempts) || 0;
            const reachedLimit = maxAtt > 0 && subs.length >= maxAtt;
            const badge = hasSubmitted
                ? (isOverdue && subs.every(s => new Date(s.submitted_at) > new Date(a.due_at))
                    ? '<span class="pill amber">Nộp muộn</span>'
                    : '<span class="pill green">Đã nộp</span>')
                : (isOverdue
                    ? '<span class="pill red">Quá hạn</span>'
                    : '<span class="pill amber">Chưa làm</span>');
            const studyUrl = `study.html?id=${route.courseId}&lesson_id=${route.lessonId}&material_id=${a.material_id}&assignment_id=${a.id}`;
            const btnLabel = reachedLimit ? 'Hết lượt' : (hasSubmitted ? 'Làm lại' : 'Làm bài');

            return `<div class="asgn-card">
                <div>
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                        <span class="pill slate">${esc(cls?.name || 'Lớp')}</span>
                        ${badge}
                    </div>
                    <div class="asgn-title">${esc(a.title)}</div>
                    <div class="asgn-meta">
                        <span><i class="fa-regular fa-clock"></i> Hạn: ${fmt(a.due_at)}</span>
                        <span><i class="fa-solid fa-rotate"></i> Đã làm: ${subs.length}${maxAtt > 0 ? '/' + maxAtt : ''} lần</span>
                    </div>
                </div>
                <div class="asgn-right">
                    <div class="score-box">
                        <div class="score-val">${bestScore !== null ? bestScore : '—'}</div>
                        <div class="score-lbl">Điểm cao nhất</div>
                    </div>
                    <a class="btn primary ${reachedLimit ? 'disabled' : ''}" href="${reachedLimit ? 'javascript:void(0)' : studyUrl}">
                        <i class="fa-solid fa-play"></i> ${btnLabel}
                    </a>
                </div>
            </div>`;
        }).join('');
    }

    init();
})();
