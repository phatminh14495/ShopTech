/**
 * Cấu hình xác thực người dùng bằng Supabase Auth cho ShopTech.
 *
 * Lưu ý bảo mật:
 * - CHỈ điền `supabaseUrl` và `supabaseAnonKey` (anon / publishable key — an toàn cho frontend).
 * - TUYỆT ĐỐI KHÔNG dán `service_role` key hoặc GitHub Token vào file này.
 * - `adminEmail`: chỉ email này (đã xác thực OTP) mới hiện nút Admin và vào thẳng trang quản trị.
 */
window.SHOPTECH_AUTH_CONFIG = {
  supabaseUrl: "",       // Ví dụ: "https://abcdefghijkl.supabase.co"
  supabaseAnonKey: "",   // Ví dụ: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  adminEmail: ""         // Ví dụ: "tenban@gmail.com"
};
