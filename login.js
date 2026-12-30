(() => {
  const auth = window.ShopTechAuth;
  const params = new URLSearchParams(window.location.search);

  const els = {
    authHeading: document.getElementById("authHeading"),
    authSubheading: document.getElementById("authSubheading"),
    turnstileNotice: document.getElementById("turnstileNotice"),
    authAlert: document.getElementById("authAlert"),
    tabButtons: document.querySelectorAll(".auth-tab"),

    loginForm: document.getElementById("loginForm"),
    loginEmail: document.getElementById("loginEmail"),
    loginPassword: document.getElementById("loginPassword"),
    loginTurnstileWrap: document.getElementById("loginTurnstileWrap"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),

    signupForm: document.getElementById("signupForm"),
    signupEmail: document.getElementById("signupEmail"),
    signupPassword: document.getElementById("signupPassword"),
    signupConfirm: document.getElementById("signupConfirm"),
    confirmHint: document.getElementById("confirmHint"),
    signupTurnstileWrap: document.getElementById("signupTurnstileWrap"),
    signupSubmitBtn: document.getElementById("signupSubmitBtn"),
    strengthLabel: document.getElementById("strengthLabel"),
    segs: [1, 2, 3, 4, 5].map((i) => document.getElementById(`seg${i}`)),
    ruleLength: document.getElementById("ruleLength"),
    ruleUpper: document.getElementById("ruleUpper"),
    ruleLower: document.getElementById("ruleLower"),
    ruleDigit: document.getElementById("ruleDigit"),
    ruleSpecial: document.getElementById("ruleSpecial")
  };

  let activeMode = "login";
  const captcha = {
    loginWidgetId: null,
    signupWidgetId: null,
    loginToken: "",
    signupToken: ""
  };

  function showAlert(message, type = "danger") {
    els.authAlert.className = `status-banner is-${type}`;
    els.authAlert.textContent = message;
    els.authAlert.classList.remove("is-hidden");
  }

  function clearAlert() {
    els.authAlert.classList.add("is-hidden");
    els.authAlert.textContent = "";
  }

  function renderTurnstileFor(mode) {
    if (!auth.isTurnstileConfigured()) return;
    if (!window.turnstile || typeof window.turnstile.render !== "function") {
      setTimeout(() => renderTurnstileFor(mode), 250);
      return;
    }

    const sitekey = auth.getTurnstileSiteKey();

    if (mode === "login") {
      els.loginTurnstileWrap.classList.remove("is-hidden");
      if (captcha.loginWidgetId === null) {
        captcha.loginWidgetId = window.turnstile.render(els.loginTurnstileWrap, {
          sitekey,
          theme: "light",
          language: "vi",
          callback: (token) => { captcha.loginToken = token; },
          "expired-callback": () => { captcha.loginToken = ""; },
          "error-callback": () => { captcha.loginToken = ""; }
        });
      }
    } else if (mode === "signup") {
      els.signupTurnstileWrap.classList.remove("is-hidden");
      if (captcha.signupWidgetId === null) {
        captcha.signupWidgetId = window.turnstile.render(els.signupTurnstileWrap, {
          sitekey,
          theme: "light",
          language: "vi",
          callback: (token) => { captcha.signupToken = token; },
          "expired-callback": () => { captcha.signupToken = ""; },
          "error-callback": () => { captcha.signupToken = ""; }
        });
      }
    }
  }

  function resetTurnstile(mode) {
    if (!window.turnstile) return;
    if (mode === "login" && captcha.loginWidgetId !== null) {
      captcha.loginToken = "";
      window.turnstile.reset(captcha.loginWidgetId);
    }
    if (mode === "signup" && captcha.signupWidgetId !== null) {
      captcha.signupToken = "";
      window.turnstile.reset(captcha.signupWidgetId);
    }
  }

  function switchView(mode) {
    activeMode = mode;
    clearAlert();
    els.tabButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.mode === mode));
    els.loginForm.classList.toggle("is-hidden", mode !== "login");
    els.signupForm.classList.toggle("is-hidden", mode !== "signup");

    if (mode === "login") {
      els.authHeading.textContent = "Đăng nhập ShopTech";
      els.authSubheading.textContent = "Email Admin sẽ tự động vào thẳng trang quản trị.";
    } else {
      els.authHeading.textContent = "Tạo tài khoản mới";
      els.authSubheading.textContent = "Đăng ký bằng email, mật khẩu mạnh và xác thực người máy.";
    }

    renderTurnstileFor(mode);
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
      clearAlert();
      const email = els.loginEmail.value.trim();
      const password = els.loginPassword.value;

      if (auth.isTurnstileConfigured() && !captcha.loginToken) {
        showAlert("Vui lòng tích vào ô xác thực bạn không phải người máy.", "warning");
        return;
      }

      els.loginSubmitBtn.disabled = true;
      els.loginSubmitBtn.textContent = "Đang đăng nhập...";

      try {
        const { user } = await auth.signIn(email, password, captcha.loginToken || undefined);
        redirectAfterAuth(user);
      } catch (err) {
        resetTurnstile("login");
        showAlert(auth.mapAuthError(err), "danger");
      } finally {
        els.loginSubmitBtn.disabled = false;
        els.loginSubmitBtn.textContent = "Đăng nhập";
      }
    });

    els.signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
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

      if (auth.isTurnstileConfigured() && !captcha.signupToken) {
        showAlert("Vui lòng tích vào ô xác thực bạn không phải người máy.", "warning");
        return;
      }

      els.signupSubmitBtn.disabled = true;
      els.signupSubmitBtn.textContent = "Đang tạo tài khoản...";

      try {
        const data = await auth.signUp(email, password, captcha.signupToken || undefined);
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          resetTurnstile("signup");
          showAlert("Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.", "warning");
          return;
        }
        if (data?.session && data?.user) {
          showAlert("Đăng ký thành công! Đang chuyển hướng...", "success");
          setTimeout(() => redirectAfterAuth(data.user), 400);
          return;
        }
        // Fallback notice if Confirm email is still enabled on Supabase
        showAlert(
          "Tài khoản đã được tạo! Hãy tắt mục 'Confirm email' trong Supabase → Authentication → Providers → Email để đăng nhập ngay không cần email xác nhận.",
          "warning"
        );
      } catch (err) {
        resetTurnstile("signup");
        showAlert(auth.mapAuthError(err), "danger");
      } finally {
        els.signupSubmitBtn.disabled = false;
        els.signupSubmitBtn.textContent = "Đăng ký tài khoản";
      }
    });
  }

  async function init() {
    bindEvents();

    if (!auth.isTurnstileConfigured()) {
      els.turnstileNotice.classList.remove("is-hidden");
    }

    const modeParam = params.get("mode");
    switchView(modeParam === "signup" ? "signup" : "login");

    try {
      const user = await auth.getUser();
      if (user) {
        redirectAfterAuth(user);
      }
    } catch {
      // Ignore silent session check errors
    }
  }

  init();
})();
