# QA REPORT: Cozy Paws: Animal Spa

Lượt 6, ngày 25/12/2026. Bản kiểm: `builds/09-every-part-30-level.html`, md5 `9529a6f7cdec333a4d2d5a5b1da3481a`.

## Kết luận

**13 ca P2 còn thiếu: đã chạy hết, không ca nào hỏng.** Ba ca trong số đó có câu mô tả cần sửa. Không có lỗi S1 hay S2. Có ba lỗi S3 mới, không lỗi nào cản việc chơi.

**Nộp game: chưa, còn chờ bản 10.** Bản 10 thêm hai chân trước vào luật tắm (Q5-1), nên phải kiểm lại phần tắm rồi mới nộp. Nên chơi thử một lần trên điện thoại thật.

| | Đạt | Đạt, câu mô tả cần sửa | Hỏng | Không chạy được |
|---|---|---|---|---|
| 13 ca P2 | 10 | 3 (B-15, G-06, G-07) | 0 | 0 |

Ba việc mà lượt 5 nói còn thiếu trước khi nộp:
1. `dist/index.html` là bản 07: **xong**. Tôi đã so md5, `dist` nay trùng bản 09.
2. 13 ca P2: **xong**, ở báo cáo này.
3. Chưa ai chơi trên điện thoại thật: **vẫn còn**.

## Cách chạy và giới hạn

- Chạm thật qua `falcon-browser`, `?mock=1`, chặn mạng ngoài. `eval` chỉ để đọc. Riêng E-13 và G-07 dùng `debug` để thắng, đúng như TEST_PLAN ghi.
- Cỡ màn 540×960 nếu không ghi khác. Mọi lượt đều 0 lỗi console.
- Các ca nhìn: quay canvas ngay trong trang, ghép thành tấm liên hoàn rồi xem.
- Chưa thử trên điện thoại thật, chưa có trẻ em chơi, chưa ai nghe âm thanh bằng tai. Pug và fox vẫn dùng model tạm.

---

## Lỗi

### S1, S2

Không có.

### S3

**Q6-1. Bé rướn đầu, nghiêng tai, đạp chân xa hơn mức GDD cho phép** (đã tái hiện)
- Bước: level 4 hoặc 14, cầm `sponge`, giữ yên ngón 1,2 s trên đầu, tai hoặc chân sau.
- Mong đợi: GDD mục 9, "không được đẩy vùng đang làm lệch quá 12·k px khỏi ngón", ở cỡ màn này là 18 px.
- Thực tế: vùng dưới ngón lệch nhiều hơn.

| Vùng | Lệch xa nhất | So với 18 px |
|---|---|---|
| Đầu | 43-49 px | vượt |
| Tai | 30-41 px | vượt |
| Chân sau, lúc đạp | 23-26 px | vượt |
| Chân trước | 12-13 px | trong mức |
| Bụng | 2-6 px | trong mức |
| Không chạm, để so | 1-9 px | |

- **Người chơi không mất gì.** Miếng bọt vẫn nằm trên đúng vùng trong mọi khung hình. Tôi giữ yên hoặc chà ngắn trên vết ở đầu (level 4, 6, 11, 18, dọc và ngang): vết trôi 13-36·k px mà việc vẫn xong ở tốc độ bình thường, 1,2-5,0 s.
- Cách sửa: giảm biên độ, hoặc nới con số trong GDD. Tôi nghiêng về nới GDD, vì phản ứng nhìn đáng yêu và không gây hại.
- Ảnh: `docs/qa/Q6-1_head_drifts_from_the_finger.jpg`.

**Q6-2. Level 7: vết trầy ở bụng nằm lọt giữa hai bàn chân** (đã tái hiện)
- Bước: level 7, tắm xong, sang phòng khám.
- Mong đợi: vết nằm trên ngực hoặc bụng như ở các level khác (ví dụ level 15).
- Thực tế: vết nằm rất thấp, hai đầu bị hai bàn chân che, trông như vết thương ở háng. Lúc còn ở spa, mép bồn che gần nửa vết.
- Trong LEVELS.md, đây là vết duy nhất trên thân dùng `dir [0.1, 0.3, 0.95]`; các vết ở ngực khác dùng `[0, 0.15, 1]`. Có lẽ game đẩy vết xuống vì cằm che chỗ đó; tôi **chưa kiểm chứng** nguyên nhân này.
- Cách sửa để thử: đổi `dir` của vết đó thành `[0, 0.15, 1]`.
- Ảnh: `docs/qa/Q6-2_level7_cut_between_the_feet.jpg`.

**Q6-3. Cầm sai dụng cụ thì đầu bé quay gần hết sang một bên** (đã tái hiện, mọi loài tôi xem)
- Bước: level 1, 6, 8 hoặc 17, giữ một dụng cụ sai trên vết 0,7 s.
- Mong đợi: "lắc đầu hai nhịp" (GDD mục 9).
- Thực tế: nhịp đầu quay khoảng 80-90° trong chừng 0,12 s, gần như không còn thấy mặt; nhịp sau chỉ khoảng 25° về phía kia. Trông giật chứ không giống lắc đầu. Góc này ước lượng bằng mắt từ ảnh.
- Cách sửa: hai nhịp đều nhau, mỗi bên khoảng 25-30°.
- Ảnh: `docs/qa/Q6-3_head_shake.jpg`.

**Q5-1. Bỏ sót chân trước mà bước tắm vẫn tự xong** (từ lượt 5, dev đang sửa ở bản 10)
- Bước: level 1 hoặc 14, vuốt rộng khắp người nhưng tránh một hoặc cả hai chân trước.
- Ảnh: `docs/qa/Q5-1_front_legs_left_out.jpg`.

### Mới nghi ngờ

**Máy rất chậm và tay rất nhanh** (từ lượt 5, chỉ là giả lập). Khi vị trí ngón chỉ tới khoảng 50 ms một lần, level 23 ngang mất 14,2-19 s mỗi bước ở 1800 px/s, và không xong trong 20 s ở 2400 px/s. Ở 1200 px/s thì bình thường (4,8-7,1 s). Cần điện thoại yếu thật mới biết có gặp không.

---

## Bảng ca

| Ca | Kết quả | Số đo |
|---|---|---|
| B-15 | Đạt, **cần sửa câu mô tả** | Bốn nhát chậm: tiến độ 0,192, vẫn `caked`. Bốn nhát nhanh: 0,479. Vậy chà chậm tính đúng 40% |
| B-17 | Đạt | Quả ké: kéo 0,15 thì `stuck`, 0,25 thì `done`. Mỗi lần chạm bắt đúng một con bọ (2, 1, 0). Shower lên lông rối: -0,05, bong bóng nghĩ hiện `brush` |
| B-18 | Đạt, kèm lỗi Q6-1 | Đã xem level 1, 4, 14: đầu thì nhắm mắt cười và rướn lên; tai thì nghiêng đầu, nhắm một mắt; bụng thì cười há miệng; chân trước nhấc lên; chân sau đạp. Level 1 không có vết ở đầu, tai, chân để đo nên chỉ nhìn |
| C-02 | Đạt | (a) giữ yên 3 s: `grimy`, tiến độ 0, Comfort 0,5. (b) ba nhát 100 ms: `grimy`, tiến độ 0,302, Comfort 0,5, bé nhắm tịt mắt, miệng mếu |
| C-13 | Đạt | Năm lần chạm lúc mắt nhắm: `teary`, tiến độ 0, không bị trừ Comfort. Giọt lăn xuống má. Sau đó nhỏ thuốc vẫn chữa được bình thường |
| D-09 | Đạt | Level 7 và 26, dọc và ngang: lông sạch, khô, không còn bọt, nước hay bùn. Vết của lượt 2 lệch nhau nhiều nhất 4,8·k px so với lúc ở spa |
| E-13 | Đạt | Về vườn: chưa có thư. Chăm lại level 6 rồi bấm Next: trang đoàn tụ và lá thư hiện, `letters` là [0] |
| F-03 | Đạt | Kẹo mềm rồi rê sang lông trống: không bị trừ. Để so: nhấc tay rồi chạm mới vào chỗ đó thì -0,05 |
| F-07 | Đạt | Sai 7 lần: 0,75 lúc vào `treat`, 3 sao. Sai 9 lần: 0,65, 2 sao. Lưu đúng số sao |
| F-09 | Đạt | (a) chạm lúc 112 ms không tính; bánh nảy về nút; đợi 15 s không mất Comfort; chạm miệng thì thắng. (b) kéo ngay: thắng ở 581 ms sau khi vào `treat` |
| G-02 | Đạt | Level 23 và 26, bốn cỡ màn, xoay giữa mọi việc (khi ngón đang đặt và khi đã nhấc), lúc chuyển phòng, lúc cho ăn, lúc thẻ thắng. Tiến độ và độ phủ không tụt, không tiếng nào kẹt, đúng một `levelStart` và một `win`, 3 sao cả 8 lượt. Nút khay nhỏ nhất 50 px. Nhiệt kế tụt khi nhấc tay để xoay: đó là luật, không phải lỗi |
| G-06 | Đạt, **cần sửa câu mô tả** | Mười hai level, đủ sáu loài. Các nét mặt khác nhau rõ. Từng khung hình quanh một lần sai và một việc vừa xong: không có hai miệng hay hai kiểu mắt. Còn vết đau thì không cười, kể cả ở Comfort 0,83-0,87 (level 2, 5, 11, 16) |
| G-07 | Đạt, **cần sửa câu mô tả** | Puppy, kitten vẫy một chân; pug nghiêng đầu, vẫy đuôi; gấu trúc giơ hai tay; cáo cúi chào; thỏ nhảy |

Ảnh trong `docs/qa/`: `R6_B-18_bath_reactions.jpg`, `R6_C-13_drop_on_shut_eyes.jpg`, `R6_D-09_after_the_move.jpg`, `R6_G-02_turned_mid_job.jpg`, `R6_G-06_moods.jpg`, `R6_G-07_win_moves.jpg`.

## Ba ca cần sửa trong TEST_PLAN

Tôi không tự sửa TEST_PLAN.

| Ca | Chỗ lệch | Nên viết lại |
|---|---|---|
| B-15 | "Vẫn `caked`" luôn đúng: bốn nhát nhanh cũng chỉ tới 0,48, nên ca này không bao giờ bắt được lỗi | So tiến độ: bốn nhát chậm khoảng 0,19, bốn nhát nhanh khoảng 0,48 |
| G-06 | Mức mặt thứ tư chụp lúc `treat`, nhưng `treat` có nét mặt riêng. Vì vậy mặt "vui" (Comfort từ 0,80, há miệng cười) không bao giờ được chụp | Chụp mức thứ tư lúc còn `care`, Comfort từ 0,80 và không còn vết đau |
| G-07 | "Các con khác luôn còn chân trước chống đất", nhưng GDD mục 9 cho thỏ nhảy lên khỏi đất | Thêm ngoại lệ cho thỏ |

Với G-06, tôi đã chụp thêm mặt "vui" ở level 1, 6, 9, 18, 19, 23 (puppy, fox, kitten, panda, bunny) và đúng GDD. **Pug thì chưa thấy**: ở level 5, 11, 16, lúc Comfort qua 0,80 bé vẫn còn vết đau nên không cười, đúng luật.

## Chưa ai thử

- Điện thoại thật, nhất là máy yếu.
- Trẻ em chơi thật.
- Nghe âm thanh bằng tai. Tôi chỉ đọc được tiếng nào đang bật.
- Model thật của pug và fox.
- Mặt "vui" của pug.

Chưa chạy lại trên bản 09 vì đã đạt ở bản 08, và bản 09 chỉ đổi luật tắm và hạt bụi: R-02, R-03, R-14, R-15, các ca nhóm C khác, G-01, G-03, G-04, H-03, H-05, H-06.

## Lệnh cho bản 10

Đặt `QA_FILE` là đường dẫn bản mới rồi chạy qua `falcon-browser cdp -- node <script>`. Script ở `tests/qa/`.

Bắt buộc, vì luật tắm đổi:
- `r13c.mjs patch missing late wide`: luật tắm, và tắm có lâu lại không.
- `stop97.mjs <1|14> <cỡ màn> <arm|arms>`: chân trước. Sửa kỳ vọng ở dòng `ARM` trước khi chạy.
- `held.mjs <level>`: thanh đứng ở 0,97 mà xoay màn, tạm dừng, cầm nhầm.
- `fast.mjs <level> <cỡ màn> <px/s> <ms>`: tay nhanh.
- `all30.mjs`, `levels.mjs`, `leftmost.mjs`: đủ 30 level.

Mới ở lượt này:
- `p2_rules.mjs [ca ...]`: B-15, B-17, C-02, C-13, E-13, F-03, F-07, F-09.
- `p2_looks.mjs <B-18|C-02|D-09|G-06|G-06h|G-07> [level ...]`: quay phim các ca nhìn. `G-06h` là mặt "vui". B-18 sẽ báo đỏ cho tới khi Q6-1 được quyết.
- `p2_turn.mjs <23|26> <cỡ màn>`: G-02.

## Tóm tắt lượt 5 (bản 09)

- Bảy ca đạt: A-03, E-05, R-09 (vết trầy), R-11, R-13, B-06, B-07.
- 30 level, dọc và ngang, hai cách chơi: 120 lượt đều thắng 3 sao.
- Q4-1 (bước tắm tự xong khi thiếu chân sau hoặc đầu) và Q4-2 (vết trầy nhìn sạch mà chưa xong) đã hết.
- Đã biết, giữ nguyên: A-04 hỏng ở level 6 vì hai vết quá gần nhau (S3-5); vết `bump` hơi giống kẹo mút.
