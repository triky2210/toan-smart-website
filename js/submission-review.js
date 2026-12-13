// ============================================================================
// TOAN SMART - SHARED SUBMISSION REVIEW & QUESTION ANALYTICS MODULE
// Dung chung cho Giao vien (classroom.html) va Hoc sinh (student-classes.html, study.html)
// ============================================================================
(function (global) {
    'use strict';

    function escapeHtml(str) {
        if (str === undefined || str === null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function fmtDateTime(d) {
        if (!d) return '—';
        try {
            return new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
        } catch (_) {
            return String(d);
        }
    }

    function fmtDuration(sec) {
        const s = Number(sec) || 0;
        if (!s) return '—';
        const m = Math.floor(s / 60);
        const r = s % 60;
        return m ? `${m}p ${r}s` : `${r}s`;
    }

    function ensureStyles() {
        if (document.getElementById('submissionReviewStyles')) return;
        const st = document.createElement('style');
        st.id = 'submissionReviewStyles';
        st.textContent = `
            .sr-attempt-bar { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
            .sr-att-btn { padding: 5px 11px; border-radius: 8px; border: 1px solid #CBD5E1; background: #FFF; color: #334155; font: 700 0.78rem 'Be Vietnam Pro', sans-serif; cursor: pointer; }
            .sr-att-btn.active { background: #4F46E5; border-color: #4F46E5; color: #FFF; }
            .sr-summary-bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 9px 12px; margin-bottom: 10px; font-size: 0.82rem; }
            .sr-filter-group { display: flex; gap: 6px; }
            .sr-filter-btn { padding: 4px 10px; border-radius: 999px; border: 1px solid #CBD5E1; background: #FFF; font: 700 0.75rem 'Be Vietnam Pro', sans-serif; color: #475569; cursor: pointer; }
            .sr-filter-btn.active { background: #0F172A; border-color: #0F172A; color: #FFF; }
            .sr-policy-note { background: #FFFBEB; border: 1px solid #FDE68A; color: #92400E; border-radius: 9px; padding: 8px 12px; font-size: 0.8rem; margin-bottom: 10px; display: flex; align-items: center; gap: 8px; }
            .sr-q-card { background: #FFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 12px 14px; margin-bottom: 10px; }
            .sr-q-card.is-wrong { border-left: 4px solid #EF4444; }
            .sr-q-card.is-correct { border-left: 4px solid #10B981; }
            .sr-q-card.is-partial { border-left: 4px solid #F59E0B; }
            .sr-q-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
            .sr-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
            .sr-badge.ok { background: #DCFCE7; color: #166534; }
            .sr-badge.bad { background: #FEE2E2; color: #991B1B; }
            .sr-badge.warn { background: #FEF3C7; color: #92400E; }
            .sr-badge.slate { background: #F1F5F9; color: #475569; }
            .sr-q-stem { font-size: 0.9rem; line-height: 1.6; color: #0F172A; margin-bottom: 8px; }
            .sr-opt-list { display: flex; flex-direction: column; gap: 5px; margin-top: 6px; }
            .sr-opt-row { padding: 7px 10px; border-radius: 8px; border: 1px solid #E2E8F0; background: #FFF; font-size: 0.85rem; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
            .sr-opt-row.opt-correct { background: #F0FDF4; border-color: #86EFAC; }
            .sr-opt-row.opt-wrong { background: #FEF2F2; border-color: #FCA5A5; }
            .sr-opt-row.opt-selected { background: #EFF6FF; border-color: #93C5FD; }
            .sr-expl { margin-top: 8px; background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 8px; padding: 8px 10px; font-size: 0.82rem; color: #334155; }
            .sr-expl summary { cursor: pointer; font-weight: 700; color: #4338CA; }
            .sr-stat-card { background: #FFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 12px 14px; margin-bottom: 10px; }
            .sr-bar-track { height: 7px; background: #F1F5F9; border-radius: 999px; overflow: hidden; flex: 1; }
            .sr-bar-fill { height: 100%; border-radius: 999px; }
        `;
        document.head.appendChild(st);
    }

    function canRevealAnswers(assignment, isTeacher) {
        if (isTeacher) return true;
        const mode = (assignment && assignment.show_answers_mode) || 'immediate';
        if (mode === 'score_only') return false;
        if (mode === 'after_due') {
            if (!assignment || !assignment.due_at) return true;
            return Date.now() >= new Date(assignment.due_at).getTime();
        }
        return true;
    }

    function stripOptionPrefix(text) {
        return String(text || '').replace(/^\s*[A-Da-d][\.\)]\s*/, '').trim();
    }

    function renderMathAndDiagrams(container) {
        if (!container) return;
        if (typeof global.renderMathInElement === 'function') {
            try {
                global.renderMathInElement(container, {
                    delimiters: [
                        { left: '$$', right: '$$', display: true },
                        { left: '$', right: '$', display: false },
                        { left: '\\(', right: '\\)', display: false }
                    ],
                    throwOnError: false
                });
            } catch (_) {}
        }
    }

    function renderQuestionBody(item) {
        const rawText = item.qText || item.question_text || item.question || '';
        const hasDiag = Boolean(item.tikz_code || item.svg_code || item.fallback_image_url);
        if (typeof global.TikZRenderer !== 'undefined' && typeof global.TikZRenderer.renderQuestionWithDiagram === 'function') {
            return global.TikZRenderer.renderQuestionWithDiagram(
                rawText,
                (seg) => global.TikZRenderer.renderRichHtmlSafe(seg),
                {
                    tikzCode: item.tikz_code || '',
                    svgCode: item.svg_code || '',
                    fallbackUrl: item.fallback_image_url || '',
                    showToggle: false,
                    preferredView: (item.tikz_code || item.svg_code) ? 'tikz' : 'image'
                }
            );
        }
        let html = escapeHtml(rawText).replace(/\n/g, '<br>');
        if (hasDiag && item.fallback_image_url) {
            html += `<div style="margin-top:6px"><img src="${escapeHtml(item.fallback_image_url)}" style="max-width:100%;max-height:220px;border-radius:8px;"></div>`;
        }
        return html;
    }

    async function enrichSubmissions(submissions, assignment, db) {
        const list = Array.isArray(submissions) ? submissions : [];
        if (!list.length) return [];

        const missingIds = new Set();
        let needsLookup = false;
        list.forEach(sub => {
            const ans = Array.isArray(sub.answers_json) ? sub.answers_json : [];
            ans.forEach(a => {
                if (a && !a._meta && !a.qText && a.qId !== undefined && a.qId !== null) {
                    needsLookup = true;
                    missingIds.add(String(a.qId));
                }
            });
        });

        const qMap = new Map();
        if (needsLookup) {
            if (assignment && Array.isArray(assignment.custom_questions)) {
                assignment.custom_questions.forEach(q => {
                    if (q && q.id !== undefined) qMap.set(String(q.id), q);
                });
            }
            if (typeof global.QuestionBankSeed !== 'undefined' && typeof global.QuestionBankSeed.getBankQuestions === 'function') {
                (global.QuestionBankSeed.getBankQuestions() || []).forEach(q => {
                    if (q && q.id !== undefined && !qMap.has(String(q.id))) qMap.set(String(q.id), q);
                });
            }
            const numericIds = Array.from(missingIds)
                .filter(id => !qMap.has(id) && /^\d+$/.test(id))
                .map(id => Number(id));
            if (db && numericIds.length > 0) {
                try {
                    const { data } = await db.from('questions').select('*').in('id', numericIds);
                    (data || []).forEach(q => qMap.set(String(q.id), q));
                } catch (_) {}
            }
        }

        return list.map(sub => {
            const rawAns = Array.isArray(sub.answers_json) ? sub.answers_json : [];
            const enrichedAns = rawAns.map((a, idx) => {
                if (!a || a.qText) return a;
                const found = a.qId !== undefined ? qMap.get(String(a.qId)) : null;
                if (!found) {
                    return {
                        ...a,
                        qIndex: a.qIndex ?? idx,
                        qText: `Câu hỏi #${a.qId || idx + 1}`
                    };
                }
                return {
                    ...a,
                    qIndex: a.qIndex ?? idx,
                    qType: found.question_type || 'multiple_choice',
                    qText: found.question_text || found.question || '',
                    options: found.options || [],
                    correctOption: found.correct_option,
                    explanation: found.explanation || '',
                    tikz_code: found.tikz_code || '',
                    svg_code: found.svg_code || '',
                    fallback_image_url: found.fallback_image_url || ''
                };
            });
            return { ...sub, answers_json: enrichedAns };
        });
    }

    function extractViolationInfo(sub) {
        if (!sub) return { violationCount: 0, violationLog: [], autoSubmittedReason: null };
        const ans = Array.isArray(sub.answers_json) ? sub.answers_json : [];
        const metaItem = ans.find(a => a && a._meta === true);
        const log = Array.isArray(sub.violation_log) && sub.violation_log.length
            ? sub.violation_log
            : (metaItem && Array.isArray(metaItem.violation_log) ? metaItem.violation_log : []);
        const count = Number(sub.violation_count) || (metaItem ? Number(metaItem.violation_count) || 0 : 0) || log.length;
        const autoReason = (metaItem && metaItem.auto_submitted_reason) || null;
        return { violationCount: count, violationLog: log, autoSubmittedReason: autoReason };
    }

    function normalizeShort(v) {
        return String(v ?? '').trim().replace(/\s+/g, '').replace(/,/g, '.').toLowerCase();
    }

    function renderAttemptDetail(container, opts = {}) {
        if (!container) return;
        ensureStyles();
        const rawSubs = Array.isArray(opts.submissions) ? [...opts.submissions] : [];
        if (!rawSubs.length) {
            container.innerHTML = '<div style="text-align:center;color:#94A3B8;padding:24px;">Chưa có bài nộp nào.</div>';
            return;
        }

        rawSubs.sort((a, b) => {
            const ta = new Date(a.submitted_at || 0).getTime();
            const tb = new Date(b.submitted_at || 0).getTime();
            return tb - ta;
        });

        const assignment = opts.assignment || {};
        const isTeacher = Boolean(opts.isTeacher);
        const canReveal = canRevealAnswers(assignment, isTeacher);
        let selectedIdx = 0;
        let onlyWrong = false;

        function buildDistinctItems(sub) {
            const ans = (Array.isArray(sub.answers_json) ? sub.answers_json : []).filter(a => a && !a._meta);
            if (!ans.length) return [];
            // Gop theo cau hoi (neu Luyen tap co nhieu vong -> lay ket qua vong 1 lam moc dung/sai ban dau)
            const hasMultiRound = ans.some(a => (a.round || 1) > 1);
            if (!hasMultiRound) {
                return ans.map((a, i) => ({ ...a, displayNum: (a.qIndex !== undefined ? a.qIndex + 1 : i + 1), retriedCount: 1 }));
            }
            const byKey = new Map();
            ans.forEach((a, i) => {
                const key = String(a.qId !== undefined && a.qId !== null ? a.qId : (a.qIndex ?? i));
                if (!byKey.has(key)) {
                    byKey.set(key, { first: a, count: 1, finalCorrect: Boolean(a.isCorrect) });
                } else {
                    const entry = byKey.get(key);
                    entry.count += 1;
                    entry.finalCorrect = Boolean(a.isCorrect);
                }
            });
            let k = 1;
            return Array.from(byKey.values()).map(entry => ({
                ...entry.first,
                displayNum: k++,
                retriedCount: entry.count,
                initiallyWrong: !entry.first.isCorrect
            }));
        }

        function draw() {
            const sub = rawSubs[selectedIdx] || rawSubs[0];
            const items = buildDistinctItems(sub);
            const wrongItems = items.filter(it => !it.isCorrect);
            const visibleItems = onlyWrong ? wrongItems : items;

            const attBar = rawSubs.length > 1 ? `
                <div class="sr-attempt-bar">
                    ${rawSubs.map((s, idx) => `
                        <button type="button" class="sr-att-btn ${idx === selectedIdx ? 'active' : ''}" data-attidx="${idx}">
                            Lần ${s.attempt_number || (rawSubs.length - idx)} · ${s.score}/10
                        </button>
                    `).join('')}
                </div>
            ` : '';

            let policyNote = '';
            if (!canReveal) {
                const mode = assignment.show_answers_mode || 'immediate';
                policyNote = mode === 'after_due'
                    ? `<div class="sr-policy-note"><i class="fa-solid fa-clock"></i> Đáp án đúng và lời giải chi tiết sẽ tự động mở sau hạn nộp (${escapeHtml(fmtDateTime(assignment.due_at))}).</div>`
                    : `<div class="sr-policy-note"><i class="fa-solid fa-eye-slash"></i> Giáo viên đang bật chế độ chỉ xem điểm và trạng thái Đúng/Sai cho bài tập này.</div>`;
            }

            const statusBadge = sub.status === 'late'
                ? '<span class="sr-badge warn">Nộp muộn</span>'
                : '<span class="sr-badge ok">Đã nộp</span>';

            const vInfo = extractViolationInfo(sub);
            const vBadge = vInfo.violationCount > 0
                ? `<span class="sr-badge bad"><i class="fa-solid fa-triangle-exclamation"></i> ${vInfo.autoSubmittedReason === 'max_violations' ? `Tự nộp do rời MH (${vInfo.violationCount} lần)` : `Rời màn hình: ${vInfo.violationCount} lần`}</span>`
                : '';

            const summaryHtml = `
                <div class="sr-summary-bar">
                    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                        <span><b>Điểm:</b> <strong style="color:#4F46E5;font-size:0.98rem;">${sub.score}/10</strong></span>
                        <span><b>Đúng:</b> ${sub.correct_count ?? '—'}/${sub.total_questions || items.length}</span>
                        <span><b>Thời gian:</b> ${fmtDuration(sub.duration_seconds)}</span>
                        <span><b>Nộp lúc:</b> ${fmtDateTime(sub.submitted_at)}</span>
                        ${statusBadge}
                        ${vBadge}
                    </div>
                    <div class="sr-filter-group">
                        <button type="button" class="sr-filter-btn ${!onlyWrong ? 'active' : ''}" data-srfilter="all">Tất cả (${items.length})</button>
                        <button type="button" class="sr-filter-btn ${onlyWrong ? 'active' : ''}" data-srfilter="wrong">Chỉ câu sai (${wrongItems.length})</button>
                    </div>
                </div>
            `;

            const vLogHtml = (isTeacher && vInfo.violationLog.length > 0) ? `
                <details class="sr-expl" style="margin-bottom:10px;border-color:#FCA5A5;background:#FEF2F2;" ${vInfo.violationCount > 0 ? '' : ''}>
                    <summary style="color:#991B1B;"><i class="fa-solid fa-shield-halved"></i> Nhật ký rời màn hình (${vInfo.violationLog.length} lần)</summary>
                    <ul style="margin:8px 0 0;padding-left:18px;font-size:0.8rem;color:#7F1D1D;">
                        ${vInfo.violationLog.map(v => `
                            <li style="margin:3px 0;">
                                <b>${escapeHtml(fmtDateTime(v.at))}</b>: ${escapeHtml(v.reason || v.type || 'Rời màn hình')}
                                ${v.duration_seconds ? ` (rời ${Number(v.duration_seconds)}s)` : ''}
                            </li>
                        `).join('')}
                    </ul>
                </details>
            ` : '';

            const cardsHtml = visibleItems.length ? visibleItems.map(it => {
                const qType = it.qType || 'multiple_choice';
                const isUnanswered = it.userChoice === null || it.userChoice === undefined || it.userChoice === '' ||
                    (qType === 'true_false' && (!it.userChoice || Object.keys(it.userChoice).length === 0));
                const cardClass = it.isCorrect ? 'is-correct' : 'is-wrong';
                const badgeHtml = isUnanswered
                    ? '<span class="sr-badge slate">Chưa trả lời</span>'
                    : (it.isCorrect
                        ? '<span class="sr-badge ok"><i class="fa-solid fa-check"></i> Đúng</span>'
                        : '<span class="sr-badge bad"><i class="fa-solid fa-xmark"></i> Sai</span>');
                const retryNote = it.retriedCount > 1
                    ? `<span class="sr-badge warn">Làm ${it.retriedCount} lượt</span>`
                    : '';

                let optionsHtml = '';
                if (qType === 'multiple_choice') {
                    const opts = Array.isArray(it.options) ? it.options : [];
                    optionsHtml = `<div class="sr-opt-list">${opts.map((opt, oIdx) => {
                        const chosen = it.userChoice === oIdx;
                        const isAns = it.correctOption === oIdx;
                        let cls = 'sr-opt-row';
                        let tags = '';
                        if (canReveal && isAns) {
                            cls += ' opt-correct';
                            tags += `<span class="sr-badge ok">Đáp án đúng</span>`;
                        }
                        if (chosen) {
                            if (!canReveal) {
                                cls += it.isCorrect ? ' opt-correct' : ' opt-wrong';
                            } else if (!isAns) {
                                cls += ' opt-wrong';
                            }
                            tags += `<span class="sr-badge ${it.isCorrect ? 'ok' : 'bad'}">Đã chọn</span>`;
                        }
                        const optStr = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt || '');
                        return `<div class="${cls}"><span class="math-render">${escapeHtml(optStr)}</span><span style="display:flex;gap:4px;flex-shrink:0;">${tags}</span></div>`;
                    }).join('')}</div>`;
                } else if (qType === 'true_false') {
                    const stmts = Array.isArray(it.options) ? it.options : [];
                    const uMap = (it.userChoice && typeof it.userChoice === 'object') ? it.userChoice : {};
                    optionsHtml = `<div class="sr-opt-list">${stmts.map((st, sIdx) => {
                        const stText = (typeof st === 'object' && st !== null) ? (st.text || '') : String(st || '');
                        const expected = (typeof st === 'object' && st !== null && st.is_correct !== undefined)
                            ? (st.is_correct === true || st.is_correct === 'true')
                            : (Array.isArray(it.correctOption) ? (it.correctOption[sIdx] == 1 || it.correctOption[sIdx] === true) : false);
                        const hasPicked = uMap[sIdx] === true || uMap[sIdx] === false;
                        const picked = uMap[sIdx] === true;
                        const stmtOk = hasPicked && picked === expected;
                        let cls = 'sr-opt-row';
                        if (hasPicked) cls += stmtOk ? ' opt-correct' : ' opt-wrong';
                        const pickedTag = hasPicked
                            ? `<span class="sr-badge ${stmtOk ? 'ok' : 'bad'}">Chọn: ${picked ? 'Đúng' : 'Sai'}</span>`
                            : `<span class="sr-badge slate">Chưa chọn</span>`;
                        const ansTag = canReveal
                            ? `<span class="sr-badge slate">Đ/A: ${expected ? 'Đúng' : 'Sai'}</span>`
                            : '';
                        return `<div class="${cls}"><span class="math-render">${escapeHtml(stText)}</span><span style="display:flex;gap:4px;flex-shrink:0;">${pickedTag}${ansTag}</span></div>`;
                    }).join('')}</div>`;
                } else if (qType === 'short_answer') {
                    const uText = isUnanswered ? 'Chưa điền' : String(it.userChoice);
                    const expected = (Array.isArray(it.options) && it.options[0]) ? it.options[0] : (it.correctOption ?? '');
                    optionsHtml = `
                        <div class="sr-opt-list">
                            <div class="sr-opt-row ${it.isCorrect ? 'opt-correct' : 'opt-wrong'}">
                                <span><b>Trả lời:</b> ${escapeHtml(uText)}</span>
                                ${canReveal ? `<span><b>Đáp án đúng:</b> <strong style="color:#166534;">${escapeHtml(String(expected))}</strong></span>` : ''}
                            </div>
                        </div>
                    `;
                }

                const explHtml = (canReveal && it.explanation) ? `
                    <details class="sr-expl" ${!it.isCorrect ? 'open' : ''}>
                        <summary><i class="fa-solid fa-lightbulb" style="color:#F59E0B;"></i> Lời giải chi tiết</summary>
                        <div class="math-render" style="margin-top:6px;line-height:1.55;">${escapeHtml(it.explanation).replace(/\n/g, '<br>')}</div>
                    </details>
                ` : '';

                return `
                    <div class="sr-q-card ${cardClass}">
                        <div class="sr-q-head">
                            <strong style="font-size:0.88rem;color:#1E293B;">Câu ${it.displayNum}</strong>
                            <div style="display:flex;gap:6px;align-items:center;">${retryNote}${badgeHtml}</div>
                        </div>
                        <div class="sr-q-stem math-render">${renderQuestionBody(it)}</div>
                        ${optionsHtml}
                        ${explHtml}
                    </div>
                `;
            }).join('') : '<div style="text-align:center;color:#64748B;padding:24px;background:#F8FAFC;border-radius:10px;">Không có câu nào sai trong lần làm này!</div>';

            container.innerHTML = attBar + policyNote + summaryHtml + vLogHtml + cardsHtml;

            container.querySelectorAll('[data-attidx]').forEach(btn => {
                btn.onclick = () => {
                    selectedIdx = Number(btn.dataset.attidx) || 0;
                    draw();
                };
            });
            container.querySelectorAll('[data-srfilter]').forEach(btn => {
                btn.onclick = () => {
                    onlyWrong = btn.dataset.srfilter === 'wrong';
                    draw();
                };
            });

            renderMathAndDiagrams(container);
        }

        draw();
    }

    function renderQuestionStats(container, opts = {}) {
        if (!container) return;
        ensureStyles();
        const subs = Array.isArray(opts.submissions) ? opts.submissions : [];
        const students = Array.isArray(opts.students) ? opts.students : [];
        if (!subs.length) {
            container.innerHTML = '<div style="text-align:center;color:#94A3B8;padding:28px;">Chưa có học sinh nào nộp bài để thống kê.</div>';
            return;
        }

        // Lay 1 bai nop moi nhat cho moi hoc sinh
        const sorted = [...subs].sort((a, b) => new Date(b.submitted_at || 0).getTime() - new Date(a.submitted_at || 0).getTime());
        const latestByStu = new Map();
        sorted.forEach(s => {
            const stuKey = s.student_id ? ('id_' + s.student_id) : ('u_' + String(s.username || s.student_name || '').toLowerCase());
            if (!latestByStu.has(stuKey)) latestByStu.set(stuKey, s);
        });

        const stuSubs = Array.from(latestByStu.values());
        const qStatsMap = new Map();

        stuSubs.forEach(sub => {
            const ans = Array.isArray(sub.answers_json) ? sub.answers_json : [];
            const seenInSub = new Set();
            ans.forEach((a, idx) => {
                if (!a || a._meta) return;
                const qKey = String(a.qId !== undefined && a.qId !== null ? a.qId : (a.qIndex ?? idx));
                if (seenInSub.has(qKey)) return; // chi tinh luot dau tien (vong 1)
                seenInSub.add(qKey);

                if (!qStatsMap.has(qKey)) {
                    qStatsMap.set(qKey, {
                        qKey,
                        qIndex: a.qIndex ?? idx,
                        qType: a.qType || 'multiple_choice',
                        qText: a.qText || `Câu hỏi #${qKey}`,
                        options: Array.isArray(a.options) ? a.options : [],
                        correctOption: a.correctOption,
                        tikz_code: a.tikz_code || '',
                        svg_code: a.svg_code || '',
                        fallback_image_url: a.fallback_image_url || '',
                        total: 0,
                        correct: 0,
                        wrong: 0,
                        mcCounts: new Map(), // canonical option text -> { text, count, isCorrect }
                        tfCorrect: [0, 0, 0, 0],
                        shortWrongCounts: new Map()
                    });
                }

                const st = qStatsMap.get(qKey);
                st.total += 1;
                if (a.isCorrect) st.correct += 1;
                else st.wrong += 1;

                if ((a.qType || 'multiple_choice') === 'multiple_choice') {
                    const optsArr = Array.isArray(a.options) ? a.options : [];
                    optsArr.forEach((opt, oIdx) => {
                        const rawOpt = (typeof opt === 'object' && opt !== null) ? (opt.text || '') : String(opt || '');
                        const canon = stripOptionPrefix(rawOpt);
                        if (!canon) return;
                        if (!st.mcCounts.has(canon)) {
                            st.mcCounts.set(canon, { text: canon, count: 0, isCorrect: oIdx === a.correctOption });
                        } else if (oIdx === a.correctOption) {
                            st.mcCounts.get(canon).isCorrect = true;
                        }
                    });
                    if (typeof a.userChoice === 'number' && optsArr[a.userChoice] !== undefined) {
                        const pickedRaw = (typeof optsArr[a.userChoice] === 'object' && optsArr[a.userChoice] !== null)
                            ? (optsArr[a.userChoice].text || '')
                            : String(optsArr[a.userChoice] || '');
                        const canon = stripOptionPrefix(pickedRaw);
                        if (canon) {
                            if (!st.mcCounts.has(canon)) {
                                st.mcCounts.set(canon, { text: canon, count: 0, isCorrect: a.userChoice === a.correctOption });
                            }
                            st.mcCounts.get(canon).count += 1;
                        }
                    }
                } else if (a.qType === 'true_false') {
                    const stmts = Array.isArray(a.options) ? a.options : [];
                    const uMap = (a.userChoice && typeof a.userChoice === 'object') ? a.userChoice : {};
                    stmts.forEach((item, sIdx) => {
                        const exp = (typeof item === 'object' && item !== null && item.is_correct !== undefined)
                            ? (item.is_correct === true || item.is_correct === 'true')
                            : (Array.isArray(a.correctOption) ? (a.correctOption[sIdx] == 1 || a.correctOption[sIdx] === true) : false);
                        if ((uMap[sIdx] === true || uMap[sIdx] === false) && (uMap[sIdx] === true) === exp) {
                            st.tfCorrect[sIdx] = (st.tfCorrect[sIdx] || 0) + 1;
                        }
                    });
                } else if (a.qType === 'short_answer' && !a.isCorrect) {
                    const ansStr = String(a.userChoice ?? '').trim() || '(trống)';
                    st.shortWrongCounts.set(ansStr, (st.shortWrongCounts.get(ansStr) || 0) + 1);
                }
            });
        });

        const list = Array.from(qStatsMap.values()).sort((a, b) => {
            const ra = a.total ? a.wrong / a.total : 0;
            const rb = b.total ? b.wrong / b.total : 0;
            if (Math.abs(rb - ra) > 0.001) return rb - ra;
            return b.wrong - a.wrong;
        });

        if (!list.length) {
            container.innerHTML = '<div style="text-align:center;color:#94A3B8;padding:28px;">Các bài nộp chưa có dữ liệu chi tiết từng câu.</div>';
            return;
        }

        const headerHtml = `
            <div class="sr-summary-bar">
                <span><i class="fa-solid fa-chart-simple" style="color:#4F46E5;"></i> Thống kê trên <b>${stuSubs.length}</b>/${students.length || stuSubs.length} học sinh đã nộp · Sắp xếp theo <b>tỷ lệ sai cao nhất</b></span>
            </div>
        `;

        const cardsHtml = list.map((st, rank) => {
            const wrongPct = st.total ? Math.round((st.wrong / st.total) * 100) : 0;
            const correctPct = 100 - wrongPct;
            const rankBadge = st.wrong > 0 && rank < 3
                ? `<span class="sr-badge bad">#${rank + 1} Hay sai</span>`
                : `<span class="sr-badge slate">#${rank + 1}</span>`;

            let distHtml = '';
            if (st.qType === 'multiple_choice' && st.mcCounts.size > 0) {
                const entries = Array.from(st.mcCounts.values()).sort((a, b) => b.count - a.count);
                distHtml = `<div style="margin-top:8px;display:flex;flex-direction:column;gap:5px;">
                    ${entries.map(e => {
                        const pct = st.total ? Math.round((e.count / st.total) * 100) : 0;
                        const barColor = e.isCorrect ? '#10B981' : (e.count > 0 ? '#EF4444' : '#CBD5E1');
                        return `
                            <div style="display:flex;align-items:center;gap:8px;font-size:0.78rem;">
                                <span class="math-render" style="min-width:140px;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${e.isCorrect ? '#166534' : '#334155'};font-weight:${e.isCorrect ? '700' : '500'};" title="${escapeHtml(e.text)}">
                                    ${e.isCorrect ? '✓ ' : ''}${escapeHtml(e.text)}
                                </span>
                                <div class="sr-bar-track"><div class="sr-bar-fill" style="width:${pct}%;background:${barColor};"></div></div>
                                <span style="min-width:64px;text-align:right;font-weight:700;color:#475569;">${e.count} HS (${pct}%)</span>
                            </div>
                        `;
                    }).join('')}
                </div>`;
            } else if (st.qType === 'true_false') {
                const letters = ['a', 'b', 'c', 'd'];
                distHtml = `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
                    ${letters.map((l, idx) => {
                        const c = st.tfCorrect[idx] || 0;
                        const pct = st.total ? Math.round((c / st.total) * 100) : 0;
                        return `<span class="sr-badge ${pct >= 60 ? 'ok' : 'warn'}">Ý ${l}): ${c}/${st.total} đúng (${pct}%)</span>`;
                    }).join('')}
                </div>`;
            } else if (st.qType === 'short_answer' && st.shortWrongCounts.size > 0) {
                const topWrong = Array.from(st.shortWrongCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
                distHtml = `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:0.78rem;">
                    <span style="color:#64748B;font-weight:600;">Đáp số sai hay gặp:</span>
                    ${topWrong.map(([val, cnt]) => `<span class="sr-badge bad">${escapeHtml(val)} (${cnt} HS)</span>`).join('')}
                </div>`;
            }

            return `
                <div class="sr-stat-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                        <div style="display:flex;align-items:center;gap:6px;">
                            ${rankBadge}
                            <strong style="font-size:0.86rem;">Câu ${st.qIndex + 1}</strong>
                        </div>
                        <div style="display:flex;align-items:center;gap:10px;font-size:0.78rem;">
                            <span style="color:#DC2626;font-weight:700;">Sai: ${st.wrong}/${st.total} (${wrongPct}%)</span>
                            <span style="color:#059669;font-weight:700;">Đúng: ${st.correct}/${st.total} (${correctPct}%)</span>
                        </div>
                    </div>
                    <div class="sr-bar-track" style="margin-bottom:8px;height:6px;">
                        <div class="sr-bar-fill" style="width:${wrongPct}%;background:#EF4444;"></div>
                    </div>
                    <div class="sr-q-stem math-render" style="font-size:0.86rem;">${renderQuestionBody(st)}</div>
                    ${distHtml}
                </div>
            `;
        }).join('');

        container.innerHTML = headerHtml + cardsHtml;
        renderMathAndDiagrams(container);
    }

    global.SubmissionReview = {
        canRevealAnswers,
        extractViolationInfo,
        enrichSubmissions,
        renderAttemptDetail,
        renderQuestionStats,
        fmtDateTime,
        fmtDuration
    };
})(typeof window !== 'undefined' ? window : this);
