# 🛠️ KẾ HOẠCH TRIỂN KHAI: D3b-UX — Sửa theo báo cáo UI/UX v0.9.1

> **Ngày:** 2026-11-29 · **Phiên chính:** Claude Opus 5.5 · **Triển khai bằng:** 2 phiên phụ song song, Sonnet, effort medium
> **Lô A** (nhánh `feat/ux-a`): Tasks, Today, Calendar, nhắc nhở bị lỡ, Sidebar · **Lô B** (nhánh `feat/ux-b`): Inbox, Quick Capture, phím tắt, Command Palette, Settings, khay, Project
> Mỗi phiên **chỉ làm lô của mình**, worktree riêng tách từ `main` (`4de374a`). Chỗ nào không làm được hoặc phải làm khác thì ghi vào báo cáo, không tự đổi hướng.
> Đọc trước: [báo cáo UX](../review/lifehub_ux_review_20261129.md) (mã UX-xx bên dưới là của báo cáo này; ảnh ở `docs/media/ux/`), spec mục 4 ([../spec/lifehub_spec_20261126.md](../spec/lifehub_spec_20261126.md)).

## 1. Mục tiêu
- **Xong khi:** mọi mục của lô đã sửa đúng "Quyết định" bên dưới, có test cho logic mới, chạy mock nhìn lại đúng các ảnh trong báo cáo (cỡ 960 px và 1280 px, theme tối và sáng) và chụp ảnh "sau" vào `docs/media/ux/after/` (tên `ux-XX-after.jpg`). Mọi kiểm tra cũ vẫn xanh.
- **Không làm:** bộ phân tích cú pháp Quick Capture (`#tag @project !high`, sau v1.0); chọn nhiều/thao tác hàng loạt (UX-21 phần L); phím tắt T/N trong Inbox; tự nhận múi giờ; migration mới; đổi số phiên bản; tag; push.

## 2. Quyết định đã chốt

### Lô A — Tasks, Today, Calendar, nhắc nhở, Sidebar
| Mã | Quyết định |
|---|---|
| UX-01 | Panel chi tiết Task: **cửa sổ < 1100 px** thì panel là drawer đè lên bên phải (`position` tuyệt đối/fixed trong vùng nội dung, có bóng, danh sách giữ nguyên chiều rộng, không có backdrop chặn click; click dòng khác thì đổi Task). **≥ 1100 px** giữ chia đôi nhưng panel `clamp(320px, 30vw, 416px)` và danh sách có `min-width` để tiêu đề không bị che. Áp dụng cho cả Danh sách và Bảng. Không còn thanh cuộn ngang ở 960 px. |
| UX-07 | Bộ lọc Tasks: giữ hàng chip nhanh; gom Trạng thái / Ưu tiên / Tag / Lĩnh vực / Sắp xếp / "Hiện đã lưu trữ" vào một nút **"Lọc (n)"** mở popover (Radix, đã có trong dự án). `n` là số bộ lọc phụ đang khác mặc định. Nút "Xoá lọc" trong popover. Ở 960 px bộ lọc chỉ còn 1 hàng. |
| UX-08 | Danh sách Task, sắp xếp "Thủ công": Task đã xong xếp **sau** mọi Task chưa xong (giữ thứ tự thủ công trong từng nhóm). Chỉ làm ở frontend, không đổi Kanban. |
| UX-10 | Esc khi có Task đang chọn (tiêu điểm ở danh sách hoặc Bảng) thì đóng panel và trả tiêu điểm về dòng/thẻ đó. Không chặn Esc của dialog/popover đang mở. |
| UX-11 | Thêm menu "⋯" ở đầu panel chi tiết: **Lưu trữ**, **Xoá** (dùng lại hành động của `TaskContextMenu`). Toast Hoàn tác của xoá/lưu trữ Task kéo dài **8 giây**. Tooltip của mục Xoá ghi phím `Delete`. |
| UX-13 | Ẩn chip ưu tiên khi là "Trung bình"; chỉ hiện Thấp/Cao/Khẩn cấp. |
| UX-24 | Dòng Task: tiêu đề `flex-1 min-w-0` được ưu tiên; chip Dự án `max-width` khoảng 10rem, `truncate`, có `title` tên đầy đủ. |
| UX-21 | Hiện "n việc" (theo bộ lọc hiện tại) cạnh tiêu đề trang Tasks. Không làm chọn nhiều. |
| UX-12 | Calendar tuần: hàng "Cả ngày" tự giãn tới tối đa 3 mục mỗi ngày, quá thì hiện "+N" bấm mở popover liệt kê đủ; thanh "Chưa xếp lịch" không hiện "60 phút" khi là thời lượng mặc định; ở cửa sổ < 1100 px thanh này thu gọn mặc định (có nút mở). |
| UX-16 | Today: bỏ nút "Thêm nhanh" trong tiêu đề trang (titlebar đã có). Tooltip nút ở titlebar ghi rõ là thêm vào Inbox. |
| UX-23 | Today, Quá hạn: "Dời sang hôm nay" thành nút icon cuối dòng, có `aria-label` + tooltip; dòng không xuống hàng ở 800–960 px. |
| UX-06 | Nhắc nhở bị lỡ: **bỏ hộp thoại tự bật khi mở app.** Giữ banner trên Today với nút **"Xem"** (mở danh sách nhắc nhở bị lỡ — có thể dùng lại nội dung hộp thoại hiện tại, chỉ mở khi người dùng bấm) và **"Bỏ qua tất cả"**. Huy hiệu số ở mục "Hôm nay" trong sidebar có `aria-label` + tooltip "n nhắc nhở bị lỡ". Spec (dòng "lần mở tiếp theo…", mục nhắc nhở) yêu cầu "lần mở tiếp theo hiển thị danh sách nhắc nhở bị lỡ": banner + "Xem" đáp ứng điều này. |
| UX-15 | Sidebar: tên Project luôn có `title` (cả khi mở rộng). |

### Lô B — Inbox, Quick Capture, phím tắt, Palette, Settings, khay, Project
| Mã | Quyết định |
|---|---|
| UX-02 | Quick Capture: đổi dòng gợi ý thành **"Enter để lưu · Esc để đóng"** (vi) / "Enter to save · Esc to close" (en). Không làm phân tích cú pháp. |
| UX-17 | Quick Capture: lưu thành công thì hiện dấu ✓ + "Đã lưu vào Inbox" khoảng 400 ms rồi mới `hide()`. Lỗi giữ như cũ. |
| UX-03 | Inbox: nút chính **"Thành Task"** chuyển ngay, 1 click: gọi `inbox_convert_to_task` với `TaskCreate` chỉ có tiêu đề = dòng đầu nội dung (cắt theo giới hạn độ dài tiêu đề hiện có), còn lại mặc định. Menu "…" có **"Tuỳ chỉnh rồi chuyển thành Task…"** (mở hộp thoại hiện tại) và "Chuyển thành ghi chú" (giữ). |
| UX-04 | Toast sau khi chuyển thành Task: **"Mở"** (điều hướng tới Task, mở panel chi tiết) và **"Hoàn tác"** (8 giây). Hoàn tác cần **use case mới ở core** `inbox_undo_convert_to_task(inbox_id, task_id)`: trong **một transaction**, xoá mềm Task (đưa vào Thùng rác như xoá thường) và đưa mục Inbox về `Open` (xoá liên kết/thời điểm xử lý như trước khi chuyển). Từ chối (`CONFLICT`) nếu mục Inbox không ở `Processed` hoặc không phải chuyển sang đúng Task đó. Có test Rust (thành công, gọi hai lần → CONFLICT, sai task_id → CONFLICT), thêm vào mock IPC và `commands.ts`, sinh lại bindings nếu có kiểu mới. Không thêm migration; nếu bắt buộc phải có cột mới thì dừng và báo phiên chính. |
| UX-05 | `convert.onError`: lỗi không phải CONFLICT thì `toast.error` có mô tả, như `convertNote`; nút "Tạo" nhả ra, hộp thoại giữ nguyên nội dung. |
| UX-09 | `shortcuts.ts`: Ctrl+1…5 và Ctrl+, chạy cả khi đang gõ (ô nhập, trình soạn thảo). Giữ nguyên chặn các phím khác. Có test. |
| UX-14 | Command Palette: hiện phím tắt (`Kbd`) bên phải các lệnh "Đi tới" và các lệnh có phím tắt. Khi không có kết quả: thêm hai mục **"Thêm vào Inbox: “…”"** và **"Tạo Task: “…”"** dùng chuỗi đang gõ. |
| UX-19 | Settings: đổi tên tab "Phím tắt & hệ thống" thành **"Hệ thống"**; thêm mục **"Phím tắt"** chỉ đọc (bảng các phím trong app theo spec 4.6 + phím ghi nhanh toàn cục hiện tại). Phiên bản chỉ hiện một chỗ (ở tab Hệ thống, cạnh nút kiểm tra cập nhật). |
| UX-20 | Múi giờ: hiển thị nhãn thân thiện "(UTC+07:00) Hồ Chí Minh" (tính offset bằng `Intl`), giá trị lưu vẫn là mã IANA. |
| UX-18 | Khay: chuỗi menu theo ngôn ngữ trong Settings (vi/en), dựng lại menu khi đổi ngôn ngữ (đã có `tray::refresh`). Chỉ các chuỗi cố định; tiêu đề Task trong menu giữ nguyên. |
| UX-22 | Mô tả Project: tắt `resize` tay kéo, dùng kiểu ô nhập như các trường khác, hiện trạng thái lưu (dùng lại `SaveIndicator` của Notes nếu hợp). Kiểm tra đường lưu hiện có (blur/debounce) và ghi vào báo cáo. |

### Chung cho cả hai lô
- Chuỗi giao diện mới thêm vào **cả** `src/lib/i18n/vi.ts` và `en.ts`. Lô A thêm khoá ngay sau nhóm khoá `tasks.`/`today.`/`calendar.`; lô B sau nhóm `inbox.`/`capture.`/`settings.` (để giảm xung đột khi gộp; phiên chính sẽ giải quyết nếu vẫn xung đột).
- Không ghi nội dung người dùng vào log. Không chạm dữ liệu thật; chỉ chạy mock (`$env:VITE_IPC_MOCK=1; npx vite`) hoặc E2E (thư mục tạm).
- Dùng component có sẵn (Radix, `Kbd`, toast hiện tại). Không thêm thư viện mới.
- A11y: nút icon mới có `aria-label`; giữ được thao tác bằng bàn phím; focus trả về hợp lý sau khi đóng panel/popover.

## 3. File được sửa
| Lô | File | Ghi chú |
|---|---|---|
| A | `src/modules/tasks/**`, `src/modules/today/**`, `src/modules/calendar/**`, `src/modules/reminders/**`, `src/app/Sidebar.tsx` (và layout `src/app/**` nếu cần cho drawer) | không sửa `src/app/shortcuts.ts` |
| B | `src/modules/inbox/**`, `src/windows/quick-capture/**`, `src/app/shortcuts.ts`, `src/app/CommandPalette*` (hoặc file palette tương ứng), `src/modules/settings/**`, `src/modules/projects/**`, `src-tauri/src/modules/inbox/**`, `src-tauri/src/system/tray.rs`, `src-tauri/src/lib.rs` (đăng ký command), `src/lib/ipc/{commands.ts,mock.ts,bindings/**}` | |
| A, B | `src/lib/i18n/{vi,en}.ts`, test đi kèm, `docs/media/ux/after/*`, `docs/log/log_20261129_ux-<a\|b>.md` | |

> Không sửa `docs/INDEX.md`, `PROJECT_CONTEXT.md`, `docs/spec/**`, `docs/adr/**`, báo cáo UX. Không đổi phiên bản.

## 4. Các bước
1. [ ] Worktree riêng từ `main`, `npm ci`, build Rust lần đầu chạy nền.
2. [ ] Làm từng mục theo bảng của lô, mỗi nhóm liên quan một commit (`fix(ux): UX-xx …`).
3. [ ] Test cho logic mới (Vitest; Rust với UX-04).
4. [ ] Chạy mock, chụp ảnh "sau" ở 960 px và 1280 px, cả hai theme cho các màn đã sửa.
5. [ ] Kiểm tra (mục 5), viết log `docs/log/log_20261129_ux-<a|b>.md` (mỗi UX-xx: đã làm gì, khác quyết định chỗ nào).
6. [ ] Báo cáo. **Không push, không merge** — phiên chính review rồi hỏi người dùng.

## 5. Kiểm tra trước khi báo xong
- [ ] `npm run lint`, `npm test` (ghi số test), `npm run build`, `npm run version:check` xanh.
- [ ] Lô B (có đổi Rust): `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test` xanh (ghi số test); bindings chỉ đổi khi có kiểu mới (đổi do CRLF thì `git checkout -- src/lib/ipc/bindings`).
- [ ] `npm run e2e` trên máy 5/5 xanh (sửa spec nếu nhãn/luồng đổi có chủ đích, ví dụ nút "Thành Task" ở `inbox-to-task.e2e.ts`; ghi rõ trong log).
- [ ] `git diff main --stat` chỉ gồm file của lô mình ở mục 3.

## 6. Báo cáo (dòng đầu đúng mẫu)
`XONG: D3b-UX lô <A|B> | File: <file đã đổi> | Kiểm tra: <đã chạy gì: kết quả> | Khác kế hoạch: <không / gì> | Còn lại: <không / gì>`
