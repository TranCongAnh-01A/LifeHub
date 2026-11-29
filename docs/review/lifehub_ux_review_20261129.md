# 🔎 BÁO CÁO ĐÁNH GIÁ UI/UX: LifeHub v0.9.1

> **Ngày đánh giá:** 2026-11-29 · **Người đánh giá:** phiên phụ "UX review" (Sonnet) · **Đầu vào cho:** D3b (sửa theo lô trước `v1.0.0`)
> **Chỉ đánh giá, không sửa code.** Ảnh chụp: `docs/media/ux/` (định dạng `.jpg`, tên `ux-NN-…`).

## 1. Tổng quan

- **Mức độ:** Cần cải thiện. Nền tảng tốt (token màu có kiểm tương phản, danh sách ảo hoá chịu được 5.000 Task, hộp thoại và menu dùng Radix nên Esc/focus chuẩn). Vấn đề tập trung ở **bố cục khi cửa sổ hẹp + panel chi tiết**, **luồng Inbox → Task còn nặng**, và **vài chỗ nói dối người dùng** (gợi ý cú pháp chưa có).
- **Tổng số phát hiện: 24** — 🔴 Nghiêm trọng 2 · 🟡 Khó chịu 10 · 🟢 Nhỏ 12.
- Cuối file có **Top 10 nên sửa trước v1.0** (mục 5).

### Phạm vi và cách làm

| Hạng mục | Cách đánh giá |
|---|---|
| Today, Inbox, Tasks (danh sách + Bảng + panel chi tiết), Calendar (tuần), Notes (danh sách + soạn thảo), Project (Tổng quan), Thùng rác, Settings (Chung, Phím tắt & hệ thống, Dữ liệu), Command Palette, hộp thoại "Chuyển thành Task", hộp thoại nhắc nhở bị lỡ | **Chạy thật** ở chế độ mock (`VITE_IPC_MOCK=1`, Browser pane). Cỡ 800 px (mặc định pane), 960 px (tối thiểu thật của cửa sổ, `tauri.conf.json` `minWidth: 960`) và 1280 px. Cả theme tối và sáng. |
| Dữ liệu lớn | Chạy cấu hình `lifehub-mock-5000` (`VITE_MOCK_SEED=5000`, 5.054 Task) — tab Tasks. |
| Quick Capture (cửa sổ riêng), khay hệ thống, thông báo Windows, titlebar tự vẽ, phím tắt toàn cục | **Đánh giá qua code** (`src/windows/quick-capture/QuickCapture.tsx`, `src/app/TitleBar.tsx`, `src-tauri/src/system/tray.rs`, `src/app/shortcuts.ts`). Không chạy được ở bản mock. |
| A11y | Qua code (`role`, `aria-*`, `Kbd`) và thao tác bàn phím trong trình duyệt. **Không** thử với trình đọc màn hình thật. |
| Skill dùng | Không gọi `impeccable` / `web-design-guidelines` qua công cụ Skill (không có trong danh sách skill khả dụng của phiên). Tiêu chí tương đương (tương phản, focus, nhãn, vùng bấm, trạng thái rỗng/lỗi) được áp dụng thủ công; tương phản tính bằng công thức WCAG. |

### Điểm tốt (giữ nguyên)

- Tương phản token đạt: chữ mờ `--muted` trên nền tối 6,3:1 và trên surface 5,3:1; theme sáng 6,4:1 (đều ≥ 4,5:1).
- Danh sách Task dùng ảo hoá (DOM chỉ ~480 phần tử với 5.054 Task) và có điều hướng bàn phím (↑ ↓ Home End Enter Space Delete, `role="listbox"`, `aria-activedescendant`).
- Xoá Task có toast "Hoàn tác" (5 giây). Empty state Thùng rác, Notes, "Không có kết quả" ở palette đều có.
- Theme sáng không vỡ ở các màn đã xem; Enter trong hộp thoại gửi form đúng.

---

## 2. Phát hiện chi tiết

Quy ước công sức: **S** ≤ nửa ngày · **M** 1–2 ngày · **L** > 2 ngày.

### 🔴 NGHIÊM TRỌNG

#### UX-01 — Mở panel chi tiết Task làm danh sách bị bóp nghẹt, không đọc được tiêu đề
- **Màn hình:** Tasks (Danh sách và Bảng).
- **Mô tả:** Panel chi tiết cố định `w-[26rem]` (416 px, `TaskDetailPanel.tsx:495`). Ở cửa sổ **960 px (cỡ tối thiểu thật)** phần còn lại cho danh sách chỉ ~350 px: nút "Danh sách" bị xuống dòng, nút "Task mới" bị cắt mất, bộ lọc chiếm gần hết chiều cao, **chỉ thấy 2–3 dòng Task, tiêu đề bị che hoàn toàn (chỉ còn chip tag/ưu tiên), xuất hiện thanh cuộn ngang**. Ở 1280 px tiêu đề vẫn bị cắt ("Họp với khách G…"). Ở Bảng, cột thứ 3 bị cắt ngay khi mở panel. Người dùng mở Task để sửa rồi không còn nhìn thấy danh sách để chọn việc kế tiếp.
- **Tái hiện:** mock → `/tasks` → click một Task, cửa sổ 960 px. Ảnh: `ux-05-tasks-detail-panel-crushes-list-800.jpg`, `ux-14-tasks-panel-at-min-width-960.jpg`, `ux-08-kanban-panel-1280.jpg`.
- **Đề xuất:** (a) panel dạng overlay/drawer đè lên khi `< 1100 px`, thay vì chia đôi; (b) hoặc panel co giãn (`clamp(320px, 32vw, 416px)`) và danh sách có `min-w` + ẩn chip phụ khi hẹp; (c) khi panel mở thu gọn bộ lọc về 1 hàng (xem UX-07).
- **Công sức:** M.

#### UX-02 — Quick Capture quảng cáo cú pháp `#tag @project !high ngày mai` nhưng core không xử lý
- **Màn hình:** Quick Capture (đánh giá qua code).
- **Mô tả:** Cửa sổ luôn hiện dòng gợi ý `#tag  @project  !high  ngày mai` (`capture.syntaxHint`, `QuickCapture.tsx`). Tìm trong `src-tauri/src` và `src` không có đoạn nào phân tích các ký hiệu này (spec 4.3 ghi rõ là `[Nice]`, tức chưa bắt buộc). Người dùng gõ `Mua sữa !high ngày mai` sẽ nhận đúng nguyên chuỗi đó trong Inbox, không có ưu tiên, không có ngày. Đây là tính năng tưởng có mà không có, ngay ở lối vào quan trọng nhất của app.
- **Tái hiện:** đọc `QuickCapture.tsx` và `src/lib/i18n/vi.ts:42`; grep `!high` toàn repo không thấy phần phân tích.
- **Đề xuất:** ngắn hạn: bỏ dòng gợi ý (hoặc đổi thành "Enter để lưu · Esc để đóng"). Dài hạn (sau v1.0): làm bộ phân tích cú pháp ở Rust rồi bật lại gợi ý.
- **Công sức:** S (bỏ gợi ý) / L (làm phân tích cú pháp).

### 🟡 KHÓ CHỊU

#### UX-03 — Chuyển Inbox → Task luôn qua hộp thoại 6 trường; không có đường nhanh
- **Màn hình:** Inbox.
- **Mô tả:** Mỗi dòng có nút "Chuyển thành Task", bấm là mở hộp thoại Tiêu đề / Ngày hạn / Ưu tiên / Dự án / Lĩnh vực / Tag (gần kín chiều cao ở 800 px). Phần lớn lần xử lý Inbox chỉ cần "đưa thành Task, tinh chỉnh sau". Trong khi đó "Chuyển thành ghi chú" bị giấu trong menu "…" cùng Sửa/Xoá, nên nút nổi bật lặp lại 6 lần trên màn hình còn lựa chọn thứ hai khó thấy. Không có phím tắt xử lý Inbox (↑ ↓ + Enter).
- **Tái hiện:** `/inbox` → "Chuyển thành Task". Ảnh `ux-03-inbox-convert-dialog-6-fields.jpg`.
- **Đề xuất:** nút chính chuyển thẳng (1 click, tiêu đề = nội dung dòng đầu) + toast "Đã tạo Task · Hoàn tác · Mở"; mục "Tuỳ chỉnh…" mở hộp thoại hiện tại. Thêm điều hướng bàn phím cho danh sách Inbox (T = thành Task, N = thành Note).
- **Công sức:** M.

#### UX-04 — Toast sau khi chuyển Inbox không cho Hoàn tác / Mở, mục biến mất
- **Màn hình:** Inbox.
- **Mô tả:** Toast chỉ ghi "Đã tạo Task" (`InboxPage.tsx` `convert.onSuccess`), không có nút Hoàn tác hay Mở Task; mục Inbox biến khỏi danh sách "Đang mở". Chuyển nhầm thì phải vào tab "Đã xử lý" và Task nằm đâu đó trong Tasks. Trong khi xoá Task và xoá Note đều có Hoàn tác — không nhất quán.
- **Tái hiện:** chuyển một mục. Ảnh `ux-02-inbox-convert-toast-no-undo.jpg`.
- **Đề xuất:** thêm action "Mở" và "Hoàn tác" vào toast (cần lệnh hoàn tác ở core hoặc tạm xử lý bằng xoá mềm Task + khôi phục mục Inbox).
- **Công sức:** M.

#### UX-05 — Chuyển Inbox → Task lỗi (không phải CONFLICT) thì im lặng
- **Màn hình:** Inbox (qua code).
- **Mô tả:** `convert.onError` chỉ xử lý `CONFLICT` (`InboxPage.tsx` quanh dòng 258–264). Lỗi khác (đĩa đầy, DB khoá…) không toast, hộp thoại vẫn mở, nút "Tạo" nhả ra và người dùng không biết chuyện gì xảy ra.
- **Đề xuất:** thêm nhánh `toast.error(t('common.error'), { description })` như `convertNote`.
- **Công sức:** S.

#### UX-06 — Nhắc nhở bị lỡ: ba nơi báo cùng một việc, hộp thoại chặn ngay khi mở app
- **Màn hình:** Toàn app (mở app), Today, Sidebar.
- **Mô tả:** Mỗi lần mở app nếu có nhắc nhở lỡ thì hiện **hộp thoại modal** che màn hình đầu tiên. Bấm "Để sau" thì lại hiện **banner** "Bạn có 1 nhắc nhở bị lỡ" trên Today **và** huy hiệu số `1` ở mục "Hôm nay" (không có tooltip nói số đó là gì). Người dùng muốn gõ ngay vào Inbox sau khi mở app phải đóng modal trước. Mock cho thấy hộp thoại lặp lại sau mỗi lần tải lại.
- **Tái hiện:** mở `/today`. Ảnh `ux-01-today-missed-reminder-800.jpg`.
- **Đề xuất:** bỏ modal, chỉ dùng banner không chặn (có "Xem" / "Bỏ qua tất cả") + tooltip/`aria-label` cho huy hiệu ("1 nhắc nhở bị lỡ"). Nếu giữ modal thì chỉ hiện một lần cho mỗi lần mở app và không hiện lại banner + huy hiệu.
- **Công sức:** S–M.

#### UX-07 — Bộ lọc Tasks chiếm 3 hàng ở cửa sổ hẹp
- **Màn hình:** Tasks.
- **Mô tả:** Hàng chip (Tất cả/Hôm nay/…) + 5 ô chọn + công tắc "Hiện đã lưu trữ" tràn thành 3–4 hàng, ~130–170 px trước khi thấy Task đầu tiên (ở 800 px; ở 960 px khi có panel còn tệ hơn, xem UX-01). Mỗi lần mở Tasks phải cuộn lại qua cùng một khối.
- **Tái hiện:** `/tasks` ở 800–960 px. Ảnh `ux-04-tasks-filters-3-rows-800.jpg`.
- **Đề xuất:** gộp bộ lọc phụ (Trạng thái, Ưu tiên, Tag, Lĩnh vực, Sắp xếp) thành một nút "Lọc (n)" mở popover; giữ chip nhanh ở đầu; hiện số bộ lọc đang bật.
- **Công sức:** M.

#### UX-08 — Task đã xong nằm lẫn với việc chưa xong khi sắp xếp "Thủ công"
- **Màn hình:** Tasks (danh sách).
- **Mô tả:** Sắp xếp mặc định "Thủ công" giữ nguyên vị trí, nên các Task đã xong (gạch ngang) xen kẽ với việc cần làm; với 40 việc của một dự án, việc cần làm bị đẩy xuống. Mock 5.054 Task cho thấy rõ: Việc đã xong xen kẽ liên tục.
- **Tái hiện:** `/tasks`, nhìn 12 dòng đầu. Ảnh `ux-04…` và ảnh trong ca dữ liệu lớn.
- **Đề xuất:** mặc định đẩy Task đã xong xuống nhóm riêng "Đã xong (n)" có thể thu gọn; hoặc thêm chip "Chưa xong" làm mặc định.
- **Công sức:** S–M.

#### UX-09 — Ctrl+1…5, Ctrl+, không dùng được khi con trỏ đang ở ô nhập hoặc trình soạn thảo
- **Màn hình:** Toàn app.
- **Mô tả:** `shortcuts.ts` bỏ qua mọi phím tắt (trừ Ctrl+K, Ctrl+Q, Ctrl+N ở Notes) khi `isTyping` — gồm cả Ctrl+1…5 và Ctrl+,. Đã thử: đang ở Notes (con trỏ trong trình soạn thảo) bấm Ctrl+, không có phản ứng. Người dùng ghi chú xong muốn nhảy sang Inbox phải với chuột. Chúng không xung đột với việc gõ chữ.
- **Tái hiện:** mở một Note, bấm vào nội dung, Ctrl+2.
- **Đề xuất:** cho phép Ctrl+1…5 và Ctrl+, ngay cả khi đang gõ (chỉ giữ chặn cho Ctrl+N ở ô nhập trừ Notes nếu cần).
- **Công sức:** S.

#### UX-10 — Esc không đóng panel chi tiết Task khi tiêu điểm đang ở danh sách
- **Màn hình:** Tasks.
- **Mô tả:** Spec 4.6: "Esc: đóng dialog, panel". Thực tế Esc chỉ đóng khi tiêu điểm nằm **trong** panel (`TaskDetailPanel.tsx:492`). Sau khi click một dòng trong danh sách rồi bấm Esc, panel vẫn mở (đã thử). Danh sách không có xử lý Esc.
- **Tái hiện:** click một Task → Esc.
- **Đề xuất:** thêm xử lý Esc ở `TaskList` (hoặc `TasksPage`) khi có `selectedId`; trả tiêu điểm về dòng Task.
- **Công sức:** S.

#### UX-11 — Xoá/lưu trữ Task không có nút hiện sẵn; chỉ qua chuột phải hoặc phím Delete
- **Màn hình:** Tasks, panel chi tiết.
- **Mô tả:** Cuộn hết panel chi tiết: không có nút Xoá/Lưu trữ Task (chỉ có xoá mục checklist). Xoá chỉ qua menu chuột phải (`TaskContextMenu`) hoặc phím Delete trong danh sách — không gợi ý nào. Phím Delete xoá ngay không hỏi (có Hoàn tác 5 giây, hơi ngắn).
- **Tái hiện:** mở Task, cuộn xuống cuối panel.
- **Đề xuất:** thêm menu "⋯" ở tiêu đề panel (Lưu trữ / Xoá); nâng thời gian toast Hoàn tác lên 8–10 giây; thêm gợi ý phím tắt trong tooltip.
- **Công sức:** S.

#### UX-12 — Calendar tuần: hàng "Cả ngày" bị nén, tiêu đề sự kiện bị cắt
- **Màn hình:** Calendar (tuần).
- **Mô tả:** Deadline của Task hiện ở hàng "Cả ngày" ~60 px: 5 deadline cùng ngày chen trong một ô có thanh cuộn nhỏ, các ô khác nhìn như hộp rỗng (chỉ viền vàng nét đứt), phải di chuột/mở mới biết tên. Với cột hẹp (7 cột + thanh "Chưa xếp lịch" 10 mục), sự kiện hiện "09:30 Họp", "16:00 Nộp" — mất ý nghĩa. Thanh "Chưa xếp lịch" mỗi mục lặp "60 phút" (giá trị mặc định) nên chiếm chỗ mà không có thông tin.
- **Tái hiện:** `/calendar`, tuần có nhiều deadline cùng ngày. Ảnh `ux-09-calendar-week-1280.jpg`.
- **Đề xuất:** hàng "Cả ngày" tự giãn đến tối đa ~5 dòng hoặc gộp "+N việc" bấm mở popover; cho thu gọn thanh "Chưa xếp lịch" mặc định khi cửa sổ < 1100 px; ẩn "60 phút" khi là mặc định.
- **Công sức:** M.

### 🟢 NHỎ

#### UX-13 — Chip ưu tiên "Trung bình" hiện ở mọi dòng và chip có ô icon trống
- **Màn hình:** Tasks (danh sách, Bảng).
- **Mô tả:** Hầu hết Task là "Trung bình" nên chip lặp lại ở mọi dòng, ồn mắt và chiếm chỗ của tiêu đề (xem UX-01). Chip "Trung bình" còn có ô icon trống bên trái (khác các mức khác có icon), nhìn như icon bị lỗi tải.
- **Đề xuất:** ẩn chip khi là Trung bình (mặc định); chỉ hiện Cao/Khẩn cấp/Thấp. Nếu giữ, bỏ ô icon trống.
- **Công sức:** S.

#### UX-14 — Command Palette: không có gợi ý phím tắt, ngõ cụt khi không có kết quả
- **Màn hình:** Command Palette.
- **Mô tả:** Mục "Đi tới" (Hôm nay, Inbox, …) không ghi Ctrl+1…5 nên người dùng không biết có phím tắt. Khi không có kết quả chỉ hiện "Không có kết quả", không đề xuất "Tạo Task / Thêm vào Inbox: '…'".
- **Tái hiện:** Ctrl+K; gõ `zzzzqq`. Ảnh `ux-11-palette-empty-no-hints.jpg`.
- **Đề xuất:** dùng `Kbd` có sẵn để hiện phím tắt bên phải mỗi lệnh; khi rỗng thêm hai mục "Thêm vào Inbox: …" và "Tạo Task: …".
- **Công sức:** S.

#### UX-15 — Tên Project dài bị cắt trong sidebar, không có tooltip
- **Màn hình:** Sidebar.
- **Mô tả:** "GGStudio — G…" (tên đầy đủ "GGStudio — Gaming Services Marketplace"). `title`/`aria-label` chỉ gắn khi sidebar thu gọn (`Sidebar.tsx:128-129`); khi mở rộng không có. Chip Project trong danh sách Task cũng cắt tương tự.
- **Đề xuất:** luôn thêm `title` (hoặc Tooltip) cho tên bị cắt.
- **Công sức:** S.

#### UX-16 — Nút "Thêm nhanh" trùng hai chỗ trên Today
- **Màn hình:** Today.
- **Mô tả:** Titlebar đã có "Thêm nhanh" ở mọi trang, Today lại thêm một nút cùng tên ở tiêu đề trang. Cả hai không ghi phím tắt (thêm nhanh trong app không có phím tắt riêng; Ctrl+N là Task).
- **Đề xuất:** bỏ nút trong trang Today hoặc đổi nhãn để khác nghĩa ("Thêm Task"); ghi phím tắt trong tooltip.
- **Công sức:** S.

#### UX-17 — Quick Capture không có xác nhận đã lưu (đánh giá qua code)
- **Màn hình:** Quick Capture.
- **Mô tả:** Enter → `inboxCreate` → `hide()` (không toast, không hiệu ứng) (`QuickCapture.tsx`). Nhanh thì tốt, nhưng người dùng không biết có lưu hay không (đặc biệt khi lỗi chớp tắt). Chỉ hiện lỗi khi lỗi.
- **Đề xuất:** hiện dấu ✓ ~400 ms rồi ẩn; hoặc thông báo Windows nhỏ "Đã lưu vào Inbox". Cần thử trên bản thật.
- **Công sức:** S.

#### UX-18 — Menu khay hệ thống viết cứng tiếng Việt (đánh giá qua code)
- **Màn hình:** Tray.
- **Mô tả:** `tray.rs` đặt cứng "Mở LifeHub", "Ghi nhanh", "Thoát" … không theo cài đặt Ngôn ngữ (Settings có en/vi). Người đặt tiếng Anh sẽ thấy khay tiếng Việt.
- **Đề xuất:** truyền chuỗi theo ngôn ngữ đã lưu, hoặc ghi chú giới hạn đã biết vào release notes.
- **Công sức:** S–M.

#### UX-19 — Settings: tab "Phím tắt & hệ thống" gom lẫn lộn; không có bảng phím tắt trong app
- **Màn hình:** Settings.
- **Mô tả:** Tab này chứa phiên bản + cập nhật, phím tắt ghi nhanh toàn hệ thống, khởi động cùng Windows, đóng cửa sổ thu vào khay — tên tab không nói hết. Phím tắt trong app (Ctrl+1…5, Ctrl+K, Ctrl+N, Esc…) không được liệt kê ở đâu trong app ngoài bảng spec. "Phiên bản" lặp ở cả tab Phím tắt & hệ thống và tab Dữ liệu.
- **Tái hiện:** `/settings/system`, `/settings/data`. Ảnh `ux-12-settings-system-tab-light.jpg`.
- **Đề xuất:** đổi tên "Hệ thống"; thêm mục "Phím tắt" (bảng chỉ đọc) hoặc popover `?`; chỉ giữ một chỗ hiện phiên bản.
- **Công sức:** S.

#### UX-20 — Múi giờ hiển thị mã IANA thô
- **Màn hình:** Settings → Chung.
- **Mô tả:** "Asia/Ho_Chi_Minh" — đúng kỹ thuật nhưng thiếu thân thiện. Người dùng Việt Nam không cần chọn múi giờ trong đa số trường hợp.
- **Đề xuất:** hiện "(UTC+7) Hồ Chí Minh" và đặt mặc định tự nhận theo hệ thống, ẩn danh sách dài sau nút "Đổi".
- **Công sức:** S.

#### UX-21 — Danh sách Task không có tổng số kết quả và thao tác hàng loạt
- **Màn hình:** Tasks (dữ liệu lớn).
- **Mô tả:** Với 5.054 Task, danh sách cuộn mượt nhưng không ở đâu cho biết "đang hiện bao nhiêu / tổng bao nhiêu"; thanh cuộn thu thành que nhỏ, không có chọn nhiều để hoàn thành/xoá hàng loạt. Khi người dùng thật dùng 2 tuần, số Task tăng dần và nhu cầu dọn dẹp xuất hiện.
- **Đề xuất:** đếm "n việc" cạnh tiêu đề (theo bộ lọc); chọn nhiều bằng Shift/Ctrl+click (sau v1.0 nếu quá lớn).
- **Công sức:** S (đếm) / L (hàng loạt).

#### UX-22 — Mô tả Project là `textarea` trần có tay kéo, không thấy trạng thái lưu
- **Màn hình:** Project → Tổng quan.
- **Mô tả:** Ô mô tả hiện khung thô với tay kéo thay đổi kích thước ở góc (khác các trường khác trong app) và không có chỉ báo "đã lưu". *Chưa xác minh* cách lưu (tự lưu khi blur hay không) vì chỉ nhìn ở mock.
- **Tái hiện:** `/projects/<id>`. Ảnh `ux-13-project-overview-light-800.jpg`.
- **Đề xuất:** tắt `resize`, hiển thị trạng thái "Đã lưu" như Notes (`SaveIndicator`).
- **Công sức:** S.

#### UX-23 — Today: nút "Dời sang hôm nay" tụt xuống dòng riêng ở cửa sổ hẹp
- **Màn hình:** Today (Quá hạn).
- **Mô tả:** Ở ≤ 960 px nút "Dời sang hôm nay" rơi xuống dòng riêng dưới ngày hạn và chiếm gấp đôi chiều cao mỗi dòng; thẻ "Quá hạn" dài ra. Chữ tiêu đề Task cũng bị cắt ("Thiết kế trang ...").
- **Tái hiện:** `/today` ở 800 px. Ảnh `ux-07-today-overdue-button-wrap-800.jpg`, `ux-06-today-bottom-800.jpg`.
- **Đề xuất:** đổi thành nút icon (có `aria-label`/tooltip) nằm cuối dòng.
- **Công sức:** S.

#### UX-24 — Tiêu đề dòng Task bị chip Dự án đẩy cắt
- **Màn hình:** Tasks, Today.
- **Mô tả:** Chip Dự án ("GGStudio — Gam…") đặt cạnh tiêu đề với độ rộng tương đương nên tiêu đề ngắn lại ("Au…" cho "Authentication" ở 1280 px). Tiêu đề mới là thông tin chính.
- **Đề xuất:** cho tiêu đề `flex-1` ưu tiên, chip Dự án rút gọn còn icon + tên ngắn (tối đa ~12 ký tự) hoặc chỉ hiện ở màn không thuộc Project.
- **Công sức:** S.

---

## 3. Chưa kiểm tra / giới hạn

- **Chưa thử:** kéo-thả Kanban và Calendar, hộp thoại tạo/sửa sự kiện, slash command trong Notes, tab Thông báo / Lĩnh vực trong Settings, cửa sổ rất rộng (≥ 1920 px), theme sáng ở Calendar/Notes/Bảng.
- **Quick Capture, khay, thông báo, phím tắt toàn cục, titlebar tự vẽ:** chỉ đọc code; cần thử trên bản cài (do người dùng tự làm, không động vào bản cài từ phiên này).
- **Dữ liệu mock:** chữ "Phiên bản 0.9.0", đường dẫn `C:\Users\demo\…`, và việc ghi chú mẫu lặp tiêu đề (H1 trong thân trùng tiêu đề Note) là dữ liệu giả, *chưa xác định* có xảy ra với dữ liệu thật không — nên người dùng tự xem ở bản thật.
- **A11y:** chưa thử trình đọc màn hình; chưa đo vùng bấm từng nút (nhiều nút icon cỡ ~24 px như nút "⋯" của Inbox — nên kiểm khi sửa).

## 4. Đối chiếu nhanh với spec

| Spec | Kết quả |
|---|---|
| 4.2 cửa sổ tối thiểu ~960×600, bố cục co giãn | ❌ Panel chi tiết phá bố cục ở đúng cỡ tối thiểu (UX-01) |
| 4.2 đủ empty / loading / error state | ✅ phần đã xem (có skeleton ở Sao lưu, empty Thùng rác/Notes) |
| 4.3 Quick Capture cú pháp nhanh `[Nice]` | ❌ Hiện gợi ý nhưng chưa có (UX-02) |
| 4.6 Esc đóng dialog, panel | ⚠️ Chỉ khi tiêu điểm trong panel (UX-10) |
| 4.6 Ctrl+1…5 chuyển màn hình | ⚠️ Không dùng được khi đang gõ (UX-09) |
| 4.5 Hỗ trợ bàn phím, focus indicator, tương phản | ✅ tương phản đạt; focus ring có (viền tím ở danh sách) |

## 5. Top 10 nên sửa trước v1.0

| # | Mã | Việc | Mức | Công sức |
|---|---|---|---|---|
| 1 | UX-01 | Panel chi tiết đè lên (drawer) hoặc co giãn khi cửa sổ hẹp | 🔴 | M |
| 2 | UX-02 | Bỏ/đổi dòng gợi ý cú pháp Quick Capture chưa có | 🔴 | S |
| 3 | UX-03 | Nút "Chuyển thành Task" 1 click + "Tuỳ chỉnh…" | 🟡 | M |
| 4 | UX-04 | Toast chuyển Inbox có "Hoàn tác" / "Mở" | 🟡 | M |
| 5 | UX-06 | Nhắc nhở bị lỡ: bỏ modal chặn, chỉ dùng banner + chú thích huy hiệu | 🟡 | S–M |
| 6 | UX-09 | Cho phép Ctrl+1…5 và Ctrl+, khi đang gõ | 🟡 | S |
| 7 | UX-10 | Esc đóng panel chi tiết từ danh sách | 🟡 | S |
| 8 | UX-05 | Hiện lỗi khi chuyển Inbox → Task thất bại | 🟡 | S |
| 9 | UX-07 | Gom bộ lọc Tasks còn 1 hàng + nút "Lọc (n)" | 🟡 | M |
| 10 | UX-11 | Nút Xoá/Lưu trữ nhìn thấy được trong panel chi tiết | 🟡 | S |

Làm cùng lúc cho gọn: UX-01 + UX-07 + UX-13 + UX-24 (cùng một việc "Tasks ở cửa sổ hẹp"); UX-03 + UX-04 + UX-05 (cùng file `InboxPage.tsx`). Tổng ước lượng 10 việc trên: khoảng 6–8 ngày công.

## 6. Việc kế tiếp
- [ ] Ghép báo cáo này với danh sách điểm khó chịu người dùng tự ghi vào Inbox (hết ~2026-12-12) để chốt phạm vi D3b.
- [ ] Người dùng thử trên bản cài: UX-02, UX-17, UX-18 (phần chỉ đọc qua code).
- [ ] Cập nhật liên kết file này vào `docs/INDEX.md` (phiên chính làm, phiên này không sửa file khác).
