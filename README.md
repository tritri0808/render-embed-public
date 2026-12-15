# Web App Quét Mã QR / Barcode (Render + Google Apps Script)

Trang web nội bộ siêu nhẹ mở trên trình duyệt điện thoại:
- Giao diện `html5-qrcode` chạy trực tiếp trên **Render** (`https://...onrender.com`) nên **mở Camera trực tiếp không bị sandbox iframe của Google Apps Script chặn**.
- Dữ liệu quét được đẩy thẳng vào **Google Sheets** thông qua Google Apps Script (`doPost` / `doGet?action=recent`).

## Cấu trúc tệp

- `Code.gs`: Backend Google Apps Script (`doGet`, `doPost`, `saveScan`, `getRecentScans`). Tự tạo sheet `ScanLogs`, khóa đồng thời bằng `LockService`, giữ số `0` đầu mã vạch.
- `render-embed/public/index.html`: Giao diện quét mã tối giản chạy trực tiếp trên Render, gọi API Apps Script qua `fetch()` (`Content-Type: text/plain;charset=utf-8` để tránh CORS preflight).
- `Index.html`: Bản dự phòng chạy bên trong `HtmlService` (dùng `google.script.run` và `capture="environment"` để chụp ảnh).
- `render.yaml`: Cấu hình Render Static Site (`./render-embed/public`).
- `appsscript.json`: Manifest Apps Script V8 (`Asia/Ho_Chi_Minh`).

---

## Cập nhật / Triển khai Google Apps Script

1. Mở Google Sheet cần lưu dữ liệu → **Tiện ích mở rộng (Extensions)** → **Apps Script**.
2. Dán toàn bộ nội dung mới của `Code.gs` vào file `Code.gs`, bấm **Lưu (`Ctrl+S`)**.
3. Nếu đã Deploy trước đó, vào **Triển khai (Deploy)** → **Quản lý các bản triển khai (Manage deployments)** → bấm biểu tượng **Chỉnh sửa (Edit / cây bút)** → ở mục **Phiên bản (Version)** chọn **Phiên bản mới (New version)** → bấm **Triển khai (Deploy)** *(URL `/exec` cũ được giữ nguyên)*.
   - Nếu deploy lần đầu: chọn **Triển khai mới → Ứng dụng web**, *Thực thi dưới dạng:* **Tôi (Me)**, *Ai có quyền truy cập:* **Bất kỳ ai (Anyone)**.
