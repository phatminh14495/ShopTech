/**
 * Cấu hình Supabase Auth + xác thực người máy Cloudflare Turnstile cho ShopTech.
 *
 * Lưu ý bảo mật:
 * - CHỈ điền các khoá CÔNG KHAI: `supabaseUrl`, `supabaseAnonKey`, `turnstileSiteKey`.
 * - TUYỆT ĐỐI KHÔNG dán `service_role` key, GitHub Token hoặc Turnstile Secret Key vào file này.
 *   (Turnstile Secret Key chỉ dán trực tiếp trong Supabase Dashboard → Authentication → Attack Protection.)
 */
window.SHOPTECH_AUTH_CONFIG = {
  supabaseUrl: "https://kpwxzbvbctjjcpwbeyaf.supabase.co",
  supabaseAnonKey: "sb_publishable_6TZYxi_ZC5U6etvpl9-5hQ_yeVDHAeS",
  adminEmail: "phatminh14495@gmail.com",

  // Dán Cloudflare Turnstile Site Key (khoá công khai) vào đây sau khi tạo miễn phí trên Cloudflare
  turnstileSiteKey: ""
};
