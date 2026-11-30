# Trụ Cột 06 (Mở Rộng): BCO — Tối Ưu Hạ Tầng Bot & Thu Thập Dữ Liệu (Bot & Crawl Infrastructure)

> **Vai trò:** Đây là mảnh ghép kỹ thuật thường bị bỏ sót nhất khiến nhiều website hiện đại dù giao diện rất đẹp nhưng **tàng hình hoàn toàn trước ChatGPT, Claude và Perplexity**. BCO đảm bảo mọi Search Bot và AI Crawler đọc được 100% nội dung với chi phí tài nguyên máy chủ thấp nhất.

---

## 1. Quy Tắc Sống Còn: SSR / SSG Parity (Chống "Mù JavaScript" Cho AI Bots)

### Sự thật kỹ thuật đã được kiểm chứng:
- **Googlebot** có hệ thống Web Rendering Service chạy nhân Chromium để thực thi JavaScript (dù tốn thêm thời gian hàng đợi render).
- Ngược lại, **`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot` KHÔNG thực thi JavaScript**. Chúng chỉ đọc chuỗi HTML thô đầu tiên mà máy chủ trả về!

### Bài kiểm tra nhanh (Zero-JS Test):
Chạy lệnh `curl -s https://yourdomain.com` hoặc `node ./bin/f-seo.js audit https://yourdomain.com`. Nếu kết quả chỉ có `<div id="root"></div>` và vài thẻ `<script src="...">` mà không thấy thẻ `<h1>`, nội dung bài viết, liên kết `<a href="...">` và `<script type="application/ld+json">` → **Website đang bị mù 100% trước các công cụ AI Search.**

### Giải pháp chuẩn kiến trúc:
- Sử dụng **SSR (Server-Side Rendering)**, **SSG (Static Site Generation)** hoặc **ISR (Incremental Static Regeneration)** (Next.js App Router, Astro, Nuxt, SvelteKit, hoặc CMS truyền thống có cache tĩnh).
- Mọi liên kết điều hướng phải dùng thẻ `<a href="/duong-dan">` thật (không dùng `<div onClick={() => router.push(...)}>` vì bot không kích hoạt sự kiện click).

---

## 2. Quản Trị `robots.txt` Phân Tầng 3 Nhóm Bot (Chuẩn RFC 9309)

Không bao giờ chặn mù quáng toàn bộ AI bằng danh sách đen cũ kỹ trên mạng nếu mục tiêu của bạn là **được AI trích dẫn và kéo khách hàng về web**:

1. **Nhóm Bắt Buộc Mở (`Allow: /`) — Search & Citation Crawlers:**
   - `Googlebot`, `Bingbot`, `Applebot`
   - `OAI-SearchBot` *(Bộ lập chỉ mục tìm kiếm của ChatGPT Search)*
   - `Claude-SearchBot` *(Bộ tìm kiếm trích dẫn của Anthropic Claude)*
   - `PerplexityBot` *(Bộ lập chỉ mục của Perplexity AI)*
2. **Nhóm Khuyến Nghị Mở (`Allow: /`) — User-Triggered Fetchers:**
   - `ChatGPT-User`, `Perplexity-User`, `Claude-User` *(Truy cập trực tiếp khi người dùng dán link sản phẩm/bài viết của bạn vào khung chat)*
3. **Nhóm Tùy Chọn Theo Chính Sách Dữ Liệu — Model Training Crawlers:**
   - `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`
   - *Chính sách `open-growth`:* Cho phép cả nhóm này nếu bạn là doanh nghiệp dịch vụ/thương hiệu mới muốn mô hình nền tảng ghi nhớ thương hiệu sâu nhất trong các phiên bản LLM tương lai.
   - *Chính sách `balanced` (Mặc định khuyến nghị cho nhà xuất bản nội dung):* Chặn nhóm Training nhưng mở hoàn toàn nhóm Search & User Fetchers ở trên.

---

## 3. Tiêu Chuẩn `llms.txt` & `llms-full.txt`

Đặt tại `https://yourdomain.com/llms.txt` (mã hóa UTF-8, `text/plain` hoặc `text/markdown`):
- Giúp các AI Coding Agents, trình đọc tài liệu tự động và các bộ RAG chuyên biệt nắm bắt ngay cấu trúc website, mô tả chuẩn thương hiệu, danh mục sản phẩm/bảng giá và tài liệu quan trọng mà không bị nhiễu bởi menu, quảng cáo hay mã HTML rườm rà.
- Cấu trúc chuẩn:
  1. `# Tên Thương Hiệu / Website`
  2. `> Đoạn tóm tắt định vị thương hiệu trong 1–2 câu rõ ràng`
  3. Các nhóm mục `## Sản phẩm / Dịch vụ cốt lõi`, `## Hướng dẫn & Tài liệu`, `## Chính sách & Liên hệ` kèm danh sách link Markdown `- [Tiêu đề](URL): Mô tả ngắn 1 dòng`.

---

## 4. Giao Thức IndexNow (Đẩy Chỉ Mục Tức Thì Trong Vài Phút)

- **Lợi ích:** Thay vì chờ bot tự quay lại quét sau nhiều ngày, mỗi khi website thêm mới, sửa giá/nội dung hoặc xóa URL, máy chủ gửi 1 HTTP POST nhẹ tới `https://api.indexnow.org/indexnow`.
- **Hiệu ứng dây chuyền:** Chỉ 1 lần ping lên `api.indexnow.org` sẽ tự động đồng bộ sang toàn bộ các công cụ tham gia (bao gồm **Microsoft Bing** — nền tảng cấp dữ liệu trực tiếp cho **Microsoft Copilot** và đối tác tìm kiếm AI, cùng Yandex, Naver, Seznam).
- Công cụ `f-seo` tích hợp sẵn lệnh `node ./bin/f-seo.js indexnow` để bạn gắn thẳng vào pipeline CI/CD hoặc webhook sau khi xuất bản bài viết.

---

## 5. Vệ Sinh Tường Lửa CDN / WAF & Kiểm Toán Server Logs

> [!CAUTION]
> Rất nhiều website cấu hình `robots.txt` mở cho `OAI-SearchBot` và `PerplexityBot`, nhưng lại bật chế độ *"Bot Fight Mode / Managed Challenge (CAPTCHA)"* gắt gao trên Cloudflare/WAF chặn toàn bộ IP đám mây! AI Bots **không giải CAPTCHA** — khi nhận mã `403 Forbidden` hoặc trang thử thách JS, chúng lập tức bỏ qua website của bạn.

- **Khuyến nghị WAF:** Whitelist các Verified Bots chính thống (theo danh sách IP chính thức hoặc Verified Bot Category trên Cloudflare cho Search Engine Crawlers & AI Search Crawlers), chỉ áp dụng Rate Limiting và chặn đối với các scraper giả mạo hoặc không tuân thủ.
