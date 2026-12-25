    const USERS_KEY = "weathermaps_users";
    const SESSION_KEY = "weathermaps_current_user";

    const form = document.getElementById("registerForm");
    const alertBox = document.getElementById("registerAlert");

    function getUsers() {
    try {
        return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch {
        return [];
    }
    }

    function showAlert(message, type = "error") {
    alertBox.textContent = message;
    alertBox.className = `wm-alert show wm-alert-${type}`;
    }

    function setFieldError(fieldName, message) {
    const el = form.querySelector(`.form-error[data-for="${fieldName}"]`);
    if (el) el.textContent = message;
    }

    function clearErrors() {
    form.querySelectorAll(".form-error").forEach((el) => {
        el.textContent = "";
    });
    alertBox.className = "wm-alert";
    alertBox.textContent = "";
    }

    function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors();

    const fullName = form.fullName.value.trim();
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    let isValid = true;

    if (fullName.length < 2) {
        setFieldError("fullName", "Vui lòng nhập họ và tên (ít nhất 2 ký tự).");
        isValid = false;
    }

    if (!isValidEmail(email)) {
        setFieldError("email", "Email chưa đúng định dạng.");
        isValid = false;
    }

    if (password.length < 6) {
        setFieldError("password", "Mật khẩu phải có ít nhất 6 ký tự.");
        isValid = false;
    }

    if (confirmPassword !== password) {
        setFieldError("confirmPassword", "Mật khẩu nhập lại không khớp.");
        isValid = false;
    }

    if (!isValid) {
        showAlert("Vui lòng kiểm tra lại các thông tin còn lỗi.", "error");
        return;
    }

    const users = getUsers();
    if (users.some((u) => u.email === email)) {
        setFieldError("email", "Email này đã được đăng ký.");
        showAlert("Tài khoản với email này đã tồn tại.", "error");
        return;
    }

    const newUser = {
        id: Date.now().toString(),
        fullName,
        email,
        password,
        createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ id: newUser.id, fullName: newUser.fullName, email: newUser.email })
    );

    showAlert("Đăng ký thành công! Đang chuyển hướng...", "success");
    form.reset();

    setTimeout(() => {
        window.location.href = "index.html";
    }, 900);
    });