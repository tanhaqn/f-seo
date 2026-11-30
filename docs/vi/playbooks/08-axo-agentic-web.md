# Trụ Cột 08 (Mở Rộng): AXO — Tối Ưu Cho Agentic Web & Tác Tử AI (Agentic Experience Optimization)

> **Vai trò:** Bước tiến tiếp theo sau SEO và GEO. Khi người dùng giao việc cho **AI Agents trên trình duyệt và trợ lý mua sắm tự hành** (*"Tìm giúp tôi mẫu X dưới 5 triệu còn hàng giao trong ngày và đặt lịch tư vấn"*), website của bạn cần chuyển từ trạng thái *"chỉ để người nhìn"* sang **trạng thái có thể đọc dữ liệu thời gian thực và thực thi tác vụ chuẩn xác bởi AI Agents**.

---

## 1. Dữ Liệu Có Cấu Trúc Thời Gian Thực & Structured Feeds (NLWeb Ready)

AI Agents cực kỳ kỵ thông tin sai lệch (giá cũ, hàng đã hết nhưng vẫn ghi còn hàng):
- **Đồng bộ 100% giữa giao diện hiển thị và JSON-LD:** Các trường `offers.price`, `offers.priceCurrency`, `offers.availability` (`https://schema.org/InStock` / `OutOfStock`), `sku` và `shippingDetails` phải được render tự động từ cơ sở dữ liệu thật mỗi lần tải trang.
- **Cung cấp Nguồn cấp dữ liệu máy đọc (Machine-Readable Feeds):**
  - Với Thương mại điện tử: Duy trì **Google Merchant Center Feed** & **Bing Shopping Feed** sạch lỗi + endpoint JSON/XML danh mục sản phẩm công khai rõ ràng.
  - Với Nội dung / SaaS / Tin tức: Duy trì **RSS / Atom / JSON Feed** đầy đủ nội dung tóm tắt kèm `/llms-full.txt` để các hệ thống NLWeb (Natural Language Web) và trình đọc AI cập nhật tức thời.

---

## 2. WebMCP & Khả Năng Tương Tác Ngữ Nghĩa Cho Browser Agents

Các trình duyệt thế hệ mới (như hướng chuẩn hóa **WebMCP — Web Model Context Protocol** qua `navigator.modelContext` và Semantic Accessibility Tree) cho phép trang web khai báo rõ các công cụ/hành động mà AI Agent được phép gọi an toàn thay vì phải dò dẫm bấm chuột mù quáng trên DOM:

### Nguyên tắc thiết kế giao diện thân thiện với cả Người khuyết tật (a11y) lẫn AI Agents:
1. **Semantic HTML chuẩn mực:**
   - Nút bấm thực thi phải là `<button type="button|submit">`, liên kết là `<a href="...">`, trường nhập liệu có `<label for="...">` rõ ràng kèm thuộc tính `name`, `autocomplete` và `aria-label` minh bạch.
   - Tuyệt đối tránh tạo nút giả bằng `<div class="btn">` không có vai trò ngữ nghĩa.
2. **URL Trạng Thái Minh Bạch (URL-Driven State):**
   - Cho phép truy cập thẳng kết quả lọc/tìm kiếm qua tham số URL rõ nghĩa (ví dụ: `/san-pham?category=son-ngoai-troi&max_price=1500000`) và khai báo `SearchAction` (`PotentialAction`) trong Schema `WebSite` để AI Agent có thể tra cứu kho hàng của bạn chỉ bằng 1 bước điều hướng.
3. **Sẵn sàng khai báo WebMCP Tools (Tùy chọn nâng cao cho E-commerce / Booking / SaaS):**
   - Khi trình duyệt hỗ trợ `navigator.modelContext`, đăng ký các hàm tra cứu an toàn (ví dụ: `searchCatalog`, `checkAvailability`, `calculateEstimate`) với JSON Schema đầu vào rõ ràng; luôn giữ bước thanh toán cuối cùng hoặc xác nhận nhạy cảm dưới quyền phê duyệt trực tiếp của người dùng (Human Confirmation).

---

## 3. Data-Led Programmatic SEO (pSEO Có Chiều Sâu Dữ Liệu)

Mở rộng quy mô hàng trăm hoặc hàng nghìn trang đích dài (Long-tail Landing Pages) **mà không vi phạm chính sách Scaled Content Spam của Google**:
- **Điều kiện bắt buộc:** Mỗi trang được sinh ra từ cơ sở dữ liệu phải mang lại **giá trị dữ liệu độc lập thật sự** (ví dụ: bảng thông số vật liệu riêng cho từng mã màu/dòng sản phẩm, dữ liệu khí hậu/giá vận chuyển thực tế theo từng tỉnh thành, bộ chuyển đổi thông số kỹ thuật tương ứng), **không phải** chỉ thay tên tỉnh thành vào cùng 1 bài văn mẫu giống hệt nhau 95%!
- Áp dụng ngưỡng kiểm soát chất lượng tự động: Không cho phép index (`noindex`) bất kỳ trang danh mục/pSEO nào có ít hơn 3 mục dữ liệu thực tế hoặc thiếu thông số cốt lõi.
