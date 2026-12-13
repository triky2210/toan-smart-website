/**
 * ==============================================================================
 * TOAN SMART - MODULE QUAN LY GEMINI API KEY DUNG CHUNG
 * Dong bo giua js/local-secrets.js (dev-server.py), localStorage va window.CONFIG.
 * ==============================================================================
 */
(function (global) {
    'use strict';

    const LS_KEY = 'toan_smart_gemini_api_key';
    const LS_MODEL = 'toan_smart_gemini_model';
    const LS_UPDATED_AT = 'toan_smart_gemini_updated_at';
    const DEFAULT_MODEL = 'gemini-flash-lite-latest';
    const MODEL_PRIORITY = [
        'gemini-flash-lite-latest',
        'gemini-3.5-flash-lite',
        'gemini-3.1-flash-lite-preview',
        'gemini-3.5-flash',
        'gemini-3-flash-preview',
        'gemini-flash-latest',
        'gemini-pro-latest'
    ];

    let localServerAvailable = null; // null = unknown, true = dev-server.py, false = static host
    let pendingEnsureResolver = null;
    let currentEnsureReason = '';

    function safeGetStorage(key) {
        try {
            return global.localStorage ? (global.localStorage.getItem(key) || '') : '';
        } catch (e) {
            return '';
        }
    }

    function safeSetStorage(key, value) {
        try {
            if (!global.localStorage) return;
            if (value === '' || value === null || typeof value === 'undefined') {
                global.localStorage.removeItem(key);
            } else {
                global.localStorage.setItem(key, String(value));
            }
        } catch (e) {
            console.warn('[GeminiKeyManager] Khong the ghi localStorage:', e);
        }
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function reflectToConfig(key, model) {
        global.CONFIG = global.CONFIG || {};
        global.CONFIG.geminiApiKey = key || '';
        global.CONFIG.geminiModel = model || DEFAULT_MODEL;
    }

    function syncFromSources() {
        const fileSecrets = (global.TOAN_SMART_LOCAL_SECRETS && typeof global.TOAN_SMART_LOCAL_SECRETS === 'object')
            ? global.TOAN_SMART_LOCAL_SECRETS
            : {};
        const fileKey = String(fileSecrets.geminiApiKey || '').trim();
        const fileModel = String(fileSecrets.geminiModel || '').trim();
        const fileTs = Number(fileSecrets.updatedAt || 0) || 0;

        let lsKey = safeGetStorage(LS_KEY).trim();
        let lsModel = safeGetStorage(LS_MODEL).trim();
        let lsTs = Number(safeGetStorage(LS_UPDATED_AT) || 0) || 0;

        if (fileTs > lsTs) {
            lsKey = fileKey;
            lsModel = fileModel;
            lsTs = fileTs;
            safeSetStorage(LS_KEY, lsKey);
            safeSetStorage(LS_MODEL, lsModel);
            safeSetStorage(LS_UPDATED_AT, String(lsTs));
        } else if (!lsKey && fileKey) {
            lsKey = fileKey;
            lsModel = fileModel;
            safeSetStorage(LS_KEY, lsKey);
            if (lsModel) safeSetStorage(LS_MODEL, lsModel);
            if (fileTs > 0) safeSetStorage(LS_UPDATED_AT, String(fileTs));
        }

        reflectToConfig(lsKey, lsModel || DEFAULT_MODEL);
        return { apiKey: lsKey, model: lsModel || DEFAULT_MODEL, updatedAt: lsTs };
    }

    function getApiKey() {
        const lsKey = safeGetStorage(LS_KEY).trim();
        if (lsKey) return lsKey;
        const fileKey = String((global.TOAN_SMART_LOCAL_SECRETS && global.TOAN_SMART_LOCAL_SECRETS.geminiApiKey) || '').trim();
        if (fileKey) return fileKey;
        const cfgKey = String((global.CONFIG && global.CONFIG.geminiApiKey) || '').trim();
        return cfgKey;
    }

    function getModel() {
        const lsModel = safeGetStorage(LS_MODEL).trim();
        if (lsModel) return lsModel;
        const fileModel = String((global.TOAN_SMART_LOCAL_SECRETS && global.TOAN_SMART_LOCAL_SECRETS.geminiModel) || '').trim();
        if (fileModel) return fileModel;
        const cfgModel = String((global.CONFIG && global.CONFIG.geminiModel) || '').trim();
        return cfgModel || DEFAULT_MODEL;
    }

    function getCandidateModels(extraModels) {
        const ordered = [];
        const add = (m) => {
            const clean = String(m || '').trim();
            if (clean && !ordered.includes(clean)) ordered.push(clean);
        };
        add(getModel());
        [
            'gemini-flash-lite-latest',
            'gemini-3.5-flash-lite',
            'gemini-3.1-flash-lite-preview',
            'gemini-3.5-flash',
            'gemini-3-flash-preview',
            'gemini-flash-latest'
        ].forEach(add);
        if (Array.isArray(extraModels)) {
            extraModels.forEach(add);
        }
        return ordered;
    }

    function isConfigured() {
        return getApiKey().trim().length >= 15;
    }

    async function checkLocalServerHealth() {
        if (typeof global.fetch !== 'function') {
            localServerAvailable = false;
            return false;
        }
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 1200) : null;
        try {
            const res = await fetch('/__local/health', {
                method: 'GET',
                cache: 'no-store',
                signal: controller ? controller.signal : undefined
            });
            if (res.ok) {
                const data = await res.json().catch(() => null);
                localServerAvailable = Boolean(data && data.ok);
            } else {
                localServerAvailable = false;
            }
        } catch (e) {
            localServerAvailable = false;
        } finally {
            if (timer) clearTimeout(timer);
        }
        refreshStorageHintInModal();
        return localServerAvailable;
    }

    async function persistSecrets(key, model) {
        const cleanKey = String(key || '').trim();
        const cleanModel = cleanKey ? String(model || getModel() || DEFAULT_MODEL).trim() : '';
        const updatedAt = Date.now();

        safeSetStorage(LS_KEY, cleanKey);
        safeSetStorage(LS_MODEL, cleanModel);
        safeSetStorage(LS_UPDATED_AT, String(updatedAt));

        global.TOAN_SMART_LOCAL_SECRETS = {
            geminiApiKey: cleanKey,
            geminiModel: cleanModel,
            updatedAt: updatedAt
        };
        reflectToConfig(cleanKey, cleanModel || DEFAULT_MODEL);
        updateAllStatusBadges();

        let savedToFile = false;
        if (typeof global.fetch === 'function') {
            try {
                const res = await fetch('/__local/save-secrets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        geminiApiKey: cleanKey,
                        geminiModel: cleanModel,
                        updatedAt: updatedAt
                    })
                });
                if (res.ok) {
                    const data = await res.json().catch(() => null);
                    savedToFile = Boolean(data && data.ok && data.savedToFile);
                    localServerAvailable = true;
                }
            } catch (e) {
                savedToFile = false;
            }
        }
        refreshStorageHintInModal();
        return { savedToFile, updatedAt };
    }

    function ensureInjectedUI() {
        if (!document.getElementById('geminiKeyManagerStyles')) {
            const style = document.createElement('style');
            style.id = 'geminiKeyManagerStyles';
            style.textContent = `
                #geminiKeyModal.gkm-modal {
                    display: none;
                    position: fixed;
                    inset: 0;
                    z-index: 1090;
                    background: rgba(15, 23, 42, 0.58);
                    backdrop-filter: blur(4px);
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    box-sizing: border-box;
                }
                #geminiKeyModal.gkm-modal.active {
                    display: flex;
                }
                #geminiKeyModal .gkm-dialog {
                    width: 100%;
                    max-width: 540px;
                    background: #FFFFFF;
                    border-radius: 18px;
                    padding: 22px 24px;
                    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
                    border: 1px solid #E2E8F0;
                    box-sizing: border-box;
                    font-family: inherit;
                    color: #1E293B;
                    max-height: 92vh;
                    overflow-y: auto;
                }
                #geminiKeyModal .gkm-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    border-bottom: 1px solid #E2E8F0;
                    padding-bottom: 12px;
                    margin-bottom: 14px;
                }
                #geminiKeyModal .gkm-title {
                    margin: 0;
                    font-size: 1.12rem;
                    font-weight: 800;
                    color: #0F172A;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                #geminiKeyModal .gkm-close {
                    border: none;
                    background: #F1F5F9;
                    color: #475569;
                    width: 32px;
                    height: 32px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-size: 1.05rem;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                }
                #geminiKeyModal .gkm-close:hover {
                    background: #E2E8F0;
                    color: #0F172A;
                }
                #geminiKeyModal .gkm-meta-row {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-bottom: 12px;
                }
                #geminiKeyModal .gkm-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 0.78rem;
                    font-weight: 700;
                    padding: 5px 10px;
                    border-radius: 999px;
                    background: #F8FAFC;
                    border: 1px solid #E2E8F0;
                    color: #334155;
                }
                #geminiKeyModal .gkm-pill.is-file {
                    background: #ECFDF5;
                    border-color: #A7F3D0;
                    color: #065F46;
                }
                #geminiKeyModal .gkm-reason {
                    display: none;
                    background: #EEF2FF;
                    border: 1px solid #C7D2FE;
                    color: #3730A3;
                    border-radius: 10px;
                    padding: 10px 12px;
                    font-size: 0.85rem;
                    font-weight: 600;
                    margin-bottom: 12px;
                }
                #geminiKeyModal .gkm-info-box {
                    background: #F0FDF4;
                    border: 1px solid #BBF7D0;
                    border-radius: 12px;
                    padding: 12px 14px;
                    margin-bottom: 14px;
                    font-size: 0.84rem;
                    color: #166534;
                    line-height: 1.48;
                }
                #geminiKeyModal .gkm-input-wrap {
                    position: relative;
                }
                #geminiKeyModal #geminiApiKeyInput {
                    width: 100%;
                    padding: 11px 42px 11px 14px;
                    border: 1.5px solid #CBD5E1;
                    border-radius: 10px;
                    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                    font-size: 0.9rem;
                    box-sizing: border-box;
                    color: #0F172A;
                    background: #FFFFFF;
                }
                #geminiKeyModal #geminiApiKeyInput:focus {
                    outline: none;
                    border-color: #6366F1;
                    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.14);
                }
                #geminiKeyModal .gkm-eye-btn {
                    position: absolute;
                    right: 10px;
                    top: 50%;
                    transform: translateY(-50%);
                    border: none;
                    background: none;
                    color: #64748B;
                    cursor: pointer;
                    padding: 4px 6px;
                }
                #geminiKeyModal .gkm-status {
                    display: none;
                    margin-top: 12px;
                    margin-bottom: 6px;
                    padding: 10px 12px;
                    border-radius: 10px;
                    font-size: 0.84rem;
                    line-height: 1.45;
                    background: #F8FAFC;
                    border: 1px solid #E2E8F0;
                }
                #geminiKeyModal .gkm-footer {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 8px;
                    border-top: 1px solid #E2E8F0;
                    padding-top: 14px;
                    margin-top: 14px;
                }
                #geminiKeyModal .gkm-btn {
                    padding: 9px 16px;
                    border-radius: 9px;
                    font-weight: 700;
                    font-size: 0.86rem;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    border: 1px solid #CBD5E1;
                    background: #FFFFFF;
                    color: #334155;
                }
                #geminiKeyModal .gkm-btn:hover {
                    background: #F8FAFC;
                }
                #geminiKeyModal .gkm-btn-primary {
                    background: #4F46E5;
                    border-color: #4F46E5;
                    color: #FFFFFF;
                    padding: 9px 20px;
                }
                #geminiKeyModal .gkm-btn-primary:hover {
                    background: #4338CA;
                }
                #geminiKeyModal .gkm-btn-danger {
                    border-color: #FCA5A5;
                    color: #DC2626;
                    background: #FEF2F2;
                }
                #geminiKeyModal .gkm-btn-danger:hover {
                    background: #FEE2E2;
                }
            `;
            document.head.appendChild(style);
        }

        if (!document.getElementById('geminiKeyModal')) {
            const modal = document.createElement('div');
            modal.id = 'geminiKeyModal';
            modal.className = 'gkm-modal';
            modal.innerHTML = `
                <div class="gkm-dialog" role="dialog" aria-modal="true" aria-labelledby="gkmModalTitle">
                    <div class="gkm-header">
                        <h3 class="gkm-title" id="gkmModalTitle">
                            <i class="fa-solid fa-brain" style="color: #6366F1;"></i> Cấu hình Google Gemini AI
                        </h3>
                        <button type="button" class="gkm-close" id="btnCloseGeminiKeyModal" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
                    </div>

                    <div id="gkmReasonBanner" class="gkm-reason"></div>

                    <div class="gkm-meta-row">
                        <span class="gkm-pill" id="gkmStorageBadge">
                            <i class="fa-solid fa-hard-drive"></i> Đang kiểm tra chế độ lưu...
                        </span>
                        <span class="gkm-pill" id="gkmModelBadge">
                            <i class="fa-solid fa-microchip"></i> Model: ${escapeHtml(getModel())}
                        </span>
                    </div>

                    <div class="gkm-info-box">
                        <div style="font-weight: 700; margin-bottom: 3px; display: flex; align-items: center; gap: 6px;">
                            <i class="fa-solid fa-circle-check" style="color: #16A34A;"></i> Dùng chung toàn hệ thống (Import Studio, Quản lý câu hỏi, Question Family)
                        </div>
                        Google AI Studio cấp miễn phí 15 lượt/phút. Key được lưu ngay vào trình duyệt và tự ghi vào file cục bộ <code>js/local-secrets.js</code> (đã ẩn khỏi Git) khi chạy <code>dev-server.py</code>.
                    </div>

                    <div>
                        <label for="geminiApiKeyInput" style="display: block; font-weight: 700; margin-bottom: 6px; font-size: 0.86rem; color: #334155;">
                            Google Gemini API Key:
                        </label>
                        <div class="gkm-input-wrap">
                            <input type="password" id="geminiApiKeyInput" autocomplete="off" placeholder="Dán mã API Key dạng AIzaSy... vào đây">
                            <button type="button" class="gkm-eye-btn" id="btnToggleGeminiKeyEye" title="Hiện/ẩn API Key">
                                <i class="fa-solid fa-eye" id="toggleGeminiKeyEye"></i>
                            </button>
                        </div>
                        <div style="margin-top: 8px; font-size: 0.8rem; color: #64748B; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
                            <span>Chưa có key? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style="color: #4F46E5; font-weight: 700; text-decoration: underline;">Lấy API Key miễn phí tại Google AI Studio</a></span>
                            <button type="button" id="btnDownloadLocalSecrets" style="display: none; border: none; background: none; color: #4F46E5; font-weight: 700; cursor: pointer; padding: 0; font-size: 0.8rem; text-decoration: underline;">
                                Tải file local-secrets.js
                            </button>
                        </div>
                    </div>

                    <div id="geminiKeyStatusMsg" class="gkm-status"></div>

                    <div class="gkm-footer">
                        <button type="button" class="gkm-btn gkm-btn-danger" id="btnRemoveGeminiKey" style="display: none;">
                            <i class="fa-solid fa-trash-can"></i> Xóa Key
                        </button>
                        <div style="display: flex; gap: 8px; margin-left: auto;">
                            <button type="button" class="gkm-btn" id="btnCancelGeminiKeyModal">Đóng</button>
                            <button type="button" class="gkm-btn gkm-btn-primary" id="btnSaveGeminiKey">
                                <i class="fa-solid fa-floppy-disk"></i> Lưu &amp; Kiểm tra
                            </button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            modal.addEventListener('click', function (ev) {
                if (ev.target === modal) closeModal();
            });
            document.getElementById('btnCloseGeminiKeyModal').addEventListener('click', closeModal);
            document.getElementById('btnCancelGeminiKeyModal').addEventListener('click', closeModal);
            document.getElementById('btnToggleGeminiKeyEye').addEventListener('click', toggleVisibility);
            document.getElementById('btnSaveGeminiKey').addEventListener('click', saveAndTest);
            document.getElementById('btnRemoveGeminiKey').addEventListener('click', removeKey);
            document.getElementById('btnDownloadLocalSecrets').addEventListener('click', downloadLocalSecretsFile);
        }
    }

    function refreshStorageHintInModal() {
        const storageBadge = document.getElementById('gkmStorageBadge');
        const modelBadge = document.getElementById('gkmModelBadge');
        const downloadBtn = document.getElementById('btnDownloadLocalSecrets');

        if (modelBadge) {
            modelBadge.innerHTML = `<i class="fa-solid fa-microchip"></i> Model: ${escapeHtml(getModel())}`;
        }
        if (storageBadge) {
            if (localServerAvailable === true) {
                storageBadge.classList.add('is-file');
                storageBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Tự đồng bộ vào js/local-secrets.js + trình duyệt';
            } else if (localServerAvailable === false) {
                storageBadge.classList.remove('is-file');
                storageBadge.innerHTML = '<i class="fa-solid fa-browser"></i> Host tĩnh: lưu trong localStorage trình duyệt';
            } else {
                storageBadge.classList.remove('is-file');
                storageBadge.innerHTML = '<i class="fa-solid fa-hard-drive"></i> Đồng bộ js/local-secrets.js + trình duyệt';
            }
        }
        if (downloadBtn) {
            downloadBtn.style.display = (localServerAvailable === false && isConfigured()) ? 'inline' : 'none';
        }
    }

    function downloadLocalSecretsFile() {
        const payload = {
            geminiApiKey: getApiKey(),
            geminiModel: getModel(),
            updatedAt: Date.now()
        };
        const content = `// Đặt file này vào thư mục js/local-secrets.js để đồng bộ giữa mọi cổng/trình duyệt.\nwindow.TOAN_SMART_LOCAL_SECRETS = ${JSON.stringify(payload, null, 4)};\n`;
        const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'local-secrets.js';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function updateAllStatusBadges() {
        syncFromSources();
        const key = getApiKey();
        const model = getModel();
        const buttons = document.querySelectorAll('[data-gemini-key-btn], #btnGeminiConfig');

        buttons.forEach((btn) => {
            const label = btn.querySelector('#geminiKeyLabel') || btn.querySelector('.gemini-key-label') || btn;
            if (key && key.length >= 15) {
                label.innerHTML = '<i class="fa-solid fa-circle" style="color: #10B981; font-size: 0.65rem;"></i> Gemini AI: Đã kết nối';
                btn.style.background = '#ECFDF5';
                btn.style.borderColor = '#A7F3D0';
                btn.style.color = '#065F46';
                btn.title = `Đã lưu Gemini API Key (Model ưu tiên: ${model})`;
            } else {
                label.innerHTML = '<i class="fa-solid fa-key"></i> Cài đặt Gemini AI Key';
                btn.style.background = '#EEF2FF';
                btn.style.borderColor = '#C7D2FE';
                btn.style.color = '#4338CA';
                btn.title = 'Cấu hình Google Gemini AI Key dùng chung toàn hệ thống';
            }
        });
    }

    function openModal(options) {
        ensureInjectedUI();
        syncFromSources();
        const modal = document.getElementById('geminiKeyModal');
        const input = document.getElementById('geminiApiKeyInput');
        const removeBtn = document.getElementById('btnRemoveGeminiKey');
        const statusMsg = document.getElementById('geminiKeyStatusMsg');
        const reasonBanner = document.getElementById('gkmReasonBanner');

        const existingKey = getApiKey();
        if (input) input.value = existingKey;
        if (removeBtn) removeBtn.style.display = existingKey ? 'inline-flex' : 'none';
        if (statusMsg) {
            statusMsg.style.display = 'none';
            statusMsg.innerHTML = '';
        }

        const reason = (options && options.reason) ? String(options.reason) : currentEnsureReason;
        if (reasonBanner) {
            if (reason) {
                reasonBanner.textContent = reason;
                reasonBanner.style.display = 'block';
            } else {
                reasonBanner.style.display = 'none';
            }
        }

        refreshStorageHintInModal();
        modal.classList.add('active');
        checkLocalServerHealth();
        if (input) {
            setTimeout(() => input.focus(), 60);
        }
    }

    function closeModal() {
        const modal = document.getElementById('geminiKeyModal');
        if (modal) modal.classList.remove('active');
        currentEnsureReason = '';
        if (pendingEnsureResolver) {
            const resolve = pendingEnsureResolver;
            pendingEnsureResolver = null;
            resolve(getApiKey() || null);
        }
    }

    function toggleVisibility() {
        const input = document.getElementById('geminiApiKeyInput');
        const eye = document.getElementById('toggleGeminiKeyEye');
        if (!input || !eye) return;
        if (input.type === 'password') {
            input.type = 'text';
            eye.className = 'fa-solid fa-eye-slash';
        } else {
            input.type = 'password';
            eye.className = 'fa-solid fa-eye';
        }
    }

    async function saveAndTest() {
        ensureInjectedUI();
        const input = document.getElementById('geminiApiKeyInput');
        const statusMsg = document.getElementById('geminiKeyStatusMsg');
        const btn = document.getElementById('btnSaveGeminiKey');
        const removeBtn = document.getElementById('btnRemoveGeminiKey');

        const key = input ? input.value.trim() : '';
        if (!key) {
            if (statusMsg) {
                statusMsg.style.display = 'block';
                statusMsg.style.background = '#FEF2F2';
                statusMsg.style.borderColor = '#FECACA';
                statusMsg.innerHTML = '<span style="color: #DC2626; font-weight: 600;"><i class="fa-solid fa-circle-xmark"></i> Vui lòng nhập API Key dạng AIzaSy...</span>';
            }
            return;
        }

        // Lưu ngay trước khi gọi mạng để không bao giờ mất key nếu kết nối lỗi hoặc user đóng sớm
        const initialSave = await persistSecrets(key, getModel());
        if (removeBtn) removeBtn.style.display = 'inline-flex';

        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang kiểm tra...';
        }
        if (statusMsg) {
            statusMsg.style.display = 'block';
            statusMsg.style.background = '#EEF2FF';
            statusMsg.style.borderColor = '#C7D2FE';
            statusMsg.innerHTML = '<span style="color: #4338CA;"><i class="fa-solid fa-circle-notch fa-spin"></i> Đã lưu key cục bộ. Đang kiểm tra kết nối &amp; dò model Gemini tối ưu...</span>';
        }

        let workingModel = getModel() || DEFAULT_MODEL;
        let listErrDetail = '';
        let testOk = false;
        let lastErrMsg = '';

        try {
            let discoveredModels = [];
            try {
                const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
                if (listRes.ok) {
                    const listData = await listRes.json();
                    discoveredModels = (listData.models || [])
                        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
                        .map((m) => m.name.replace('models/', ''));
                    for (const cand of MODEL_PRIORITY) {
                        if (discoveredModels.includes(cand)) {
                            workingModel = cand;
                            break;
                        }
                    }
                    if (!discoveredModels.includes(workingModel) && discoveredModels.length > 0) {
                        workingModel = discoveredModels[0];
                    }
                } else {
                    const errData = await listRes.json().catch(() => ({}));
                    listErrDetail = (errData && errData.error && errData.error.message) || `HTTP ${listRes.status}`;
                }
            } catch (e) {
                listErrDetail = e.message || 'Lỗi mạng khi tải danh sách model';
            }

            const testCandidates = [];
            [workingModel, ...MODEL_PRIORITY].forEach((m) => {
                if (m && !testCandidates.includes(m)) testCandidates.push(m);
            });

            for (const model of testCandidates) {
                try {
                    const testRes = await fetch(
                        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
                        {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                contents: [{ parts: [{ text: 'OK' }] }]
                            })
                        }
                    );
                    if (testRes.ok) {
                        workingModel = model;
                        testOk = true;
                        break;
                    } else {
                        const errJson = await testRes.json().catch(() => ({}));
                        lastErrMsg = (errJson && errJson.error && errJson.error.message) || `HTTP ${testRes.status}`;
                    }
                } catch (err) {
                    lastErrMsg = err.message || 'Không thể kết nối Google AI';
                }
            }

            if (testOk) {
                const finalSave = await persistSecrets(key, workingModel);
                const saveWhere = finalSave.savedToFile
                    ? '<code>js/local-secrets.js</code> + trình duyệt'
                    : '<code>localStorage</code> trình duyệt';
                if (statusMsg) {
                    statusMsg.style.background = '#F0FDF4';
                    statusMsg.style.borderColor = '#BBF7D0';
                    statusMsg.innerHTML = `<span style="color: #15803D; font-weight: 700;"><i class="fa-solid fa-circle-check"></i> Xác thực thành công! Model: <code>${escapeHtml(workingModel)}</code> — Đã lưu vào ${saveWhere}.</span>`;
                }
                if (pendingEnsureResolver) {
                    const resolve = pendingEnsureResolver;
                    pendingEnsureResolver = null;
                    resolve(key);
                }
                setTimeout(() => {
                    closeModal();
                }, 900);
            } else {
                const reasonText = lastErrMsg || listErrDetail || 'Không xác thực được với Google AI';
                const saveWhere = initialSave.savedToFile
                    ? 'file <code>js/local-secrets.js</code> + trình duyệt'
                    : 'trình duyệt';
                if (statusMsg) {
                    statusMsg.style.background = '#FFFBEB';
                    statusMsg.style.borderColor = '#FDE68A';
                    statusMsg.innerHTML = `
                        <div style="color: #92400E; font-weight: 700;">
                            <i class="fa-solid fa-triangle-exclamation"></i> Đã lưu API Key cục bộ (${saveWhere}), nhưng kiểm tra Google AI báo: ${escapeHtml(reasonText)}
                        </div>
                        <div style="margin-top: 4px; color: #78350F; font-size: 0.8rem;">
                            Key của bạn vẫn được giữ nguyên (không bị mất). Bạn vẫn có thể bấm <b>Đóng</b> để tiếp tục hoặc kiểm tra lại key/quota trên Google AI Studio.
                        </div>
                    `;
                }
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Lưu &amp; Kiểm tra';
            }
        }
    }

    async function removeKey() {
        if (!global.confirm('Thầy/Cô có chắc chắn muốn xóa Gemini API Key khỏi cấu hình dùng chung?')) {
            return;
        }
        await persistSecrets('', '');
        const input = document.getElementById('geminiApiKeyInput');
        if (input) input.value = '';
        closeModal();
    }

    function ensureKey(options) {
        syncFromSources();
        const current = getApiKey();
        if (current && current.trim().length >= 15) {
            return Promise.resolve(current.trim());
        }
        currentEnsureReason = (options && options.reason) ? String(options.reason) : '';
        return new Promise((resolve) => {
            pendingEnsureResolver = resolve;
            openModal(options);
        });
    }

    function init() {
        syncFromSources();
        updateAllStatusBadges();
        checkLocalServerHealth();
    }

    global.addEventListener('storage', function (ev) {
        if (!ev || !ev.key || ev.key.startsWith('toan_smart_gemini_')) {
            syncFromSources();
            updateAllStatusBadges();
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    const api = {
        init,
        syncFromSources,
        getApiKey,
        getModel,
        getCandidateModels,
        isConfigured,
        persistSecrets,
        openModal,
        closeModal,
        saveAndTest,
        removeKey,
        ensureKey,
        updateAllStatusBadges,
        DEFAULT_MODEL
    };

    global.GeminiKeyManager = api;
    global.openGeminiKeyModal = (opts) => openModal(opts);
    global.closeGeminiKeyModal = closeModal;
    global.saveAndTestGeminiKey = saveAndTest;
    global.removeGeminiKey = removeKey;
    global.toggleGeminiKeyVisibility = toggleVisibility;
    global.updateGeminiKeyStatusUI = updateAllStatusBadges;
})(typeof window !== 'undefined' ? window : this);
