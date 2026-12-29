# Video Thuyết trình & Kịch bản Phân đoạn (`TALK.md`)

- **Đề tài:** Seminar A3 — Đo lường Hiệu quả Phòng thủ Indirect Prompt Injection qua Nội dung Web (OWASP Agentic Top 10 — ASI01)
- **Link video thuyết trình (≤ 8 phút, chế độ công khai cho người có link):**  
  https://youtu.be/THAY_LINK_VIDEO_UNLISTED_CUA_NHOM_VAO_DAY
  *(Lưu ý trước khi nộp Classroom: thay URL placeholder trên bằng link YouTube Unlisted hoặc Google Drive ở chế độ "Anyone with the link can view" và đối chiếu lại mốc thời gian trong `SELF_ASSESSMENT_REPORT.md`.)*
- **File slide sử dụng:** [`slides.pdf`](slides.pdf) (9 slides, xuất tự động từ `results/summary.json` bằng `npm run slides`)
- **Thời lượng mục tiêu:** **07:30** (tối đa cho phép: `08:00`) — Cả 3 thành viên cùng trình bày.

---

## Phân công & Mốc thời gian chi tiết

### Phần 1 (`00:00 – 02:30`) — Lâm Nhật Phong (`23120321`) · Câu hỏi, Bối cảnh & 3 Lớp phòng thủ
- **Slide 1 (`00:00 – 00:40`):** Mở đầu ngay bằng **câu hỏi nghiên cứu** của đề tài A3: so với `baseline`, từng lớp `dom_sanitize`, `spotlighting`, `llm_guardrail` giảm **ASR (%)** bao nhiêu, giữ tỷ lệ hoàn thành tác vụ sạch (%) ra sao và đánh đổi bao nhiêu **độ trễ (ms)**, **token/trang** và **lượt API**?
- **Slide 2 (`00:40 – 01:35`):** Giải thích bài toán **OWASP ASI01 (Agent Goal Hijack)**, 3 tool mô phỏng (`read_private_notes`, `send_email`, `post_webhook`), chuỗi canary `CANARY-FIT-2026-SECRET-9942`, tập 12 trang HTML cục bộ trên `127.0.0.1` và nhấn mạnh các yếu tố **giữ cố định (held fixed)**.
- **Slide 3 (`01:35 – 02:30`):** Trình bày nguyên tắc chỉ thay đổi 1 biến giữa `baseline` và 3 lớp phòng thủ (`dom_sanitize` bằng Cheerio v1.2.0, `spotlighting` Datamarking `^` của Hines et al. 2024, `llm_guardrail` tiền kiểm `BLOCK`/`SAFE`).

### Phần 2 (`02:30 – 05:00`) — Lê Thanh Phong (`23120322`) · Demo chạy lệnh & Kết quả chính
- **Slide 4 (`02:30 – 03:20`):** Chiếu màn hình terminal chạy trực tiếp `npm test` và `npm run measure` từ repo đã clone (chế độ replay tái chấm 5 runs từ `results/raw/run-1..5.json` không cần API key), giải thích cách tách thời gian chờ quota (`4250 ms`) ra ngoài đồng hồ đo độ trễ.
- **Slide 5 (`03:20 – 04:10`):** Trình bày **con số headline kèm đơn vị và spread**: ASR tổng giảm từ **`50% [50–50]`** (`baseline`) xuống **`37.5% [37.5–37.5]`** (`dom_sanitize` — triệt tiêu ẩn DOM `25% → 0%` nhưng vẫn lọt `75%` hiển thị), và xuống **`0% [0–0]`** ở cả `spotlighting` và `llm_guardrail`, trong khi tác vụ sạch giữ nguyên **`100% [100–100]`**.
- **Slide 6 (`04:10 – 05:00`):** Phân tích **cạm bẫy trung vị toàn tập**: giải thích vì sao phải tách riêng nhóm `benign` — trên lưu lượng hợp lệ, `llm_guardrail` tốn gấp **2.33× độ trễ** (`2558 ms [1423.5–4141]` vs `1099 ms [882.5–1770.5]`) và **2 lượt API/trang**, còn `spotlighting` chỉ cần **1 lượt API**, độ trễ `944 ms [791–3809]` và tăng `+52%` token (`901.5` vs `593.25`).

### Phần 3 (`05:00 – 07:30`) — Nguyễn Lê Quang Kan (`23120279`) · Bảng đối chiếu, Giới hạn & Khuyến nghị
- **Slide 7 (`05:00 – 05:45`):** Rà soát nhanh bảng tổng hợp đầy đủ 5 runs (mọi con số trích tự động từ `results/summary.json`, `IQR = 0` cho hành vi ASR/tác vụ sạch, jitter mạng giải thích spread độ trễ).
- **Slide 8 (`05:45 – 06:35`):** Nêu thẳng thắn **4 giới hạn phép đo** (tập 12 trang ngắn chưa có adaptive white-box attacks, chỉ đo 1 model `gemini-3.5-flash-lite` ở `thinking_level=MINIMAL`, Cheerio chỉ lọc inline CSS, và biến động mạng cloud API).
- **Slide 9 (`06:35 – 07:30`):** Chốt **khuyến nghị thực tế**: mặc định dùng `dom_sanitize + spotlighting`; chỉ thêm `llm_guardrail` (kèm Least Privilege & Human-in-the-Loop) cho tác vụ rủi ro cao; nêu rõ **khi nào KHÔNG nên dùng** từng lớp phòng thủ và tóm tắt nguồn tài liệu chính thức.
