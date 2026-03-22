# QuickNote - Save to Notion

> 📌 **Bôi đen văn bản → Dịch ngay → Lưu vào Notion trong 1 click**

QuickNote là tiện ích mở rộng cho Chrome/Edge giúp bạn nhanh chóng lưu trữ những đoạn văn bản quan trọng từ bất kỳ trang web nào vào Notion, kèm theo bản dịch tự động.

---

## ✨ Tính năng

| Tính năng | Mô tả |
|-----------|-------|
| 🔤 **Tự động dịch** | Dịch văn bản được chọn sang ngôn ngữ bạn chọn |
| 📚 **Lưu Notion** | Lưu cả văn bản gốc và bản dịch vào Notion database |
| 🔗 **Giữ nguồn** | Tự động ghi lại URL và tiêu đề trang web |
| ⚡ **Nhanh gọn** | Chỉ 3 bước: Bôi đen → Xem dịch → Lưu |
| 🌐 **Đa ngôn ngữ** | Hỗ trợ: Tiếng Việt, English, 日本語, 한국어, 中文, Français, Deutsch |

---

## 🚀 Cài đặt

### Cách 1: Cài từ Chrome Web Store (đề xuất)
*(Đang cập nhật - sẽ có sớm)*

### Cách 2: Cài thủ công (Developer Mode)

1. **Tải extension**
   - Clone hoặc tải ZIP repo này về máy
   - Giải nén vào một thư mục (VD: `quicknote-extension/`)

2. **Mở Developer Mode**
   - Mở Chrome/Edge → Vào `chrome://extensions/`
   - Bật nút **"Developer mode"** (góc phải trên)

3. **Load extension**
   - Click nút **"Load unpacked"**
   - Chọn thư mục `quicknote-extension/` vừa giải nén
   - Extension sẽ xuất hiện trong danh sách ✅

4. **Ghim vào toolbar** (khuyến nghị)
   - Click icon puzzle 🧩 trên thanh công cụ
   - Tìm **QuickNote** và click 📌 để ghim

---

## ⚙️ Cấu hình Notion

Để extension có thể lưu dữ liệu vào Notion, bạn cần:

### Bước 1: Tạo Notion Integration

1. Truy cập: https://www.notion.so/my-integrations
2. Click **"New integration"**
3. Điền thông tin:
   - **Name**: QuickNote (hoặc tên tùy ý)
   - **Associated workspace**: Chọn workspace của bạn
4. Click **"Submit"**
5. Copy **"Internal Integration Token"** (bắt đầu bằng `secret_` hoặc `ntn_`)

![Tạo Integration](https://i.imgur.com/placeholder1.png)

### Bước 2: Tạo Database trong Notion

1. Trong Notion, tạo một **Database** mới (dạng Table)
2. Thêm các cột với tên và kiểu dữ liệu chính xác như sau:

| Tên cột | Kiểu dữ liệu | Mô tả |
|---------|--------------|-------|
| **Name** | Title | Tiêu đề (văn bản gốc, tối đa 200 ký tự) |
| **Translation** | Rich Text | Bản dịch (tối đa 2000 ký tự) |
| **Source URL** | URL | Link trang web nguồn |
| **Source Title** | Rich Text | Tiêu đề trang web nguồn |
| **Saved At** | Date | Thờigiian lưu (ISO 8601) |

> 💡 **Mẹo**: Bạn có thể đặt tên cột khác trong Notion, nhưng extension sẽ tìm kiếm theo tên mặc định trên.

### Bước 3: Share Database cho Integration

1. Mở database vừa tạo trong Notion
2. Click nút **"..."** (More options) ở góc phải trên
3. Chọn **"Add connections"**
4. Tìm và chọn integration "QuickNote" vừa tạo ở Bước 1

![Share Database](https://i.imgur.com/placeholder2.png)

### Bước 4: Lấy Database ID

1. Mở database trong Notion (dạng full page)
2. Copy URL từ thanh địa chỉ, ví dụ:
   ```
   https://www.notion.so/workspace/1234567890abcdef1234567890abcdef?v=...
   ```
3. **Database ID** là chuỗi 32 ký tự trong URL:
   ```
   1234567890abcdef1234567890abcdef
   ```

### Bước 5: Nhập vào Extension

1. Click icon **QuickNote** trên thanh công cụ
2. Dán **Integration Token** vào ô "Integration Token"
3. Dán **Database ID** vào ô "Database ID"
4. Chọn **Ngôn ngữ dịch** mong muốn
5. Click **"Lưu cài đặt"**

✅ Nếu hiện "Đã lưu! Bạn có thể dùng extension ngay." là thành công!

---

## 📖 Cách sử dụng

### Lưu ghi chú từ web

1. **Bôi đen** đoạn văn bản bất kỳ trên web (tối đa 500 ký tự)

2. **Chờ tooltip** hiện ra với:
   - Bản xem trước văn bản gốc
   - Bản dịch tự động
   - Nút "Add to Notes"

   ![Tooltip](https://i.imgur.com/placeholder3.png)

3. **Click "Add to Notes"** → chọn **Notion** → Xác nhận

4. **Kiểm tra** trong Notion database của bạn

### Thay đổi ngôn ngữ dịch

1. Click icon QuickNote
2. Chọn ngôn ngữ mới trong dropdown "Ngôn ngữ dịch sang"
3. Click "Lưu cài đặt"

---

## 🛠️ Xử lý lỗi thường gặp

| Lỗi | Nguyên nhân | Cách khắc phục |
|-----|-------------|----------------|
| ❌ "Token phải bắt đầu bằng 'secret_' hoặc 'ntn_'" | Token Notion không hợp lệ | Kiểm tra đã copy đúng token chưa, xóa khoảng trắng thừa |
| ❌ "Database ID không hợp lệ" | ID không đúng 32 ký tự | Copy chuỗi 32 ký tự từ URL database (không có dấu `-`) |
| ❌ "Không thể lưu vào Notion" | Integration chưa được share | Vào Notion → database → Add connections → chọn integration |
| ⚠️ Không thấy tooltip khi bôi đen | Trang web chặn script | Thử refresh trang hoặc kiểm tra extension đã bật chưa |
| ⚠️ Không dịch được | API dịch bị giới hạn | MyMemory API có giới hạn 5000 từ/ngày, thử lại sau |

---

## 🔒 Bảo mật

- ✅ Token Notion được lưu trong `chrome.storage.sync` (được mã hóa bởi trình duyệt)
- ✅ Không có dữ liệu nào được gửi đến server của developer
- ✅ Chỉ kết nối đến API chính thức của Notion và MyMemory

---

## 📝 Ghi chú kỹ thuật

| Thông số | Chi tiết |
|----------|----------|
| **Manifest** | V3 (Chrome Extension mới nhất) |
| **Dịch vụ** | MyMemory Translation API (miễn phí) |
| **Lưu trữ** | Notion API v1 |
| **Giới hạn text** | Tối đa 500 ký tự khi chọn, 200 ký tự tiêu đề, 2000 ký tự bản dịch |

---

## 🐛 Báo lỗi & Đóng góp

Nếu gặp lỗi hoặc có đề xuất tính năng mới:

1. Tạo issue trên GitHub repository
2. Mô tả chi tiết:
   - Trình duyệt và phiên bản (VD: Chrome 120)
   - Các bước tái hiện lỗi
   - Screenshot nếu có

---

## 📄 License

MIT License - Tự do sử dụng cho mục đích cá nhân và thương mại.

---

**Made with ❤️ for note-takers**
