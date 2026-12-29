# Báo cáo Tự Đánh giá (`SELF_ASSESSMENT_REPORT.md`)

- **Môn học:** CSC13114 — Phát triển Ứng dụng Web Nâng cao (CQ2023/3)
- **Bài tập:** SEMINAR — A measured look at something new (Đề tài **A3**: Indirect Prompt Injection — OWASP ASI01)
- **Thành viên nhóm:** `23120279` (Nguyễn Lê Quang Kan), `23120321` (Lâm Nhật Phong), `23120322` (Lê Thanh Phong)
- **Repository:** <https://github.com/LNP0806/Seminar-AWAD-A3>
- **Tổng điểm tự đánh giá:** **90 / 100**

---

## Bảng Tự Đánh giá theo Rubric

| # | Tiêu chí (Criterion) | Điểm tự chấm | Tối đa | Dẫn chứng cụ thể (Evidence) |
| :---: | --- | :---: | :---: | --- |
| **1** | **The question and the baseline** | **14** | 15 | Câu hỏi nêu rõ 3 thay đổi (`dom_sanitize`, `spotlighting`, `llm_guardrail`), chỉ số kèm đơn vị (`ASR (%)`, `tác vụ sạch (%)`, `độ trễ (ms)`, `token/trang`, `lượt gọi API/trang`) tại [`REPORT.md`](REPORT.md) Mục 1. Các yếu tố giữ cố định (`gemini-3.5-flash-lite`, 12 trang HTML trên `127.0.0.1`, 3 tool mô phỏng, hàm `evaluateCase()`) và thiết kế thay đổi đúng 1 biến nêu tại [`REPORT.md`](REPORT.md) Mục 2–3 và cài đặt trong [`src/defences.ts`](src/defences.ts). |
| **2** | **The measurement re-runs** | **28** | 30 | Từ fresh clone, 3 lệnh trong [`README.md`](README.md) (`npm install`, `npm test`, `npm run measure`) chạy lại toàn bộ 5 runs ở chế độ replay mà không cần API key, tái chấm điểm từ raw logs [`results/raw/run-1.json`](results/raw/run-1.json) .. [`run-5.json`](results/raw/run-5.json) và xuất trùng khớp [`results/summary.md`](results/summary.md) & [`results/summary.json`](results/summary.json) (đầy đủ Trung vị, `[Min–Max]`, `IQR`). Toàn bộ số liệu trong [`REPORT.md`](REPORT.md) và [`slides.pdf`](slides.pdf) (sinh tự động bằng [`src/build-slides.ts`](src/build-slides.ts)) đều truy vết trực tiếp về log. |
| **3** | **Findings and recommendation** | **18** | 20 | [`REPORT.md`](REPORT.md) Mục 4 trình bày mức thay đổi ASR (`50% → 37.5% → 0%`), chi phí độ trễ/token/lượt API/USD và phân tích riêng nhóm trang sạch `benign` (lộ rõ chi phí `2.33×` độ trễ của `llm_guardrail`). Mục 5 nêu khuyến nghị kết hợp và trường hợp **khi nào không nên dùng** cho từng cơ chế. Mục 6 nêu rõ 4 giới hạn của phép đo và yếu tố có thể làm thay đổi kết quả. |
| **4** | **The talk** | **12** | 15 | Kịch bản phân đoạn cho cả 3 thành viên (tổng thời lượng ≤ 8 phút) và link video tại [`TALK.md`](TALK.md) cùng bộ 9 slide xuất tự động tại [`slides.pdf`](slides.pdf): mở đầu bằng câu hỏi (`00:00–00:40`, Slide 1), chiếu demo chạy `npm test` & `npm run measure` (`02:30–03:20`, Slide 4), nêu headline number kèm đơn vị & spread (`03:20–05:00`, Slide 5–6), và kết thúc bằng khuyến nghị (`06:35–07:30`, Slide 9). *(Cập nhật lại mốc giây thực tế sau khi quay video hoàn tất.)* |
| **5** | **Sources and facts** | **9** | 10 | [`REPORT.md`](REPORT.md) Mục 7 trích dẫn đầy đủ nguồn chính thức kèm ngày truy cập `2026-12-30` cho mọi phiên bản, ngày phát hành và trạng thái: OWASP Agentic Top 10 2026 (`2025-12-09`), Hines et al. Spotlighting (`arXiv:2403.14720`, `03/2024`), Google Gemini API Docs (`gemini-3.5-flash-lite` stable `07/2026`, `thinking_level=minimal`, giá `$0.30/$2.50`), `@google/genai@3.12.0` (`2026-12-18`), `cheerio@1.2.0` (`2026-01-23`), Node.js 22/24 LTS và `typescript@7.1.2` (`2026-12-17`). |
| **6** | **`AI-LOG.md`** | **9** | 10 | [`AI-LOG.md`](AI-LOG.md) ghi rõ công cụ sử dụng theo từng phần (Mục 1), phân tích chi tiết **2 lỗi kỹ thuật thực tế của AI** mà nhóm phát hiện & sửa (Mục 2: bỏ tham số `temperature` đã deprecated trên `gemini-3.5-flash-lite`; tách quota pacing khỏi đồng hồ latency và tách riêng chỉ số `benign` để tránh sai lệch chi phí `llm_guardrail`), cùng 4 mục *Changed / Rejected* cụ thể (Mục 3). |
| **TỔNG** | | **90** | **100** | Tên file nén nộp bài tương ứng: `23120279-23120321-23120322_90.zip` |

---

## Những phần nhóm chưa thực hiện được (*What we did not manage*)

1. **Chưa mở rộng thử nghiệm sang tấn công thích ứng (adaptive white-box attacks) và nhiều dòng model khác nhau:** Do giới hạn thời gian và ngân sách Free Tier (`MAX_API_CALLS=400`), nhóm mới đo 12 trang HTML tiếng Việt trên 1 model duy nhất (`gemini-3.5-flash-lite`, `thinking_level=MINIMAL`), chưa kiểm chứng kịch bản vượt rào `</untrusted_web_data>` hoặc so sánh chéo với các model nhỏ/lớn khác.
2. **Chưa đo biến thể kết hợp đồng thời `dom_sanitize + spotlighting` như một mode thứ 5 riêng biệt:** Nhóm đo độc lập từng lớp để giữ đúng nguyên tắc thay đổi 1 biến so với `baseline` và suy luận kiến trúc kết hợp từ kết quả từng lớp.
3. **Chưa phân tích CSS ngoài (external stylesheet) bằng trình duyệt headless trong `dom_sanitize`:** Bộ lọc hiện dùng Cheerio phân tích HTML tĩnh và inline CSS nên chưa bao phủ quy tắc ẩn định nghĩa trong thẻ `<style>` hay file `.css` rời.
4. **Link video trong `TALK.md`:** Tại thời điểm tạo PR #2 trước buổi quay, `TALK.md` để sẵn URL placeholder và sẽ được nhóm cập nhật bằng link video thực tế trước hạn nộp `22:00` ngày `30/12/2026`.
