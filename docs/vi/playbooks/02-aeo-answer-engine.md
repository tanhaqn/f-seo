# Trụ Cột 02: AEO — Tối Ưu Hóa Công Cụ Trả Lời (Answer Engine Optimization)

> **Vai trò:** Tối ưu cấu trúc thông tin ở cấp độ đoạn văn (Passage-level) để trang web được chọn làm câu trả lời trực tiếp trên **Featured Snippets (Top 0)**, **People Also Ask (PAA)**, **Tìm kiếm giọng nói (Voice Assistants)** và **Google AI Overviews**.

---

## 1. Featured Snippets & Khối Trả Lời 40–60 Từ (Answer-First Block)

Các hệ thống trích xuất câu trả lời (Passage Retrieval) quét tìm đoạn văn giải quyết trực diện câu hỏi mà không cần suy diễn thêm.

### Công thức chuẩn "Is-Statement" ngay dưới thẻ H2/H3:
- **Sai (Mở đầu lan man):** *"Trong bối cảnh chuyển đổi số ngày càng mạnh mẽ hiện nay, rất nhiều doanh nghiệp đang băn khoăn không biết chỉ số INP là gì và tại sao nó lại được nhiều người quan tâm..."* → **Bị loại khỏi Snippet & AI Extraction.**
- **Đúng (Answer-First 40–60 từ):**
  ```html
  <h2>Chỉ số INP (Interaction to Next Paint) là gì?</h2>
  <p>
    <strong>INP (Interaction to Next Paint)</strong> là chỉ số thuộc bộ Core Web Vitals của Google đo lường độ trễ phản hồi thị giác của trang web đối với mọi thao tác nhấp chuột, chạm cảm ứng hoặc nhấn phím của người dùng. Một trang web đạt chuẩn trải nghiệm tốt khi có chỉ số <strong>INP nhỏ hơn hoặc bằng 200 mili-giây (200ms)</strong> ở phân vị thứ 75.
  </p>
  ```

### Định dạng khớp từng loại Snippet:
| Loại truy vấn | Định dạng HTML bắt buộc ngay sau H2 | Quy chuẩn độ dài |
| :--- | :--- | :--- |
| Định nghĩa (*"X là gì"*, *"Tại sao..."*) | Đoạn văn `<p>` độc lập mở đầu bằng chủ ngữ rõ ràng | **40 – 60 từ** (250–320 ký tự) |
| Quy trình / Xếp hạng (*"Cách làm..."*, *"Top 7..."*) | Danh sách `<ol>` hoặc `<ul>` (hoặc chuỗi `<h3>` đánh số) | **5 – 8 mục**, mỗi mục có tiêu đề in đậm ngắn gọn |
| So sánh / Giá / Thông số (*"So sánh A và B"*, *"Bảng giá..."*) | Thẻ bảng chuẩn `<table>` có `<thead>` và `<th>` rõ ràng | **3 – 5 cột**, không dùng ảnh chụp bảng thay cho HTML |

---

## 2. Question-Based Content (Nội Dung Theo Câu Hỏi)

- Thu thập câu hỏi thực tế của khách hàng từ 4 nguồn: **People Also Ask (PAA)** trên Google, Google Search Console (lọc regex truy vấn chứa `là gì|như thế nào|bao nhiêu|tốt không|so sánh|cách`), lịch sử chat tư vấn khách hàng, và diễn đàn ngành.
- Chuyển các câu hỏi có lượng tìm kiếm và ý định rõ ràng thành thẻ `<h2>` hoặc `<h3>` nguyên văn tự nhiên, trả lời trực tiếp ngay dòng đầu rồi mới phân tích sâu và đưa ví dụ minh họa ở các đoạn kế tiếp.

---

## 3. Voice Search SEO (Tối Ưu Tìm Kiếm Giọng Nói)

Trợ lý giọng nói (Google Assistant / Gemini Live, Siri, Alexa) chỉ đọc **1 câu trả lời duy nhất**, ưu tiên tốc độ tải cực nhanh và câu văn dễ đọc thành tiếng:
- Câu trả lời tóm tắt ngắn gọn (**~29–40 từ**), bậc đọc hiểu phổ thông rõ ràng, không lạm dụng ngoặc đơn lồng ghép phức tạp.
- Tối ưu mạnh truy vấn địa phương kèm ngữ cảnh tức thời (*"gần đây"*, *"mở cửa bây giờ"*, *"giá bao nhiêu"*): đảm bảo giờ mở cửa, địa chỉ, số điện thoại nằm ở dạng văn bản HTML kèm Schema `LocalBusiness`.
- Với trang tin tức/bài báo đủ điều kiện, có thể bổ sung thuộc tính `SpeakableSpecification` trong JSON-LD chỉ định CSS selector của đoạn tóm tắt đầu bài.

---

## 4. FAQ Optimization Chuẩn 2026 (Lưu Ý Quan Trọng Sau Khi Google Khai Tử FAQ Rich Results)

> [!WARNING]
> **Cập nhật chính thức từ Google Search Central (Tháng 5–8/2026):** Google đã **ngừng hoàn toàn việc hiển thị giao diện FAQ Rich Results (accordion xổ xuống trên SERP)** cho tất cả các trang web toàn cầu, đồng thời gỡ bỏ báo cáo FAQ trong Search Console.

### Cách tối ưu FAQ đúng chuẩn năm 2026:
1. **Không nhồi FAQ giả tạo ở mọi trang chỉ để lấy diện tích SERP:** Mục tiêu hiện nay của mục Câu hỏi thường gặp là **phục vụ người đọc thật (tăng tỷ lệ chuyển đổi CRO)** và **cung cấp các cặp Hỏi–Đáp súc tích cho cơ chế Query Fan-Out của AI Overviews / ChatGPT / Perplexity**.
2. **Hiển thị văn bản thật trong DOM:** Nếu dùng accordion đóng/mở (`<details><summary>`), nội dung câu trả lời **bắt buộc phải tồn tại sẵn trong HTML từ server** (không gọi API tải về khi người dùng bấm mở, vì AI Bots không click và không chạy JS).
3. **Chọn lọc 4–6 câu hỏi sát sườn nhất cuối bài:** Xoay quanh rào cản mua hàng, bảo hành, tích hợp kỹ thuật, chi phí ẩn hoặc trường hợp ngoại lệ chưa được đề cập ở thân bài.

---

## 5. AI Overview Optimization (Tối Ưu Cho Google AI Overviews)

Google AI Overviews tổng hợp câu trả lời từ nhiều trang có xếp hạng tốt và gắn thẻ nguồn (citation cards):
- **Đứng trong Top 10–20 tự nhiên của truy vấn chính hoặc truy vấn phụ (fan-out query)** là điều kiện tiên quyết.
- **Tính độc lập ngữ cảnh của từng mục (Self-contained Sections):** Mỗi phần `<h2>` nên tự đủ nghĩa khi đứng riêng lẻ (nhắc lại tên sản phẩm/khái niệm thay vì chỉ viết đại từ *"Nó"* hay *"Phương pháp này"*), vì bộ máy RAG cắt văn bản thành từng chunk nhỏ (200–500 tokens) để chấm điểm độ khớp.
- **Tránh mâu thuẫn dữ kiện ngay trên cùng một trang:** Giá bán, ngày cập nhật, thông số kỹ thuật ở đầu bài, trong bảng `<table>` và trong JSON-LD phải khớp nhau 100%.
