(() => {
  const auth = window.ShopTechAuth;
  const params = new URLSearchParams(window.location.search);

  const els = {
    authHeading: document.getElementById("authHeading"),
    authSubheading: document.getElementById("authSubheading"),
    authConfigBanner: document.getElementById("authConfigBanner"),
    authAlert: document.getElementById("authAlert"),
    authTabs: document.getElementById("authTabs"),
    tabButtons: document.querySelectorAll(".auth-tab"),

    loginForm: document.getElementById("loginForm"),
    loginEmail: document.getElementById("loginEmail"),
    loginPassword: document.getElementById("loginPassword"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),

    signupForm: document.getElementById("signupForm"),
    signupEmail: document.getElementById("signupEmail"),
    signupPassword: document.getElementById("signupPassword"),
    signupConfirm: document.getElementById("signupConfirm"),
    confirmHint: document.getElementById("confirmHint"),
    signupSubmitBtn: document.getElementById("signupSubmitBtn"),
    strengthLabel: document.getElementById("strengthLabel"),
    segs: [1, 2, 3, 4, 5].map((i) => document.getElementById(`seg${i}`)),
    ruleLength: document.getElementById("ruleLength"),
    ruleUpper: document.getElementById("ruleUpper"),
    ruleLower: document.getElementById("ruleLower"),
    ruleDigit: document.getElementById("ruleDigit"),
    ruleSpecial: document.getElementById("ruleSpecial"),

    otpForm: document.getElementById("otpForm"),
    otpEmailDisplay: document.getElementById("otpEmailDisplay"),
    otpDigits: Array.from(document.querySelectorAll(".otp-digit")),
    otpSubmitBtn: document.getElementById("otpSubmitBtn"),
    resendOtpBtn: document.getElementById("resendOtpBtn"),
    backToSignupBtn: document.getElementById("backToSignupBtn")
  };

  let pendingEmail = "";
  let resendTimer = null;

  function showAlert(message, type = "danger") {
    els.authAlert.className = `status-banner is-${type}`;
    els.authAlert.textContent = message;
    els.authAlert.classList.remove("is-hidden");
  }

  function clearAlert() {
    els.authAlert.classList.add("is-hidden");
    els.authAlert.textContent = "";
  }

  function switchView(mode) {
    clearAlert();
    els.tabButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.mode === mode));
    els.authTabs.classList.toggle("is-hidden", mode === "otp");
    els.loginForm.classList.toggle("is-hidden", mode !== "login");
    els.signupForm.classList.toggle("is-hidden", mode !== "signup");
    els.otpForm.classList.toggle("is-hidden", mode !== "otp");

    if (mode === "login") {
      els.authHeading.textContent = "Đăng nhập ShopTech";
      els.authSubheading.textContent = "Email Admin sẽ tự động chuyển thẳng vào trang quản trị.";
    } else if (mode === "signup") {
      els.authHeading.textContent = "Tạo tài khoản mới";
      els.authSubheading.textContent = "Đăng ký bằng email và xác thực bằng mã OTP 6 số.";
    } else {
      els.authHeading.textContent = "Xác nhận email";
      els.authSubheading.textContent = "Nhập mã 6 chữ số vừa gửi đến hộp thư của bạn.";
      els.otpEmailDisplay.textContent = pendingEmail;
      setTimeout(() => els.otpDigits[0]?.focus(), 50);
    }
  }

  function updateStrengthUI() {
    const pw = els.signupPassword.value;
    const { checks, score } = auth.validateStrongPassword(pw);

    els.ruleLength.classList.toggle("is-ok", checks.length);
    els.ruleUpper.classList.toggle("is-ok", checks.upper);
    els.ruleLower.classList.toggle("is-ok", checks.lower);
    els.ruleDigit.classList.toggle("is-ok", checks.digit);
    els.ruleSpecial.classList.toggle("is-ok", checks.special);

    els.segs.forEach((seg, idx) => {
      seg.className = "strength-seg";
      if (idx < score) {
        if (score <= 2) seg.classList.add("is-weak");
        else if (score <= 4) seg.classList.add("is-mid");
        else seg.classList.add("is-strong");
      }
    });

    if (!pw) {
      els.strengthLabel.textContent = "Độ mạnh mật khẩu: Chưa nhập";
      els.strengthLabel.style.color = "var(--text-subtle)";
    } else if (score <= 2) {
      els.strengthLabel.textContent = "Độ mạnh mật khẩu: Yếu";
      els.strengthLabel.style.color = "#dc2626";
    } else if (score <= 4) {
      els.strengthLabel.textContent = "Độ mạnh mật khẩu: Trung bình (cần đủ 5 tiêu chí)";
      els.strengthLabel.style.color = "#b45309";
    } else {
      els.strengthLabel.textContent = "Độ mạnh mật khẩu: Mạnh ✓";
      els.strengthLabel.style.color = "#15803d";
    }

    updateConfirmHint();
  }

  function updateConfirmHint() {
    const pw = els.signupPassword.value;
    const confirm = els.signupConfirm.value;
    if (!confirm) {
      els.confirmHint.textContent = "";
      return;
    }
    if (pw === confirm) {
      els.confirmHint.textContent = "Mật khẩu khớp ✓";
      els.confirmHint.style.color = "var(--success)";
    } else {
      els.confirmHint.textContent = "Mật khẩu nhập lại chưa khớp.";
      els.confirmHint.style.color = "var(--danger)";
    }
  }

  function startResendCooldown(seconds = 60) {
    if (resendTimer) clearInterval(resendTimer);
    let left = seconds;
    els.resendOtpBtn.disabled = true;
    els.resendOtpBtn.textContent = `Gửi lại mã (${left}s)`;
    resendTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(resendTimer);
        resendTimer = null;
        els.resendOtpBtn.disabled = false;
        els.resendOtpBtn.textContent = "Gửi lại mã";
      } else {
        els.resendOtpBtn.textContent = `Gửi lại mã (${left}s)`;
      }
    }, 1000);
  }

  function redirectAfterAuth(user) {
    if (auth.isAdmin(user)) {
      window.location.href = "admin.html";
      return;
    }
    const next = params.get("next");
    if (next && next !== "admin.html" && !next.includes("://")) {
      window.location.href = next;
      return;
    }
    window.location.href = "index.html";
  }

  function getOtpValue() {
    return els.otpDigits.map((input) => input.value.replace(/\D/g, "")).join("");
  }

  function bindOtpInputs() {
    els.otpDigits.forEach((input, idx) => {
      input.addEventListener("input", () => {
        const cleaned = input.value.replace(/\D/g, "");
        input.value = cleaned.slice(0, 1);
        if (cleaned && idx < els.otpDigits.length - 1) {
          els.otpDigits[idx + 1].focus();
        }
      });

      input.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !input.value && idx > 0) {
          els.otpDigits[idx - 1].focus();
        }
      });

      input.addEventListener("paste", (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
        if (!pasted) return;
        pasted.split("").forEach((digit, i) => {
          if (els.otpDigits[i]) els.otpDigits[i].value = digit;
        });
        const focusIdx = Math.min(pasted.length, els.otpDigits.length - 1);
        els.otpDigits[focusIdx]?.focus();
      });
    });
  }

  function bindEvents() {
    els.tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.mode));
    });

    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.togglePw);
        if (!target) return;
        target.type = target.type === "password" ? "text" : "password";
      });
    });

    els.signupPassword.addEventListener("input", updateStrengthUI);
    els.signupConfirm.addEventListener("input", updateConfirmHint);

    els.loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!auth.isConfigured()) {
        showAlert("Chưa cấu hình Supabase trong file auth-config.js.", "warning");
        return;
      }
      clearAlert();
      const email = els.loginEmail.value.trim();
      const password = els.loginPassword.value;
      els.loginSubmitBtn.disabled = true;
      els.loginSubmitBtn.textContent = "Đang đăng nhập...";

      try {
        const { user } = await auth.signIn(email, password);
        redirectAfterAuth(user);
      } catch (err) {
        const msg = String(err?.message || "").toLowerCase();
        if (msg.includes("email not confirmed")) {
          pendingEmail = email;
          switchView("otp");
          showAlert("Tài khoản này chưa xác nhận email. Hãy nhập mã OTP hoặc bấm Gửi lại mã.", "warning");
        } else {
          showAlert(auth.mapAuthError(err), "danger");
        }
      } finally {
        els.loginSubmitBtn.disabled = false;
        els.loginSubmitBtn.textContent = "Đăng nhập";
      }
    });

    els.signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!auth.isConfigured()) {
        showAlert("Chưa cấu hình Supabase trong file auth-config.js.", "warning");
        return;
      }
      clearAlert();

      const email = els.signupEmail.value.trim();
      const password = els.signupPassword.value;
      const confirm = els.signupConfirm.value;
      const strength = auth.validateStrongPassword(password);

      if (!strength.valid) {
        showAlert("Vui lòng chọn mật khẩu mạnh đủ cả 5 tiêu chí (≥ 8 ký tự, chữ hoa, chữ thường, số và ký tự đặc biệt).", "warning");
        els.signupPassword.focus();
        return;
      }

      if (password !== confirm) {
        showAlert("Mật khẩu nhập lại không khớp.", "warning");
        els.signupConfirm.focus();
        return;
      }

      els.signupSubmitBtn.disabled = true;
      els.signupSubmitBtn.textContent = "Đang tạo tài khoản...";

      try {
        const data = await auth.signUp(email, password);
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          showAlert("Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.", "warning");
          return;
        }
        // If Supabase has email confirmations disabled, user comes back with session directly
        if (data?.session && data?.user) {
          redirectAfterAuth(data.user);
          return;
        }
        pendingEmail = email;
        els.otpDigits.forEach((d) => { d.value = ""; });
        switchView("otp");
        startResendCooldown(60);
        showAlert("Đã gửi mã xác nhận 6 số về email của bạn (kiểm tra cả mục Thư rác/Spam).", "info");
      } catch (err) {
        showAlert(auth.mapAuthError(err), "danger");
      } finally {
        els.signupSubmitBtn.disabled = false;
        els.signupSubmitBtn.textContent = "Đăng ký & Gửi mã xác nhận";
      }
    });

    els.otpForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearAlert();
      const code = getOtpValue();
      if (code.length < 6) {
        showAlert("Vui lòng nhập đủ 6 chữ số mã xác nhận.", "warning");
        return;
      }
      els.otpSubmitBtn.disabled = true;
      els.otpSubmitBtn.textContent = "Đang xác nhận...";
      try {
        const { user } = await auth.verifySignupOtp(pendingEmail, code);
        showAlert("Xác nhận thành công! Đang chuyển hướng...", "success");
        setTimeout(() => redirectAfterAuth(user), 500);
      } catch (err) {
        showAlert(auth.mapAuthError(err), "danger");
      } finally {
        els.otpSubmitBtn.disabled = false;
        els.otpSubmitBtn.textContent = "Xác nhận tài khoản";
      }
    });

    els.resendOtpBtn.addEventListener("click", async () => {
      if (!pendingEmail) return;
      clearAlert();
      try {
        await auth.resendSignupOtp(pendingEmail);
        startResendCooldown(60);
        showAlert("Đã gửi lại mã xác nhận mới về email của bạn.", "success");
      } catch (err) {
        showAlert(auth.mapAuthError(err), "danger");
      }
    });

    els.backToSignupBtn.addEventListener("click", () => {
      switchView("signup");
    });

    bindOtpInputs();
  }

  async function init() {
    bindEvents();

    const modeParam = params.get("mode");
    if (modeParam === "signup") switchView("signup");
    else switchView("login");

    if (!auth.isConfigured()) {
      els.authConfigBanner.classList.remove("is-hidden");
      return;
    }

    try {
      const user = await auth.getUser();
      if (user) {
        redirectAfterAuth(user);
      }
    } catch {
      // Ignore silent check errors
    }
  }

  init();
})();
