# ShopTech

Trang web trưng bày & gắn link sản phẩm công nghệ (Affiliate) chạy hoàn toàn trên **GitHub Pages**, kèm trang **Admin** cho phép tải ảnh trực tiếp và quản lý link sản phẩm lưu thẳng vào repository GitHub.

- **Trang chủ (người dùng):** https://phatminh14495.github.io/ShopTech/
- **Trang Admin:** https://phatminh14495.github.io/ShopTech/admin.html

## Tính năng chính

- Giao diện sáng, tối giản, lưới nhiều cột tương thích điện thoại & máy tính.
- Nhấn trực tiếp vào **ảnh sản phẩm** hoặc nút **Mua ngay** để mở link sản phẩm/affiliate.
- Lọc theo **danh mục**, **tìm kiếm tiếng Việt không dấu**, sắp xếp theo mới nhất / thứ tự Admin / giá.
- Trang **Admin (`admin.html`)**:
  - Kết nối thẳng GitHub API bằng **Personal Access Token (PAT)**.
  - **Upload ảnh trực tiếp** từ máy tính/điện thoại (tự động nén & resize nhẹ trước khi đẩy lên thư mục `images/`), hoặc dán link ảnh có sẵn.
  - Tự động nhận diện nền tảng từ link (`Shopee`, `TikTok Shop`, `Lazada`, `AccessTrade`, link thường).
  - Thêm / sửa / xóa / sắp xếp thứ tự sản phẩm và chỉnh sửa tên shop, mô tả ngắn, danh mục, chữ nút bấm.
  - Thiết kế sẵn trường dữ liệu `affiliate` (`provider`, `productId`, `shopId`, `sourceUrl`, `autoUpdate`, `lastPriceSyncAt`) để mở rộng kết nối **API Affiliate chính thức** tự cập nhật giá về sau.

## Cách lấy GitHub Token để dùng trang Admin

> Token chỉ dùng trên máy của bạn để đăng/sửa sản phẩm. Không gửi token cho người khác.

1. Đăng nhập GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens**.
2. Bấm **Generate new token**:
   - **Token name:** `ShopTech Admin`
   - **Expiration:** chọn thời hạn phù hợp (ví dụ 90 ngày hoặc 1 năm).
   - **Repository access:** chọn **Only select repositories** → chọn `ShopTech`.
   - **Permissions** → **Repository permissions** → **Contents**: chọn **Read and write**.
3. Bấm **Generate token** và sao chép mã token bắt đầu bằng `github_pat_...`.
4. Mở `admin.html` → dán token → bấm **Kết nối & Kiểm tra**.

Mỗi khi thêm/sửa sản phẩm hoặc upload ảnh, GitHub Pages sẽ tự cập nhật trang công khai sau khoảng **30–60 giây**.

## Cấu trúc dữ liệu (`data/products.json`)

```json
{
  "site": {
    "name": "ShopTech",
    "tagline": "Tuyển chọn thiết bị & phụ kiện công nghệ đáng mua nhất",
    "ctaLabel": "Mua ngay",
    "categories": ["Điện thoại", "Laptop", "Phụ kiện", "Âm thanh", "Gaming"]
  },
  "products": [
    {
      "id": "prod-1",
      "title": "Tên sản phẩm",
      "image": "images/ten-anh.webp",
      "url": "https://s.shopee.vn/...",
      "ctaText": "Mua ngay",
      "price": 490000,
      "originalPrice": 650000,
      "priceNote": "",
      "currency": "VND",
      "category": "Phụ kiện",
      "badge": "Hot",
      "affiliate": {
        "provider": "shopee",
        "productId": "",
        "shopId": "",
        "sourceUrl": "",
        "autoUpdate": false,
        "lastPriceSyncAt": null
      },
      "order": 0,
      "createdAt": "2026-12-30T13:36:00Z",
      "updatedAt": "2026-12-30T13:36:00Z"
    }
  ]
}
```

## Kết nối API Affiliate tự cập nhật giá (sau này)

Repo đã chuẩn bị sẵn:
- [`scripts/sync-prices.mjs`](scripts/sync-prices.mjs): khung đồng bộ giá qua API chính thức (AccessTrade, Shopee Affiliate, Lazada...).
- [`.github/workflows/sync-prices.yml`](.github/workflows/sync-prices.yml): workflow GitHub Actions chạy thủ công (hoặc bật lịch `schedule` định kỳ khi bạn đã điền API key vào **Settings → Secrets and variables → Actions**).

Khi muốn bật, bạn chỉ cần điền logic gọi API chính thức cho nền tảng tương ứng trong `scripts/sync-prices.mjs` và bật `autoUpdate: true` cho sản phẩm trong trang Admin.

## Đăng nhập Supabase + Xác thực người máy (Cloudflare Turnstile)

- **Không cần mã OTP email** — người dùng đăng ký bằng Email + Mật khẩu mạnh (≥ 8 ký tự, chữ hoa, chữ thường, số, ký tự đặc biệt) và xác thực **“Bạn không phải người máy”** bằng **Cloudflare Turnstile** (miễn phí).
- Nút **Admin** trên trang chủ **mặc định ẩn hoàn toàn** — chỉ khi đăng nhập bằng đúng `adminEmail` (`phatminh14495@gmail.com`) thì nút **Admin** mới hiện ra và chuyển thẳng vào `admin.html`.

### Các bước bật trong Supabase & Cloudflare
1. Trong **Supabase** (`phatminh14495's Project`):
   - Vào **Authentication → Sign In / Providers → Email** → **TẮT `Confirm email`** → **Save**.
2. Trên **Cloudflare** (gói miễn phí):
   - Vào **Cloudflare Dashboard → Turnstile → Add widget**.
   - **Hostname:** `phatminh14495.github.io`
   - **Widget Mode:** `Managed`
   - Tạo xong sẽ nhận **2 mã**:
     - **Site Key** (công khai) → điền vào `turnstileSiteKey` trong [`auth-config.js`](auth-config.js).
     - **Secret Key** (bí mật — KHÔNG đưa lên GitHub!) → dán vào **Supabase → Authentication → Attack Protection → Enable CAPTCHA protection → Cloudflare Turnstile**.
