# QA REPORT: Cozy Paws: Animal Spa

Lượt 5, ngày 25/12/2026. Bản kiểm: `builds/09-every-part-30-level.html`, 8.810.627 byte, md5 `9529a6f7cdec333a4d2d5a5b1da3481a`. Tôi build lại từ `src/` vào thư mục tạm và ra đúng md5 này.

## Kết luận

**Thay bản 09 vào link chính: được.** Cả 30 level thắng 3 sao ở màn dọc và màn ngang, hai cách chơi, tổng 120 lượt. Không có lỗi S1 hay S2. Hai lỗi của lượt 4 (Q4-1, Q4-2) đã hết.

**Nộp game: chưa.** Không có lỗi nào chặn, nhưng còn ba việc:
1. `dist/index.html` vẫn là **bản 07**, phải build lại trước khi nộp.
2. 13 ca P2 mà TEST_PLAN đòi "trước khi nộp" chưa chạy lần nào (danh sách ở "Chưa chạy").
3. Chưa ai chơi trên điện thoại thật.

Có một lỗi S3 mới, Q5-1: bỏ sót chân trước thì bước tắm vẫn tự xong.

| 7 ca của lượt này | Đạt | Hỏng |
|---|---|---|
| A-03, E-05, R-09 (vết trầy), R-11, R-13, B-06, B-07 | 7 | 0 |

## Cách chạy và giới hạn

- Chạm thật qua `falcon-browser`, `?mock=1`, chặn mạng ngoài. `eval` chỉ để đọc. Script ở `tests/qa/`.
- Tối đa ba tiến trình song song. Phần tay vuốt nhanh chạy một mình, khung hình đều 17,6 ms.
- Chưa thử trên điện thoại thật, chưa có trẻ em chơi, chưa ai nghe âm thanh bằng tai.

---

## Lỗi

### S1, S2

Không có.

### S3

**Q5-1. Bỏ sót một hoặc cả hai chân trước mà bước tắm vẫn tự xong** (đã tái hiện)
- Bước: level 1 hoặc 14, vuốt ngang rộng khắp người ở 700 px/s, nhưng ở tầm chân trước thì chỉ vuốt giữa bụng.
- Mong đợi: người chơi muốn "tắm cả người". GDD mục 5 thì ghi rõ chân trước không đòi, nên **game chạy đúng tài liệu**.
- Thực tế: bước tự xong trong khi chỗ sót còn thấy rõ. Xà phòng rõ nhất: cả chân trước còn nguyên lông khô bẩn. Khi xối còn viền bọt ngoài cánh tay. Khi sấy thì khó thấy.

| Giây lúc bước tự xong | Xà phòng | Xối | Sấy |
|---|---|---|---|
| Level 1 dọc, chừa một chân | 12,3 | **4,8** | 6,8 |
| Level 1 ngang, chừa một chân | đứng ở 0,988 lúc 12,4 s, thêm một nhát là xong | 5,3 | 5,8 |
| Level 14 dọc, chừa một chân | 17,1 | 10,8 | 8,6 |
| Level 14 ngang, chừa một chân | 17,5 | 9,7 | 9,4 |
| Level 1 dọc, chừa cả hai | 14,7 | 9,8-11,7 | 8,2-12,6 |
| Level 1 ngang, chừa cả hai | 15,6 | 9,5-9,8 | 12,9 |
| Level 14 dọc, chừa cả hai | 19,6 | 15,0 | 14,9 |
| Level 14 ngang, chừa cả hai | 20,8 | 16,0 | 15,9 |

- Vì sao S3, không phải S2 như chân sau ở lượt 4: GDD chủ ý không đòi; thanh lên từ từ tới 1, không nhảy cóc; dải vàng chỉ đúng chân đó từ trước. Script phải cố ý tránh chân trước mới ra kết quả này. **Tôi chưa đo** người chơi tự nhiên có hay bỏ sót chân trước không; nếu có thì nên nâng mức.
- Nếu muốn sửa: đòi thêm `arm_L`, `arm_R` như chân sau. Luật chặt hơn có thể làm tắm lâu lại, nên sửa xong phải chạy lại `r13c.mjs wide`.
- Ảnh (chụp ngay trước nhát cuối): `docs/qa/Q5-1_front_legs_left_out.jpg`.

### Mới nghi ngờ

**Máy rất chậm và tay rất nhanh.** Khi vị trí ngón chỉ tới khoảng 50 ms một lần (như máy chạy 20 khung/giây), level 23 ngang:

| Tốc độ tay | Mỗi bước |
|---|---|
| 1200 px/s | 4,8-7,1 s |
| 1800 px/s | 14,2-19 s |
| 2400 px/s | không xong trong 20 s, thanh mới 0,40-0,58 |

Đây là số đo giả lập: chỉ vị trí ngón bị thưa, còn game vẫn vẽ 60 khung/giây. Cần điện thoại yếu thật mới biết có gặp không. Việc này đã có trong BACKLOG.

---

## Trả lời các mục

### 1. Đủ 30 level (A-03, E-05, R-11): đạt

- Vào từng level ở 540×960 và 960×540: loài, vết, phòng, khay, nhiệm vụ, câu mở đầu đều khớp LEVELS.md, đúng cả thứ tự.
- Chơi hết 30 level ở 390×844 và 844×390, mỗi cỡ hai cách: làm vết theo thứ tự, và luôn cầm nút trái nhất. **120 lượt đều thắng 3 sao**, 0 lỗi console. Cách trái nhất: **0 lần bị trừ**, chỉ cầm lại đúng các món được phép (nhíp ở 4, 9, 25; bàn chải ở 24, 30).
- Sáu mươi lượt cách thứ nhất còn kiểm thêm: mỗi lượt đúng một `levelStart`, một `win`, `log_level` Start rồi Pass; thẻ kết và bưu thiếp đúng; không ngón nào phải đặt lên nút hay ra ngoài màn.
- Level 6 có hai vết cách nhau 23 px (dọc), 16 px (ngang): đã biết, S3-5.

### 2. Tắm cả người (R-13): đạt, Q4-1 đã hết

**(c) Không tự xong khi thiếu phần bắt buộc: 122 bước, 0 bước tự xong.**

| Kiểu | Level | Kết quả |
|---|---|---|
| Chỉ rê mảng bụng, 20 s | 1, 4, 14, 23, dọc và ngang | 20 bước đều đứng ở 0,97 trở xuống. Hai lượt từng hỏng (23 và 14 ngang) nay đạt |
| Chừa cả hai chân sau, chừa cả đầu | 1, 12, 14, 19, 23, dọc và ngang | 60 bước đứng ở 0,54-0,97 |
| Chừa **một** chân sau | 1, 4, 12, 14, 19, 23, dọc và ngang | 36 bước đứng ở 0,87-0,97 |
| Chừa đôi tai | 23, dọc và ngang | 6 bước đứng ở 0,90-0,95 |

Làm nốt phần thiếu là xong ngay: 75 trên 102 lần chỉ cần 1-2 nhát. Lâu nhất 8 nhát ngắn, 2,3 s (level 23 ngang, thiếu cả đầu lẫn tai).

**(b) Vuốt rộng theo mắt, 7 level gồm cả 12 và 19, dọc và ngang:** 42 bước xong trong **1,4-4,0 s chà**. Quãng dài nhất mà công cụ không thấy còn việc là 1,5 s. Luật chặt hơn không làm tắm lâu lại.

**(a) Cứ chà lại chỗ cũ, 11 lượt:** cả 33 bước xong trong tối đa 6,8 s chà. Script báo đỏ ba lượt (level 4 dọc, 14 ngang, 23 ngang) vì "không thấy còn việc" quá 2 s. Tôi mở từng ảnh:

| Lượt đỏ | Ảnh cho thấy |
|---|---|
| Level 4 dọc, sấy | Má trái còn ướt sẫm, dải vàng chạy qua. Script không nhìn vùng mặt |
| Level 14 ngang, xà phòng | Chân trước còn nâu nguyên cạnh vết cát. Script bỏ qua vùng quanh vết bẩn |
| Level 23 ngang, sấy | Hai tai còn ướt, viền vàng. Tai thỏ đung đưa nên script nhận nhầm là đã khô |

Người chơi thấy ngay chỗ thiếu trong mọi ảnh, nên tôi tính là đạt. Đã sửa script cho thấy được dải vàng rồi chạy lại một mình: level 4 và 14 xanh. Level 23 ngang **vẫn đỏ cả hai lần**; lần cuối bước xối chưa xong sau 60 s vì tay script chà mãi một tai đã sạch, trong khi tai kia còn bọt trắng thấy rõ. Giới hạn này đã ghi ở đầu `looker.mjs`.

### 3. Thanh dừng ở 0,97 trông thế nào (hai chỗ lượt 4 còn thiếu)

Level 1 dọc và level 23, dọc và ngang: **chỉ phần còn thiếu sáng vàng**, sáng đều, nhìn là biết ngay. Ảnh: `docs/qa/R5_bar_at_097_level_1_and_23.jpg`.

Thử thêm lúc thanh đang đứng (level 1 và 23): để yên 5 s, xoay màn, xoay màn khi ngón đang đặt, tạm dừng rồi chơi tiếp, cầm nhầm dụng cụ. Không mất tiến độ, không tự xong, sau đó một hai nhát là xong. Chơi lại thì bé bẩn lại từ đầu, đúng một `levelStart` mới.

### 4. Vết trầy (R-09, Q4-2): đạt

- Đủ 15 vết `cut` trong game, dọc và ngang, chụp sau mỗi nhát. Ở `progress` 0,8 vẫn còn 2-3 hạt bụi thấy rõ. Chỉ bụng level 7 ngang còn một hạt, nhưng là hạt to.
- Lông đen (level 27) thì hạt màu sáng, thấy rõ.
- **Có giống lỗ thủng hay vảy máu không? Không.** Hạt nâu như vụn đất. Đo sáng 24 hạt nâu: 23 hạt có phía trên bên trái sáng hơn phía dưới bên phải 17-28 bậc, tức là trông lồi, không phải lỗ; một hạt ở level 15 thì ngược lại. Hạt sáng trên lông đen (level 27) chỉ lệch 0-7 bậc, nên chỗ đó tôi chỉ dựa vào mắt. Không có màu đỏ sẫm của vảy.
- Quệt kem sớm vẫn bị trừ khoảng 0,05, nhưng nay lúc đó còn thấy bụi nên không oan.
- Ảnh: `docs/qa/R5_scrape_dirt_stays_visible.png`.

### 5. Tay vuốt nhanh ở 60 khung/giây: không gặp

Mười lượt, 30 bước, 700-2400 px/s, vị trí ngón khoảng 18 ms một lần. Tám lượt là level 23 ngang, thêm level 23 dọc và 14 ngang. Bước nào cũng xong trong **2,7-4,2 s**, đứng ở 0,97 nhiều nhất 0,8 s. Khi vị trí ngón thưa còn khoảng 35 ms một lần: 2,9-4,1 s ở 1200 px/s, 4,9-12,8 s ở 1800 px/s.

---

## Bảng ca

| Ca | Kết quả | Số đo |
|---|---|---|
| **A-03**, E-05 | Đạt | Mục 1. A-04 vẫn hỏng ở level 6, đã biết |
| **R-11** | Đạt | Mục 1 |
| **R-13** | Đạt | Mục 2. (a) có ba lượt script báo đỏ, đã xem ảnh |
| **R-09**, phần vết trầy | Đạt | Mục 4. Các loại vết khác đạt ở lượt 4 |
| B-06 | Đạt | Level 1 dọc, dừng ở 0,61 và 0,89: dải vàng chạy đều |
| B-07 | Đạt | 400 px/s, xà phòng / xối / sấy: 4,8 / 4,0 / 3,9 s dọc; 4,1 / 3,9 / 3,4 s ngang |

## Chưa chạy trên bản 09

| Ca | Lý do |
|---|---|
| B-15, B-17, B-18, C-02, C-13, D-09, E-13, F-03, F-07, F-09, G-02, G-06, G-07 | 13 ca P2, **chưa chạy lần nào** ở cả năm lượt. TEST_PLAN đòi chạy trước khi nộp |
| R-02, R-03, R-14, R-15, nhóm C, G-01, G-03, G-04, H-03, H-05, H-06 | Đạt ở bản 08. Bản 09 chỉ đổi luật tắm và hạt bụi |
| R-13 nhóm `belly`, `parts` | Đạt ở bản 08. Nhóm `patch` chà rộng hơn nên đã phủ |
| Thua giữa chừng | Lượt này không lượt nào thua; đạt ở các lượt trước |

## Tóm tắt lượt 4 (bản 08)

23 trên 25 ca đạt.

| Lỗi lượt 4 | Bản 09 |
|---|---|
| Q4-1 (S2): chỉ chà bụng, hoặc bỏ một chân sau, mà bước tắm tự xong | Hết. Chân trước xem Q5-1 |
| Q4-2 (S3): vết trầy nhìn đã sạch mà chưa xong | Hết |
| Vết `bump` giống kẹo mút (ghi nhận) | Như cũ |

## Lệnh cho bản sau

Đặt `QA_FILE` là đường dẫn bản mới rồi chạy qua `falcon-browser cdp -- node <script>`:

- `tests/qa/r13c.mjs patch missing late wide`: luật tắm.
- `tests/qa/stop97.mjs <1|14> <cỡ màn> <arm|arms>`: chân trước. Nay chỉ ghi số; nếu luật đổi thì sửa kỳ vọng ở dòng `ARM`.
- `tests/qa/held.mjs <level>`: thanh đứng ở 0,97 mà xoay màn, tạm dừng, cầm nhầm.
- `tests/qa/fast.mjs <level> <cỡ màn> <px/s> <ms>`: tay nhanh.
- `tests/qa/all30.mjs`, `levels.mjs`, `leftmost.mjs`: đủ 30 level.
