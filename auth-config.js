/**
 * Cấu hình xác thực người dùng bằng Supabase Auth cho ShopTech.
 *
 * Lưu ý bảo mật:
 * - CHỈ điền `supabaseUrl` và `supabaseAnonKey` (anon / publishable key — an toàn cho frontend).
 * - TUYỆT ĐỐI KHÔNG dán `service_role` key hoặc GitHub Token vào file này.
 * - `adminEmail`: chỉ email này (đã xác thực OTP) mới hiện nút Admin và vào thẳng trang quản trị.
 */
window.SHOPTECH_AUTH_CONFIG = {
  supabaseUrl: "https://kpwxzbvbctjjcpwbeyaf.supabase.co",
  supabaseAnonKey: "sb_publishable_6TZYxi_ZC5U6etvpl9-5hQ_yeVDHAeS",
  adminEmail: "phatminh14495@gmail.com"
};
