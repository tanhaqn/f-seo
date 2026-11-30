# Trụ Cột 03: GEO — Tối Ưu Hóa Công Cụ AI Tạo Sinh (Generative Engine Optimization)

> **Vai trò:** Giúp thương hiệu, sản phẩm và nội dung của bạn được **trích dẫn trực tiếp (AI Citations)** và **đề xuất ưu tiên (AI Recommendations)** bên trong câu trả lời của ChatGPT, Perplexity, Claude, Gemini và Microsoft Copilot.

---

## 1. AI Citations & Quy Tắc "30% Đầu Trang"

Dữ liệu thực nghiệm trên hàng triệu câu trả lời AI cho thấy chỉ khoảng **15% số trang được truy xuất** thực sự xuất hiện làm nguồn trích dẫn cuối cùng, và **44.2% trích dẫn đến từ 30% nội dung đầu tiên của trang**.

### Bộ khung trình bày "Citation-Magnet" cho mọi trang trọng điểm:
1. **Hộp Tóm Tắt Điều Hành (Key Takeaways / TL;DR) ngay dưới H1:**
   - Gồm 3–5 gạch đầu dòng tóm lược kết luận quan trọng nhất, con số chính và khuyến nghị hành động.
2. **Tăng mật độ dữ kiện định lượng (+25% đến +33% khả năng trích dẫn):**
   - Thay mọi tính từ mơ hồ (*"nhanh chóng, tiết kiệm, phổ biến"*) bằng dữ liệu đo đếm được (*"xử lý 10,000 URL/phút"*, *"tiết kiệm 35% chi phí hạ tầng so với giải pháp X"*, *"khảo sát trên 420 doanh nghiệp năm 2026"*).
3. **Gắn trích dẫn chuyên gia & nguồn sơ cấp (+40% độ hiển thị):**
   - Nêu rõ tên người phát ngôn, chức vụ, đơn vị hoặc dẫn chiếu tài liệu tiêu chuẩn chính thức (RFC, W3C, Google Search Central, nghiên cứu ngành).

---

## 2. LLM Visibility (Độ Hiển Thị Trong Bộ Nhớ & Truy Xuất Của LLM)

LLM biết đến thương hiệu qua 2 con đường:
1. **Parametric Memory (Bộ nhớ huấn luyện):** Hình thành từ độ phủ thương hiệu lịch sử trên toàn mạng Internet.
2. **Live RAG Grounding (Truy xuất thời gian thực):** Khi người dùng hỏi về thông tin mới, giá cả, đánh giá hiện tại, LLM gọi công cụ tìm kiếm (`OAI-SearchBot`, Bing API, Google Search, `PerplexityBot`) để đọc web trực tiếp.

### Cách tối đa hóa cả hai kênh:
- Giữ định nghĩa nhất quán về thương hiệu trong 1 câu chuẩn (Brand Boilerplate) xuất hiện đồng bộ trên Trang giới thiệu (`/about`), `llms.txt`, LinkedIn, báo chí và trang đối tác:
  > *"[Tên Thương Hiệu] là [danh mục sản phẩm/dịch vụ cụ thể] chuyên giúp [nhóm khách hàng mục tiêu] giải quyết [bài toán cốt lõi] với [điểm khác biệt đo lường được]."*

---

## 3. Brand Mentions & Đồng Thuận Bên Thứ 3 (Earned Media Consensus)

> [!IMPORTANT]
> Khi người dùng hỏi AI: *"Đâu là công cụ/đơn vị [X] tốt nhất tại Việt Nam?"*, LLM **không chỉ đọc trang chủ của bạn** mà quét các bài tổng hợp độc lập ("Top 10...", bài so sánh báo chí, G2/Capterra/Trustpilot, Reddit, YouTube) để tìm **sự đồng thuận (Consensus)**.

### Chiến lược xây dựng Brand Mentions chất lượng cao:
- Xuất hiện trong các bài viết **Listicles / Roundups độc lập** đang đứng Top Google/Bing cho từ khóa danh mục ngành.
- Khuyến khích khách hàng thực để lại đánh giá chi tiết (nêu rõ tính năng và kết quả đạt được) trên Google Maps, các sàn đánh giá chuyên ngành và mạng xã hội.
- Xuất bản Case Study có tên khách hàng thật và chỉ số trước/sau rõ ràng để báo chí và blogger ngành trích dẫn lại.

---

## 4. Entity Signals (Tín Hiệu Thực Thể Chuẩn Hóa)

Để AI không nhầm lẫn thương hiệu của bạn với thực thể trùng tên khác (Entity Disambiguation):
- Duy trì tính nhất quán tuyệt đối của **Tên thương hiệu – Tên miền – Địa chỉ – Hồ sơ mạng xã hội – Người sáng lập/Chuyên gia đại diện**.
- Liên kết chặt chẽ bằng thuộc tính `@id` và `sameAs` trong JSON-LD.
- Với doanh nghiệp/sản phẩm đủ độ nhận diện báo chí, đăng ký và cập nhật thực thể trên **Wikidata**, **Crunchbase**, **GitHub** (nếu là công nghệ) và các danh bạ ngành chính thống.

---

## 5. AI Recommendations (Tối Ưu Để Được AI Đề Xuất Mua Hàng / Lựa Chọn)

AI tạo sinh cực kỳ thông minh trong việc ghép nối **nhu cầu cụ thể của người dùng (Constraints)** với **hồ sơ phù hợp của sản phẩm (Fit Profile)**. Một thương hiệu tự nhận *"tốt cho tất cả mọi người"* thường bị AI bỏ qua khi người dùng hỏi có điều kiện ràng buộc!

### Bí quyết: Minh bạch hóa "Best For / Use-Case Fit" ngay trên trang sản phẩm & bảng giá:
- Tạo trang so sánh trung thực (`/so-sanh/san-pham-a-vs-b`) và bảng phân loại rõ:
  - **Phù hợp nhất cho (Best for):** Quy mô đội ngũ nào, ngân sách bao nhiêu, bài toán kỹ thuật nào.
  - **Thông số giới hạn & Giá công khai:** Không giấu toàn bộ thông số cơ bản sau form liên hệ nếu thị trường đối thủ đều công khai, vì AI sẽ loại các lựa chọn thiếu dữ liệu kiểm chứng khỏi bảng so sánh trả về cho người dùng.
