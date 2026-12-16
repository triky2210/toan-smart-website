// Toán Smart Website - Student Authentication Logic (Supabase Auth & Fallback)

document.addEventListener('DOMContentLoaded', () => {
    const isOnline = (typeof supabaseClient !== 'undefined' && supabaseClient !== null);
    const LAST_LOGIN_KEY = 'toansmart_last_login_id';

    // Tab Elements
    const tabLoginBtn = document.getElementById('tabLoginBtn');
    const tabRegisterBtn = document.getElementById('tabRegisterBtn');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const authNotice = document.getElementById('authNotice');

    // Forgot Password Elements
    const forgotPasswordLink = document.getElementById('forgotPasswordLink');
    const backToLoginLink = document.getElementById('backToLoginLink');
    const forgotForm = document.getElementById('forgotForm');
    const loginTabs = document.querySelector('.login-tabs');

    function showAuthNotice(type, message) {
        if (!authNotice) return;
        const iconMap = {
            error: 'fa-circle-exclamation',
            success: 'fa-circle-check',
            info: 'fa-circle-info'
        };
        authNotice.className = `auth-notice show ${type || 'info'}`;
        authNotice.innerHTML = `<i class="fa-solid ${iconMap[type] || 'fa-circle-info'}" style="margin-top:2px;flex-shrink:0;" aria-hidden="true"></i><span></span>`;
        const span = authNotice.querySelector('span');
        if (span) span.textContent = message;
    }

    function clearAuthNotice() {
        if (!authNotice) return;
        authNotice.className = 'auth-notice';
        authNotice.innerHTML = '';
    }

    function setBtnLoading(btn, isLoading, loadingText) {
        if (!btn) return;
        if (isLoading) {
            btn.dataset.origText = btn.textContent;
            btn.disabled = true;
            btn.textContent = loadingText || 'Đang xử lý...';
        } else {
            btn.disabled = false;
            if (btn.dataset.origText) btn.textContent = btn.dataset.origText;
        }
    }

    function translateAuthError(msg) {
        const m = String(msg || '');
        if (/invalid login credentials/i.test(m)) return 'Sai tên đăng nhập/email hoặc mật khẩu. Em kiểm tra lại nhé.';
        if (/email not confirmed/i.test(m)) return 'Tài khoản chưa được kích hoạt email. Vui lòng kiểm tra hộp thư hoặc báo giáo viên.';
        if (/user already registered/i.test(m)) return 'Email này đã được đăng ký tài khoản rồi. Em hãy chuyển sang tab Đăng nhập.';
        if (/password should be at least/i.test(m)) return 'Mật khẩu phải có ít nhất 6 ký tự.';
        if (/unable to validate email/i.test(m)) return 'Địa chỉ email chưa đúng định dạng.';
        if (/failed to fetch|network/i.test(m)) return 'Không kết nối được máy chủ. Em kiểm tra lại mạng và thử lại nhé.';
        return m || 'Có lỗi xảy ra, vui lòng thử lại.';
    }

    // Password visibility toggles
    document.querySelectorAll('.pwd-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.togglePwd;
            const input = targetId ? document.getElementById(targetId) : null;
            if (!input) return;
            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';
            const icon = btn.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-eye', !isHidden);
                icon.classList.toggle('fa-eye-slash', isHidden);
            }
        });
    });

    // Remember last login identifier (never store password)
    const loginEmailInput = document.getElementById('loginEmail');
    try {
        const lastId = localStorage.getItem(LAST_LOGIN_KEY);
        if (lastId && loginEmailInput && !loginEmailInput.value) {
            loginEmailInput.value = lastId;
        }
    } catch (_) {}

    // Tab switching
    if (tabLoginBtn && tabRegisterBtn && loginForm && registerForm) {
        tabLoginBtn.addEventListener('click', () => {
            clearAuthNotice();
            tabLoginBtn.classList.add('active');
            tabRegisterBtn.classList.remove('active');
            loginForm.style.display = 'block';
            registerForm.style.display = 'none';
            if (forgotForm) forgotForm.style.display = 'none';
        });

        tabRegisterBtn.addEventListener('click', () => {
            clearAuthNotice();
            tabRegisterBtn.classList.add('active');
            tabLoginBtn.classList.remove('active');
            registerForm.style.display = 'block';
            loginForm.style.display = 'none';
            if (forgotForm) forgotForm.style.display = 'none';
        });
    }

    // Toggle forgot password form
    if (forgotPasswordLink && backToLoginLink && forgotForm && loginForm && loginTabs) {
        forgotPasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            clearAuthNotice();
            loginForm.style.display = 'none';
            registerForm.style.display = 'none';
            loginTabs.style.display = 'none';
            forgotForm.style.display = 'block';
        });

        backToLoginLink.addEventListener('click', (e) => {
            e.preventDefault();
            forgotForm.style.display = 'none';
            loginTabs.style.display = 'flex';
            tabLoginBtn.click();
        });
    }

    // REGISTER PROCESS
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearAuthNotice();

            const fullName = document.getElementById('registerName').value.trim();
            const email = document.getElementById('registerEmail').value.trim();
            const password = document.getElementById('registerPassword').value;
            const confirmPassword = document.getElementById('registerConfirmPassword').value;
            const joinCodeEl = document.getElementById('registerJoinCode');
            const joinCode = joinCodeEl ? joinCodeEl.value.trim().toUpperCase() : '';
            const submitBtn = document.getElementById('registerSubmitBtn');

            if (!fullName) {
                showAuthNotice('error', 'Vui lòng nhập họ và tên của em.');
                return;
            }
            if (password.length < 6) {
                showAuthNotice('error', 'Mật khẩu phải chứa ít nhất 6 ký tự!');
                return;
            }
            if (password !== confirmPassword) {
                showAuthNotice('error', 'Mật khẩu xác nhận không khớp!');
                return;
            }

            if (joinCode) {
                sessionStorage.setItem('pendingJoinCode', joinCode);
            } else {
                sessionStorage.removeItem('pendingJoinCode');
            }

            if (isOnline) {
                setBtnLoading(submitBtn, true, 'Đang tạo tài khoản...');
                try {
                    const { data, error } = await supabaseClient.auth.signUp({
                        email: email,
                        password: password,
                        options: {
                            data: {
                                full_name: fullName,
                                role: 'student'
                            }
                        }
                    });

                    if (error) throw error;

                    try { localStorage.setItem(LAST_LOGIN_KEY, email); } catch (_) {}

                    if (data && data.session) {
                        showAuthNotice('success', 'Đăng ký thành công! Đang vào Góc học tập...');
                        const targetUrl = joinCode
                            ? `student-classes.html?join=${encodeURIComponent(joinCode)}`
                            : (sessionStorage.getItem('redirectAfterLogin') || 'student-classes.html');
                        sessionStorage.removeItem('pendingJoinCode');
                        sessionStorage.removeItem('redirectAfterLogin');
                        setTimeout(() => { window.location.href = targetUrl; }, 450);
                    } else {
                        tabLoginBtn.click();
                        if (loginEmailInput) loginEmailInput.value = email;
                        registerForm.reset();
                        showAuthNotice('info', 'Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt tài khoản rồi đăng nhập.');
                    }
                } catch (err) {
                    console.error('Lỗi đăng ký:', err);
                    showAuthNotice('error', translateAuthError(err && err.message));
                } finally {
                    setBtnLoading(submitBtn, false);
                }
            } else {
                // Offline fallback mode
                let users = JSON.parse(localStorage.getItem('demo_users')) || [];
                if (users.some(u => u.email === email)) {
                    showAuthNotice('error', 'Email này đã được đăng ký tài khoản!');
                    return;
                }
                users.push({ name: fullName, email, password });
                localStorage.setItem('demo_users', JSON.stringify(users));
                tabLoginBtn.click();
                if (loginEmailInput) loginEmailInput.value = email;
                registerForm.reset();
                showAuthNotice('success', 'Đăng ký tài khoản Demo Offline thành công! Em có thể đăng nhập ngay.');
            }
        });
    }

    // LOGIN PROCESS
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearAuthNotice();

            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;
            const submitBtn = document.getElementById('loginSubmitBtn');

            if (!email || !password) {
                showAuthNotice('error', 'Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu.');
                return;
            }

            // 1. Tài khoản admin mẫu
            if (email === 'admin@toansmart.edu.vn' || (email === 'admin' && (password === 'admin' || password === '123456'))) {
                localStorage.setItem('demo_admin_user', JSON.stringify({ name: 'Thầy Tùng Dương', email: 'admin@toansmart.edu.vn' }));
                localStorage.removeItem('demo_student_user');
                try { localStorage.setItem(LAST_LOGIN_KEY, email); } catch (_) {}
                showAuthNotice('success', 'Đăng nhập Admin thành công! Đang chuyển trang...');
                setTimeout(() => handleRedirect('index.html'), 350);
                return;
            }

            let loginSuccess = false;

            if (isOnline) {
                setBtnLoading(submitBtn, true, 'Đang đăng nhập...');
                try {
                    const resolvedEmail = email.indexOf('@') === -1
                        ? email.toLowerCase() + '@hs.toansmart.vn'
                        : email;
                    const { data, error } = await supabaseClient.auth.signInWithPassword({
                        email: resolvedEmail,
                        password: password
                    });

                    if (!error && data && data.user) {
                        localStorage.removeItem('demo_admin_user');
                        localStorage.removeItem('demo_student_user');
                        try { localStorage.setItem(LAST_LOGIN_KEY, email); } catch (_) {}
                        loginSuccess = true;
                        showAuthNotice('success', 'Đăng nhập thành công! Đang vào Góc học tập...');

                        const pendingCode = sessionStorage.getItem('pendingJoinCode');
                        if (pendingCode) {
                            sessionStorage.removeItem('pendingJoinCode');
                            setTimeout(() => {
                                window.location.href = `student-classes.html?join=${encodeURIComponent(pendingCode)}`;
                            }, 350);
                            return;
                        }

                        const userEmail = String(data.user.email || '').toLowerCase();
                        const isAdminEmail = userEmail === 'admin@toansmart.edu.vn' || userEmail === 'trungtamtoansmart@gmail.com';
                        setTimeout(() => handleRedirect(isAdminEmail ? 'index.html' : 'student-classes.html'), 350);
                        return;
                    }
                    if (error) {
                        console.warn('Supabase login error:', error.message);
                        // Kiểm tra xem có phải tài khoản demo offline không trước khi báo lỗi
                        let demoUsers = [];
                        try { demoUsers = JSON.parse(localStorage.getItem('demo_users')) || []; } catch (_) {}
                        const foundLocal = demoUsers.find(u => u.email === email && u.password === password);
                        if (!foundLocal) {
                            showAuthNotice('error', translateAuthError(error.message));
                            return;
                        }
                    }
                } catch (err) {
                    console.warn('Lỗi đăng nhập Supabase, thử fallback local:', err);
                } finally {
                    setBtnLoading(submitBtn, false);
                }
            }

            // 2. Offline / Local fallback mode
            if (!loginSuccess) {
                let users = JSON.parse(localStorage.getItem('demo_users')) || [];
                const foundUser = users.find(u => u.email === email && u.password === password);
                if (foundUser) {
                    localStorage.setItem('demo_student_user', JSON.stringify({ name: foundUser.name, email: email }));
                    localStorage.removeItem('demo_admin_user');
                    try { localStorage.setItem(LAST_LOGIN_KEY, email); } catch (_) {}
                    showAuthNotice('success', 'Đăng nhập học viên thành công!');
                    setTimeout(() => handleRedirect('index.html'), 350);
                } else {
                    showAuthNotice('error', 'Sai tên đăng nhập/email hoặc mật khẩu! Vui lòng kiểm tra lại.');
                }
            }
        });
    }

    // FORGOT PASSWORD PROCESS
    if (forgotForm) {
        forgotForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearAuthNotice();
            const email = document.getElementById('forgotEmail').value.trim();
            const submitBtn = document.getElementById('forgotSubmitBtn');

            if (isOnline) {
                setBtnLoading(submitBtn, true, 'Đang gửi yêu cầu...');
                try {
                    const redirectToUrl = window.location.origin + '/reset-password.html';
                    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
                        redirectTo: redirectToUrl
                    });
                    if (error) throw error;

                    backToLoginLink.click();
                    showAuthNotice('success', 'Đã gửi yêu cầu thành công! Em hãy kiểm tra hộp thư email để nhận liên kết đặt lại mật khẩu.');
                } catch (err) {
                    console.error('Lỗi gửi yêu cầu khôi phục mật khẩu:', err);
                    showAuthNotice('error', 'Không thể gửi yêu cầu: ' + translateAuthError(err && err.message));
                } finally {
                    setBtnLoading(submitBtn, false);
                }
            } else {
                let users = JSON.parse(localStorage.getItem('demo_users')) || [];
                const found = users.some(u => u.email === email) || email === 'admin@toansmart.edu.vn';
                if (found) {
                    showAuthNotice('info', 'Demo Offline: Đang chuyển đến trang đặt lại mật khẩu...');
                    setTimeout(() => { window.location.href = 'reset-password.html'; }, 500);
                } else {
                    showAuthNotice('error', 'Email này chưa được đăng ký trong hệ thống demo!');
                }
            }
        });
    }

    // REDIRECT HANDLER
    function handleRedirect(defaultUrl = 'index.html') {
        const redirectUrl = sessionStorage.getItem('redirectAfterLogin') || defaultUrl;
        sessionStorage.removeItem('redirectAfterLogin');
        window.location.href = redirectUrl;
    }
});
