# Trụ Cột 01: SEO Cốt Lõi (Search Engine Optimization)

> **Vai trò:** Nền móng bắt buộc của mọi hệ thống tìm kiếm. Cả Google Search truyền thống, Google AI Overviews/AI Mode lẫn Bing/ChatGPT Search đều lấy dữ liệu từ chỉ mục tìm kiếm cốt lõi. Không vượt qua tầng này thì mọi kỹ thuật AEO/GEO phía trên đều vô nghĩa.

---

## 1. Technical SEO (SEO Kỹ Thuật)

### Tiêu chuẩn Pass/Fail bắt buộc
- **HTTP Status & Canonical:** Mọi trang đích SEO trả mã `200 OK`, có duy nhất 1 thẻ `<link rel="canonical" href="https://..." />` tuyệt đối (absolute URL) tự tham chiếu hoặc trỏ về bản gốc chuẩn.
- **Cấu trúc URL sạch:** Chữ thường, phân tách bằng dấu gạch ngang (`-`), không chứa tham số phiên (`?session_id=`), độ sâu thư mục ≤ 3 cấp (`/danh-muc/ten-bai-viet`).
- **Kiến trúc Crawl Budget:** Chặn index các trang lọc đa chiều vô tận (faceted navigation như `?sort=price&color=red`) bằng `canonical` hoặc quy tắc xử lý tham số rõ ràng; không để xảy ra chuỗi redirect quá 1 bước (`301` trực tiếp từ A → C thay vì A → B → C).
- **XML Sitemap chuẩn:** Chia nhỏ nếu > 50,000 URL, chỉ chứa các URL trả `200 OK` + indexable, thuộc tính `<lastmod>` chỉ cập nhật khi nội dung trang thực sự thay đổi (Google bỏ qua `<priority>` và `<changefreq>`).
- **Bảo mật & Giao thức:** HTTPS toàn trang, hỗ trợ HTTP/2 hoặc HTTP/3, TTFB (Time to First Byte) `< 600ms` (lý tưởng `< 200ms` qua CDN).

---

## 2. On-Page SEO (Tối Ưu Trên Trang)

### Checklist chuẩn cho từng trang
- **Title Tag (`<title>`):** Độ dài **50–60 ký tự** (~580px), đặt thực thể/từ khóa chính ở nửa đầu tiêu đề, kèm điểm khác biệt rõ ràng để tăng CTR (ví dụ: năm cập nhật, số liệu, đối tượng áp dụng).
- **Meta Description:** Độ dài **130–155 ký tự**, tóm tắt giá trị cốt lõi + lời kêu gọi hành động cụ thể (dù Google có thể tự viết lại theo truy vấn, thẻ chuẩn giúp tăng CTR cho truy vấn khớp chính xác và làm tóm tắt cho mạng xã hội/bot).
- **Hệ thống Heading ngữ nghĩa:**
  - Duy nhất **1 thẻ `<h1>`** khớp ý định tìm kiếm chính.
  - Phân cấp chặt chẽ `<h2>` → `<h3>` (không nhảy cóc từ `<h1>` xuống `<h4>`).
  - Không lạm dụng thẻ Heading chỉ để chỉnh cỡ chữ ở menu/footer.
- **Tối ưu hình ảnh & Đa phương tiện:**
  - Định dạng thế hệ mới (`WebP` hoặc `AVIF`), dung lượng ảnh nội dung `< 150KB`.
  - Bắt buộc khai báo `width` và `height` (chống nhảy khung hình CLS).
  - Ảnh trên màn hình đầu tiên (Hero/LCP image): gắn `fetchpriority="high"` và **KHÔNG** gắn `loading="lazy"`; các ảnh bên dưới gắn `loading="lazy"`.
  - Thuộc tính `alt` mô tả chính xác ngữ cảnh thực tế của bức ảnh (hỗ trợ Google Images, Accessibility & Multimodal AI).
- **Liên kết nội bộ (Internal Linking):**
  - Mọi trang quan trọng không quá **3 cú nhấp chuột** tính từ Trang chủ.
  - Anchor text mô tả rõ chủ đề trang đích (tránh hoàn toàn anchor vô nghĩa như *"tại đây"*, *"xem thêm"*).
  - Không để tồn tại trang mồ côi (Orphan Pages — trang không có bất kỳ internal link nào trỏ tới).

---

## 3. Topical Authority (Thẩm Quyền Chủ Đề)

Google đánh giá thẩm quyền ở **cấp độ cụm chủ đề trên toàn tên miền (Site-wide Topical Depth)** thay vì từng bài đơn lẻ:

1. **Mô hình Hub & Spoke (Pillar & Cluster):**
   - **1 Trang Trụ Cột (Pillar Page):** Bao quát bức tranh tổng thể của một chủ đề lớn (2,000–3,500 từ, giàu bảng biểu và sơ đồ).
   - **8–20 Trang Vệ Tinh Chuyên Sâu (Cluster Pages):** Giải quyết triệt để từng ngách con, trường hợp sử dụng, bảng giá, lỗi thường gặp, so sánh đối đầu.
2. **Quy tắc liên kết cụm:**
   - Pillar Page liên kết xuống toàn bộ Cluster Pages.
   - Mỗi Cluster Page liên kết ngược lên Pillar Page ở 30% đầu bài và liên kết ngang sang 2–3 Cluster Pages cùng cụm có liên quan trực tiếp.
3. **Chống ăn thịt từ khóa (Keyword Cannibalization):**
   - Mỗi **Search Intent duy nhất** chỉ được phép có **1 URL đích đại diện**. Nếu có 2 bài viết cùng nhắm 1 ý định tìm kiếm, hãy gộp làm một và `301 Redirect` bài yếu hơn về bài chính.

---

## 4. Entity & Semantic SEO (SEO Thực Thể & Ngữ Nghĩa)

Công cụ tìm kiếm hiện đại hiểu thế giới qua **Thực thể (Entities)** và **Mối quan hệ ( triples: Chủ ngữ – Vị ngữ – Tân ngữ )** trong Knowledge Graph:

- **Xác lập Thực thể gốc của Website:** Khai báo JSON-LD `@graph` trên toàn site nối `Organization` (`@id: https://domain.com/#organization`) với `WebSite` (`@id: https://domain.com/#website`), đi kèm mảng `sameAs` trỏ tới toàn bộ hồ sơ chính thức (Google Business Profile, LinkedIn, Facebook, YouTube, GitHub, Wikipedia/Wikidata nếu có).
- **Thực thể Tác giả (E-E-A-T):** Mọi bài chuyên môn phải có trang hồ sơ tác giả riêng (`/tac-gia/ten-chuyen-gia`), liên kết bằng schema `Person` (`jobTitle`, `knowsAbout`, `sameAs`) để chứng minh chuyên môn thật.
- **Bao phủ thực thể đồng xuất hiện (Co-occurring Entities):** Khi viết về một chủ đề kỹ thuật/thương mại, hãy đề cập tự nhiên và chính xác các khái niệm, tiêu chuẩn đo lường, đơn vị tính và thực thể liên đới mà một chuyên gia thực thụ luôn nhắc tới.

---

## 5. Off-Page SEO (Xây Dựng Tín Hiệu Ngoài Trang)

- **Chất lượng hơn số lượng tuyệt đối:** 1 liên kết tự nhiên (editorial backlink) từ báo chí chuyên ngành, tổ chức giáo dục hoặc đối tác cùng lĩnh vực có giá trị hơn 1,000 backlink rác từ PBN/comment/profile.
- **Tài sản thu hút liên kết tự nhiên (Linkable Assets):** Xuất bản báo cáo khảo sát gốc theo năm, bộ công cụ tính toán miễn phí, benchmark ngành hoặc kho biểu mẫu mở — đây là nam châm hút cả Backlink tự nhiên lẫn AI Citations.
- **Unlinked Brand Mentions:** Lượt nhắc tên thương hiệu kèm ngữ cảnh chuyên môn trên các nền tảng uy tín (kể cả không gắn thẻ `<a>` dofollow) vẫn củng cố tín hiệu thực thể cho cả Google lẫn LLM.
