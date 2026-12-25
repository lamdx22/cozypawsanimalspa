# QA REPORT: Cozy Paws: Animal Spa

Lượt 7, ngày 26/12/2026. Bản kiểm: `builds/11-wounds-come-to-light-30-level.html`, md5 `dc9dd36a1a1a89e5e5a925e5beb0a7e8`.

## Kết luận

**Đưa bản 11 lên web: được.** Không có lỗi S1 hay S2. Có bốn lỗi S3 mới, không lỗi nào cản việc chơi. Bản 11 tốt hơn bản 09 đang trên web: ba lỗi cũ Q5-1, Q6-2 và Q6-3 đã hết.

**Nộp Falcon: chưa.** Còn thiếu một lần chơi trên điện thoại thật. `dist/index.html` lúc này vẫn là bản 09 (md5 `9529a6f7…`).

Kết luận này chỉ dành cho bản 11. Trong `builds/` đã có bản 12 (`12-held-by-the-handle`), tôi chưa kiểm bản đó.

## Cách chạy và giới hạn

- Chạm thật qua `falcon-browser`, `?mock=1`, chặn mạng ngoài. `eval` chỉ để đọc.
- Cỡ màn 540×960 và 960×540 nếu không ghi khác. Mọi lượt đều 0 lỗi console.
- Các ca nhìn: quay canvas ngay trong trang, ghép thành tấm liên hoàn rồi xem.
- Chưa thử trên điện thoại thật, chưa có trẻ em chơi, chưa ai nghe âm thanh bằng tai.

---

## Lỗi

### S1, S2

Không có.

### S3

**Q7-1. Bé cười trong khi vết thương đã hiện rõ trên người** (đã tái hiện)
- Bước: level 4, 7, 11, 24 hoặc 26. Tắm bình thường, nhìn mặt bé lúc đang sấy.
- Mong đợi: GDD mục 9, "còn vết đau chưa chữa thì mặt nền không cười".
- Thực tế: vết đã rõ hẳn mà bé vẫn cười cho tới khi sấy xong, có lúc cười há miệng. Đúng lúc `bath` xong thì mặt mới buồn.

| Level | Vết | Rõ hẳn trước khi tắm xong |
|---|---|---|
| 4 | gai | 1,9-3,6 s, Comfort 0,84-0,89, cười há miệng |
| 7 | vết cào ở tai | 6,5-8 s |
| 11 | vết đốt ở tai | 8 s |
| 24 | cục u | 10 s |
| 26 | các vết lộ dần | 7-10 s |

- GDD đang nói hai điều ngược nhau: mục 5 ghi trước khi tắm xong thì vết "chỉ là hình". **Designer cần chọn một.**
- Đề xuất: tính vết là đang đau khi `shown` qua khoảng 0,5-0,9. Mặt bé sẽ đổi dần theo vết, đúng tinh thần "không đùng cái".
- Ảnh: `docs/qa/Q7-1_smiles_while_the_wound_shows.jpg`.

**Q7-2. Tay còn đang vuốt lúc việc cuối xong thì mất màn ăn mừng** (đã tái hiện)
- Bước: level 1 hoặc 2, làm xong việc cuối nhưng tay vẫn vuốt thêm vài nhát ngắn.
- Mong đợi: bé vui, quà rơi xuống, rồi thẻ thắng hiện ở 2,4 s.
- Thực tế: cú chạm đầu tiên sau 0,9 s gọi thẻ ra ngay, ở 1,0-1,4 s. Món quà vừa đội lên thì thẻ đã che nửa điệu nhảy.
- Việc này đúng luật ở GDD mục 12. Nhưng trước đây có bước đút bánh chen vào nên tay kịp dừng; giờ màn thắng bắt đầu ngay giữa nhát vuốt.
- Không có nút nào trên thẻ bị bấm nhầm.
- Đề xuất: bỏ qua cú chạm tới khoảng 1,6 s.

**Q7-3. Nút tạm dừng còn hiện nhưng bấm không ăn trong 0,9 s sau khi thắng** (đã tái hiện, rất nhỏ)
- Bước: level 1 hoặc 2, bấm nút tạm dừng ngay khi việc cuối xong.
- Đề xuất: làm mờ nút lúc `won`, hoặc để nguyên.

**Q7-4. Vòng sáng quanh vết ở chân trước nằm cao hơn vết** (đã tái hiện, rất nhỏ)
- Bước: level 7 hoặc 24, tắm xong, nhìn vòng sáng lúc Quack nói.
- Mong đợi: vòng nằm quanh vết (GDD mục 12), như các vòng ở ngực, tai và chân sau.
- Thực tế: ở 540×960, vòng cao hơn vết khoảng 35-45 px, vết nằm ở mép dưới vòng. Vòng tan sau khoảng 0,9 s.
- Có lẽ do điểm mà game coi là tâm vết ở chân trước nằm cao hơn hình vẽ: lúc bé ngồi yên, `state().screen` cao hơn hình 11 px (level 24) đến 20 px (level 7).
- Người chơi không mất gì: tôi dán băng ở bảy chỗ, từ trên vai tới bàn chân, đều ăn ngay.
- Ảnh: `docs/qa/Q7-4_ring_above_the_front_leg_wound.jpg`.

### Lỗi cũ

| Lỗi | Ở bản 11 |
|---|---|
| Q5-1, bỏ sót chân trước mà vẫn tắm xong | Hết |
| Q6-1, bé rướn đầu xa hơn mức GDD | Hết: GDD đã có bảng giới hạn từng vùng, đo lại đều trong mức |
| Q6-2, vết level 7 lọt giữa hai bàn chân | Hết: vết nằm giữa ngực, thấy rõ cả dọc lẫn ngang |
| Q6-3, lắc đầu quay gần hết sang một bên | Hết |

### Mới nghi ngờ

**Máy rất chậm và tay rất nhanh** (từ lượt 5, chỉ là giả lập, chưa chạy lại ở bản 11). Khi vị trí ngón chỉ tới khoảng 50 ms một lần, level 23 ngang mất 14,2-19 s mỗi bước tắm ở 1800 px/s, và không xong trong 20 s ở 2400 px/s. Cần điện thoại yếu thật mới biết có gặp không.

---

## Bảng ca

### (a) Đủ 30 level

| Ca | Kết quả | Số đo |
|---|---|---|
| Chơi tay đủ 30 level, dọc và ngang | Đạt | 60 lượt đều thắng, 3 sao, 9-47 s. Mỗi lượt đúng một `levelStart`, một `win`, `log_level` Start rồi Pass. Comfort cuối từ 0,92 |
| A-03, E-05 | Đạt | Mở đủ 30 level, dọc và ngang. Vết ẩn không lộ ở dòng nhiệm vụ hay thẻ tạm dừng |

### (b) Vết lộ dần

| Ca | Kết quả | Số đo |
|---|---|---|
| D-10 | Đạt 16/16 | Level 4, 7, 11, 16, 24, 26, 30, dọc và ngang. Lúc bẩn không thấy gì; xả xong đúng 0,50; rõ hẳn trước khi Quack nói (301-313 ms sau khi tắm xong). Không bao giờ mờ lại. Bước nhảy lớn nhất 0,038 (giới hạn 0,15) |
| D-11 | Đạt, đã xem ảnh | Level 4, 7, 24. Vết mờ nhìn ra vết hồng, không giống bẩn chưa sạch. Không vết nào nhảy hay to lên. Sang phòng khám vẫn đúng chỗ, đúng cỡ, đúng màu |
| D-12 | Đạt | Gai mới hiện một nửa: nhíp không gắp được, không bị trừ Comfort, chưa có dòng nhiệm vụ. Tắm xong thì gắp ra ngay |
| D-07 | Đạt | Quack nói ở 0,31 s, đổi phòng ở 2,2 s sau khi tắm xong |
| D-09 | Đạt | Level 7 và 26: vết lệch nhau nhiều nhất 9,5·k px sau khi đổi phòng (giới hạn 14) |
| E-07 | Đạt | Máy sấy vẫn trong tay, không bị trừ, Quack nói ở 0,31 s |
| Lúc vết hiện một nửa: tạm dừng, xoay hai lần, Restart | Đạt | Level 7, 16. Thẻ tạm dừng không lộ gì; xoay xong vẫn 0,5; Restart thì vết ẩn lại; chơi tiếp thắng 3 sao |
| Bốn câu `twist.say` mới | Đạt, đã xem ảnh | Level 4, 7, 11, 24 ở 360×640 và 640×360: đủ chữ trong bong bóng, chữ nhỏ nhất 14,3 px, không đè khay, nút tạm dừng hay vết |

`fever`, `tummy`, `flea` vẫn hiện kiểu cũ, 303-312 ms sau khi tắm xong, đúng GDD.

### (c) Luật tắm

| Ca | Kết quả | Số đo |
|---|---|---|
| R-13 (c), chừa chân trước (`arm_L`, `arm_R`, cả hai) | Đạt 24/24 | Level 1, 4, 14, 23, dọc và ngang. Thanh dừng ở 0,80-0,97, chỉ chân bị sót phát sáng, thêm 1-4 nhát là xong |
| R-13 (c), chừa đầu, tai, chân sau (`missing`) | Đạt 22/22 | Level 1, 4, 14, 23, dọc và ngang |
| R-13 (c), chỉ chà một chỗ (`patch`) | Đạt 9/9 | Chà một chỗ không bao giờ tự xong; chà nốt phần còn lại mất 0,5-2,9 s |
| R-13, vuốt rộng (`wide`) | Đạt 10/10 | Level 1, 4, 14, 23, 28, dọc và ngang. Mỗi bước mất 1,3-4,8 s chà thật (giới hạn 14 s); lâu nhất 1,2 s chà mà không thấy gì đổi (giới hạn 2 s) |
| B-18 | Đạt | Level 4, 14 theo bảng giới hạn mới, lệch xa nhất: đầu 52 px (giới hạn 60), tai 37 (45), chân sau 22 (30), chân trước 13 (18), bụng 6 (18). Miếng bọt luôn nằm trên đúng vùng |

### (d) Kết level không có bánh

| Ca | Kết quả | Số đo |
|---|---|---|
| Nhìn kết level 1, 2, 7, 22, 30 | Đạt, đã xem ảnh | `win` phát đúng lúc việc cuối xong. Bé nhìn lên, tim bay, quà rơi ở 0,9 s, thẻ hiện ở 2,4 s. Không có khoảng hụt. Không còn nút hay câu nào về bánh |
| Chạm lung tung, đập liên tục ngay lúc xong | Đạt, kèm Q7-2 | Chỉ một `win`, không bấm nhầm nút, level sau mở bình thường |
| Tạm dừng, xoay màn ở 0,3 s sau khi thắng | Đạt, kèm Q7-3 | Tạm dừng từ vỏ app: đứng yên rồi chạy tiếp đúng chỗ. Xoay đi xoay lại: không vỡ |
| Vết ẩn mà việc gốc làm sau cùng | Đạt | Mọi level có kiểu này: không bao giờ thắng khi vết ẩn chưa chữa |
| B-01, B-02, D-01, D-03 | Đạt phần còn đúng | Việc cuối xong là `won` ngay |
| F-07 | Đạt | Sai 7 lần: 0,75, 3 sao. Sai 9 lần: 0,65, 2 sao |
| F-09 | Không áp dụng | Bước đút bánh đang tắt |

### (e), (f) và phần chạy lại

| Ca | Kết quả | Số đo |
|---|---|---|
| F-10, sáu loài | Đạt, đã xem ảnh | Hai nhịp cân nhau (lệch dưới 4%), luôn thấy cả hai mắt, trừ đúng 0,05 một lần |
| G-02, xoay màn giữa mọi việc, level 23 | Đạt | Tiến độ không tụt, không tiếng nào kẹt, thắng 3 sao |
| Chơi phá (`rough.mjs`): nhiều ngón, bấm liên tục, tạm dừng lúc đổi phòng | Đạt | Không treo, mỗi lần bấm dồn chỉ mở một level |
| Thua rồi chơi lại, level 9 | Đạt | `levelStart`, `lose`, `levelStart`, `win`; `log_level` Start, Fail, Start, Pass. Chơi lại từ đầu ở 0,50, thắng 3 sao |

Ảnh trong `docs/qa/`: `R7_D-11_wounds_come_to_light.jpg`, `R7_D-11_level7_sideways_and_clinic.jpg`, `R7_ending_without_a_snack.jpg`, `R7_F-10_head_shake.jpg`, `R7_R-13_front_leg_left_out.jpg`, `R7_new_twist_lines_360x640.jpg`.

## Chỗ cần sửa trong TEST_PLAN

Tôi không tự sửa TEST_PLAN. Đều do bước đút bánh đang tắt.

| Ca | Chỗ lệch | Nên viết lại |
|---|---|---|
| B-01 | "đút bánh", "hết vết thì `phase` là `treat`, sau khi ăn là `won`" | Hết vết thì `phase` là `won` ngay |
| D-01 | `phase` đi `care`, `move`, `care`, `treat`, `won` | Bỏ `treat` |
| F-07 | "Comfort lúc vào `treat`" | "Comfort lúc thắng" |
| F-09 | Cả ca | Ghi "chỉ chạy khi `TREAT_STEP` bật". Thay bằng ca mới: cú chạm trong và sau 0,9 s đầu của màn thắng |
| G-06 | "Chụp thêm lúc `treat`" | Bỏ, hoặc ghi "khi `TREAT_STEP` bật" |
| R-07 | Tìm nút về vườn khi `phase` là `treat` | Như trên |

## Chưa kiểm

- Điện thoại thật, nhất là máy yếu.
- Trẻ em chơi thật.
- Nghe âm thanh bằng tai.
- Bật lại `TREAT_STEP` trên code của bản 11. Script thì đã thử với bản 09, bản còn bước này, và chạy được.
- Model thật của pug và fox. Mặt vui của pug (Comfort từ 0,80, không còn vết đau).
- Bấm Restart đúng 0,9 s đầu sau khi thắng: không làm được, vì nút tạm dừng không ăn (Q7-3).

Chưa chạy lại vì đã đạt ở bản trước và bản 11 không đụng tới: C-02, C-13, B-15, B-17, F-03, E-13, G-07, R-02, R-03, R-14, R-15, G-01, G-03, G-04, H-03, H-05, H-06.

## Lệnh cho bản sau

Đặt `QA_FILE` là đường dẫn bản mới rồi chạy qua `falcon-browser cdp -- node <script>`. Script ở `tests/qa/`. Mọi script nay chạy được cả khi có và không có bước đút bánh.

Mới ở lượt này:
- `light.mjs rec|avoid|strip|early|odd|last <rộng>x<cao> [level ...]`: D-07, D-10, D-11, D-12, E-07.
- `ending.mjs look|rub|child|hammer|shell|button|restart|turn <rộng>x<cao> <level ...>`: kết level.
- `twistlast.mjs <rộng>x<cao> [level ...]`: vết ẩn có việc gốc làm sau cùng.
- `shake.mjs`: F-10. `losing.mjs`: thua rồi chơi lại.
- `say.mjs <rộng>x<cao> [level ...]`: câu Quack nói khi vết ẩn hiện ra, có vừa bong bóng không.
- `r13c.mjs patch missing wide`, `levels.mjs P|L`, `all30.mjs portrait|landscape`: như cũ.

## Tóm tắt lượt 6 (bản 09)

13 ca P2 (B-15, B-17, B-18, C-02, C-13, D-09, E-13, F-03, F-07, F-09, G-02, G-06, G-07) đều đạt. Ba lỗi S3 của lượt đó là Q6-1, Q6-2, Q6-3, nay đều đã hết.

Đã biết, giữ nguyên: A-04 hỏng ở level 6 vì hai vết quá gần nhau (S3-5); vết `bump` hơi giống kẹo mút.
