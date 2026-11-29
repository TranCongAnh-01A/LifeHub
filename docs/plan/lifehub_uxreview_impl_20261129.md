# 🛠️ KẾ HOẠCH: Đánh giá UI/UX LifeHub (v0.9.1)

> **Ngày:** 2026-11-29 · **Phiên chính:** Claude Opus 5.5 · **Thực hiện:** phiên phụ "UX review", Sonnet, effort high
> **Bật:** plugin `impeccable` (audit/critique UI), skill `web-design-guidelines` (a11y, guideline giao diện)
> **Chỉ đánh giá, KHÔNG sửa code.** Chỗ nào không làm được: ghi vào báo cáo.

## 1. Vai trò và mục tiêu
Bạn là chuyên gia UI/UX khó tính. Tìm **lỗi giao diện** và **thiết kế gây khó chịu** cho một người dùng Windows dùng LifeHub hằng ngày (Inbox/Quick Capture, Tasks, Projects, Calendar, Notes, Today, Settings, Command Palette).
Kết quả này sẽ ghép với các điểm người dùng tự ghi trong 2 tuần dùng thật để làm D3b (sửa theo lô trước `v1.0.0`).

**Xong khi:** có file `docs/review/lifehub_ux_review_20261129.md` (theo `docs/review/TEMPLATE_review.md` nếu hợp), mỗi phát hiện có: mã (UX-01…), màn hình, mức độ (Nghiêm trọng / Khó chịu / Nhỏ), mô tả, cách tái hiện, ảnh chụp nếu có (lưu `docs/media/ux/`), đề xuất sửa ngắn, ước lượng công sức (S/M/L). Cuối file: top 10 nên sửa trước v1.0.

## 2. Cách làm
- Đọc trước: spec `docs/spec/lifehub_spec_20261126.md` (mục UI/UX, phím tắt, 12.2), `docs/PROJECT_CONTEXT.md`, `docs/release/acceptance-v1.md`.
- **Chạy app ở chế độ mock trong trình duyệt tích hợp** (không chạm dữ liệu thật):
  `$env:VITE_IPC_MOCK=1; npx vite` → mở trong Browser pane (tạo `.claude/launch.json` nếu cần, chỉ thêm cấu hình, không commit).
  Thử cả dữ liệu ít và dữ liệu lớn (`window.__lifehubMock.seedLarge()` trong console).
- **Cấm** mở hay điều khiển bản LifeHub đã cài, cấm chạy `npm run tauri dev` với dữ liệu thật, cấm chạm `%LOCALAPPDATA%\com.lifehub.app`.
- Phần chỉ có ở app thật (cửa sổ Quick Capture riêng, khay, thông báo Windows, titlebar tự vẽ, phím tắt toàn cục): đánh giá qua đọc code `src/` và `src-tauri/src/system/`, ghi rõ "đánh giá qua code".
- Soi theo các tiêu chí:
  - Luồng chính: số bước/click, phím tắt có nhất quán và có gợi ý không, focus sau mỗi hành động, Enter/Esc.
  - Phản hồi: loading, rỗng, lỗi, xác nhận xoá, hoàn tác, toast.
  - Bố cục: mật độ, căn chỉnh, cắt chữ, cửa sổ hẹp (khoảng 800 px) và rộng, cuộn.
  - Chữ tiếng Việt: dấu bị cắt, câu chữ khó hiểu, trộn Anh–Việt.
  - Theme sáng/tối, độ tương phản, trạng thái hover/focus nhìn thấy được.
  - A11y: bàn phím đi hết được, nhãn cho screen reader, vùng bấm.
  - Hiệu năng cảm nhận với dữ liệu lớn.
- Dùng skill của `impeccable` (audit/critique) và `web-design-guidelines` khi hợp; ghi skill nào đã dùng.

## 3. File được sửa
| File | Việc |
|---|---|
| `docs/review/lifehub_ux_review_20261129.md` | tạo |
| `docs/media/ux/*.png` | tạo (ảnh chụp, đặt tên `ux-XX-<mo-ta>.png`) |

Không sửa file nào khác. **Không commit, không đổi nhánh** (phiên dùng chung thư mục với phiên chính). Dừng dev server khi xong.

## 4. Báo cáo (dòng đầu đúng mẫu)
`XONG: đánh giá UX | File: <file> | Kiểm tra: <màn hình đã soi, số phát hiện theo mức độ> | Khác kế hoạch: <không / gì> | Còn lại: <không / gì>`
