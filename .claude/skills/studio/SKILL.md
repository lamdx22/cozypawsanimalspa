---
name: studio
description: Điều phối đội agent của game (game-designer, artist-3d, gameplay-dev, qa-tester) để làm trọn một tính năng từ tài liệu tới kiểm thử. Dùng khi người dùng gõ /studio <yêu cầu> hoặc nhờ cả đội làm một tính năng, thêm thú, thêm level, sửa game theo góp ý.
---

# Studio: quy trình của đội

Phiên chính là producer: chia việc, giữ hợp đồng chung, tự mắt duyệt hình, quyết định khi nào xong.

| Vai | Agent | Được ghi vào |
|---|---|---|
| Thiết kế, tài liệu | `game-designer` | `docs/` (trừ TECH_DESIGN, QA_REPORT) |
| Model 3D | `artist-3d` | `art/`, `src/assets/` |
| Lập trình | `gameplay-dev` | `src/` (trừ `src/assets/`, `src/falcon-game.ts`) |
| Kiểm thử | `qa-tester` | `docs/QA_REPORT.md`, `tests/` |
| Producer | phiên chính | `docs/TECH_DESIGN.md`, `docs/BACKLOG.md` |

## Các bước
1. **Chốt phạm vi.** Đọc `docs/BACKLOG.md`. Việc nhỏ (sửa số, một lỗi) thì giao thẳng `gameplay-dev` rồi `qa-tester`, bỏ qua các bước còn lại.
2. **Tài liệu.** `game-designer` cập nhật GDD / LEVELS / TEST_PLAN. Cần asset hoặc API mới thì producer sửa TECH_DESIGN **trước** khi giao việc,
   vì đó là chỗ artist và dev gặp nhau.
3. **Dựng song song.** `artist-3d` và `gameplay-dev` chạy cùng lúc. Chỉ một agent được dùng Blender đang mở; artist thứ hai chạy Blender nền.
4. **Duyệt hình.** Producer mở ảnh trong `art/renders/` và ảnh playtest, so với `ref/`. Chưa đạt thì trả lại kèm nhận xét cụ thể.
5. **Kiểm thử.** `qa-tester` chạy TEST_PLAN. Lỗi S1, S2 trả về đúng agent phụ trách (dùng SendMessage để giữ ngữ cảnh), sửa xong QA chạy lại
   đúng các ca hỏng. Tối đa ba vòng, còn lỗi thì báo người dùng.
6. **Đóng.** Cập nhật `docs/BACKLOG.md` và `.falcon/dna/dna.json` (nếu game đổi bản chất), `npm run build`, báo cáo cho người dùng: có gì mới,
   QA nói gì, còn gì chưa xong.

Khi giao việc: nêu mục tiêu, file phải đọc, phạm vi được sửa, tiêu chí xong. Không chép lại tài liệu vào lời giao.
