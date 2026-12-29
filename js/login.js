    const USERS_KEY = "weathermaps_users";
    const SESSION_KEY = "weathermaps_current_user";

    const form = document.getElementById("loginForm");
    const alertBox = document.getElementById("loginAlert");
    const forgotLink = document.getElementById("forgotPasswordLink");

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

    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;

    let isValid = true;

    if (!isValidEmail(email)) {
        setFieldError("email", "Vui lòng nhập đúng định dạng email.");
        isValid = false;
    }

    if (password.length < 6) {
        setFieldError("password", "Mật khẩu phải có ít nhất 6 ký tự.");
        isValid = false;
    }

    if (!isValid) {
        showAlert("Vui lòng kiểm tra lại thông tin đăng nhập.", "error");
        return;
    }

    const users = getUsers();
    const matchedUser = users.find(
        (user) => user.email === email && user.password === password
    );

    if (!matchedUser) {
        showAlert("Sai email hoặc mật khẩu. Vui lòng thử lại hoặc đăng ký tài khoản mới.", "error");
        return;
    }

    localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
        id: matchedUser.id,
        fullName: matchedUser.fullName,
        email: matchedUser.email,
        })
    );

    showAlert(`Đăng nhập thành công! Chào mừng ${matchedUser.fullName}.`, "success");
    form.reset();

    setTimeout(() => {
        window.location.href = "index.html";
    }, 800);
    });

    forgotLink.addEventListener("click", (event) => {
    event.preventDefault();
    showAlert("Tính năng khôi phục mật khẩu đang được hoàn thiện. Bạn có thể đăng ký tài khoản mới bằng email khác.", "success");
    });