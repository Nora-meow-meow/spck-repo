    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");

    const showRegisterBtn = document.getElementById("showRegisterBtn");
    const showLoginBtn = document.getElementById("showLoginBtn");

    // Login elements
    const loginUsername = document.getElementById("loginUsername");
    const loginPassword = document.getElementById("loginPassword");
    const loginUsernameError = document.getElementById("loginUsernameError");
    const loginPasswordError = document.getElementById("loginPasswordError");
    const loginStatus = document.getElementById("loginStatus");
    const rememberMe = document.getElementById("rememberMe");

    // Register elements
    const registerUsername = document.getElementById("registerUsername");
    const registerEmail = document.getElementById("registerEmail");
    const registerPassword = document.getElementById("registerPassword");
    const verifyPassword = document.getElementById("verifyPassword");

    const registerUsernameError = document.getElementById("registerUsernameError");
    const registerEmailError = document.getElementById("registerEmailError");
    const registerPasswordError = document.getElementById("registerPasswordError");
    const verifyPasswordError = document.getElementById("verifyPasswordError");
    const registerStatus = document.getElementById("registerStatus");

    const needHelpLink = document.getElementById("needHelpLink");

    const STORAGE_KEY = "mindx_cinema_users";
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function getUsers() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
    }

    function saveUsers(users) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }

    function setFieldError(inputEl, errorEl, message) {
    errorEl.textContent = message;
    if (message) {
        inputEl.classList.add("input-error");
    } else {
        inputEl.classList.remove("input-error");
    }
    }

    function setStatus(element, text, type = "") {
    element.textContent = text;
    element.className = type ? `status-message ${type}` : "status-message";
    }

    // Các hàm kiểm tra theo đúng yêu cầu đề bài
    function validateUsername(value) {
    if (!value) return "Username không được để trống.";
    if (value.length < 6 || value.length > 18) {
        return "Username phải từ 6 đến 18 ký tự.";
    }
    return "";
    }

    function validateEmail(value) {
    if (!value) return "Email không được để trống.";
    if (!EMAIL_REGEX.test(value)) {
        return "Email không đúng định dạng (ví dụ: name@example.com).";
    }
    return "";
    }

    function validatePassword(value) {
    if (!value) return "Password không được để trống.";
    if (value.length < 8 || value.length > 20) {
        return "Password phải từ 8 đến 20 ký tự.";
    }
    return "";
    }

    function validateVerifyPassword(passwordVal, verifyVal) {
    if (!verifyVal) return "Vui lòng xác nhận lại Password.";
    if (passwordVal !== verifyVal) {
        return "Verify Password phải trùng với Password.";
    }
    return "";
    }

    // Chuyển đổi giữa Sign In và Sign Up
    showRegisterBtn.addEventListener("click", () => {
    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");
    setStatus(loginStatus, "");
    registerUsername.focus();
    });

    showLoginBtn.addEventListener("click", () => {
    registerForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
    setStatus(registerStatus, "");
    loginUsername.focus();
    });

    // Xóa lỗi ngay khi người dùng gõ lại
    [
    [loginUsername, loginUsernameError, loginStatus],
    [loginPassword, loginPasswordError, loginStatus],
    ].forEach(([input, errEl, statusEl]) => {
    input.addEventListener("input", () => {
        setFieldError(input, errEl, "");
        setStatus(statusEl, "");
    });
    });

    [
    [registerUsername, registerUsernameError, registerStatus],
    [registerEmail, registerEmailError, registerStatus],
    [registerPassword, registerPasswordError, registerStatus],
    [verifyPassword, verifyPasswordError, registerStatus],
    ].forEach(([input, errEl, statusEl]) => {
    input.addEventListener("input", () => {
        setFieldError(input, errEl, "");
        setStatus(statusEl, "");
    });
    });

    // Submit form Đăng ký
    registerForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const uVal = registerUsername.value.trim();
    const eVal = registerEmail.value.trim();
    const pVal = registerPassword.value;
    const vVal = verifyPassword.value;

    const uErr = validateUsername(uVal);
    const eErr = validateEmail(eVal);
    const pErr = validatePassword(pVal);
    const vErr = validateVerifyPassword(pVal, vVal);

    setFieldError(registerUsername, registerUsernameError, uErr);
    setFieldError(registerEmail, registerEmailError, eErr);
    setFieldError(registerPassword, registerPasswordError, pErr);
    setFieldError(verifyPassword, verifyPasswordError, vErr);

    if (uErr || eErr || pErr || vErr) {
        setStatus(registerStatus, "Vui lòng kiểm tra lại các thông tin báo lỗi.", "error");
        return;
    }

    const users = getUsers();
    const duplicateUser = users.some(
        (u) => u.username.toLowerCase() === uVal.toLowerCase()
    );
    if (duplicateUser) {
        setFieldError(registerUsername, registerUsernameError, "Username này đã tồn tại.");
        setStatus(registerStatus, "Đăng ký không thành công.", "error");
        return;
    }

    users.push({ username: uVal, email: eVal, password: pVal });
    saveUsers(users);

    setStatus(
        registerStatus,
        "Đăng ký thành công! Chuyển sang trang đăng nhập...",
        "success"
    );
    registerForm.reset();

    setTimeout(() => {
        registerForm.classList.add("hidden");
        loginForm.classList.remove("hidden");
        loginUsername.value = uVal;
        setStatus(registerStatus, "");
    }, 900);
    });

    // Submit form Đăng nhập
    loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const uVal = loginUsername.value.trim();
    const pVal = loginPassword.value;

    // Nếu người dùng nhập email ở ô username thì kiểm tra định dạng email, ngược lại kiểm tra username (6-18 ký tự)
    const uErr = uVal.includes("@") ? validateEmail(uVal) : validateUsername(uVal);
    const pErr = validatePassword(pVal);

    setFieldError(loginUsername, loginUsernameError, uErr);
    setFieldError(loginPassword, loginPasswordError, pErr);

    if (uErr || pErr) {
        setStatus(loginStatus, "Vui lòng sửa các lỗi nhập liệu bên trên.", "error");
        return;
    }

    const users = getUsers();
    const matchedUser = users.find(
        (u) =>
        (u.username.toLowerCase() === uVal.toLowerCase() ||
            u.email.toLowerCase() === uVal.toLowerCase()) &&
        u.password === pVal
    );

    if (!matchedUser) {
        setStatus(loginStatus, "Thông tin đăng nhập không chính xác.", "error");
        return;
    }

    if (rememberMe.checked) {
        localStorage.setItem("mindx_cinema_remembered_user", matchedUser.username);
    } else {
        localStorage.removeItem("mindx_cinema_remembered_user");
    }

    setStatus(
        loginStatus,
        `Đăng nhập thành công! Chào mừng ${matchedUser.username}.`,
        "success"
    );
    });

    needHelpLink.addEventListener("click", (event) => {
    event.preventDefault();
    setStatus(
        loginStatus,
        "Nếu chưa có tài khoản, hãy bấm 'Sign up now' để đăng ký.",
        "success"
    );
    });

    const savedUser = localStorage.getItem("mindx_cinema_remembered_user");
    if (savedUser) {
    loginUsername.value = savedUser;
    rememberMe.checked = true;
    }