// ============================================================================
// TOAN SMART - EXAM FULLSCREEN & ANTI-EXIT GUARD
// Ho tro che do lam bai toan man hinh, chong roi tab/cua so va xac nhan nop bai
// ============================================================================
(function (global) {
    'use strict';

    const state = {
        active: false,
        strict: false,
        maxViolations: 0,
        violations: [],
        isBlocked: false,
        leftAt: 0,
        activeEntry: null,
        graceUntil: 0,
        blurTimer: null,
        autoSubmitTimer: null,
        onViolation: null,
        onMaxViolations: null,
        onFocusChange: null,
        listenersAttached: false,
        focusListenerAttached: false
    };

    function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function ensureStyles() {
        if (document.getElementById('examFullscreenGuardStyles')) return;
        const st = document.createElement('style');
        st.id = 'examFullscreenGuardStyles';
        st.textContent = `
            body.study-fullscreen-active header,
            body.study-fullscreen-active #studySidebar,
            body.study-fullscreen-active .study-sidebar-backdrop,
            body.study-fullscreen-active .study-mobile-topbar,
            body.study-fullscreen-active #studyBreadcrumb,
            body.study-fullscreen-active .study-nav-bar { display: none !important; }
            body.study-fullscreen-active .study-container { margin-top: 0 !important; padding-top: 0 !important; min-height: 100vh !important; }
            body.study-fullscreen-active .study-main { margin-left: 0 !important; width: 100% !important; height: 100vh !important; padding: 18px 14px !important; background: #F8FAFC !important; overflow-y: auto !important; }
            body.study-fullscreen-active .study-viewer-card { max-width: 960px; margin: 0 auto; padding: 20px 22px; border-radius: 16px; border: 1px solid #E2E8F0; box-shadow: 0 6px 24px rgba(15, 23, 42, 0.06); }
            #examFocusGuardOverlay { position: fixed; inset: 0; z-index: 2500; background: #F8FAFC; display: none; align-items: center; justify-content: center; padding: 20px; font-family: 'Be Vietnam Pro', sans-serif; }
            #examFocusGuardOverlay.open { display: flex; }
            .efg-card { background: #FFF; border: 1px solid #E2E8F0; border-radius: 18px; max-width: 480px; width: 100%; padding: 28px 24px; text-align: center; box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14); }
            .efg-icon { width: 62px; height: 62px; border-radius: 50%; margin: 0 auto 14px; display: inline-flex; align-items: center; justify-content: center; font-size: 1.7rem; background: #FEE2E2; color: #DC2626; }
            .efg-icon.warn { background: #FEF3C7; color: #D97706; }
            .efg-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 20px; border-radius: 10px; border: none; font: 700 0.9rem 'Be Vietnam Pro', sans-serif; cursor: pointer; text-decoration: none; transition: transform 0.15s ease, background-color 0.15s ease; }
            .efg-btn.primary { background: #4F46E5; color: #FFF; }
            .efg-btn.primary:hover { background: #4338CA; }
            .efg-btn.danger { background: #DC2626; color: #FFF; }
            .efg-btn.secondary { background: #F1F5F9; color: #334155; border: 1px solid #CBD5E1; }
            .efg-pill { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; font-size: 0.76rem; font-weight: 700; white-space: nowrap; }
            .efg-pill.ok { background: #DCFCE7; color: #166534; border: 1px solid #86EFAC; }
            .efg-pill.warn { background: #FEF3C7; color: #92400E; border: 1px solid #FDE68A; }
            .efg-pill.danger { background: #FEE2E2; color: #991B1B; border: 1px solid #FCA5A5; }
            .efg-fs-btn { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; border: 1px solid #CBD5E1; background: #FFF; color: #334155; font: 700 0.76rem 'Be Vietnam Pro', sans-serif; cursor: pointer; transition: background-color 0.15s ease, border-color 0.15s ease; }
            .efg-fs-btn:hover { background: #EEF2FF; border-color: #818CF8; color: #4338CA; }
            .efg-fs-btn.active { background: #4F46E5; border-color: #4F46E5; color: #FFF; }
            #examConfirmSubmitModal { position: fixed; inset: 0; z-index: 2600; background: rgba(15, 23, 42, 0.55); display: none; align-items: center; justify-content: center; padding: 16px; font-family: 'Be Vietnam Pro', sans-serif; }
            #examConfirmSubmitModal.open { display: flex; }
            .efg-gate-card { max-width: 560px; margin: 18px auto; background: #FFF; border: 1px solid #E2E8F0; border-radius: 18px; padding: 28px 24px; text-align: center; box-shadow: 0 8px 26px rgba(15, 23, 42, 0.05); }
            .efg-gate-rules { text-align: left; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 12px 14px; margin: 16px 0 20px; font-size: 0.86rem; color: #334155; line-height: 1.55; }
            .efg-gate-rules li { margin: 4px 0; }
        `;
        document.head.appendChild(st);
    }

    function supportsNativeFullscreen() {
        const el = document.documentElement;
        return Boolean(el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen);
    }

    function isNativeFullscreen() {
        return Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    }

    async function enterFullscreen(lockEscape) {
        ensureStyles();
        state.graceUntil = Date.now() + 900;
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu) navMenu.classList.remove('active');
        const sb = document.getElementById('studySidebar');
        if (sb) sb.classList.remove('mobile-open');
        const bd = document.getElementById('studySidebarBackdrop');
        if (bd) bd.classList.remove('open');
        document.body.classList.remove('mobile-nav-open', 'mobile-sidebar-open');
        document.body.classList.add('study-fullscreen-active');
        const el = document.documentElement;
        try {
            if (!isNativeFullscreen()) {
                if (el.requestFullscreen) await el.requestFullscreen();
                else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
                else if (el.msRequestFullscreen) el.msRequestFullscreen();
            }
        } catch (_) {}
        if (lockEscape && navigator.keyboard && typeof navigator.keyboard.lock === 'function') {
            navigator.keyboard.lock(['Escape']).catch(() => {});
        }
        state.graceUntil = Date.now() + 600;
    }

    function exitFullscreen() {
        if (navigator.keyboard && typeof navigator.keyboard.unlock === 'function') {
            try { navigator.keyboard.unlock(); } catch (_) {}
        }
        document.body.classList.remove('study-fullscreen-active');
        try {
            if (isNativeFullscreen()) {
                if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
                else if (document.msExitFullscreen) document.msExitFullscreen();
            }
        } catch (_) {}
    }

    function ensureOverlay() {
        ensureStyles();
        let ov = document.getElementById('examFocusGuardOverlay');
        if (ov) return ov;
        ov = document.createElement('div');
        ov.id = 'examFocusGuardOverlay';
        ov.innerHTML = `
            <div class="efg-card">
                <div class="efg-icon" id="efgOvIcon"><i class="fa-solid fa-triangle-exclamation"></i></div>
                <h3 id="efgOvTitle" style="margin:0 0 8px;font-size:1.18rem;font-weight:800;color:#0F172A;">Phát hiện rời màn hình làm bài</h3>
                <p id="efgOvReason" style="margin:0 0 12px;font-size:0.9rem;color:#475569;line-height:1.5;"></p>
                <div id="efgOvCounter" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:#FEE2E2;color:#991B1B;font-size:0.8rem;font-weight:700;margin-bottom:18px;"></div>
                <div id="efgOvActions" style="display:flex;justify-content:center;">
                    <button type="button" class="efg-btn primary" id="efgBtnResume"><i class="fa-solid fa-expand"></i> Quay lại toàn màn hình để tiếp tục</button>
                </div>
            </div>
        `;
        document.body.appendChild(ov);
        document.getElementById('efgBtnResume').onclick = async () => {
            if (!state.active || !state.strict) return;
            if (state.maxViolations > 0 && state.violations.length >= state.maxViolations) return;
            if (state.activeEntry && state.leftAt) {
                state.activeEntry.duration_seconds = Math.max(1, Math.round((Date.now() - state.leftAt) / 1000));
            }
            state.activeEntry = null;
            state.leftAt = 0;
            await enterFullscreen(true);
            ov.classList.remove('open');
            state.isBlocked = false;
            if (typeof state.onViolation === 'function') {
                state.onViolation(state.violations.length, [...state.violations]);
            }
        };
        return ov;
    }

    function showViolationOverlay(reason, isMaxReached) {
        const ov = ensureOverlay();
        const cnt = state.violations.length;
        const limitText = state.maxViolations > 0 ? `${cnt} / ${state.maxViolations} lần cho phép` : `${cnt} lần`;
        document.getElementById('efgOvReason').textContent = reason;
        document.getElementById('efgOvCounter').textContent = `Số lần rời màn hình: ${limitText}`;
        const titleEl = document.getElementById('efgOvTitle');
        const actionsEl = document.getElementById('efgOvActions');
        if (isMaxReached) {
            titleEl.textContent = 'Đã vượt quá số lần rời màn hình cho phép!';
            actionsEl.innerHTML = '<span style="font-size:0.86rem;font-weight:700;color:#DC2626;"><i class="fa-solid fa-spinner fa-spin"></i> Hệ thống đang tự động nộp bài...</span>';
        } else {
            titleEl.textContent = 'Phát hiện rời màn hình làm bài';
            const btn = document.getElementById('efgBtnResume');
            if (btn) btn.style.display = 'inline-flex';
        }
        ov.classList.add('open');
    }

    function triggerViolation(type, reason) {
        if (!state.active || !state.strict || state.isBlocked) return;
        if (Date.now() < state.graceUntil) return;

        state.isBlocked = true;
        state.leftAt = Date.now();
        const entry = {
            type,
            reason,
            at: new Date().toISOString(),
            duration_seconds: 0
        };
        state.activeEntry = entry;
        state.violations.push(entry);

        const maxReached = state.maxViolations > 0 && state.violations.length >= state.maxViolations;
        showViolationOverlay(reason, maxReached);

        if (typeof state.onViolation === 'function') {
            state.onViolation(state.violations.length, [...state.violations]);
        }

        if (maxReached) {
            const snapshot = [...state.violations];
            const cb = state.onMaxViolations;
            if (state.autoSubmitTimer) clearTimeout(state.autoSubmitTimer);
            state.autoSubmitTimer = setTimeout(() => {
                stop();
                if (typeof cb === 'function') cb(snapshot);
            }, 1200);
        }
    }

    function handleFullscreenChange() {
        if (!state.active) return;
        if (!state.strict) {
            if (!isNativeFullscreen() && document.body.classList.contains('study-fullscreen-active')) {
                document.body.classList.remove('study-fullscreen-active');
                if (typeof state.onFocusChange === 'function') state.onFocusChange(false);
            }
            return;
        }
        if (supportsNativeFullscreen() && !isNativeFullscreen()) {
            triggerViolation('exit_fullscreen', 'Bạn vừa thoát khỏi chế độ toàn màn hình.');
        }
    }

    function handleVisibilityChange() {
        if (!state.active || !state.strict) return;
        if (document.hidden) {
            triggerViolation('tab_switch', 'Bạn vừa chuyển sang tab hoặc ứng dụng khác.');
        }
    }

    function handleWindowBlur() {
        if (!state.active || !state.strict) return;
        if (state.blurTimer) clearTimeout(state.blurTimer);
        state.blurTimer = setTimeout(() => {
            if (!state.active || !state.strict || state.isBlocked) return;
            if (Date.now() < state.graceUntil) return;
            if (!document.hasFocus()) {
                triggerViolation('window_blur', 'Bạn vừa rời khỏi cửa sổ làm bài.');
            }
        }, 180);
    }

    function handleBeforeUnload(e) {
        if (!state.active || !state.strict) return;
        e.preventDefault();
        e.returnValue = '';
    }

    function handleKeydown(e) {
        if (!state.active || !state.strict) return;
        const k = (e.key || '').toLowerCase();
        if (k === 'f5' || ((e.ctrlKey || e.metaKey) && k === 'r')) {
            e.preventDefault();
        }
    }

    function attachStrictListeners() {
        if (state.listenersAttached) return;
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleWindowBlur);
        window.addEventListener('beforeunload', handleBeforeUnload);
        window.addEventListener('keydown', handleKeydown);
        state.listenersAttached = true;
    }

    function detachStrictListeners() {
        if (!state.listenersAttached) return;
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
        document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('blur', handleWindowBlur);
        window.removeEventListener('beforeunload', handleBeforeUnload);
        window.removeEventListener('keydown', handleKeydown);
        state.listenersAttached = false;
    }

    function attachFocusListener() {
        if (state.focusListenerAttached) return;
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        state.focusListenerAttached = true;
    }

    function detachFocusListener() {
        if (!state.focusListenerAttached) return;
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
        document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
        state.focusListenerAttached = false;
    }

    function stop() {
        if (state.blurTimer) { clearTimeout(state.blurTimer); state.blurTimer = null; }
        if (state.autoSubmitTimer) { clearTimeout(state.autoSubmitTimer); state.autoSubmitTimer = null; }
        state.active = false;
        state.strict = false;
        state.isBlocked = false;
        state.activeEntry = null;
        state.leftAt = 0;
        state.onViolation = null;
        state.onMaxViolations = null;
        state.onFocusChange = null;
        detachStrictListeners();
        detachFocusListener();
        const ov = document.getElementById('examFocusGuardOverlay');
        if (ov) ov.classList.remove('open');
        const cm = document.getElementById('examConfirmSubmitModal');
        if (cm) cm.classList.remove('open');
        exitFullscreen();
    }

    function startStrict(opts = {}) {
        ensureStyles();
        detachFocusListener();
        state.active = true;
        state.strict = true;
        state.maxViolations = Math.max(0, Number(opts.maxViolations) || 0);
        state.violations = Array.isArray(opts.initialViolations) ? [...opts.initialViolations] : [];
        state.isBlocked = false;
        state.activeEntry = null;
        state.leftAt = 0;
        state.onViolation = opts.onViolation || null;
        state.onMaxViolations = opts.onMaxViolations || null;
        attachStrictListeners();
    }

    function isFocusActive() {
        return document.body.classList.contains('study-fullscreen-active');
    }

    async function toggleFocusFullscreen(onChange) {
        if (state.active && state.strict) return true;
        state.onFocusChange = onChange || null;
        if (isFocusActive()) {
            state.active = false;
            detachFocusListener();
            exitFullscreen();
            if (typeof onChange === 'function') onChange(false);
            return false;
        }
        state.active = true;
        state.strict = false;
        attachFocusListener();
        await enterFullscreen(false);
        const nowActive = isFocusActive();
        if (typeof onChange === 'function') onChange(nowActive);
        return nowActive;
    }

    function renderPreStartGate(container, opts = {}) {
        if (!container) return;
        ensureStyles();
        const isResume = Boolean(opts.isResume);
        const maxV = Math.max(0, Number(opts.maxViolations) || 0);
        const existingV = Math.max(0, Number(opts.existingViolationCount) || 0);
        const timeMin = Math.max(0, Number(opts.timeLimitMinutes) || 0);
        const qCount = Math.max(0, Number(opts.questionCount) || 0);
        const backUrl = opts.backUrl || 'student-classes.html';

        container.innerHTML = `
            <div class="efg-gate-card">
                <div class="efg-icon ${isResume ? 'warn' : ''}" style="${isResume ? '' : 'background:#EEF2FF;color:#4F46E5;'}">
                    <i class="fa-solid ${isResume ? 'fa-shield-halved' : 'fa-expand'}"></i>
                </div>
                <h2 style="margin:0 0 6px;font-size:1.3rem;font-weight:800;color:#0F172A;background:none;-webkit-text-fill-color:#0F172A;">
                    ${isResume ? 'Quay lại toàn màn hình để tiếp tục' : esc(opts.title || 'Sẵn sàng làm bài')}
                </h2>
                <p style="margin:0;color:#64748B;font-size:0.88rem;">
                    ${qCount ? `<b>${qCount} câu hỏi</b>` : ''}
                    ${timeMin > 0 ? ` · Thời gian: <b>${timeMin} phút</b>` : ' · Không giới hạn thời gian'}
                    ${existingV > 0 ? ` · Đã ghi nhận: <b style="color:#DC2626">${existingV} lần rời màn hình</b>` : ''}
                </p>
                <ul class="efg-gate-rules">
                    <li><i class="fa-solid fa-expand" style="color:#4F46E5"></i> Bài làm yêu cầu bật <b>Toàn màn hình</b> trong suốt quá trình làm bài.</li>
                    <li><i class="fa-solid fa-eye" style="color:#D97706"></i> Nếu bạn chuyển tab, mở cửa sổ khác hoặc thoát toàn màn hình, hệ thống sẽ <b>che đề và ghi nhận số lần rời màn hình</b> gửi cho giáo viên.</li>
                    <li><i class="fa-solid fa-bolt" style="color:#DC2626"></i> ${maxV > 0 ? `Vượt quá <b>${maxV} lần</b> rời màn hình, hệ thống sẽ <b>tự động nộp bài</b>.` : 'Mọi lần rời màn hình đều được lưu trong lịch sử bài nộp.'}</li>
                </ul>
                <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
                    <a href="${esc(backUrl)}" class="efg-btn secondary"><i class="fa-solid fa-arrow-left"></i> Quay lại</a>
                    <button type="button" class="efg-btn primary" id="efgGateStartBtn">
                        <i class="fa-solid fa-play"></i> ${isResume ? 'Quay lại toàn màn hình để tiếp tục' : 'Bắt đầu làm bài (Toàn màn hình)'}
                    </button>
                </div>
            </div>
        `;

        const startBtn = document.getElementById('efgGateStartBtn');
        if (startBtn) {
            startBtn.onclick = async () => {
                startBtn.disabled = true;
                await enterFullscreen(true);
                startStrict({
                    maxViolations: maxV,
                    initialViolations: Array.isArray(opts.initialViolations) ? opts.initialViolations : [],
                    onViolation: opts.onViolation,
                    onMaxViolations: opts.onMaxViolations
                });
                if (typeof opts.onStart === 'function') opts.onStart();
            };
        }
    }

    function confirmSubmit(opts = {}) {
        ensureStyles();
        return new Promise((resolve) => {
            let modal = document.getElementById('examConfirmSubmitModal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'examConfirmSubmitModal';
                modal.innerHTML = `
                    <div class="efg-card" style="max-width:430px;">
                        <div class="efg-icon" style="background:#EEF2FF;color:#4F46E5;width:54px;height:54px;font-size:1.4rem;"><i class="fa-solid fa-paper-plane"></i></div>
                        <h3 id="efgCfTitle" style="margin:0 0 8px;font-size:1.1rem;font-weight:800;color:#0F172A;"></h3>
                        <p id="efgCfMsg" style="margin:0 0 18px;font-size:0.88rem;color:#475569;line-height:1.5;"></p>
                        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
                            <button type="button" class="efg-btn secondary" id="efgCfCancel"></button>
                            <button type="button" class="efg-btn primary" id="efgCfOk" style="background:#10B981;"></button>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);
            }
            document.getElementById('efgCfTitle').textContent = opts.title || 'Xác nhận nộp bài';
            document.getElementById('efgCfMsg').textContent = opts.message || 'Bạn chắc chắn muốn nộp bài ngay?';
            const okBtn = document.getElementById('efgCfOk');
            const cancelBtn = document.getElementById('efgCfCancel');
            okBtn.textContent = opts.confirmText || 'Nộp bài ngay';
            cancelBtn.textContent = opts.cancelText || 'Tiếp tục làm bài';

            const cleanup = (ans) => {
                modal.classList.remove('open');
                okBtn.onclick = null;
                cancelBtn.onclick = null;
                resolve(ans);
            };
            okBtn.onclick = () => cleanup(true);
            cancelBtn.onclick = () => cleanup(false);
            modal.classList.add('open');
        });
    }

    function getState() {
        return {
            active: state.active,
            strict: state.strict,
            violationCount: state.violations.length,
            violations: [...state.violations]
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ensureStyles);
    } else {
        ensureStyles();
    }

    global.ExamFullscreenGuard = {
        enterFullscreen,
        exitFullscreen,
        toggleFocusFullscreen,
        isFocusActive,
        renderPreStartGate,
        startStrict,
        confirmSubmit,
        stop,
        getState
    };
})(typeof window !== 'undefined' ? window : this);
