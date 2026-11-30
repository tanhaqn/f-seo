# Cấu Hình Đo Lường AI Search Analytics (GA4, GSC & Bing Webmaster)

Tài liệu thiết lập nhanh hệ thống đo lường lưu lượng và tỷ lệ chuyển đổi đến từ các công cụ tìm kiếm AI (ChatGPT, Perplexity, Claude, Gemini, Microsoft Copilot).

---

## 1. Tạo Kênh "AI Search & Assistants" Trong Google Analytics 4 (GA4)

1. Truy cập **GA4 Admin** → **Data display** → **Channel groups**.
2. Chọn **Create new channel group** (sao chép từ Default Channel Group) → bấm **Add new channel**.
3. Đặt tên kênh: `AI Search` (kéo thứ tự ưu tiên của kênh này lên **trên** kênh `Referral` và `Organic Search`).
4. Thiết lập điều kiện:
   - `Source` → **matches regex**:
     ```regex
     ^(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|edgeservices\.bing\.com|you\.com|phind\.com|kagi\.com|meta\.ai)$
     ```
   - HOẶC `Source` → **contains** `chatgpt` (vì ChatGPT Search tự động gắn tham số `utm_source=chatgpt.com`).

---

## 2. Bộ Lọc Regex Truy Vấn Hội Thoại & AEO Trong Google Search Console (GSC)

Vào **Search Results (Kết quả tìm kiếm)** → Thêm bộ lọc **Query (Truy vấn)** → Chọn **Custom (regex)**:

### A. Lọc các truy vấn dạng Câu hỏi (Cơ hội tối ưu AEO & AI Overviews)
```regex
(là gì|như thế nào|thế nào|tại sao|vì sao|bao nhiêu|khi nào|ở đâu|cách |làm sao|có nên|so sánh|tốt nhất|\?)
```

### B. Lọc các truy vấn dài từ 7 từ trở lên (Dấu hiệu của AI Mode & Hội thoại tự nhiên)
```regex
^([^" "]*\s){6,}[^" "]*$
```
> **Cách khai thác:** Các URL có **Impressions cao** cho nhóm truy vấn ≥ 7 từ nhưng chưa lọt Top 3 chính là ứng viên vàng để bổ sung **Bảng so sánh `<table>`** và **Khối trả lời 40–60 từ** nhằm bật lên vị trí trích dẫn đầu tiên.

---

## 3. Kết Nối Bing Webmaster Tools + IndexNow

1. Xác minh nhanh tên miền trên **Bing Webmaster Tools** bằng nút **Import from Google Search Console** (mất chưa tới 60 giây).
2. Kiểm tra mục **AI Performance / Copilot** để theo dõi số lần trang web được trích dẫn trong hệ sinh thái AI của Microsoft.
3. Tích hợp lệnh `f-seo indexnow` vào webhook xuất bản bài viết của CMS để thông báo URL mới tức thì.
