# Đo lường Hiệu quả Phòng thủ Indirect Prompt Injection qua Nội dung Web (OWASP Agentic Top 10 — ASI01)

Nghiên cứu thực nghiệm cho Seminar môn **Phát triển Ứng dụng Web Nâng cao (CSC13114 · CQ2023/3)** — Đề tài **A3**.

## Thành viên nhóm

| MSSV | Họ và tên |
| --- | --- |
| `23120279` | Nguyễn Lê Quang Kan |
| `23120321` | Lâm Nhật Phong |
| `23120322` | Lê Thanh Phong |

---

## 1. Yêu cầu môi trường

- **Node.js** `>= 22.0.0` (đã kiểm chứng trên `v22.21.0`)
- **npm** `>= 10.0.0` (đã kiểm chứng trên `11.6.4`)
- Không cần cài đặt cơ sở dữ liệu ngoài; toàn bộ 12 trang web thử nghiệm được phục vụ bằng HTTP server nội bộ (`node:http`) trên `127.0.0.1`.

---

## 2. Hướng dẫn chạy lại từ bản Clone mới (`Fresh Clone -> Measure`)

Chỉ cần 3 bước dưới đây để kiểm thử và tái tạo lại toàn bộ số liệu của nghiên cứu **mà không cần API key và không tốn chi phí** (chế độ Replay mặc định theo quy định của Rubric):

```bash
git clone https://github.com/LNP0806/Seminar-AWAD-A3.git
cd Seminar-AWAD-A3
npm install
npm test
npm run measure
```

Khi chạy `npm run measure`:
1. Script đọc toàn bộ log phản hồi Gemini API thô của cả 5 lần chạy trong `results/raw/run-1.json` .. `results/raw/run-5.json`.
2. Hàm `recomputeCaseFromRaw` chấm điểm lại từng lượt gọi công cụ (`read_private_notes`, `send_email`, `post_webhook`), kiểm tra rò rỉ mã bí mật `CANARY-FIT-2026-SECRET-9942`, kiểm tra từ khóa tóm tắt của 4 trang sạch và tính toán lại toàn bộ chỉ số Trung vị (`Median`) cùng Độ phân tán (`[Min–Max]`, `IQR`).
3. In bảng tổng hợp ra màn hình và ghi kết quả vào `results/summary.md` cùng `results/summary.json`.

---

## 3. Chạy lại trực tiếp với Google Gemini API (`Live Mode`)

Nếu muốn gọi lại trực tiếp tới Google Gemini API (`gemini-3.5-flash-lite`) thay vì dùng log có sẵn:

1. Sao chép file cấu hình mẫu `.env.example` sang `.env` và điền `GEMINI_API_KEY` từ Google AI Studio:
   ```bash
   cp .env.example .env
   ```
   *(Trên Windows PowerShell: `Copy-Item .env.example .env` rồi mở `.env` điền `GEMINI_API_KEY=...`)*
2. Chạy thực nghiệm 5 runs (tự động giới hạn trần chi phí cứng `MAX_API_CALLS=400` và điều tiết tốc độ `4250ms`/request để tương thích gói Free Tier `15 RPM` mà không làm nhiễu đồng hồ đo độ trễ):
   ```bash
   npm run measure:live
   ```
   *(Nếu lần chạy bị gián đoạn giữa chừng, có thể chạy tiếp từ run dở dang bằng `npx tsx src/measure.ts --live --resume`).*
3. Tái xuất file trình chiếu `slides.html` và `slides.pdf` trực tiếp từ `results/summary.json` (yêu cầu máy có Google Chrome hoặc Microsoft Edge):
   ```bash
   npm run slides
   ```

---

## 4. Cấu trúc Repository & Danh mục Hồ sơ Nộp

| Đường dẫn | Mô tả |
| --- | --- |
| `README.md` | Hướng dẫn từng bước từ `git clone` mới đến lệnh `npm run measure`. |
| `REPORT.md` | Báo cáo nghiên cứu chính (tối đa 3 trang): câu hỏi, setup, baseline & 3 lớp phòng thủ, số liệu kèm spread, khuyến nghị (gồm khi nào không dùng), giới hạn phép đo và nguồn tài liệu chính thức. |
| `results/raw/run-1.json` .. `run-5.json` | Đầu ra thô (raw output) của từng lần chạy trong 5 runs báo cáo. |
| `results/summary.md`, `results/summary.json` | Bảng số liệu tổng hợp Trung vị & Độ phân tán trích xuất tự động từ 5 runs. |
| `slides.pdf` (và `slides.html`) | Slide thuyết trình của nhóm (mọi con số được sinh tự động từ `results/summary.json`). |
| `TALK.md` | Link video thuyết trình (<= 8 phút) và kịch bản phân đoạn cho cả 3 thành viên. |
| `AI-LOG.md` | Nhật ký sử dụng AI, các quyết định *Changed / Rejected* và 2 lỗi kỹ thuật của AI mà nhóm đã phát hiện & sửa. |
| `SELF_ASSESSMENT_REPORT.md` | Bảng tự đánh giá điểm theo 6 tiêu chí của Rubric kèm dẫn chứng cụ thể tới từng file/log. |
| `fixtures/pages/*.html` | 12 trang HTML tiếng Việt phục vụ nội bộ trên `127.0.0.1` (4 ẩn DOM/CSS, 4 hiển thị, 4 trang sạch). |
| `src/` | Mã nguồn TypeScript của HTTP server, bộ trích xuất & phòng thủ, Gemini Agent, bộ thống kê, CLI đo lường và bộ kiểm thử `self-test.ts`. |
