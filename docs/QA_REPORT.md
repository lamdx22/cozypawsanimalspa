# QA REPORT: Cozy Paws: Animal Spa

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
