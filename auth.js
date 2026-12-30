(() => {
  const cfg = window.SHOPTECH_AUTH_CONFIG || {};
  let cachedClient = null;

  function cleanEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function isConfigured() {
    return Boolean(
      cfg.supabaseUrl &&
      cfg.supabaseAnonKey &&
      /^https:\/\//i.test(String(cfg.supabaseUrl).trim())
    );
  }

  function getAdminEmail() {
    return cleanEmail(cfg.adminEmail);
  }

  function getClient() {
    if (!isConfigured()) return null;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("Không tải được thư viện Supabase Auth từ CDN.");
    }
    if (!cachedClient) {
      cachedClient = window.supabase.createClient(
        String(cfg.supabaseUrl).trim(),
        String(cfg.supabaseAnonKey).trim()
      );
    }
    return cachedClient;
  }

  function isAdmin(user) {
    const adminEmail = getAdminEmail();
    if (!user || !adminEmail) return false;
    const isVerified = Boolean(user.email_confirmed_at || user.confirmed_at);
    return isVerified && cleanEmail(user.email) === adminEmail;
  }

  function validateStrongPassword(password) {
    const value = String(password || "");
    const checks = {
      length: value.length >= 8,
      upper: /[A-Z]/.test(value),
      lower: /[a-z]/.test(value),
      digit: /[0-9]/.test(value),
      special: /[^A-Za-z0-9]/.test(value)
    };
    const score = Object.values(checks).filter(Boolean).length;
    return { checks, score, valid: score === 5 };
  }

  function shortEmail(email) {
    const raw = String(email || "");
    const at = raw.indexOf("@");
    if (at <= 0) return raw;
    const name = raw.slice(0, at);
    return name.length > 14 ? `${name.slice(0, 12)}…` : name;
  }

  async function getUser() {
    const client = getClient();
    if (!client) return null;
    const { data, error } = await client.auth.getUser();
    if (error) return null;
    return data?.user || null;
  }

  async function signUp(email, password) {
    const client = getClient();
    if (!client) throw new Error("Chưa cấu hình Supabase trong file auth-config.js.");
    const { data, error } = await client.auth.signUp({
      email: cleanEmail(email),
      password
    });
    if (error) throw error;
    return data;
  }

  async function verifySignupOtp(email, token) {
    const client = getClient();
    if (!client) throw new Error("Chưa cấu hình Supabase trong file auth-config.js.");
    const { data, error } = await client.auth.verifyOtp({
      email: cleanEmail(email),
      token: String(token || "").trim(),
      type: "signup"
    });
    if (error) throw error;
    return data;
  }

  async function resendSignupOtp(email) {
    const client = getClient();
    if (!client) throw new Error("Chưa cấu hình Supabase trong file auth-config.js.");
    const { data, error } = await client.auth.resend({
      type: "signup",
      email: cleanEmail(email)
    });
    if (error) throw error;
    return data;
  }

  async function signIn(email, password) {
    const client = getClient();
    if (!client) throw new Error("Chưa cấu hình Supabase trong file auth-config.js.");
    const { data, error } = await client.auth.signInWithPassword({
      email: cleanEmail(email),
      password
    });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    const client = getClient();
    if (!client) return;
    await client.auth.signOut();
  }

  function onAuthStateChange(cb) {
    const client = getClient();
    if (!client) return { data: { subscription: { unsubscribe() {} } } };
    return client.auth.onAuthStateChange((_event, session) => {
      cb(session?.user || null);
    });
  }

  function mapAuthError(err) {
    const msg = String(err?.message || err || "").toLowerCase();
    if (msg.includes("invalid login credentials")) return "Email hoặc mật khẩu không chính xác.";
    if (msg.includes("email not confirmed")) return "Tài khoản chưa được xác nhận mã OTP trong email.";
    if (msg.includes("user already registered") || msg.includes("already been registered")) {
      return "Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.";
    }
    if (msg.includes("token has expired") || msg.includes("invalid otp") || msg.includes("token is expired")) {
      return "Mã xác nhận không đúng hoặc đã hết hạn. Hãy bấm gửi lại mã mới.";
    }
    if (msg.includes("rate limit") || msg.includes("over_email_send_rate_limit") || msg.includes("email rate limit")) {
      return "Gửi email quá nhanh. Vui lòng chờ một lúc rồi thử lại (gói miễn phí giới hạn vài email/giờ).";
    }
    if (msg.includes("password")) return "Mật khẩu chưa đạt yêu cầu bảo mật.";
    return err?.message || "Có lỗi xảy ra, vui lòng thử lại.";
  }

  window.ShopTechAuth = {
    isConfigured,
    getAdminEmail,
    getClient,
    getUser,
    isAdmin,
    validateStrongPassword,
    shortEmail,
    signUp,
    verifySignupOtp,
    resendSignupOtp,
    signIn,
    signOut,
    onAuthStateChange,
    mapAuthError
  };
})();
