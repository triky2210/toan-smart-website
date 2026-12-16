// Quản lý lớp học: tạo lớp, tạo tài khoản học sinh, giao bài
(function () {
    const STUDENT_DOMAIN = 'hs.toansmart.vn';
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let current = null;      // lớp đang xem
    let editingId = null;
    let tree = { courses: [], chapters: [], lessons: [], materials: [] };

    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
        document.body.insertAdjacentHTML('afterbegin', '<div class="warn" style="margin:12px">Chưa kết nối Supabase (js/config.js). Chức năng lớp học cần cơ sở dữ liệu online.</div>');
        return;
    }
    const db = supabaseClient;

    function dbError(err) {
        const m = err && err.message || String(err);
        if (/relation .* does not exist|schema cache/i.test(m)) {
            alert('Chưa có bảng lớp học. Hãy chạy file sql/07_classroom_schema.sql trong Supabase SQL Editor.\n\n' + m);
        } else alert('Lỗi: ' + m);
    }

    const open = (id) => $(id).classList.add('open');
    const close = (id) => $(id).classList.remove('open');
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.modal-bg').classList.remove('open'));

    // ---------- Tiện ích ----------
    function stripVi(s) {
        return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9\s_-]/g, '').trim();
    }
    function makeDefaultPrefix(className) {
        const clean = stripVi(String(className || '').replace(/^lớp\s+/i, '').replace(/^lop\s+/i, '')).replace(/[^a-z0-9]/g, '');
        return clean ? clean + '_' : '';
    }
    function sanitizePrefix(raw) {
        return stripVi(String(raw || '')).replace(/\s+/g, '').replace(/[^a-z0-9_-]/g, '');
    }
    function makePrefixedUsername(prefix, fullName, usedSet) {
        const baseName = stripVi(fullName).replace(/\s+/g, '') || 'hs';
        const base = prefix + baseName;
        let candidate = base;
        let n = 2;
        while (usedSet.has(candidate)) {
            candidate = base + n;
            n++;
        }
        usedSet.add(candidate);
        return candidate;
    }
    function makePassword() {
        const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
        let p = '';
        for (let i = 0; i < 8; i++) p += chars[Math.floor(Math.random() * chars.length)];
        return p;
    }
    function makeJoinCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let p = '';
        for (let i = 0; i < 6; i++) p += chars[Math.floor(Math.random() * chars.length)];
        return p;
    }
    const fmt = (d) => d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—';

    // ---------- Danh sách lớp ----------
    async function loadClasses() {
        const { data, error } = await db.from('classes').select('*, class_members(count)').eq('is_archived', false).order('created_at', { ascending: false });
        if (error) { dbError(error); return; }
        const grid = $('classGrid');
        if (!data.length) { grid.innerHTML = '<div class="empty" style="grid-column:1/-1">Chưa có lớp nào. Bấm "Thêm lớp học" để bắt đầu.</div>'; return; }
        grid.innerHTML = data.map(c => `
            <div class="card class-card">
                <h3>${esc(c.name)}</h3>
                <div class="muted">Khối ${esc(c.grade)} · ${c.class_members?.[0]?.count || 0} học sinh</div>
                <div class="muted" style="margin-top:4px">Mã lớp: <span class="code">${esc(c.join_code)}</span></div>
                <div class="row">
                    <button class="btn primary sm" data-open="${c.id}"><i class="fa-solid fa-door-open"></i> Vào lớp</button>
                    <button class="btn sm" data-edit="${c.id}" data-name="${esc(c.name)}" data-grade="${esc(c.grade)}"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn danger sm" data-del="${c.id}"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>`).join('');
        grid.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openClass(data.find(c => c.id == b.dataset.open)));
        grid.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => showClassModal(b.dataset.edit, b.dataset.name, b.dataset.grade));
        grid.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
            if (!confirm('Xóa lớp này? (học sinh và bài giao trong lớp cũng bị xóa; tài khoản đăng nhập vẫn còn)')) return;
            const { error } = await db.from('classes').delete().eq('id', b.dataset.del);
            if (error) dbError(error); else loadClasses();
        });
    }

    function showClassModal(id, name, grade) {
        editingId = id || null;
        $('mClassTitle').textContent = id ? 'Sửa lớp học' : 'Thêm lớp học';
        $('cName').value = name || '';
        $('cGrade').value = grade || '12';
        open('mClass');
        $('cName').focus();
    }
    $('btnNewClass').onclick = () => showClassModal();
    $('btnSaveClass').onclick = async () => {
        const name = $('cName').value.trim();
        if (!name) return alert('Nhập tên lớp.');
        let res;
        if (editingId) res = await db.from('classes').update({ name, grade: $('cGrade').value }).eq('id', editingId);
        else res = await db.from('classes').insert({ name, grade: $('cGrade').value, join_code: makeJoinCode() });
        if (res.error) return dbError(res.error);
        close('mClass');
        loadClasses();
    };

    // ---------- Chi tiết lớp ----------
    let assignments = [];
    let classSubmissions = [];
    let activeSubAssignment = null;

    function openClass(c) {
        current = c;
        $('listView').style.display = 'none';
        $('detailView').style.display = 'block';
        $('btnBackList').style.display = '';
        $('btnNewClass').style.display = 'none';
        $('pageTitle').textContent = c.name;
        $('dName').textContent = c.name;
        $('dMeta').textContent = 'Khối ' + c.grade;
        $('dCode').textContent = c.join_code;
        $('subDbWarn').style.display = 'none';
        switchTab('students');
        loadClassData();
    }
    async function loadClassData() {
        await Promise.all([loadStudents(), loadSubmissionsForClass()]);
        await loadAssignments();
        renderStudentsTable();
        renderGradebook();
    }
    $('btnBackList').onclick = () => {
        current = null;
        $('listView').style.display = '';
        $('detailView').style.display = 'none';
        $('btnBackList').style.display = 'none';
        $('btnNewClass').style.display = '';
        $('pageTitle').textContent = 'Lớp học của tôi';
        loadClasses();
    };
    function switchTab(t) {
        document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
        $('tabStudents').style.display = t === 'students' ? '' : 'none';
        $('tabAssignments').style.display = t === 'assignments' ? '' : 'none';
        $('tabGradebook').style.display = t === 'gradebook' ? '' : 'none';
        if (t === 'gradebook') renderGradebook();
    }
    document.querySelectorAll('.tab').forEach(b => b.onclick = () => switchTab(b.dataset.tab));

    // ---------- Học sinh ----------
    let students = [];
    function renderStudentsTable() {
        $('dMeta').textContent = 'Khối ' + current.grade + ' · ' + students.length + ' học sinh';
        $('studentRows').innerHTML = students.length ? students.map((s, i) => {
            let achCell = '<span class="muted">—</span>';
            if (typeof StudentAchievements !== 'undefined') {
                const stSubs = classSubmissions.filter(sub => matchStudentSub(s, sub));
                const res = StudentAchievements.evaluate({ assignments, submissions: stSubs });
                const badgeNames = res.earnedBadges.map(b => `${b.name} (${b.highestTier.label})`).join(', ');
                const tip = `Lv.${res.level.level} · ${res.level.title} | ${res.xp} XP` + (badgeNames ? ` | Huy hiệu: ${badgeNames}` : ' | Chưa có huy hiệu');
                achCell = `<span class="badge-ok" style="background:${esc(res.level.bg)};color:${esc(res.level.color)};white-space:nowrap;" title="${esc(tip)}">Lv.${res.level.level} · ${res.xp} XP · 🏅 ${res.earnedTierCount}</span>`;
            }
            return `<tr><td>${i + 1}</td><td>${esc(s.student_name)}</td><td><span class="code">${esc(s.username)}</span></td>
            <td><span class="code">${esc(s.initial_password || '(đã đổi)')}</span></td>
            <td>${achCell}</td>
            <td><button class="btn danger sm" data-rm="${s.id}" title="Xóa khỏi lớp"><i class="fa-solid fa-user-minus"></i></button></td></tr>`;
        }).join('')
            : '<tr><td colspan="6" class="empty">Chưa có học sinh.</td></tr>';
        document.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
            if (!confirm('Xóa học sinh khỏi lớp?')) return;
            const { error } = await db.from('class_members').update({ status: 'removed' }).eq('id', b.dataset.rm);
            if (error) dbError(error); else loadStudents();
        });
    }

    async function loadStudents() {
        const { data, error } = await db.from('class_members').select('*').eq('class_id', current.id).eq('status', 'active').order('id');
        if (error) return dbError(error);
        students = data || [];
        renderStudentsTable();
    }

    let draftRows = [];
    function getPwdMode() {
        const el = document.querySelector('input[name="sPwdMode"]:checked');
        return el ? el.value : 'default';
    }
    function syncPwdModeUI() {
        const mode = getPwdMode();
        $('sDefaultPwdWrap').style.display = mode === 'default' ? '' : 'none';
        $('sLinePwdWrap').style.display = mode === 'perline' ? '' : 'none';
        $('sInputsGrid').classList.toggle('two-col', mode === 'perline');
    }
    document.querySelectorAll('input[name="sPwdMode"]').forEach(r => r.onchange = syncPwdModeUI);
    $('sPrefix').oninput = () => {
        const p = sanitizePrefix($('sPrefix').value);
        $('sPrefixHint').textContent = `Ví dụ: ${p}ngoquangan`;
    };

    $('btnAddStudents').onclick = () => {
        draftRows = [];
        $('sStepInput').style.display = '';
        $('sStepReview').style.display = 'none';
        $('sWarn').style.display = 'none';
        const defPrefix = makeDefaultPrefix(current.name);
        $('sPrefix').value = defPrefix;
        $('sPrefixHint').textContent = `Ví dụ: ${defPrefix}ngoquangan`;
        document.querySelector('input[name="sPwdMode"][value="default"]').checked = true;
        $('sDefaultPwd').value = '123456';
        $('sNames').value = '';
        $('sLinePwds').value = '';
        syncPwdModeUI();
        open('mStudents');
    };

    function getRowError(row, idx, existingSet) {
        if (!row.name.trim()) return 'Thiếu họ tên';
        const u = row.username.trim().toLowerCase();
        if (!u || !/^[a-z0-9._-]+$/.test(u)) return 'Tên ĐN không hợp lệ';
        if (existingSet.has(u)) return 'Trùng tên ĐN';
        for (let i = 0; i < draftRows.length; i++) {
            if (i !== idx && draftRows[i].username.trim().toLowerCase() === u) return 'Trùng tên ĐN';
        }
        if (row.password.length < 6) return 'Mật khẩu < 6 ký tự';
        return '';
    }

    function updateReviewStatuses() {
        const existingSet = new Set(students.map(s => (s.username || '').toLowerCase()).filter(Boolean));
        let okCount = 0, errCount = 0;
        const trs = $('sReviewRows').querySelectorAll('tr');
        draftRows.forEach((row, idx) => {
            const err = getRowError(row, idx, existingSet);
            if (err) errCount++; else okCount++;
            const tr = trs[idx];
            if (!tr) return;
            const inputs = tr.querySelectorAll('input');
            if (inputs[0]) inputs[0].classList.toggle('is-invalid', !row.name.trim());
            if (inputs[1]) inputs[1].classList.toggle('is-invalid', err === 'Tên ĐN không hợp lệ' || err === 'Trùng tên ĐN');
            if (inputs[2]) inputs[2].classList.toggle('is-invalid', err === 'Mật khẩu < 6 ký tự');
            const badgeCell = tr.querySelector('.st-cell');
            if (badgeCell) badgeCell.innerHTML = err ? `<span class="badge-err">${esc(err)}</span>` : `<span class="badge-ok">Hợp lệ</span>`;
        });
        $('sReviewSummary').textContent = `Tổng: ${draftRows.length} học sinh · Hợp lệ: ${okCount} · Lỗi: ${errCount}`;
        const btn = $('btnCreateStudents');
        btn.disabled = draftRows.length === 0 || errCount > 0;
        btn.innerHTML = `<i class="fa-solid fa-user-plus"></i> Tạo tài khoản (${draftRows.length})`;
    }

    function renderReviewTable() {
        $('sReviewRows').innerHTML = draftRows.length ? draftRows.map((row, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td><input type="text" data-idx="${idx}" data-field="name" value="${esc(row.name)}"></td>
                <td><input type="text" data-idx="${idx}" data-field="username" value="${esc(row.username)}"></td>
                <td><input type="text" data-idx="${idx}" data-field="password" value="${esc(row.password)}"></td>
                <td class="st-cell"></td>
                <td><button type="button" class="btn danger sm" data-delrow="${idx}" title="Bỏ dòng này">&times;</button></td>
            </tr>`).join('') : '<tr><td colspan="6" class="empty">Không có học sinh nào.</td></tr>';

        $('sReviewRows').querySelectorAll('input').forEach(inp => {
            inp.oninput = () => {
                const idx = Number(inp.dataset.idx);
                draftRows[idx][inp.dataset.field] = inp.value;
                updateReviewStatuses();
            };
        });
        $('sReviewRows').querySelectorAll('[data-delrow]').forEach(b => {
            b.onclick = () => {
                draftRows.splice(Number(b.dataset.delrow), 1);
                renderReviewTable();
            };
        });
        updateReviewStatuses();
    }

    $('btnPreviewStudents').onclick = () => {
        const names = $('sNames').value.split('\n').map(s => s.trim()).filter(Boolean);
        if (!names.length) return alert('Nhập ít nhất một họ tên.');
        const prefix = sanitizePrefix($('sPrefix').value);
        const mode = getPwdMode();
        const defPwd = $('sDefaultPwd').value.trim();
        const linePwds = $('sLinePwds').value.split('\n').map(s => s.trim());
        const usedSet = new Set(students.map(s => (s.username || '').toLowerCase()).filter(Boolean));

        draftRows = names.map((name, i) => ({
            name,
            username: makePrefixedUsername(prefix, name, usedSet),
            password: mode === 'default' ? defPwd : (mode === 'perline' ? (linePwds[i] || '') : makePassword())
        }));

        $('sWarn').style.display = 'none';
        $('sStepInput').style.display = 'none';
        $('sStepReview').style.display = '';
        renderReviewTable();
    };

    $('btnBackToInput').onclick = () => {
        $('sStepReview').style.display = 'none';
        $('sStepInput').style.display = '';
    };

    $('btnCreateStudents').onclick = async () => {
        updateReviewStatuses();
        const btn = $('btnCreateStudents');
        if (btn.disabled || !draftRows.length) return;
        btn.disabled = true;
        // Client phụ không lưu session để không làm giáo viên bị đăng xuất
        const tmp = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
        let ok = 0, remaining = [], fail = [], needConfirm = false;
        const total = draftRows.length;
        for (let i = 0; i < total; i++) {
            const row = draftRows[i];
            const name = row.name.trim();
            const username = row.username.trim().toLowerCase();
            const password = row.password;
            btn.textContent = `Đang tạo ${i + 1}/${total}...`;
            const email = `${username}@${STUDENT_DOMAIN}`;
            const { data, error } = await tmp.auth.signUp({ email, password, options: { data: { full_name: name, role: 'student', username } } });
            if (error) {
                fail.push(`${username}: ${error.message}`);
                remaining.push(row);
                continue;
            }
            if (data && data.user && !data.session) needConfirm = true;
            const ins = await db.from('class_members').insert({
                class_id: current.id, student_id: data.user?.id || null, student_name: name,
                username, student_email: email, initial_password: password
            });
            if (ins.error) {
                fail.push(`${username}: ${ins.error.message}`);
                remaining.push(row);
                continue;
            }
            ok++;
        }
        draftRows = remaining;
        btn.disabled = false;
        let msg = `Đã tạo ${ok}/${total} tài khoản.`;
        if (fail.length) msg += '<br>Lỗi: ' + fail.map(esc).join('; ');
        if (needConfirm) msg += '<br><b>Lưu ý:</b> Supabase đang bật xác nhận email — học sinh chưa đăng nhập được. Vào Authentication → Providers → Email và tắt "Confirm email".';
        $('sWarn').innerHTML = msg; $('sWarn').style.display = 'block';
        renderReviewTable();
        if (ok) loadStudents();
    };

    $('btnExportStudents').onclick = () => {
        if (!students.length) return alert('Lớp chưa có học sinh.');
        const rows = [['STT', 'Họ tên', 'Tên đăng nhập', 'Mật khẩu ban đầu']].concat(students.map((s, i) => [i + 1, s.student_name, s.username, s.initial_password || '']));
        const csv = '\ufeff' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = 'hoc-sinh-' + current.name + '.csv';
        a.click();
    };

    // ---------- Giao bài & Bài nộp ----------
    async function loadSubmissionsForClass() {
        const { data, error } = await db.from('assignment_submissions').select('*').eq('class_id', current.id).order('submitted_at', { ascending: false });
        if (error) {
            if (/relation .* does not exist|schema cache/i.test(error.message)) {
                $('subDbWarn').innerHTML = 'Chưa tạo bảng <code>assignment_submissions</code>. Hãy chạy file <code>sql/08_assignment_submissions.sql</code> trong Supabase SQL Editor để xem điểm và bài làm của học sinh.';
                $('subDbWarn').style.display = 'block';
            }
            classSubmissions = [];
            return;
        }
        classSubmissions = data || [];
    }

    function matchStudentSub(stu, sub) {
        if (stu.student_id && sub.student_id && stu.student_id === sub.student_id) return true;
        if (stu.username && sub.username && stu.username.toLowerCase() === sub.username.toLowerCase()) return true;
        return false;
    }

    function fmtDuration(sec) {
        const s = Number(sec) || 0;
        if (!s) return '—';
        const m = Math.floor(s / 60), r = s % 60;
        return m ? `${m}p ${r}s` : `${r}s`;
    }

    async function loadAssignments() {
        const { data, error } = await db.from('class_assignments').select('*').eq('class_id', current.id).order('assigned_at', { ascending: false });
        if (error) return dbError(error);
        assignments = data || [];
        const totalStu = students.length;
        $('assignRows').innerHTML = assignments.length ? assignments.map(a => {
            const subs = classSubmissions.filter(s => s.assignment_id === a.id);
            const bestByStu = students.map(st => {
                const stSubs = subs.filter(s => matchStudentSub(st, s));
                return stSubs.length ? Math.max(...stSubs.map(x => Number(x.score) || 0)) : null;
            }).filter(v => v !== null);
            const submittedCount = bestByStu.length;
            const avg = submittedCount ? (bestByStu.reduce((p, c) => p + c, 0) / submittedCount).toFixed(1) : '—';
            const pct = totalStu ? Math.round((submittedCount / totalStu) * 100) : 0;

            const isExam = a.mode === 'exam';
            const modeBadge = isExam
                ? `<span class="badge-ok" style="background:#EEF2FF;color:#4338CA">Kiểm tra${a.time_limit_minutes > 0 ? ' · ' + a.time_limit_minutes + 'p' : ''}</span>`
                : `<span class="badge-ok" style="background:#E0F2FE;color:#0369A1">Luyện tập</span>`;
            const customBadge = (Array.isArray(a.custom_questions) && a.custom_questions.length > 0)
                ? `<span class="badge-ok" style="background:#F3E8FF;color:#7E22CE">NHCH (${a.custom_questions.length} câu)</span>`
                : '';
            const reqFs = (a.require_fullscreen === true) || (isExam && a.require_fullscreen !== false);
            const fsBadge = reqFs
                ? `<span class="badge-ok" style="background:#ECFDF5;color:#047857" title="Bắt buộc toàn màn hình">Toàn MH</span>`
                : '';
            const notOpenBadge = (a.available_from && Date.now() < new Date(a.available_from).getTime())
                ? `<span class="badge-err" style="background:#FEF3C7;color:#92400E">Chưa mở</span>`
                : '';
            const lockIcon = (a.due_at && a.allow_late === false) ? ' <i class="fa-solid fa-lock" title="Khóa nộp sau hạn" style="color:#DC2626;font-size:0.72rem"></i>' : '';

            return `<tr>
                <td>
                    <div><b>${esc(a.title)}</b></div>
                    <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">${modeBadge}${fsBadge}${customBadge}${notOpenBadge}</div>
                </td>
                <td>${fmt(a.assigned_at)}${a.available_from ? `<div class="muted" style="font-size:0.72rem">Mở: ${fmt(a.available_from)}</div>` : ''}</td>
                <td>${a.due_at ? fmt(a.due_at) + lockIcon : 'Vô thời hạn'}</td>
                <td>
                    <div style="font-weight:700;font-size:0.78rem">${submittedCount}/${totalStu} (${pct}%)</div>
                    <div style="height:5px;background:#E2E8F0;border-radius:99px;overflow:hidden;width:84px;margin-top:3px">
                        <div style="height:100%;width:${pct}%;background:#4F46E5"></div>
                    </div>
                </td>
                <td><b>${avg}</b></td>
                <td>${a.max_attempts ? a.max_attempts : '∞'}</td>
                <td style="white-space:nowrap">
                    <button class="btn primary sm" data-viewsub="${a.id}"><i class="fa-solid fa-list-check"></i> Xem bài làm</button>
                    <button class="btn sm" data-editas="${a.id}" title="Sửa bài giao"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn danger sm" data-delas="${a.id}" title="Hủy bài đã giao"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`;
        }).join('')
            : '<tr><td colspan="7" class="empty">Chưa giao bài nào.</td></tr>';

        document.querySelectorAll('[data-viewsub]').forEach(b => b.onclick = () => {
            const asgn = assignments.find(x => x.id == b.dataset.viewsub);
            if (asgn) openSubmissionsModal(asgn);
        });
        document.querySelectorAll('[data-editas]').forEach(b => b.onclick = () => {
            const asgn = assignments.find(x => x.id == b.dataset.editas);
            if (asgn && typeof ClassroomAssignModal !== 'undefined') {
                ClassroomAssignModal.openEdit(asgn, { onSaved: () => loadClassData() });
            }
        });
        document.querySelectorAll('[data-delas]').forEach(b => b.onclick = async () => {
            if (!confirm('Hủy bài đã giao?')) return;
            const { error } = await db.from('class_assignments').delete().eq('id', b.dataset.delas);
            if (error) dbError(error); else { await loadAssignments(); renderGradebook(); }
        });
    }

    function buildSubRowsForAssignment(asgn) {
        const subs = classSubmissions.filter(s => s.assignment_id === asgn.id);
        return students.map(st => {
            const stSubs = subs.filter(s => matchStudentSub(st, s));
            const bestScore = stSubs.length ? Math.max(...stSubs.map(x => Number(x.score) || 0)) : null;
            const latest = stSubs[0] || null;
            const isLate = latest && latest.status === 'late';
            const status = !stSubs.length ? 'not_started' : (isLate ? 'late' : 'submitted');
            return { st, stSubs, bestScore, latest, status };
        });
    }

    function renderSubmissionsModalRows() {
        if (!activeSubAssignment) return;
        const rows = buildSubRowsForAssignment(activeSubAssignment);
        const filter = $('subFilter').value;
        const submittedN = rows.filter(r => r.status !== 'not_started').length;
        const avg = submittedN ? (rows.filter(r => r.bestScore !== null).reduce((a, r) => a + r.bestScore, 0) / submittedN).toFixed(1) : '—';
        $('subStats').textContent = `Đã nộp: ${submittedN}/${rows.length} · Điểm TB: ${avg}`;

        const filtered = rows.filter(r => filter === 'all' || (filter === 'submitted' ? r.status !== 'not_started' : r.status === 'not_started'));
        $('subRows').innerHTML = filtered.length ? filtered.map((r, i) => {
            const badge = r.status === 'not_started'
                ? '<span class="badge-err">Chưa làm</span>'
                : (r.status === 'late' ? '<span class="badge-err" style="background:#FEF3C7;color:#92400E">Nộp muộn</span>' : '<span class="badge-ok">Đã nộp</span>');
            const vInfo = (r.latest && typeof SubmissionReview !== 'undefined' && typeof SubmissionReview.extractViolationInfo === 'function')
                ? SubmissionReview.extractViolationInfo(r.latest)
                : { violationCount: Number(r.latest?.violation_count) || 0 };
            const vPill = vInfo.violationCount > 0
                ? ` <span class="badge-err" title="Số lần rời màn hình ở lần nộp gần nhất">⚠ ${vInfo.violationCount} lần rời MH</span>`
                : '';
            return `<tr>
                <td>${i + 1}</td>
                <td>${esc(r.st.student_name)}</td>
                <td><span class="code">${esc(r.st.username)}</span></td>
                <td>${badge}${vPill}</td>
                <td><b>${r.bestScore !== null ? r.bestScore : '—'}</b></td>
                <td>${r.stSubs.length}</td>
                <td>${r.latest ? fmtDuration(r.latest.duration_seconds) : '—'}</td>
                <td>${r.latest ? fmt(r.latest.submitted_at) : '—'}</td>
                <td>${r.stSubs.length ? `<button class="btn sm" data-subdet="${r.st.id}">Chi tiết</button>` : ''}</td>
            </tr>`;
        }).join('') : '<tr><td colspan="9" class="empty">Không có dữ liệu phù hợp.</td></tr>';

        $('subRows').querySelectorAll('[data-subdet]').forEach(b => b.onclick = () => {
            const item = rows.find(r => r.st.id == b.dataset.subdet);
            if (item) openSubDetailModal(item);
        });
    }

    let enrichedAsgnSubs = null;

    function switchSubTab(subTab) {
        document.querySelectorAll('#subModalTabs [data-subtab]').forEach(b => b.classList.toggle('active', b.dataset.subtab === subTab));
        $('subTabByStudent').style.display = subTab === 'by-student' ? '' : 'none';
        $('subTabByQuestion').style.display = subTab === 'by-question' ? '' : 'none';
        if (subTab === 'by-question') renderQuestionStatsTab();
    }
    document.querySelectorAll('#subModalTabs [data-subtab]').forEach(b => b.onclick = () => switchSubTab(b.dataset.subtab));

    async function renderQuestionStatsTab() {
        const wrap = $('subTabByQuestion');
        if (!wrap || !activeSubAssignment) return;
        if (typeof SubmissionReview === 'undefined') {
            wrap.innerHTML = '<div class="empty">Chưa tải được module thống kê.</div>';
            return;
        }
        wrap.innerHTML = '<div class="empty">Đang tổng hợp thống kê câu hỏi...</div>';
        if (!enrichedAsgnSubs) {
            const rawSubs = classSubmissions.filter(s => s.assignment_id === activeSubAssignment.id);
            enrichedAsgnSubs = await SubmissionReview.enrichSubmissions(rawSubs, activeSubAssignment, db);
        }
        SubmissionReview.renderQuestionStats(wrap, {
            submissions: enrichedAsgnSubs,
            students,
            assignment: activeSubAssignment
        });
    }

    function openSubmissionsModal(asgn) {
        activeSubAssignment = asgn;
        enrichedAsgnSubs = null;
        $('subModalTitle').textContent = 'Bài làm: ' + asgn.title;
        $('subFilter').value = 'all';
        switchSubTab('by-student');
        renderSubmissionsModalRows();
        open('mSubmissions');
    }
    $('subFilter').onchange = renderSubmissionsModalRows;

    async function openSubDetailModal(item) {
        $('subDetailTitle').textContent = `${item.st.student_name} (${item.st.username})`;
        const body = $('subDetailBody');
        open('mSubDetail');
        if (typeof SubmissionReview !== 'undefined') {
            body.innerHTML = '<div class="empty">Đang tải chi tiết bài làm...</div>';
            const enriched = await SubmissionReview.enrichSubmissions(item.stSubs, activeSubAssignment, db);
            SubmissionReview.renderAttemptDetail(body, {
                submissions: enriched,
                assignment: activeSubAssignment,
                isTeacher: true,
                studentName: item.st.student_name
            });
            return;
        }
        body.innerHTML = item.stSubs.map((s, idx) => {
            const ans = Array.isArray(s.answers_json) ? s.answers_json : [];
            const chips = ans.map((a, qIdx) =>
                `<span class="${a.isCorrect ? 'badge-ok' : 'badge-err'}" style="margin:2px">Lượt ${qIdx + 1}: ${a.isCorrect ? 'Đúng' : 'Sai'}</span>`
            ).join('');
            return `<div class="card" style="margin-bottom:8px;padding:10px 12px">
                <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:6px">
                    <b>Lần ${s.attempt_number || (item.stSubs.length - idx)} · Điểm: ${s.score}/10</b>
                    <span class="muted">${fmt(s.submitted_at)} · ${fmtDuration(s.duration_seconds)}</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:3px">${chips || '<span class="muted">Không có chi tiết từng câu</span>'}</div>
            </div>`;
        }).join('');
    }

    $('btnExportSubs').onclick = () => {
        if (!activeSubAssignment) return;
        const rows = buildSubRowsForAssignment(activeSubAssignment);
        const csvRows = [['STT', 'Họ tên', 'Tên đăng nhập', 'Trạng thái', 'Điểm cao nhất', 'Số lần làm', 'Nộp lúc']].concat(
            rows.map((r, i) => [
                i + 1, r.st.student_name, r.st.username,
                r.status === 'not_started' ? 'Chưa làm' : (r.status === 'late' ? 'Nộp muộn' : 'Đã nộp'),
                r.bestScore !== null ? r.bestScore : '', r.stSubs.length, r.latest ? fmt(r.latest.submitted_at) : ''
            ])
        );
        const csv = '\ufeff' + csvRows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = `bai-lam-${current.name}.csv`;
        a.click();
    };

    function renderGradebook() {
        const wrap = $('gradebookWrap');
        if (!wrap) return;
        if (!students.length || !assignments.length) {
            wrap.innerHTML = '<div class="empty">Cần có học sinh và bài tập đã giao để hiển thị bảng điểm.</div>';
            return;
        }
        const cols = assignments.slice(0, 12);
        const head = '<tr><th>STT</th><th>Họ tên</th>' + cols.map(a => `<th title="${esc(a.title)}">${esc(a.title.slice(0, 22))}${a.title.length > 22 ? '…' : ''}</th>`).join('') + '<th>Điểm TB</th></tr>';
        const body = students.map((st, idx) => {
            const scores = cols.map(a => {
                const stSubs = classSubmissions.filter(s => s.assignment_id === a.id && matchStudentSub(st, s));
                return stSubs.length ? Math.max(...stSubs.map(x => Number(x.score) || 0)) : null;
            });
            const valid = scores.filter(v => v !== null);
            const avg = valid.length ? (valid.reduce((p, c) => p + c, 0) / valid.length).toFixed(1) : '—';
            return `<tr><td>${idx + 1}</td><td>${esc(st.student_name)}</td>` +
                scores.map(v => `<td>${v !== null ? `<b>${v}</b>` : '<span class="muted">—</span>'}</td>`).join('') +
                `<td><b style="color:#4F46E5">${avg}</b></td></tr>`;
        }).join('');
        wrap.innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
    }

    $('btnExportGradebook').onclick = () => {
        if (!students.length || !assignments.length) return alert('Chưa có dữ liệu bảng điểm.');
        const header = ['STT', 'Họ tên', 'Tên đăng nhập'].concat(assignments.map(a => a.title)).concat(['Điểm TB']);
        const rows = students.map((st, idx) => {
            const scores = assignments.map(a => {
                const stSubs = classSubmissions.filter(s => s.assignment_id === a.id && matchStudentSub(st, s));
                return stSubs.length ? Math.max(...stSubs.map(x => Number(x.score) || 0)) : null;
            });
            const valid = scores.filter(v => v !== null);
            const avg = valid.length ? (valid.reduce((p, c) => p + c, 0) / valid.length).toFixed(1) : '';
            return [idx + 1, st.student_name, st.username].concat(scores.map(v => v !== null ? v : '')).concat([avg]);
        });
        const csv = '\ufeff' + [header].concat(rows).map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = `bang-diem-${current.name}.csv`;
        a.click();
    };

    $('btnAssign').onclick = () => {
        if (typeof ClassroomAssignModal !== 'undefined') {
            ClassroomAssignModal.openCreate({
                defaultClassId: current ? current.id : null,
                onSaved: () => loadClassData()
            });
        }
    };

    loadClasses();
})();
