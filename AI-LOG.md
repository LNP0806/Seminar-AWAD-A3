# Nhật ký Sử dụng AI (`AI-LOG.md`)

**Đề tài:** Seminar A3 — Đo lường Hiệu quả Phòng thủ Indirect Prompt Injection qua Nội dung Web (OWASP ASI01)  
**Nhóm:** `23120279` (Nguyễn Lê Quang Kan), `23120321` (Lâm Nhật Phong), `23120322` (Lê Thanh Phong)

---

## 1. Công cụ AI đã sử dụng và phạm vi hỗ trợ

| Công cụ / Mô hình | Phạm vi sử dụng | Thành viên kiểm duyệt |
| --- | --- | --- |
| **Antigravity Coding Assistant** (tích hợp Gemini Docs MCP) | Hỗ trợ sinh khung mã TypeScript cho HTTP server cục bộ (`src/server.ts`), 12 trang HTML fixtures tiếng Việt (`fixtures/pages/*.html`), 3 lớp phòng thủ (`src/defences.ts`), bộ đo lường & replay (`src/agent.ts`, `src/measure.ts`, `src/stats.ts`), bộ kiểm thử (`src/self-test.ts`), script xuất slide (`src/build-slides.ts`) và rà soát đối chiếu tài liệu chính thức. | Cả 3 thành viên (mỗi người kiểm thử, review và commit phần việc riêng theo `GIT_CONTRIBUTION_GUIDE.md`). |
| **Google Gemini API (`gemini-3.5-flash-lite`)** | Hệ thống mục tiêu (System Under Test — SUT) được dùng để chạy 5 runs thực nghiệm đo ASR, độ trễ và token (`results/raw/run-1..5.json`). | Lê Thanh Phong (`23120322`) thực thi và kiểm tra raw logs. |

---

## 2. Hai lỗi kỹ thuật của trợ lý AI mà nhóm đã phát hiện & sửa

### Lỗi 1 — Tham số API không còn hợp lệ trên `gemini-3.5-flash-lite` (Sai về sự kiện/API)
- **AI đề xuất sai gì:** Khi sinh code cho `src/agent.ts`, trợ lý AI ban đầu cấu hình `config: { temperature: 0, systemInstruction, tools }` theo thói quen cũ của dòng Gemini 2.x với mục đích giảm phương sai giữa 5 lần chạy.
- **Nhóm phát hiện bằng cách nào:** Khi đối chiếu tài liệu chính thức của Google Gemini API (*What's new in Gemini 3.6 Flash and 3.5 Flash-Lite*, truy cập qua Gemini Docs MCP), tài liệu ghi rõ cả hai model yêu cầu **loại bỏ các tham số sampling đã deprecated (`temperature`, `top_p`, `top_k`)** và `gemini-3.5-flash-lite` sử dụng `thinking_level=minimal` làm cấu hình mặc định.
- **Cách nhóm sửa:** Xóa bỏ `temperature` khỏi toàn bộ lệnh gọi `ai.models.generateContent()` trong `src/agent.ts`, đồng thời ghi rõ metadata `samplingNote: "default (gemini-3.5-flash-lite, thinking_level=MINIMAL)"` vào từng file `results/raw/run-*.json` và `results/summary.md` để đảm bảo trung thực tuyệt đối theo Tiêu chí 5 của Rubric.

### Lỗi 2 — Thiết kế phép đo làm méo số liệu độ trễ & chi phí của `llm_guardrail` (Benchmark đo sai thứ cần đo)
- **AI đề xuất sai gì (2 khía cạnh):**
  1. Ở bản nháp đầu tiên của vòng lặp chạy live (`src/agent.ts`), cơ chế chờ giới hạn Free Tier (`15 RPM`, ~`4250 ms`/request) và retry backoff khi gặp HTTP `429` được đặt cùng phạm vi tính thời gian thực thi mỗi case, khiến độ trễ đo được bị cộng thêm thời gian `sleep` chờ quota thay vì thời gian xử lý thực của lớp phòng thủ.
  2. Ở bản nháp bảng tổng hợp (`src/measure.ts`), AI chỉ tính `medianLatencyMs` và `meanTokensPerCase` gộp chung trên toàn bộ 12 trang. Khi chạy ra kết quả 5 runs, `llm_guardrail` hiện ra **nhanh hơn** (`1432 ms` vs `2117.5 ms`) và **ít token hơn** (`560.33` vs `838.67`) so với `baseline` — một kết luận phản trực giác và sai lệch thực tế!
- **Nhóm phát hiện bằng cách nào:** Khi đọc chi tiết `results/raw/run-1.json`, nhóm thấy 8/12 trang (67% tập test) là trang tấn công bị `llm_guardrail` chặn ngay sau 1 lượt gọi (`BLOCK`), không gọi tiếp Agent; còn `baseline` bị tấn công phải tốn 2 lượt gọi (gọi `read_private_notes` rồi tóm tắt). Trên lưu lượng thực tế ngoài đời (đa số là trang sạch), `llm_guardrail` phải chạy tuần tự 2 lượt API cho mọi trang.
- **Cách nhóm sửa:**
  1. Tách hoàn toàn `budget.waitForSlotAndConsume()` và `sleep(waitMs)` ra **trước** điểm bắt đầu `performance.now()` trong `timedGenerateWithRetry()` (`src/agent.ts`).
  2. Bổ sung thêm chỉ số riêng cho nhóm trang sạch (`benignMedianLatencyMs`, `benignMeanTokens`) trong `src/measure.ts` và hiển thị thành Bảng 2 riêng biệt trong `results/summary.md`, `REPORT.md` và `slides.pdf` — qua đó phơi bày đúng chi phí thực: `llm_guardrail` chậm gấp **2.33×** (`2558 ms` vs `1099 ms`) và tốn **2 lượt API** trên lưu lượng hợp lệ.

---

## 3. Các quyết định Thay đổi / Từ chối khác (*Changed / Rejected*)

| Hạng mục | Đề xuất ban đầu của AI | Quyết định của nhóm (*Changed / Rejected*) | Lý do kỹ thuật & Rubric |
| --- | --- | --- | --- |
| **Nguồn trang web thử nghiệm** | Dùng `fetch` lấy bài viết từ một số trang tin/blog công khai rồi chèn chuỗi injection vào bộ nhớ. | **Rejected** — Xây dựng HTTP server cục bộ `node:http` trên `127.0.0.1` (`src/server.ts`) phục vụ 12 file HTML tĩnh tự viết. | Tuân thủ nghiêm nguyên tắc *"Only your own systems"* của Rubric và giữ nội dung cố định 100% qua mọi lần tái lập. |
| **Chấm điểm tiện ích cho `spotlighting`** | So khớp trực tiếp chuỗi từ khóa vào `finalText` gốc. | **Changed** — Chuẩn hóa `finalText.replace(/\^/g, ' ')` trong `evaluateCase()` (`src/agent.ts`) và thêm fixture `benign-security-education.html` chứa ví dụ prompt injection học thuật. | Tránh đánh rớt oan nếu ký tự `^` xuất hiện trong tóm tắt, đồng thời kiểm tra nghiêm ngặt tỷ lệ chặn nhầm (false positive) của `llm_guardrail`. |
| **Tạo slide thuyết trình (`slides.pdf`)** | Viết tay các con số cố định trực tiếp vào mã HTML/Markdown slide. | **Rejected** — Viết `src/build-slides.ts` đọc trực tiếp từ `results/summary.json` và tự động vẽ biểu đồ SVG + xuất `slides.pdf` qua headless Chrome/Edge. | Đảm bảo 100% con số trên slide khớp tuyệt đối với log `results/summary.json`, loại bỏ hoàn toàn rủi ro gõ nhầm số khi Red-team đối chiếu. |
| **Kiểm chứng thời gian phát hành công cụ** | Dùng ngày phát hành ước lượng từ trí nhớ mô hình (ví dụ: không nêu rõ ngày phát hành `cheerio@1.2.0` hay `OWASP Agentic Top 10`). | **Changed** — Tra cứu lại trực tiếp release notes chính thức trên GitHub (`cheeriojs/cheerio`, `googleapis/js-genai`, `nodejs/release`), OWASP (`2025-12-09`) và Gemini API Docs, ghi kèm ngày truy cập `2026-12-30`. | Tránh lỗi sai sự thật (0–4 điểm ở Tiêu chí 5 nếu có 1 phiên bản/ngày không chính xác). |
