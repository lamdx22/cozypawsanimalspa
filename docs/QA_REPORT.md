# QA REPORT: Cozy Paws: Animal Spa

# Vòng 9b, ngày 26/12/2026: bản chốt của M10

Bản kiểm: `builds/m10-polish-demo.html`, md5 `e11441b08d5619d91d2a2f229fd70134`, trước và sau khi chạy như nhau. Mã `m10-polish` c94de42. Kiểm bằng trình duyệt với chạm giả lập, ở 390×844, 844×390 và 360×640. Chưa kiểm trên điện thoại thật và chưa có trẻ em chơi thử.

## Kết luận

**Phát hành được.** Không tìm thấy lỗi S1 hay S2. Cả bốn lỗi S2 của lượt 9 đã hết, kiểm bằng kịch bản của tôi. Người chơi cũ mở bản mới thì giữ đủ sao, vườn đủ 12 bé, và được đưa tới level 7.

Còn bốn lỗi S3, không lỗi nào cần giữ bản lại.

## Lỗi của lượt 9, kiểm lại

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| R9-1 (S2), mảnh mặt dây ấn lâu không xoay | **đã hết** | Ấn 80, 300, 450, 600, 1200, 3000 ms đều xoay; trượt 9 px và 14 px cũng xoay. Mọi nút của game giữ 0,6 và 1,2 s, có `click` và khi `click` bị chặn sau 400 ms, cả hai chiều màn: mỗi lần ấn chạy đúng một việc |
| R9-2 (S2), bàn tay kéo kẹo quá ngắn | **đã hết** | Level 11: chép ba lần được ba miếng, cả hai nhịp (lượt 9: hỏng 9/10 và 6/6). Level 23: một lần là ra |
| R9-3 (S2), chép đúng bàn tay mà thua | **đã hết** | Bảng dưới: 15 level nhịp thường và 8 level nhịp chậm đều thắng, ít nhất 2 sao |
| R9-4 (S2), người chơi cũ không tới được level mới | **đã hết** | Mục "Người chơi cũ" |
| R9-5 (S3), chờ 11,6 s mới có tay chỉ lọ | **đã hết** | Level 12: tay chỉ lọ ngay. Lọ thứ hai ở level 22 vẫn chờ 11 s, đúng ý thiết kế |
| R9-6 (S3), một vòng tay không xong một việc | **đã hết** | Mai: 5 vòng cho 5 ô. Bùn: một vòng. Bông: một vòng mỗi vết |
| R9-7 (S3), hình | **gần hết** | Xem "Nhìn bằng mắt". Còn mí mắt (R9b-2) |

## Lỗi mới

**R9b-1 (S3). Level 18: gắp quả ké khi còn dây thì có lúc bị tính là kéo sai dây** (đã tái hiện)
- Bước: level 18, chưa gỡ dây. Cầm tweezers, kéo quả ké ở tai trái (id 1).
- Mong đợi (K-07): không gắp được quả ké, và không bị trừ.
- Thực tế: tính một lần sai, trừ 0,02. Kéo ba quả ké, mỗi quả bốn kiểu: 6 trong 12 lần bị tính. Quả ở tai trái chỉ cách đầu dây tím 38 px, còn đầu dây nắm được từ 40 px.
- Vì sao chỉ là S3: cả câu đố không trừ quá 0,06, và không kẹt. Level 24 không bị.
- Ảnh: `docs/qa/R9b_level18_burr_by_vine_end.jpg`.

**R9b-2 (S3). Level 28: lúc đau mắt, bé gấu trúc trông như không có mắt** (đã tái hiện; mức xấu là đánh giá của tôi)
- Mí khép là hai đĩa nâu, cùng màu mảng lông quanh mắt, nên không ra mắt nhắm. Mỗi lần khép 0,5 đến 0,7 s, cứ một đến hai giây một lần, tới khi nhỏ mắt xong.
- Bé không đau mắt (đo ở level 24) chỉ chớp khoảng 0,1 s nên không thấy. Level 13 và 19 cùng bệnh, lượt 9 đã ghi (R9-7); lần này tôi không đo lại.
- Gợi ý: vẽ đường mí đậm hơn, như lúc bé cười.
- Ảnh: `docs/qa/R9b_level28_lids_level24_vine_ends.jpg`, nửa trái.

**R9b-3 (S3). Level 24, màn dọc: đầu dây chạm mép màn hình** (đã tái hiện phần hình; phần Android mới là nghi ngờ)
- Ngôi sao cam và chiếc lá xanh bên trái bị mép màn hình cắt vài px. Điểm nắm chỉ cách mép 16 px.
- Kéo vẫn được, người chép tay gỡ hết sáu sợi ở lần đầu.
- Nghi ngờ: trên Android dùng cử chỉ, vuốt từ mép vào trong là lệnh "quay lại". Trẻ kéo sợi này vào trong thì có thể thoát game. Cần thử trên máy thật.
- Ảnh: `docs/qa/R9b_level28_lids_level24_vine_ends.jpg`, nửa phải.

**R9b-4 (S3). Người chơi cũ thấy phần lớn vườn là bé khác** (đã tái hiện; do cách lưu, không phải hỏng)
- Vườn nhớ số level, không nhớ con vật. Mở bản mới, mỗi chỗ hiện con vật của level đó ở bản mới: chim cánh cụt, nhím, cừu, rùa thay cho cún, mèo cũ. Người chơi chưa gặp các bé này, và bấm vào thì đọc được đoạn kết của level chưa chơi.
- Không mất gì. Nếu muốn, để trống chỗ của các level còn trong `redo` cho tới khi thắng lại.
- Ảnh: `docs/qa/R9b_old_player_comes_back.jpg`, ảnh 1 và 3.

## Người mới chỉ chép bàn tay

Người này không đọc chữ, chờ bàn tay làm hết một vòng rồi chép lại. "Chậm" là chép chậm 1,5 lần.

| Level | Thường: sao, Comfort, giây | Chậm: sao, Comfort, giây | Lượt 9 |
|---|---|---|---|
| 8 | 3, 0,9, 68 | | |
| 10 | 3, 0,8, 89 | 2, 0,7, 101 | chậm: thua ở 69 s |
| 11 | 3, 0,8, 108 | 3, 0,8, 112 | Comfort 0,1 sau 112 s |
| 12 | 3, 0,9, 102 | | |
| 13 | 3, 0,9, 69 | | |
| 14 | 3, 0,9, 69 | | |
| 16 | 2, 0,7, 159 | | |
| 22 | 3, 0,9, 75 | | |
| 23 | 2, 0,6, 168 | 2, 0,4, 204 | thường: thua ở 166 s |
| 24 | 3, 0,7, 127 | 2, 0,7, 149 | nội dung mới |
| 26 | 3, 0,8, 95 | 3, 0,8, 107 | 1 sao, Comfort 0,2 |
| 27 | 3, 0,8, 76 | | |
| 28 | 3, 0,8, 114 | 3, 0,7, 129 | nội dung mới |
| 29 | 3, 0,9, 66 | 3, 0,9, 105 | nội dung mới |
| 30 | 2, 0,7, 292 | 2, 0,6, 313 | không xong |

Trong 228 lần chép chỉ có một lần không ăn (ngòi ong, level 11, chép lại là được). Level 16 và 28 chờ 19 s mới có bàn tay đầu tiên, vì việc đầu là gắp lá và quả ké mà người chơi đã học; đúng với `HINT_HAND_SEC`.

## Người chơi cũ

Tôi chơi bản 12 (md5 `4720fb8f…`) bằng tay từ lần mở đầu tiên, rồi đổi tệp dưới cùng một địa chỉ và mở lại, như ngày phát hành.

| Đã thắng ở bản 12 | Mở bản mới | Sao và vườn | Sau đó |
|---|---|---|---|
| 3 level, dọc | level 3, lần chơi cuối mà bản 12 ghi lại | còn nguyên | `Play` tới level 4, thắng 4 và 5 |
| 9 level, ngang | level 7 | còn nguyên, 9 bé | `Play` tới 7, thắng 7 và 8, `Next` tới 9 |
| 30 level, dọc | level 7 | còn nguyên, 12 bé | như trên; đóng rồi mở lại vẫn ở level 9 |

- Không có lỗi console ở cả ba. Thắng lại level 7, 8 thì hiện "New friend!".
- `oldsave.mjs` (save do bản 12 ghi) và `redo.mjs` (8 kiểu save, cả save hỏng) ở khổ dọc: đạt hết.

## Bảng ca

| Ca | Kết quả | Số đo |
|---|---|---|
| Level 8, 24, 28, 29 ở 360×640, 390×844, 844×390 | đạt | 12/12 thắng 3 sao, không lỗi, không vết nào bị che |
| F-04 level 1, 2, 3 | đạt | 12 s không chạm, rồi 12 s giữ ngón: Comfort vẫn 0,5 |
| F-06 level 7 | đạt | 60 s không chạm: 0,734 xuống 0,700. Thua sau 13 lần sai, một `lose`. Chơi lại từ lượt 1, phòng spa, 0,50 |
| F-13 a, c, d | đạt | level 8, 9, 4: tụt đúng 8 s rồi dừng (level 9: 0,072 so với 0,077; level 4: 0,039) |
| F-14 level 14, 18, 24 | đạt | bỏ máy 45 s thay vì 120 s: còn 0,45, 0,42, 0,43. Ngón giữ yên thì thua sau 66, 44, 48 s |
| Dụng cụ sai, 16 việc cũ và mới | đạt | 0,3 đến 0,74 s: không trừ. 1 s, 1,2 s và 3 s: trừ 0,05 đúng một lần. Sáu lần 0,6 s liền nhau: không trừ |
| J-03 level 14 | đạt | cát có sẵn trên đầu ngay khi xô nhấc; vào danh sách việc sau 0,3 s |
| J-12 level 27 | đạt | phần đã tan giữ nguyên; rê qua lại xong cả ba khối sau khoảng 5 s |
| J-15, J-16 level 26 | đạt | làm ngược không trừ, bé nghĩ tới bàn chải; làm đúng thì xong, không đòi sấy. Xoay tròn 1,2 đến 1,4 s một ô, chà qua lại 4,6 s |
| J-17, J-18 level 29 | đạt | giữ 10 s được một nhịp; sáu lần 0,5 s không được nhịp nào; nhịp hỏng không xoá nhịp đúng; không trừ. Mức cộng 0,15 chưa đo riêng |
| K-05 level 18 | đạt | gỡ `4` xong thì `3` và `2` cùng gỡ được, cả hai thứ tự đều không trừ |
| K-07 level 9, 24 | đạt | bandage, icepack dùng được khi còn dây; tweezers lên bọ và ngòi ong không trừ |
| K-07 level 18 | **hỏng** | brush dùng được; tweezers lên quả ké bị trừ 0,02 (R9b-1) |
| K-13 ảnh xám level 9, 12, 18, 24, 27 | đạt | lần được sợi nhờ vân và đầu dây, lọ phân biệt bằng hình và số đốm |
| K-15 năm level, tải lại ba lần | đạt | cùng câu hỏi, cùng chỗ, cùng đáp án |
| K-16 level 24 | đạt | Comfort 0,049, kéo sai ba lần: không thua |
| Kéo sai dây level 24, năm lần | đạt | trừ 0,06 là hết, vẫn thắng 3 sao |
| L-02 level 10, 25, hai chiều | đạt | vết chỉ rõ dần, bước lớn nhất 0,038 mỗi khung hình; rõ hẳn hơn 1 s trước khi cắt xong |
| L-04 level 10 | đạt | chỉ phải cắt chỗ sót, một nhát |
| L-09 level 10, 25, cả `q=low` | đạt trên máy tính | nhiều nhất 15 draw call, 56 fps lúc yên và lúc cắt. Không nói được gì về điện thoại yếu |
| Đang làm dở thì bị ngắt (gọi đến, xoay máy, ẩn tab, ngón thứ hai, chơi lại), level 24, 28, 29 | đạt | không mất phần đã làm, không trừ, không kẹt âm thanh |
| Thua giữa chừng rồi chơi lại, level 29 | đạt | một `lose`, `log_level` Start, Fail, Start, Pass |
| `parts.mjs` | đạt | level 10, 17, 26 cộng theo từng phần; tắm cũng vậy |
| `tests/puzzle_edges.mjs` | đạt | 46 câu đố, 0 lỗi |

## Nhìn bằng mắt, ở cỡ màn điện thoại

- **Chân mày sáu bé:** nay là một nét mềm, đọc ra ngay là chân mày. Không còn giống vết xước.
- **Than level 28:** đốm xám đen, mép mềm, nhìn là biết bẩn. **Cát level 14:** thấy từng hạt, không còn giống mảng lông vàng.
- **Bụi level 16 và 30:** bẩn thì xám, sạch thì nâu ấm và đỏ hung. Khác nhau rõ.
- **Bưu thiếp level 15:** mai đã có lỗ vỡ.
- **Xô level 29:** tự nhiên. Cục u đã ở trên trán lúc xô nhấc lên. Ba đám mây ho nở ra từ nhỏ trong 0,4 s, khi xô còn đang bay đi. Quack nói ngay sau đó. `docs/qa/R9b_level29_bucket_off.jpg`.

## Chưa kiểm

- Máy thật: tốc độ trên điện thoại yếu, cử chỉ mép màn của Android, âm thanh nghe bằng tai.
- Trang web đang chạy: tôi dùng tệp bản 12 trong `builds/`, không mở trang thật.
- 30 level hai chiều, `sdk9.mjs`, `last_hand.mjs`, `jars.mjs`, `watch.mjs`, `longpress.mjs`: dev đã chạy trên đúng tệp này, tôi không lặp lại.
- F-13 b (đồng hồ trong `Paused`): không nằm trong việc được giao.
- F-14 với đủ 120 s: rút còn 45 s, vì Comfort dừng ở giây thứ 8.

## Script

Mới: `real12.mjs` (chơi bản cũ rồi đổi bản), `allpress9.mjs` (giữ mọi nút), `rest9.mjs`, `peek9.mjs`, `reveal9.mjs`, `lids9.mjs`, `look9.mjs`. Sửa: `slowtap.mjs`, `odd9.mjs`, `wrongtool9.mjs`, `stops.mjs` (thêm level 24). Tất cả còn ở scratchpad, chưa vào git.

Lần báo hỏng do script của tôi, đã sửa và chạy lại: save thiếu vườn nên không có bé để bấm (`allpress9`), thiếu thư mục ảnh (`peek9`, `reveal9`), hạ Comfort quá tay làm thua trước khi thử (K-16). `p2_turn.mjs` chỉ chạy được với level có tắm, nên dùng `stops.mjs` thay. `wrongtool9.mjs` vẫn báo hỏng ở bốn chỗ dụng cụ sai không bị trừ vì có việc khác ngay bên cạnh; không phải lỗi game.

---

# Lượt 9, ngày 26/12/2026: 30 level mới (M10)

Bản kiểm: `builds/m10-demo.html`, md5 `b031cc8e1b8bd4c271eda26ffad72901`, mã nhánh `m10` 6cc76ec. Kiểm bằng trình duyệt với chạm giả lập, ở 390×844, 844×390 và 360×640. Chưa kiểm trên điện thoại thật và chưa có trẻ em chơi thử.

## Kết luận

**Đưa bản b031cc8e lên web: chưa.** Không có lỗi S1, nhưng có ba lỗi S2 cùng một gốc: **người mới làm y theo bàn tay hướng dẫn mà không xong, hoặc thua.** Người đã biết cách chơi thì thắng cả 30 level với 3 sao. Lỗi S2 thứ tư (R9-4) chỉ đụng tới người đã chơi bản cũ. Đưa `m10-polish` lên được nếu lượt 9b xác nhận ba lỗi đầu đã hết, và người dùng đã quyết định về sao cũ.

**Ba việc nên sửa nhất:**

1. **Bàn tay hướng dẫn phải làm được việc nó dạy.** R9-1 (xoay mảnh mặt dây, level 30) và R9-2 (kéo kẹo, level 11, 23). Dev đang sửa cả hai.
2. **Đang học thì không được thua.** R9-3: bé chậm chép đúng bàn tay vẫn thua ở level 10 sau 69 giây, khi chưa xong việc đầu tiên. Ngoài luật mới "Comfort không tụt khi bàn tay đang hiện", nên cộng Comfort theo từng luống, từng ô ở cắt len, chải lông rụng và đánh bóng mai. Hiện giờ xong cả việc mới được cộng.
3. **Người chơi cũ không được đưa tới level mới.** R9-4: ai đã có sao thì nút `Play` bỏ qua phần mới. Việc này chờ người dùng quyết định có xoá sao cũ hay không.

## Lỗi

**R9-1 (S2). Level 30: ấn mảnh mặt dây nghiêng lâu hơn khoảng 0,38 giây thì mảnh không xoay** (đã tái hiện; dev báo đã sửa ở `m10-polish` 56f3582, tôi chưa kiểm lại)
- Bước: level 30, tới bước ghép mặt dây. Ấn vào mảnh nằm nghiêng rồi nhấc tay.
- Mong đợi: mảnh xoay thẳng, như bàn tay hướng dẫn đang chỉ.
- Thực tế: ấn 80, 200, 300 ms thì xoay. Ấn 380, 450, 600, 900 ms thì không. Ấn 200 ms mà ngón trượt 14 px cũng không. Bàn tay hướng dẫn lại ấn khoảng 0,6 giây. Người chép theo làm hỏng 5 lần liền ở nhịp thường, 6 lần ở nhịp chậm, và không xong level.
- Ảnh: `docs/qa/R9-1_locket_piece_does_not_turn.jpg`.

**R9-2 (S2). Level 11: bàn tay hướng dẫn kéo kẹo ngắn hơn mức game đòi** (đã tái hiện; đã giao dev)
- Bước: level 11, xối mềm ba miếng kẹo, cầm nhíp, chép đúng động tác kéo của bàn tay.
- Mong đợi: kẹo rời ra.
- Thực tế: 9 trên 10 lần chép không có gì xảy ra (nhịp chậm: 6 trên 6). Comfort còn 0,1 sau 112 giây. Theo mã, bàn tay kéo khoảng 79·k px, còn `PULL_PX.goo` là 90·k.
- Vì sao không phải S1: kéo dài thêm một chút thì kẹo ra.
- Ảnh: `docs/qa/R9-2_goo_pull_too_short.jpg`.

**R9-3 (S2). Chép đúng bàn tay hướng dẫn mà vẫn thua** (đã tái hiện; đã giao dev)

| Level | Nhịp | Thua sau | Đã làm được |
|---|---|---|---|
| 10 (cắt len) | chậm 1,5 lần | 69 s | 4 luống len xong, đang cắt luống cuối; chưa xong việc đầu tiên |
| 23 (tắm, bẩn khó, kẹo) | thường | 166 s | 11 lần chép đều trúng, đang ở bước sấy |

- Ở nhịp thường, level 10 thắng, nhưng tính theo mức tụt thì ngay trước khi cắt xong len Comfort chỉ còn khoảng 0,1. Level 26 về đích với Comfort 0,2 và 1 sao ở cả hai nhịp.
- Vì sao: Comfort tụt liên tục trong lúc người chơi đứng xem bàn tay, còn việc dài như cắt len chỉ cộng điểm khi xong hẳn.

**R9-4 (S2 với người chơi cũ, cần người dùng quyết định). Ai đã có sao thì không được đưa tới level mới** (đã tái hiện với save do bản 12 ghi)
- Save đủ 30 sao: `Play` trong vườn mở level 1. Thắng level 9 rồi bấm `Next` cũng về level 1. Đường còn lại là `Care again` trên các bé trong vườn, nhưng vườn chỉ có 12 chỗ: ở save tôi thử là level 1, 19-24 và 26-30. Theo mã, khi cả 30 level đã đủ 3 sao thì level 7-18 và 25 không có đường nào tới từ trong game.
- Save tới level 17: `Play` mở level 18, bỏ qua 11 level mới từ 7 tới 17.
- Mã chạy đúng luật GDD mục 11 và bản 12 cũng vậy; giờ mới thành vấn đề vì nội dung level 7-30 đã đổi. `CLEAR_OLD` đang tắt, chờ người dùng quyết định.
- Ảnh: `docs/qa/R9_old_save_garden_and_next.jpg`.

**R9-5 (S3). Câu đố đầu tiên có vi trùng: tìm ra vi trùng rồi thì bàn tay để người mới chờ 11,6 giây** (đã tái hiện)
- Bước: level 12, chưa từng gặp câu đố này. Soi kính ra vi trùng, ba lọ hiện lên, không chạm.
- Mong đợi (K-17): bàn tay chỉ ngay vào lọ, vì chạm lọ là động tác mới.
- Thực tế: lọ nhún ở giây thứ 6, bàn tay hiện ở giây 11,6 (nhịp chậm: 11,5; màn ngang: 8,9).
- Lọ thứ hai ở level 22 cũng chờ 11 giây, và các mảnh sau ở level 15, 21 chờ 10-11 giây. Mấy chỗ này chấp nhận được, vì động tác đã được dạy ngay trước đó và người chơi cần lúc để nghĩ.

**R9-6 (S3). Một vòng bàn tay không làm xong một phần việc** (đã tái hiện)
- Đánh bóng mai: 6-7 vòng cho năm ô. Mỗi vòng chỉ được 0,1-0,2.
- Bùn: một vòng được 0,9, phải thêm vòng nữa. Bông: một vòng được 0,5-0,6.
- Người chép sẽ tưởng mình làm sai. Quy tắc "động tác mẫu vượt mức game đòi ít nhất 25%" sẽ sửa được, nếu áp cả cho các việc này.

**R9-7 (S3). Hình** (nhìn ảnh; mức xấu là đánh giá của tôi)
- **Lông mày chó golden (level 7, 17) trông như vết xước**: bốn, năm vạch dày, có vụn chìm nửa chừng trong lông, còn nguyên cả trên thẻ thắng. Người dùng từng hỏi "mấy vết này là gì đó". `R9_golden_brows_like_scars.jpg`.
- Cát trên đầu level 14 trông như mảng lông vàng. Bụi than level 28 có mép cứng và chừa viền kem quanh lông mày. `R9_lids_sand_shell_level13_14_15.jpg`, `R9_coal_level28_and_red_puppy.jpg`.
- Mí khép ở level 13 và 19 là hai đĩa tròn phẳng, khác màu lông. `R9_level19_lids_and_brow_over_film.jpg`.
- Level 16 (cừu nâu) và 30 (cún đỏ): bẩn và sạch gần như cùng màu, tắm xong ít thấy khác.
- Lông thân bé Momo (level 18) trông như sáp chảy. `R9_momo_fur_and_brown_lamb.jpg`.
- Bưu thiếp level 15 vẽ mai lành, trong khi lời kể và level là mai vỡ.

## Người mới chỉ chép bàn tay (`novice.mjs`)

Người này không đọc chữ, chờ bàn tay làm hết một vòng rồi chép lại đúng nhịp. "Chậm" là chép chậm 1,5 lần. Số giây gồm cả lúc chờ và lúc xem. Các số có dấu ~ là ước theo tỉ lệ từ tổng thời gian của level.

| Cơ chế, level đầu tiên | Số lần chép, thường / chậm | Giây, thường / chậm | Ghi chú |
|---|---|---|---|
| Bùn, bàn chải (1) | 2 / 2 | 21 / 24 | một vòng được 0,9 |
| Tắm: bọt, xối, sấy (1) | 3, 3, 3 / 3, 3, 2 | 53, 54, 54 / 61, 62, 42 | |
| Vết xước: bông, kem, băng, ba vết (2) | 6, 3, 3 / 6, 3, 3 | 76, 39, 19 / 87, 45, 20 | bông: hai vòng mỗi vết |
| Ngòi ong, túi chườm, bốn vết (3) | 4, 4 / 4, 4 | 32, 44 / 35, 51 | |
| Lá, gai (4) | không có bàn tay | | dùng nhíp đã học ở level 3; xem dưới |
| Sốt: nhiệt kế, thìa (5) | 1, 1 / 1, 1 | 14, 10 / 16, 11 | |
| Lông rối, bốn chỗ (6) | 4 / 4 | ~38 / 44 | |
| Gãy xương: soi, bó (8) | 1, 1 / 1, 1 | 10, 14 / 12, 17 | |
| Dây leo, ba sợi (9) | 3 / 3 | ~50 / 56 | chờ 10,9 s giữa hai sợi |
| Cắt len, năm luống (10) | 5 / 5 | ~52 / 68 | **chậm: thua** (R9-3) |
| Kẹo: xối, kéo (11) | 3, 10 / 3, 6 | 36, 70 / 40, 48 | **kéo hỏng 9/10, 6/6** (R9-2) |
| Nghe bụng, soi, chọn lọ, thìa (12) | 1, 1, 1, 1 / như trên | ~13, 13, 20, 10 / 18, 17, 15, 9 | chọn lọ chờ 11,6 s (R9-5) |
| Xối một chỗ rồi sấy (12) | 1, 1 / 1, 1 | ~17, 17 / 22, 23 | |
| Cát trong tai, hai tai (13) | 2 / 2 | ~25 / 31 | |
| Nhỏ mắt, hai mắt (13) | 3 / 2 | ~32 / 25 | |
| Xô kẹt (14) | 3 / 3 | ~22 / 32 | |
| Ghép mai, ba mảnh (15) | 3 / 3 | ~48 / 52 | chờ 10,6 s giữa hai mảnh |
| Chải lông rụng, năm hàng (17) | 5 / 5 | ~46 / 67 | |
| Soi dằm rồi gắp, hai dằm (17) | 2, 2 / 2, 2 | ~29, 20 / 29, 18 | |
| Bóc màng, bốn miếng (19) | 4 / 4 | ~28 / 33 | |
| Đồ vướng gai, năm món (20) | 5 / 5 | ~36 / 41 | |
| Ghép xương, bốn mảnh (21) | 4 / 4 | ~71 / 75 | chờ 11,3 s giữa hai mảnh |
| Pha thuốc, hai lọ; bôi ba chỗ (22) | 2, 3 / 2, 3 | ~20, 36 / 19, 42 | chờ 11,2 s trước lọ thứ hai |
| Khâu vết dài bằng ruy băng (25) | 2 / 2 | ~19 / 30 | |
| Đánh bóng mai, năm ô (26) | 7 / 6 | ~77 / 90 | R9-6 |
| Băng, ba khối (27) | 3 / 3 | ~27 / 40 | |
| Xông mũi, ba nhịp thở (29) | 2 / 2 | ~51 / 65 | |
| Ghép mặt dây (30) | hỏng 5 lần / 6 lần | không xong | **R9-1** |

- **Biết phải làm gì trong 10 giây: có, ở mọi cơ chế mới.** Tôi chạy 26 level (thiếu 16, 18, 24, 28 vì không có bài mới). Trừ level 4 và 7, bàn tay đầu tiên hiện sau nhiều nhất 2,7 giây. Chỗ chờ khó hiểu nhất là R9-5.
- Level 4 và 7 không có gì mới so với level trước, nên không có bàn tay nào: 8 giây có vòng sáng ở vết cần chữa, 14 giây dụng cụ đúng lắc trong khay. Tôi thấy đủ cho người đã qua level 1-3. Trẻ nhỏ quên cách dùng thì sẽ không được chỉ lại.
- Kết quả cả level: nhịp thường thắng 21 trên 26 level, phần lớn 2-3 sao. Năm level không thắng: 4 và 7 (không có bàn tay để chép), 11 và 30 (R9-2, R9-1), 23 (thua). Nhịp chậm thắng 20 trên 24; không thắng 4, 10, 11, 30.
- Màn ngang, tám level: (9, 10, 12, 15, 21, 22, 26, 29) đều thắng, 2-3 sao, chỗ chờ như màn dọc.

## Bảng ca

| Mục | Kết quả | Số đo |
|---|---|---|
| Chơi trọn 30 level, màn dọc | Đạt 30/30 | 3 sao, Comfort 0,81-1,00, đúng một `levelStart` và một `win`, 0 lỗi console, không có chỗ chạm nào nằm dưới nút |
| Chơi trọn level 13-30, màn ngang | Đạt 18/18 | 3 sao, Comfort 0,79-0,92, như trên |
| Chơi trọn level 9-15 và 20-30, màn nhỏ nhất 360×640 | Đạt 18/18 | 3 sao, Comfort 0,81-0,92, như trên. Level 30 dài gấp đôi các level khác: khoảng 100 s, dự tính 84 s |
| Sai có chủ ý ở câu đố: 9, 12, 15, 18, 21, 22, 24, 27, 30 | Đạt | Trừ 0,02 mỗi lần, tối đa 0,06. Sai 2 hay 5 lần vẫn 3 sao. Sau lần sai thứ hai, lựa chọn sai biến mất, lựa chọn đúng luôn còn |
| Ẩu ở câu đố: thả ra mép, lên tường, lên khay, hai ngón hai mảnh, chạm đúp | Đạt | Không trừ, không mất mảnh |
| J-21 dụng cụ sai, 15 việc mới | Đạt | Trừ đúng 0,05 và bé nghĩ tới dụng cụ đúng. Dụng cụ khám, chạm nhanh, quẹt ẩu: không trừ. Bốn chỗ được tha đều hợp lý hoặc có lợi cho người chơi |
| Làm sai cách ở việc mới (`odd9.mjs`) | Đạt | J-02, J-05, J-07, J-10, J-18, K-07, K-11, K-16, L-03. Kéo xô thẳng lên khi còn kẹt, nghiêng tai ít hoặc ngược, kéo gai lệch 90°, chải ngược, xông liền 10 s, uống thuốc khi chưa chọn lọ, cắt len trên mặt: đều không trừ, không kẹt. Kéo sai dây khi Comfort gần 0 không làm thua |
| Ngắt giữa động tác, 18 level dọc và 5 level ngang: điện thoại cướp chạm, ngón hai đổi dụng cụ, app tạm dừng, nút tạm dừng, xoay màn, ẩn tab | Đạt | Không mất phần đã làm, Comfort không đổi, không còn tiếng lặp, làm tiếp được và thắng 3 sao |
| Restart khi ngón còn trên màn, sang level khác rồi về ngay | Đạt | Level mới sạch, không cầm sẵn dụng cụ, `log_level` đủ cặp |
| Việc làm dở, chín việc (`jobs_robust.mjs`) | Đạt | Giữ nguyên phần đã làm khi đổi dụng cụ và xoay màn. Một dòng báo hỏng ở level 25 là do bài thử nhìn đúng lúc đang chuyển phòng |
| Hợp đồng SDK (`sdk9.mjs`) | Đạt 27/27 | `startLevel` từ lúc chơi, thẻ tạm dừng, app tạm dừng, đang chuyển phòng, đúng lúc thắng, đúng lúc thua, thẻ thắng, bưu thiếp, trang cuối chương, trang cuối cùng: 1,2-1,4 s, đúng một `levelStart`. Chỉ số 99 và -3 không gây lỗi. `?level=8` mở đúng |
| Thua rồi `Try again` (level 22) | Đạt | Đúng một `lose`, một `levelStart`, chơi lại thắng 3 sao |
| Save của bản 12 (đủ 30, tới 17), save hỏng, save chỉ có bài học | Đạt | Không lỗi, sao giữ nguyên, vườn đủ 12 bé, tên và thú là của level mới. Xem R9-4 |
| Bộ nhớ sau 6 lần Restart: 10, 15, 17, 22, 25, 27, 30 | Đạt | Không tăng. Level 10 thêm 5 buffer một lần ở lần thứ tư rồi đứng yên |
| F-04, F-12, F-14 (Comfort khi không chạm) | Đạt, xem dưới | Level 4, 9, 12, 26: tụt đúng 8 s rồi dừng (0,039; 0,076; 0,043; 0,045). Chạm một cái thì tụt thêm đúng 8 s. Level 9 bỏ máy 120 s: còn 0,42. Ngón để yên trên tường vẫn thua được |
| K-17 | **Hỏng một phần** | R9-5 |

**Ca trong `docs/M10_TESTS.md` chưa chạy, hoặc chỉ chạy một phần:**
- F-06, F-13 (a, c, d), F-14 ở level 14, 18, 24; F-04 ở level 2 và 3.
- J-03 (quay từng khung hình), J-12, J-15, J-16, J-22 phần `drawCalls` và `fps`.
- K-05 (hai thứ tự gỡ riêng), K-13 (ảnh xám), K-15 (tải lại ba lần).
- L-02 (đọc `peek` từng khung), L-04, L-09.
- Lý do chung: tôi ưu tiên bảy mục trong yêu cầu; dev đã có bài riêng cho phần lộ dần vết thương và hiệu năng.

## Nhìn bằng mắt

Tôi xem ảnh lúc vào, giữa chừng và lúc xong của level 4-30 màn dọc và 13-30 màn ngang, cùng ảnh chọn lọc ở 360×640.
- **Đạt các yêu cầu của người dùng:** khay xếp đúng thứ tự việc, lá và gai gỡ trước, dụng cụ xong có dấu tích, chỗ còn thiếu sáng lên, ngón không che đầu dụng cụ. Hai điểm lệch nhỏ là dụng cụ thừa đứng giữa khay ở level 18, 22, 29 (cố ý), và nhíp nằm cuối khay level 23 dù có thể gắp kẹo trước khi sấy.
- Vết thương lộ dần khi tắm hoặc cắt len, không thấy cái nào hiện đột ngột trong ảnh.
- Nhãn lọ 3 và 5 chấm (level 27), dáng mảnh mai và mảnh xương đọc được ở cả ba khổ màn.

## Cảm giác lặp lại, chơi liền 13-30

Đa dạng hơn hẳn bản 12: hai level liền nhau không bao giờ trùng việc chính, và cứ hai, ba level lại có một việc mới. Các chỗ vẫn cho cảm giác "vừa làm xong":

- **27, 28, 29: rõ nhất.** Ba level liền kết thúc ở phòng khám với nhiệt kế rồi thìa thuốc. Nên đổi bệnh cuối của level 28 hoặc 29.
- **24 giống 15**: sau câu đố, cả hai đều là chườm cục u trên đầu, rồi bông, kem, băng ở chân.
- 14 và 28 đều là xối một mảng bẩn trên đầu. 17 và 20 đều có bất ngờ cuối là dằm ẩn phải soi.

## Chưa kiểm

- Điện thoại thật và trẻ em. `novice.mjs` chỉ thay được phần "chép động tác", không thay được một đứa trẻ thật.
- Bản sửa trên `m10-polish`: để lượt 9b. Khi đó cần chạy lại `novice.mjs` ở level 10, 11, 23, 26, 30 cả hai nhịp, và ấn mọi nút 0,6 và 1,2 giây với `click` bị chặn sau 400 ms.

## Script

Mới, ở `tests/qa/` của nhánh `m10`, chưa commit:
- `novice.mjs <cỡ> [x1.5] <level ...>`: người chỉ chép bàn tay. Đã sửa hai chỗ dev báo.
- `wrongs.mjs`: sai có chủ ý ở câu đố. `odd9.mjs`: làm sai cách ở việc mới. `wrongtool9.mjs`: dụng cụ sai, giữ 1,2 s nên hợp với cả `WRONG_DWELL_SEC` 0,4 và 0,8.
- `stops.mjs`: sáu kiểu ngắt giữa động tác. `slowtap.mjs`: ấn bao lâu thì mảnh còn xoay.
- `sdk9.mjs`, `oldsave.mjs` (cần `B12_FILE=` là tệp bản 12), `idle9.mjs`, và `r9lib.mjs` dùng chung.

---

# Lượt 8b, ngày 26/12/2026: bản 12b

Bản kiểm: `builds/12b-held-by-the-handle-30-level.html`, md5 `2d19c40d176b6c6b1f0461fb803f5cf1`. Khác bản 12 đúng một luật: khi xối hoặc sấy, vuốt 1,2 giây mà không phủ thêm được thì chỗ ngay dưới ngón cũng được xối, sấy.

**Bản lên web là 12c**, md5 `67cee5dd41d6026cfe0b154f4f7c81b5` (`builds/12-held-by-the-handle-30-level.html`): 12b cộng một dòng sửa Q8b-1, ngón ấn yên trên phần đang sáng cũng được tính. Producer chạy lại, đều đạt: `feel.mjs poke` (level 1 dọc và ngang, 23 dọc: 33-52 s mỗi bước, trước là không bao giờ xong), `naive`, `lift`, `r13c.mjs patch` 9/9, `stop97.mjs` 13 ca bỏ sót ở level 1, 4, 14, 23. Các bài khác không chạy lại trên 12c.

## Kết luận

**Đưa bản 12b lên web: được.** Lỗi Q8-1 đã hết. Không có lỗi S1 hay S2. Có một lỗi S3 mới (Q8b-1): ngón ấn yên thì luật mới không chạy.

## Lỗi

**Q8-1: đã sửa.** Ngón vuốt mà không rời người bé thì xong mỗi bước trong 8,5-13,8 s (bản 12: đứng mãi ở 0,97 sau 40 s).

**Q8b-1 (S3). Ấn yên lên chỗ đang sáng vàng thì không bao giờ xong** (đã tái hiện bằng tay mô phỏng)
- Bước: level 1, bôi xà phòng xong, cầm vòi sen. Không vuốt mà ấn: đặt ngón lên người bé, giữ yên 0,5 s, nhấc, sang chỗ khác. Khi chỉ còn chỗ sáng vàng thì ấn vào đúng chỗ đó.
- Mong đợi: xong như bản 11 (13,5 s xối, 12,6 s sấy).
- Thực tế: sau 60 s thanh vẫn đứng ở 0,97, cả xối và sấy, ở level 1 dọc, level 1 ngang và level 23 dọc. Hai bàn chân và chân trước bên phải sáng vàng, ấn vào thì nước rơi lên bụng. Bàn tay hướng dẫn không hiện vì trẻ vẫn đang chạm.
- Vì sao: 1,2 giây chỉ được tính khi ngón đi nhanh hơn khoảng 32 px/s. Ngón rung 2 px thì xong, nhưng mất 36-53 s mỗi bước.
- Vì sao chỉ là S3: vuốt qua lại trên chỗ sáng khoảng 1,2 giây là xong.
- Đề xuất: khi thanh đã đứng ở 0,97 và chỗ sót đang sáng, tính cả lúc ngón đứng yên trên người bé.
- Ảnh: `docs/qa/Q8b-1_still_finger_on_the_glowing_feet.jpg`.

## Bảng ca

| Mục | Kết quả | Số đo |
|---|---|---|
| R-13 `missing` theo luật mới: đầu, tai, hai chân sau, một chân sau, từng chân trước, cả hai chân trước | Đạt 46/46 | Level 1, 4, 14, 23, dọc và ngang (tai chỉ ở level 23; level 4 không chạy đầu và hai chân sau). Cả nước lẫn ngón đều tránh thì bước không tự xong; phần đó sáng, làm nó là xong |
| R-13 `wide` | Đạt 10/10 | Chà thật: xối 1,7-2,5 s, sấy 1,6-5,6 s (giới hạn 14 s) |
| Chơi trọn level 1, 7, 11, 23, dọc và ngang | Đạt 8/8 | 3 sao, 17-35 s, đúng một `levelStart` và một `win` |
| D-10 level 7, tay thường và tay tránh vết, dọc và ngang | Đạt 4/4 | Bước nhảy lớn nhất 0,038 (giới hạn 0,15) |
| D-10 level 7, ngón không rời người bé, năm cỡ màn | Đạt 5/5 | Bước nhảy lớn nhất 0,040. Phần cứu chạy thật ở 360×640 (xối và sấy), 640×360 (xối), 768×1024 (sấy) |
| Ngón không rời người bé, level 1 dọc và ngang, level 23 ngang | Đạt 3/3 | 8,5-13,8 s mỗi bước |
| Ngón chỉ ấn, không vuốt | Hỏng 3/3 khi ngón yên | Q8b-1 |

## Vì sao `missing` cũ báo hỏng

Dev hiểu đúng. Ở level 1 dọc, bỏ hai chân sau, đường nước giữ cách bàn chân 66 px, nhưng ngón đi thẳng qua bàn chân (gần nhất 2 px, 80% số chỗ trên chân nằm ngay dưới ngón). Theo luật mới thì bước được phép xong. Ca bỏ một chân lúc sấy tôi chạy lại bằng đường tay cũ thì không hỏng, nên không so được đường ngón của ca đó.

Bài mới ghi đường ngón và đường nước, và giữ cả hai xa phần bị bỏ hơn tầm với của dụng cụ (47-88 px tuỳ màn).
- Bỏ riêng từng phần: mọi ca đều tới 0,97, chỉ còn phần bị bỏ, rồi đứng yên.
- **Hình học không cho phép ở một ca: bỏ cả hai chân trước.** Bụng giữa hai chân hẹp hơn tầm với, nên tránh hẳn thì thanh chỉ lên 0,18-0,89 trong 12,5 s. Sau đó tay phải tới gần hơn, chạm mép chân trước. Ở level 1 và 23 màn dọc, bước xong sau lúc đó. Đo trên màn hình thì dụng cụ đã với tới ít nhất một nửa phần còn sót của hai chân, nên tôi coi là đúng luật. Mỗi chân trước bỏ riêng thì đều đạt.

## Phần cứu trông thế nào

**Không kỳ, không gây hiểu sai.** Tôi xem dải ảnh từng khung ở level 1 dọc (xối, sấy) và level 23 ngang (xối). Bọt tan ngay quanh cán vòi khi tay lướt tới, trong khoảng 0,1 giây, nên trông như vòi vừa đi qua đó. Vì chỗ sót đang sáng vàng, bọt mất đúng chỗ người chơi đang nhắm. Nước vẫn rơi lệch lên trên, bên trái như trước.
- Ảnh: `docs/qa/R8b_foam_goes_under_the_finger.jpg`. Vòng tròn là ngón, dấu cộng xanh là chỗ nước rơi.

## Chưa kiểm

- Điện thoại thật và trẻ em.
- 26 level còn lại, và các mục của lượt 8 không bị luật mới đụng tới.
- `patch`, `feel.mjs lift` và `follow`: dev tự chạy trên bản này và báo đạt, tôi không chạy lại.

## Script

Ở nhánh `b12`, thư mục `tests/qa/`, chưa commit:
- `stop97.mjs`: mặc định cả nước lẫn ngón tránh phần bị bỏ; thêm `water` ở cuối để chạy đường tay cũ. `r13c.mjs missing` dùng bản mới này.
- `feel.mjs`: thêm `poke` (chỉ ấn, không vuốt) và `naive ... film`.
- `light.mjs`: thêm `naive` (D-10 với ngón không rời người bé).
- `lib.mjs`: thêm phần ghi đường ngón và chỗ nước rơi, dùng chung.

---

# Lượt 8, ngày 26/12/2026: bản 12

Bản kiểm: `builds/12-held-by-the-handle-30-level.html`, md5 `5c70fd389176b6a013c9612cf8bfad32`. Bản này là bản 11 cộng cách cầm vòi sen và máy sấy ở cán. Chỉ kiểm phần bị đụng tới.

## Kết luận

**Đưa bản 12 lên web: được.** Không có lỗi S1 hay S2. Có một lỗi S3 mới (Q8-1), nên theo dõi khi trẻ em chơi thử.

Cầm ở cán làm bước xối và sấy chậm hơn một chút so với bản 11, đổi lại ngón tay không che chỗ đang tắm nữa. Bốn lỗi S3 của lượt 7 vẫn còn, vì bản này không sửa chúng.

## Lỗi

**Q8-1 (S3). Ngón chỉ lướt trên người bé thì không bao giờ xối hay sấy xong** (đã tái hiện bằng tay mô phỏng)
- Bước: level 1, màn dọc 390×844 hoặc ngang 844×390, bôi xà phòng xong. Cầm vòi sen, vuốt ngang khắp người bé, ngón không ra ngoài hình bé.
- Mong đợi: xong như bản 11 (6,3 s ở màn dọc).
- Thực tế: sau 40 s thanh vẫn đứng ở 0,97. Màn dọc sót hai bàn chân, màn ngang sót chân và tai bên phải. Nước rơi chếch lên trên, bên trái ngón, nên muốn tắm chân thì ngón phải ở dưới thành bồn.
- Vì sao chỉ là S3: chỗ sót phát sáng vàng, và người chơi thấy nước rơi ở đâu. Tay mô phỏng biết nhìn nước mà chỉnh thì luôn xong. Tay vuốt rộng hơn hình bé 90 px cũng xong, trong 10-13 s.
- Đề xuất: khi thanh đứng yên vài giây ở bước xối hoặc sấy, cho bàn tay hướng dẫn hiện lên, ở mọi level. Ai làm theo bàn tay đó đều tắm xong (mục f). Theo mã thì hiện giờ ở level không dạy gì, gợi ý chỉ là vòng sáng trên chỗ sót, không nói ngón phải đặt ở đâu.
- Ảnh: `docs/qa/Q8-1_finger_stays_on_the_pet.jpg`.

## Bảng ca

| Mục | Kết quả | Số đo |
|---|---|---|
| (a) `grip.mjs`, sáu loài, 360×640, 390×844, 844×390, 768×1024 | Đạt 48/48 | Ngón cách mép ít nhất 42 px, không nằm dưới nút nào, cách chỗ nước 69-157 px |
| (b) Chơi trọn level 1, 4, 7, 11, 14, 23, 24, 30, dọc và ngang | Đạt 16/16 | 3 sao, 17-43 s, đúng một `levelStart` và một `win` |
| (b) R-13 `patch` | Đạt 9/9 | Chà một chỗ không bao giờ tự xong |
| (b) R-13 `wide` | Đạt 10/10 | Xối và sấy: 1,2-6,5 s chà thật (bản 11: 1,3-4,6 s; giới hạn 14 s) |
| (b) R-13 `missing`, đầu, tai, chân sau | Đạt 22/22 | Level 1, 4, 14, 23, dọc và ngang. Sót phần nào thì bước không tự xong |
| (b) R-13 `missing`, chân trước | Đạt 24/24 | Như trên |
| (c) Kẹo nhầy, level 11 và 23 | Đạt | Cả ba miếng kẹo mềm ra ngay lần xối đầu, dọc và ngang |
| (d) Cảm giác tay | Đạt, xem dưới | Không có chỗ nhảy |
| (e) D-10, level 4, 7, 11, 24, dọc và ngang; level 7 tránh vết; E-07 | Đạt | Xối xong đúng 0,50; rõ hẳn trước khi Quack nói; bước nhảy lớn nhất 0,039 (giới hạn 0,15) |
| (f) Bàn tay hướng dẫn, level 1, dọc và ngang | Đạt | Bàn tay nắm đúng cán. Người chỉ chép lại đường đi của nó thắng 3 sao; mỗi bước xối hoặc sấy cần 2-3 lần chép, bằng bước xà phòng |
| (g) Nhấc tay, đổi dụng cụ, `touchcancel`, app tạm dừng, xoay màn khi đang giữ vòi, thẻ tạm dừng | Đạt, cả vòi sen và máy sấy | Tiếng tắt trong 40 ms sau khi nhấc tay; ảnh chụp ở 350 ms không còn nước hay gió. Tiến độ không mất. Xoay xong dùng tiếp được ngay |
| (g) Nhắm ra ngoài bé | Đạt | Nước vẫn phun, không bị trừ Comfort |
| Chạy thêm: vuốt nhanh 1800 px/s, level 1 dọc và 23 ngang | Đạt | Xối 2,3-2,9 s, sấy 2,3-2,8 s |
| Chạy thêm: `held.mjs` level 14, thanh đứng ở 0,97 rồi đợi, xoay, tạm dừng, cầm nhầm | Đạt | Không mất gì, thêm hai nhát là xong |
| Chạy thêm: ngón thứ hai chạm tường, khay, nút tạm dừng | Đạt | Ngón đầu vẫn tắm bình thường |

## Cảm giác tay (mục d)

**Không khó chịu.** Tôi vuốt chậm 120 px/s từ bụng ra mép phải, xuống góc dưới phải và xuống thẳng dưới, rồi xem dải ảnh trích (8-14 khung mỗi nhát) và tính chỗ nước rơi cho mọi vị trí ngón: cán xoay êm, nước không nhảy, không đảo chiều.

| Vùng ngón | Nước nhanh hơn ngón |
|---|---|
| Nửa trái bé, màn dọc | 1 lần |
| Nửa phải bé, màn dọc | 1,9 lần |
| Đi xuống gần mép dưới | 1,4-1,6 lần |
| Nhanh nhất ở chỗ cần tới để tắm | 2,2 lần dọc, 1,65 lần ngang |
| Trên hoặc cạnh khay dụng cụ | tới 3,2-3,5 lần |

- Mức 3 lần mà dev báo chỉ có ở vùng khay, không cần đưa ngón tới đó để tắm. Cán xoay gấp nhất (4,5° mỗi px) cũng chỉ ở đó; chỗ cần để tắm nhiều nhất 0,75° mỗi px.
- Chỗ đáng để ý hơn: ở màn dọc, tốc độ đổi từ 1 lên 1,9 lần ngay giữa người bé. Nhắm vào một chỗ nhỏ ở nửa phải thì dễ quá tay. Đo bằng tay mô phỏng biết nhìn nước mà chỉnh, chậm 0,25 s:

| Tay mô phỏng | Bản 11, mỗi bước | Bản 12, mỗi bước |
|---|---|---|
| Chỉnh từ tốn (60% chỗ còn lệch) | chưa đo | 6-10 s |
| Chỉnh mạnh (cả chỗ còn lệch) | 5-7 s | 6-15 s, lắc qua lại tới 11 lần |

- Đây là mô phỏng. Người thật quen tay nhanh hơn, nhưng cần trẻ em chơi thử để biết chắc.
- Ảnh chuỗi: `docs/qa/R8_slow_stroke_to_the_right_edge.jpg`, `docs/qa/R8_slow_stroke_to_the_corner.jpg`. Vòng tròn là ngón, dấu cộng xanh là chỗ nước rơi.

## Chưa kiểm

- Điện thoại thật và trẻ em, nhất là với cách cầm này.
- 22 level còn lại (theo yêu cầu không chạy lại).

## Script

Nằm ở nhánh `b12`, thư mục `tests/qa/`, chưa commit:
- Mới: `feel.mjs map|film|naive|servo|follow|lift`.
- Sửa cho cách cầm mới: `light.mjs`. Sửa vì bước đút bánh đang tắt: `loops.mjs`.
- Sửa ở cả hai cây: `lib.mjs`, hàm `up`. Trước đây khi có hai ngón, script nhấc nhầm ngón đầu; đó là lỗi của script, không phải của game.
- Chép từ cây chính, không đổi: `ending.mjs`, `losing.mjs`, `say.mjs`, `shake.mjs`, `twistlast.mjs`.

---

# Lượt 7, ngày 26/12/2026: bản 11

Bản kiểm: `builds/11-wounds-come-to-light-30-level.html`, md5 `dc9dd36a1a1a89e5e5a925e5beb0a7e8`.

## Kết luận

**Đưa bản 11 lên web: được.** Không có lỗi S1 hay S2. Có bốn lỗi S3 mới, không lỗi nào cản việc chơi. Bản 11 tốt hơn bản 09 đang trên web: ba lỗi cũ Q5-1, Q6-2 và Q6-3 đã hết.

**Nộp Falcon: chưa.** Còn thiếu một lần chơi trên điện thoại thật. `dist/index.html` lúc này vẫn là bản 09 (md5 `9529a6f7…`).

Kết luận này chỉ dành cho bản 11. Bản 12 xem ở lượt 8.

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
