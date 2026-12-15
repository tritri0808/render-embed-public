# Web App Quét Mã QR / Barcode (Google Apps Script + Render)

Trang web nội bộ siêu nhẹ mở trên trình duyệt điện thoại, dùng `html5-qrcode` quét mã bằng camera và gọi `google.script.run` đẩy dữ liệu thẳng vào Google Sheets, kèm trang nhúng (`iframe`) sẵn sàng deploy lên **Render**.

## Cấu trúc tệp

- `Code.gs`: Backend Google Apps Script (`doGet`, `saveScan`, `getRecentScans`). Tự tạo sheet `ScanLogs`, khóa đồng thời bằng `LockService`, giữ số `0` đầu mã vạch.
- `Index.html`: Giao diện quét mã tối giản cho điện thoại.
- `appsscript.json`: Manifest Apps Script V8 (`Asia/Ho_Chi_Minh`).
- `render-embed/public/index.html`: Trang HTML gọn nhẹ để nhúng Web App Google Apps Script qua `<iframe>` với quyền `camera *`.
- `render.yaml`: Cấu hình Render Static Site (`./render-embed/public`).

---

## Phần 1: Triển khai Google Apps Script

1. Mở Google Sheet cần lưu dữ liệu → **Tiện ích mở rộng (Extensions)** → **Apps Script**.
2. Dán nội dung `Code.gs` vào `Code.gs`.
3. Tạo tệp HTML tên chính xác là **`Index`** và dán nội dung `Index.html`.
4. Chọn **Triển khai (Deploy)** → **Tùy chọn triển khai mới** → **Ứng dụng web**:
   - **Thực thi dưới dạng:** `Tôi` (Me)
   - **Ai có quyền truy cập:** `Bất kỳ ai` (hoặc trong tổ chức nếu dùng Workspace).
5. Sao chép **URL ứng dụng web** có dạng `https://script.google.com/macros/s/.../exec`.

---

## Phần 2: Nhúng lên Render (`https://dashboard.render.com/`)

### Cách 1: Static Site trên Render Dashboard (khuyên dùng, miễn phí)
1. Mở `render-embed/public/index.html`, dán link `/exec` ở Phần 1 vào dòng:
   ```js
   var GAS_WEB_APP_URL = 'https://script.google.com/macros/s/.../exec';
   ```
   *(Hoặc để trống và truyền qua query string `?url=https://script.google.com/macros/s/.../exec`.)*
2. Đẩy thư mục dự án lên GitHub / GitLab.
3. Vào **[https://dashboard.render.com/](https://dashboard.render.com/)** → bấm **New +** → chọn **Static Site**.
4. Kết nối repo vừa tạo và điền:
   - **Build Command:** *(để trống)*
   - **Publish Directory:** `render-embed/public`
5. Bấm **Create Static Site**. Sau vài giây bạn sẽ có link dạng `https://ten-app.onrender.com`.

### Cách 2: Blueprint (`render.yaml`)
- Trên `dashboard.render.com` → **New +** → **Blueprint** → chọn repo có sẵn `render.yaml` ở thư mục gốc.

---

## Lưu ý quan trọng về Camera trong `<iframe>`

- `Code.gs` đã bật `.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)` và `render-embed/public/index.html` đã thêm `allow="camera *; microphone *; fullscreen *; clipboard-write *"` cùng header `Permissions-Policy: camera=*`.
- Tuy nhiên, trên **iOS Safari** hoặc một số trình duyệt mobile, Google Apps Script tự bọc code trong nhiều lớp `iframe` lồng nhau (`onrender.com` → `script.google.com` → `googleusercontent.com`), nên trình duyệt có thể chặn quyền Camera trong iframe.
- Vì vậy trang nhúng có sẵn nút góc dưới phải **Mở trực tiếp ↗** để chuyển thẳng sang link `/exec` khi cần cấp quyền Camera. Nếu bạn muốn chạy 100% trực tiếp trên domain `.onrender.com` mà **không qua iframe**, chỉ cần chuyển bước gửi dữ liệu từ `google.script.run` sang `fetch()` gọi `doPost(e)` của Apps Script.
