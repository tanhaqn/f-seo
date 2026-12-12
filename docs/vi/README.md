# f-seo — Tài Liệu Tiếng Việt

Bộ công cụ kiểm toán SEO kỹ thuật, tối ưu trích dẫn công cụ AI (GEO/AEO), quét đồ thị liên kết toàn trang và máy chủ MCP không phụ thuộc thư viện ngoài (Zero-dependency Node.js 20+).

## Kiểm tra một trang trước khi triển khai

Mở [công cụ kiểm tra HTML của TanHa Studio](https://tanhastudio.com/cong-cu/kiem-tra-seo-geo/), chọn tệp HTML trên máy hoặc thử mẫu Bảo Sơn. Xem lại canonical, chỉ thị robots và cú pháp JSON-LD rồi tải báo cáo văn bản. Trình duyệt xử lý mã nguồn ngay trên máy. Sau khi triển khai, chạy f-seo CLI trên URL công khai để kiểm tra phản hồi HTTP và tài nguyên liên kết.

## Cài Đặt & Tích Hợp

### 1. Cài đặt làm Antigravity Plugin
```bash
agy plugin install https://github.com/tanhaqn/f-seo
# Hoặc cài từ thư mục cục bộ:
agy plugin install ./f-seo
```

Sau khi cài đặt, plugin tự động kích hoạt:
- **MCP Server (`f-seo_toolkit`):** Cung cấp 5 công cụ gốc (`audit_page`, `crawl_site`, `extract_markdown`, `generate_site_kit`, `list_crawlers`).
- **Skill (`/seo-audit`):** Quy trình kiểm toán và sửa lỗi theo mức ưu tiên `P0` → `P2`.
- **Custom Agent (`seo-auditor`):** Chuyên gia kiểm toán SEO & kiến trúc liên kết chạy độc lập.
- **Rule (`seo-guardrails`):** Tự động kiểm soát chuẩn kỹ thuật khi chỉnh sửa `robots.txt`, `sitemap.xml`, `llms.txt`, HTML/TSX.

### 2. Chạy Trực Tiếp Qua CLI

```bash
# Kiểm toán 1 URL hoặc tệp HTML / thư mục build
node ./bin/f-seo.js audit https://example.com
node ./bin/f-seo.js audit ./examples/compliant-ssr --format md --out ./audit.md

# Quét toàn bộ website hoặc thư mục build tĩnh (bắt link 404, trang mồ côi, trùng Title/H1)
node ./bin/f-seo.js crawl ./examples/compliant-ssr --max-pages 50 --fail-under 85

# Chuyển đổi trang sang chuẩn Agent Markdown & tính lượng token tiết kiệm
node ./bin/f-seo.js markdown ./examples/compliant-ssr/index.html

# Khởi tạo bộ cấu hình robots.txt, llms.txt, JSON-LD @graph & khóa IndexNow
node ./bin/f-seo.js init --domain https://yourdomain.com --brand "Thương Hiệu" --type ecommerce --out ./public

# Gửi thông báo cập nhật URL qua IndexNow
node ./bin/f-seo.js indexnow --host yourdomain.com --key <KEY> --urls https://yourdomain.com/bai-moi
```

## Sổ Tay Chiến Lược 8 Trụ Cột (`docs/vi/playbooks/`)

1. [01-seo-core.md](./playbooks/01-seo-core.md) — SEO Kỹ thuật, On-Page, Cụm chủ đề & Thực thể
2. [02-aeo-answer-engine.md](./playbooks/02-aeo-answer-engine.md) — Tối ưu Answer-First (40–60 từ), Snippets & Q&A
3. [03-geo-generative-engine.md](./playbooks/03-geo-generative-engine.md) — Quy tắc 30% đầu trang, Mật độ số liệu & Trích dẫn AI
4. [04-aio-ai-optimization.md](./playbooks/04-aio-ai-optimization.md) — Google AI Mode (Query Fan-Out) & AI Analytics
5. [05-sxo-search-experience.md](./playbooks/05-sxo-search-experience.md) — Core Web Vitals (`INP ≤ 200ms`), UX & Navboost
6. [06-bco-bot-crawl-infra.md](./playbooks/06-bco-bot-crawl-infra.md) — SSR Parity, `robots.txt` 3 tầng, `llms.txt` & IndexNow
7. [07-sso-search-everywhere.md](./playbooks/07-sso-search-everywhere.md) — Đồng thuận thương hiệu đa kênh, YouTube & Local SEO
8. [08-axo-agentic-web.md](./playbooks/08-axo-agentic-web.md) — `Accept: text/markdown`, WebMCP & Structured Feeds
