# M10 đợt 1: ca kiểm thử mới

Cùng dạng với `docs/TEST_PLAN.md`: mã, mức, bước, mong đợi. Viết trước để QA dùng ngay khi từng bước của M10 vào game. Khi M10 lên cây chính thì chuyển các ca này vào TEST_PLAN, giữ nguyên mã.

- **P1**: chạy sau mỗi lần bàn giao. **P2**: chạy trước khi nộp game.
- Mã mới, không trùng TEST_PLAN: `J` là việc nhỏ, `K` là câu đố, `L` là cắt len. Nhóm `F` nối tiếp số đang có.
- Level và số thứ tự vết lấy từ `docs/M10_LEVELS.md`. "Từ bước 2" nghĩa là chỉ chạy khi `STEP` từ 2 trở lên; chưa tới bước thì ghi "chưa chạy".
- Ảnh: `art/renders/m10_five_new_jobs.jpg` (xô, cát trong tai, băng, đồ trên gai, rụng lông), `art/renders/m10_two_puzzles.jpg` (gỡ dây, tìm bệnh), `art/renders/m10_lamb_shear.jpg` (cắt len).

**Con số lấy ở đâu, lúc viết file này**

| Phần | Đã có code chưa | Con số trong ca |
|---|---|---|
| `DRAIN_IDLE_SEC` | có, nhánh level | theo M10_LEVELS mục 3 |
| `stuck`, `sand_ear`, `quill`, `shed`, `ice`, `rinse` | có, nhánh `jobs` | theo code |
| `cough` | đang làm, nhánh `jobs` | theo code, có thể còn đổi |
| `dull_shell` | **chưa có** | theo M10_DESIGN và M10_LEVELS mục 6; đọc lại `balance.ts` trước khi chạy J-15, J-16 |
| `vines`, `germ` | có, nhánh `puzzles` | theo code |
| `fleece` | đang làm, nhánh `puzzles` | theo code, có thể còn đổi |

Số trong `balance.ts` khác số ở đây thì tin `balance.ts`, ghi lại chỗ lệch, không báo lỗi.

## Cách chạy

Theo mục "Cách chạy" của TEST_PLAN, thêm:

- **Mọi ca ở đây chạy bằng trình duyệt** (skill `falcon-browser`), trừ F-04 và F-12: phải đọc `state()` trước từng thao tác.
- `ailments[]` của việc nhỏ có thêm `job`: `missing` là phần còn thiếu, `do` là kiểu động tác, `path` là đường **ngón** phải đi, theo phần của màn hình. Hàm `chore(id)` trong `tests/qa/lib.mjs` của nhánh `jobs` làm sẵn theo `path`.
- `state().puzzle`: `kind`, `hard`, `started`, `solved`, `wrongs`, `options` (mỗi mục có `id`, `ok`, `screen`), `next`. Không có câu đố đang mở thì là `null`.
- Bản thử có sẵn: `tests/trial_jobs` (nhánh `jobs`) và `tests/trial` (nhánh `puzzles`). Level trong đó là level thử, số khác với bảng dưới đây.

### Thao tác chuẩn

`k` = 1.5 ở 540×960. Mọi px dưới đây đã nhân `k`.

| `job.do` | Việc | Tay làm |
|---|---|---|
| `wiggle` | `stuck` còn chặt | nắm giữa xô, đi qua lại giữa hai điểm của `path`, 230 ms mỗi lượt, không nhấc tay, tới khi `stage` đổi |
| `tug` | `stuck` đã lỏng; `quill` | nắm ở điểm đầu, đợi 90 ms, kéo hết `path` trong 420 ms |
| `tip` | `sand_ear` | nắm ở điểm đầu, kéo theo `path`, rồi **giữ yên** tới khi `done` |
| `line` | `shed` | một nhát dài theo `path`, khoảng 500 ms, rồi nhấc tay |
| `hold` | `ice` | giữ yên ở `path[0]`; điểm đó đổi chỗ thì sang chỗ mới |
| `sweep` | `rinse` | đi qua từng điểm của `path`, 230 ms mỗi đoạn |
| `breathe` | `cough` | giữ ở miệng 1800 ms, nhấc 800 ms, ba lần |

| Việc khác | Tay làm |
|---|---|
| `dull_shell` | xoay tròn trên từng ô mai, hai vòng một ô |
| `vines` | `drag` từ `options[].screen` của sợi đang `ok` ra xa bé, 90 px, 400 ms |
| `germ` | `magnifier` giữ yên 1000 ms ở `screen` của vết, rồi `tap` vào `options[].screen` của lọ |
| `fleece` | `clipper` đi qua năm điểm `limb`, 900 ms một luống, rồi đọc lại `limb` cho luống kế |

## Ca cũ phải đổi

**F-04 và F-06** đổi vì có `DRAIN_IDLE_SEC`: dùng bản ở nhóm F ngay dưới đây thay cho bản trong TEST_PLAN.

**Ca nhắc tới level từ 8 trở lên:** việc trong các level đó đã đổi, nên trước khi chạy phải chọn lại level và số thứ tự vết. Level 1 tới 7 giữ nguyên việc, chỉ level 7 đổi loài thành `golden`.

| Nhóm | Ca phải dò lại |
|---|---|
| R | R-01, R-02, R-03, R-04, R-05, R-06, R-07, R-10, R-11, R-13, R-15, R-16, R-17 |
| A, B | A-03, B-12, B-13, B-14, B-15, B-16, B-17, B-18 |
| C | C-06, C-07, C-08, C-09, C-10, C-11, C-12, C-13, C-14, C-15, C-16 |
| D, E | D-04, D-05, D-06, D-08, D-09, D-10, D-11, D-13, E-01, E-06, E-11, E-12 |
| F, G, H | F-03, G-02, G-04, G-05, G-06, G-08, G-09, H-02, H-05, H-06 |

## F. Comfort khi không chạm

`DRAIN_IDLE_SEC` 8: ngón cuối cùng rời màn hình đủ 8 giây thì Comfort ngừng tụt.

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| F-04 | P1 | **Thay bản trong TEST_PLAN.** Level 4, đọc Comfort ngay khi vào `care`. (a) Không chạm 20 s, đọc lại. (b) Vào lại, giữ yên ngón ở chỗ trống cạnh bé 20 s, không cầm dụng cụ, đọc lại. Level 1, 2, 3: làm cả (a) và (b) | Level 4: (a) giảm 0.039, bằng 8 s; (b) giảm 0.098, đủ 20 s. Level 1-3: cả hai cách đều không giảm |
| F-06 | P1 | **Thay bản trong TEST_PLAN.** Level 7: qua tới lượt 2, không chạm 60 s. Rồi giữ 1000 ms bằng bandage lên `cut` id 3 còn `grimy`, nhấc tay, lặp lại tới khi thua. Bấm `retry` | Đợi 60 s: chưa thua. Thua sau khoảng 14 lần sai, có `lose` đúng một lần. Chơi lại từ lượt 1 ở phòng spa, Comfort 0.50 |
| F-12 | P1 | Level 9, không chạm 30 s, đọc Comfort ở 8, 15, 30 s. Rồi `tap` 100 ms vào **chỗ trống**, đợi 15 s, đọc lại | 8 s đầu giảm 0.077 (0.074 ở bước 1-2), sau đó đứng yên. Chạm lại thì tụt tiếp ngay, thêm đúng 8 s nữa rồi dừng. Phần đã tụt không trả lại. Mặt bé không đổi, không chữ hay hình báo |
| F-13 | P1 | Đồng hồ về 0 đúng lúc, sau mỗi mốc không chạm 20 s: (a) level 8, vừa vào lượt 2 sau `move`; (b) level 4, đợi 5 s, mở `Paused` 10 s, `resume`; (c) level 9 từ bước 3, vừa gỡ xong sợi cuối; (d) level 4, chạm một cái vào nút khay | Mỗi mốc: tụt thêm đúng 8 s `drain` của level đó rồi dừng (level 4: 0.039; level 8: 0.056; level 9: 0.077). Trong `Paused` và `move` không tụt |
| F-14 | P1 | Level 9, 14, 18, 24. (a) Bỏ máy 120 s. (b) Vào lại, giữ yên ngón ở chỗ trống cho tới khi có gì đó xảy ra | (a) Không thua, Comfort còn trên 0.40, chạm vào vẫn chơi tiếp được. Gợi ý vẫn hiện ở 3, 8, 14 s như cũ. (b) Vẫn thua được: level 9 sau khoảng 52 s (54 s ở bước 1-2) |

## J. Việc nhỏ

Từ bước 2. Con số "cộng" là phần Comfort được thêm, chưa trừ phần tụt theo thời gian: 0.60 chia cho tổng số bước của level, đếm theo `stepsOf` trong `care.ts`. `stuck` là hai bước (lắc, nhấc); `germ` là một bước.

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| J-01 | P1 | **`stuck`.** Level 14, `leaf` id 0, 1 rồi `stuck` id 2: lắc 6 lần đổi bên, rồi nhấc lên | Lúc đầu xô che kín mặt, hai tai ló ra, thỉnh thoảng xô tự kêu cộc, giọng bé nghe ồm trong xô. Mỗi lần đổi bên `progress` thêm 1/6. Đủ 6: `jammed` thành `wobbly`, cộng 0.10. Nhấc quá 120 px: xô văng qua vai, `done`, cộng 0.10. Mặt hiện ra **không bị gì che**, bé chớp mắt, lắc đầu, cười. Xô không quay lại |
| J-02 | P1 | Level 14: (a) xô còn chặt, nắm rồi kéo thẳng lên 150 px, ba lần. (b) Lắc 3 lần, nhấc tay, đợi 3 s, lắc tiếp. (c) Đã lỏng: nhấc lên 60 px rồi thả; nhấc lại cho xong | (a) Xô tuột tay rơi lại, có tiếng, Comfort không trừ. (b) Số lần lắc giữ nguyên, chỉ cần 3 lần nữa. (c) Xô rơi lại nhưng vẫn `wobbly`, không phải lắc lại từ đầu |
| J-03 | P1 | Level 14, `rinse` id 3 chờ sau `stuck`: quay từng khung hình từ lúc xô bắt đầu nhấc tới 2 s sau khi `done` | Cát **đã nằm sẵn** trên đầu ngay khi xô rời ra, không nảy, không hiện muộn. Chưa có trong `ailments` và `quests` trước khi xô ra; sau đó khoảng 0.3 s mới có, Quack nói `twist` |
| J-04 | P1 | **`sand_ear`.** Level 13, `ear_L` id 0 rồi `ear_R` id 1: nghiêng tai theo `path`, giữ yên | Tai đầy cát rủ nặng, cát rỉ ở mép. Từ 45° cát chảy chậm, từ 70° chảy hết cỡ, tổng cộng khoảng 1.8 s mỗi tai. Cát chất thành đống trên bàn. Hết cát: tai bật lên, bé lắc đầu, `done`, cộng 0.12. Hai tai tính riêng |
| J-05 | P1 | Level 13: giữ tới `progress` 0.5 thì thả, đợi 3 s, nghiêng lại. Lần khác: chỉ nghiêng 30° và giữ 5 s; kéo tai ngược về phía đầu | Thả sớm: tai rủ lại, phần đã chảy **giữ nguyên**, lần sau chỉ cần khoảng 0.9 s. Nghiêng ít hoặc sai chiều: cát không chảy, không trừ |
| J-06 | P1 | **`quill`.** Level 20, id 0 tới 4, kéo từng món dọc theo `path` | Món nào cũng ra sau một lần kéo khoảng 66 px, mỗi món cộng 0.075. Quả rơi nảy trên bàn, lá và giấy bay xuống. Hết năm món: bé rũ gai. `splinter` id 5 hiện ra ngay sau khi id 4 ra |
| J-07 | P1 | Level 20: kéo một món **vuông góc** với `path` 66 px, thả; lặp lại. Rồi kéo đúng chiều. Thử thêm hai lần lệch khoảng 25° và 45° | Vuông góc và 45°: gai xù lên, món đồ không ra, Comfort không trừ. Sau hai lần kéo lệch, món đồ tự rướn dọc theo gai và chấm sáng chạy nhanh hơn. Lệch 25°: vẫn ra |
| J-08 | P2 | Level 20 ở 360×640 và 844×390: gỡ cả năm món, để ý id 3, 4 ở hai bên sườn | Món nào cũng gỡ được mà ngón không phải ra khỏi màn hình. Món sát mép chỉ cần kéo ngắn hơn |
| J-09 | P1 | **`shed`.** Level 17, id 0: năm nhát dài từ trên xuống theo `path`, nhấc tay giữa các nhát | Mỗi nhát lấy hết một hàng lông, `progress` thêm 0.2. Lông vo thành cục tròn ở góc bàn, to dần. Nhát thứ ba bé hắt xì. Nhát cuối: `done`, cục lông quay lại **có hai mắt**, nhảy vài cái rồi lăn đi. Dưới lớp lông rụng không còn túm nào |
| J-10 | P1 | Level 17: (a) ba nhát ngắn bằng một phần ba thân, cùng một hàng; (b) chải xuống, không nhấc tay, đưa ngược lên 90 px rồi chải xuống tiếp; (c) chỉ chải ngược từ dưới lên; (d) chải ngang qua `cut` ở chân trước | (a) Cộng dồn, hàng đó xong; lông đã gom treo lại đúng chỗ dừng tay. (b) Tính là nhát mới. (c) Không được gì, không trừ. (d) Không trừ, `cut` không đổi |
| J-11 | P1 | **`ice`.** Level 27, id 0: dryer giữ ở từng khối trong ba khối băng | Trước đó bé run, răng lập cập, hai bàn chân không nhúc nhích. Mỗi khối tan sau khoảng 1.0 s gió, có hơi nước, giọt nước, vũng nước lan ra. Hết ba khối: `done`, cộng 0.15, bé dậm chân rồi cười. Vũng nước tự khô |
| J-12 | P2 | Level 27: thổi một khối 0.5 s, sang khối khác, rồi quay lại. Rê dryer liên tục qua cả ba khối | Phần đã tan giữ nguyên. Rê qua lại cũng xong, tổng khoảng 3 s gió trúng |
| J-13 | P1 | **`rinse`.** Level 12 chân trước, 14 đầu, 21 chân sau, 28 đầu; dọc và ngang: shower theo `path`, rồi dryer. Rồi một tay **chỉ nhìn ảnh**, không đọc `todo` hay `path` | `stained`, `wet`, `done`. Chỉ chỗ đó ướt và khô, phần lông khác không đổi. Xong là **sạch màu hẳn**, không còn vệt. Cả hai bước dưới 9 s. Tay nhìn ảnh cũng xong, không quãng nào quá 2 s mà không thấy còn chỗ nào |
| J-14 | P2 | Level 12, `rinse` còn `stained`: dryer giữ 1000 ms lên đúng chỗ đó. Shower giữ 1500 ms ở chỗ lông sạch, cách xa vết | Dryer: trừ 0.05, bé nghĩ tới shower. Shower chỗ sạch: không trừ, vết không đổi |
| J-15 | P1 | **`dull_shell` và `rinse` trên mai.** Level 26, làm ngược: shower lên mai khi còn bùn, 3 s; polish lên mai còn bẩn, 3 s. Rồi làm đúng: scrubber hai chỗ bùn, shower, polish | Làm ngược: chỗ dưới bùn không sạch, `rinse` không xong được, mai không bóng, **không trừ lần nào**, bé nghĩ tới dụng cụ cần trước. Làm đúng: `rinse` xong ngay sau shower, **không đòi sấy** (da rùa). Mỗi việc cộng 0.15 |
| J-16 | P1 | Level 26, polish trên từng ô trong năm ô: hai ô xoay tròn, ba ô chà qua lại | Ô xong bóng loáng rõ so với ô chưa xong. Chà qua lại vẫn xong nhưng lâu hơn. Đủ năm ô thì `done`. Rời ô giữa chừng rồi quay lại: phần đã làm giữ nguyên |
| J-17 | P1 | **`cough`.** Level 29, id 1 (gỡ xô `stuck` id 0 trước, `cough` mới hiện ra): áp mist lúc bụng phồng, nhấc lúc bụng xẹp, ba nhịp. Rồi làm lại, **chỉ nhìn ảnh** để biết lúc nào áp | Bé ho húng hắng, ba đám mây nhỏ cau có quanh đầu. Nhìn bụng là biết lúc nào hít. Mỗi nhịp đúng (áp ít nhất 1 s lúc hít) bay một đám mây, `progress` thêm 1/3. Đủ ba: `done`, cộng 0.15, bé thở phào, hết ho. Lời `twist` "Cough, cough! And look, a bump!" đến ngay sau khi xô rời ra, không phải sau khi hết ho |
| J-18 | P1 | Level 29, gỡ xô ra trước: (a) giữ suốt 10 s không nhấc; (b) áp 0.5 s rồi nhấc, sáu lần; (c) đúng một nhịp, một lần áp 0.5 s, đúng hai nhịp | (a) Tính nhiều nhất một nhịp, rồi mặt nạ mờ hơi nước và bé đẩy ra, phải nhấc tay mới áp lại được. (b) Không nhịp nào được tính. (c) Xong: nhịp hỏng không xoá nhịp đúng trước đó. Cả ba: **không trừ** |
| J-19 | P1 | Save trống, vào thẳng level 12, 13, 14, 17, 20, 26, 27, 29; gỡ xong những việc đứng trước; không chạm 4 s, chụp | `hand` hiện trong khoảng 3 s, cầm đúng dụng cụ, diễn **đúng động tác riêng** của việc đó (lắc, nhấc, nghiêng tai, kéo dọc gai, vuốt dài, giữ yên, xoay, áp và nhấc theo nhịp thở), không phải chạm một cái. Việc đã làm xong một lần thì lần sau `hand` không tự hiện |
| J-20 | P1 | Cả tám việc, mỗi việc làm dở rồi: đổi sang dụng cụ khác và đổi lại; xoay màn; `Paused` 5 s; đặt thêm ngón thứ hai; ẩn tab 5 s. `jobs_robust.mjs` làm sẵn hai mục đầu | Phần đã làm giữ nguyên, làm tiếp là xong. Không trừ. Dụng cụ và đồ vật không dính ở chỗ lạ, tiếng lặp không kẹt, 0 lỗi console |
| J-21 | P2 | Mỗi việc một lần: giữ 1000 ms bằng một dụng cụ sai có trong khay của level đó; rồi `tap` nhanh và quẹt ẩu ngang qua bằng dụng cụ đúng | Dụng cụ sai: trừ đúng 0.05, bé nghĩ tới dụng cụ đúng. Dụng cụ khám (`magnifier`, `thermometer`, `stethoscope`) không bao giờ bị trừ. Chạm nhanh, quẹt ẩu: không trừ |
| J-22 | P2 | 360×640 và 844×390, chụp mỗi việc lúc đầu, giữa chừng, lúc xong. Ghi `drawCalls`, `fps` | Xô, đống cát, cục lông, vũng nước, đồ trên gai nằm trọn trong màn, không bị khay hay HUD che, không che mặt bé (trừ xô). Dưới 120 draw call |

## K. Câu đố

Từ bước 3. `vines`: level 9 (3 sợi), 18 (5 sợi), 24 (6 sợi). `germ`: level 12 (3 lọ), 27 (4 lọ). Tên sợi dưới đây là `id` trong `options`.

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| K-01 | P1 | **`vines`, mức 1.** Level 9: kéo sợi `2`, `1`, `0` | Lần nào cũng chỉ sợi trên cùng có `ok`. Mỗi sợi tuột hẳn ra sau một lần kéo 90 px, `progress` 1/3, 2/3, rồi `done`, cộng 0.12. `solved` thành true. Người bé hết dây, không sót mẩu nào. Bọ id 4 hiện ra, Quack nói `twist` |
| K-02 | P1 | **Kéo sai.** Level 24: kéo 60 px sợi `0`, lại `0`, rồi ba sợi bị đè khác | Sợi bị đè chỉ siết lại, chỗ bị đè loé sáng, sợi đè lên nó sáng theo. Mỗi lần trừ 0.02, từ lần thứ tư **không trừ nữa** (tổng 0.06). Từ lần sai thứ hai, đầu sợi vừa kéo thu vào và rời `options`; sợi đó hết bị đè thì hiện lại và kéo được |
| K-03 | P1 | **Được nghĩ thoải mái.** Level 9: đọc Comfort; chạm vào thân một sợi; giữ yên ngón ở chỗ trống 20 s; đọc lại. Giải xong, giữ yên ngón ở chỗ trống 10 s | Chưa chạm sợi nào thì Comfort tụt như thường. Từ cú chạm đầu (`started`) tới lúc `solved`: không tụt chút nào. Giải xong thì tụt lại, 0.096 trong 10 s |
| K-04 | P1 | **Gợi ý.** Level 9 với save đã học `vines`: không chạm 13 s, chụp mỗi giây. Rồi save trống: vào level, đợi 2 s | Đã học: khoảng 6 s sợi đúng nhúc nhích, bé liếc về đó, cứ 3 s một lần; 12 s `hand` làm mẫu đúng **một** sợi. Save trống: `hand` làm mẫu ngay. Chạm vào thì `hand` mất |
| K-05 | P1 | **Mức 2.** Level 18, hai lượt: `4, 3, 2, 1, 0` và `4, 2, 3, 1, 0`. Trước đó thử kéo sợi `1` | Sau khi gỡ `4`: sợi `3` và `2` **cùng** `ok`, gỡ cái nào trước cũng được, không trừ. Kéo `1` từ đầu: loé sáng ở cả hai chỗ `3` và `2` đè lên. Xong cộng 0.10 |
| K-06 | P1 | **Mức 3.** Level 24 ở 360×640, 540×960, 844×390: `5, 4, 3, 0, 2, 1`. Trước mỗi lần kéo, chụp ảnh và đọc `options` | Sáu sợi. Mọi đầu dây trong `options` nằm trong màn hình, không dưới khay hay HUD, chạm vào là nắm được. Màn dọc: điểm nắm cách mép trái, phải ít nhất 40 px (`edges.mjs`). Đầu dây sát mép thì kéo tới mép là đủ. Xong cộng 0.12 |
| K-07 | P1 | **Việc khác khi còn dây.** Level 9: bandage lên `scratch` id 2; tweezers lên bọ id 1. Level 24: icepack lên `bump` id 3. Level 18: tweezers lên `burr` id 1, brush lên `tangle` id 5 | bandage, icepack, brush làm được như thường. tweezers chỉ nắm đầu dây, không gắp được bọ hay quả ké, và **không bị trừ**. Quả ké cạnh đầu dây: ngón đặt xuống gần quả ké hơn thì tính là quả ké (`burrs.mjs`). Lúc đang làm việc khác thì gợi ý của câu đố không chen vào |
| K-08 | P2 | Level 9, đang kéo dở sợi đúng 45 px: nhấc tay; rồi lần lượt `Paused`, xoay màn, ngón thứ hai. Kéo sợi bị đè 25 px rồi thả | Sợi về chỗ cũ, không mất, không tính sai. Làm lại là được. Sợi bị đè thả sớm: không trừ |
| K-09 | P1 | **`germ`, mức 1.** Level 12: stethoscope, rồi magnifier 1000 ms ở bụng, `tap` lọ `star`, syrup ở `petMouth` | Khay có đủ ba món theo thứ tự đó. `stage` đi `achy`, `germy`, `heard`, `done`. Dưới kính có con vi trùng ngôi sao; tìm thấy rồi thì nó to lên và **ở lại**, ba lọ mọc lên trước bàn. Chạm lọ đúng: lọ rót đầy thìa, các lọ khác rút đi. Mỗi bước cộng 0.086. Uống xong vi trùng biến mất |
| K-10 | P1 | **Chọn sai.** Level 12: `tap` lọ `round`, `round`, rồi `star`. Level 27: `moon`, `star_dots5`, `round_dots3`, `star_dots3` | Lọ sai lắc đầu, vi trùng nhún cho nhìn lại, trừ 0.02 mỗi lần, cả câu đố không quá 0.06. Từ lần sai thứ hai, lọ vừa chạm biến mất. Lọ đúng luôn còn đó |
| K-11 | P1 | Level 12, sau khi nghe bụng: đưa syrup vào `petMouth` khi (a) chưa soi, (b) soi rồi mà chưa chọn lọ | Thìa rỗng, không uống được, **không trừ**. (a) Bé nghĩ tới kính lúp. (b) Các lọ rung lên |
| K-12 | P1 | **Mức 2.** Level 27 ở 360×640, 390×844, 844×390: chụp vi trùng và bốn nhãn lọ, **chỉ nhìn ảnh** ở cỡ thật rồi chọn | Đếm được 3 hay 5 chấm trên cả vi trùng lẫn nhãn. Chọn đúng `star_dots3` ở cả ba khổ. Bốn nắp lọ cùng màu, không lọ nào khác biệt ngoài hình trên nhãn |
| K-13 | P1 | **Không chỉ phân biệt bằng màu.** Ảnh đầu câu đố của level 9, 12, 18, 24, 27, đổi sang xám rồi giải bằng mắt | Vẫn lần được từng sợi từ đầu này sang đầu kia nhờ vân (trơn, xoắn, khoang) và đầu dây (lá, sao). Vẫn chọn đúng lọ. Hai sợi cùng màu ở level 24 không bị lẫn |
| K-14 | P1 | Level 12 và 27, dọc và ngang: chụp lúc các lọ đang ở đó; rồi sau khi giải xong. Level 27 chơi hai lượt: `ice` làm trước câu đố, rồi `ice` làm sau | Lọ và vi trùng nằm trọn trong màn, trên khay, không che mặt bé. Vết khác vẫn thấy và vẫn chữa được trong lúc lọ còn đó. Giải xong: lọ đi hết, khung hình trở lại như trước, mềm chứ không giật |
| K-15 | P2 | Năm level câu đố, mỗi level tải lại ba lần | Cùng câu hỏi, cùng thứ tự lọ, cùng cách đan dây, cùng đáp án |
| K-16 | P2 | Level 24, chưa chạm dây: làm sai có chủ ý bằng icepack lên `sting` id 1 lúc ngòi còn cắm cho Comfort xuống dưới 0.05, rồi kéo sai dây ba lần | Kéo sai **không bao giờ làm thua**: Comfort còn hơn 0, không có `lose` |
| K-17 | P2 | Level 12: không chạm từ lúc lọ hiện ra. Save đã học, rồi save trống | Các lọ thay nhau nhún. Đã học: 6 s lọ đúng nhúc nhích, 12 s `hand` chạm vào lọ đúng. Save trống: `hand` chỉ ngay |

## L. Cắt len

Từ bước 4. Level 10: `fleece` id 0, dằm lộ sẵn id 1 tới 3, xước id 4. Level 25 (bước 4-5): lá id 0, 1, `fleece` id 2 ở spa; trầy id 3, xước id 4, 5 ở phòng khám.

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| L-01 | P1 | Level 10: cắt đủ năm luống theo `limb`, bốn luống trên thân, một luống trên đầu | Đầu mỗi luống có một nhúm len dựng lên. Len **ngắn lại ngay sau lưỡi**, cuộn thành dải phía trước rồi rơi xuống. Mỗi luống `progress` thêm 0.2. Đủ năm: `done`, cộng 0.12, bé rũ mình rồi nhảy lên. Không còn mảng len dài nào sót |
| L-02 | P1 | **Vết dưới len không được nảy ra.** Level 10 và 25, dọc và ngang: ghi `peek` từng khung hình trong lúc cắt | Từng vết rõ dần khi lưỡi đi qua **đúng chỗ đó**, chỉ tăng, không khung nào nhảy quá 0.15, và đạt 1 trước câu của Quack. Trước khi `fleece` `done`: vết chưa có trong `ailments`, `quests`; tweezers, bandage chạm vào không được gì và không bị trừ. Vết đau lộ từ 0.6 thì mặt nền thôi cười, như D-13 |
| L-03 | P1 | Level 10: (a) đi clipper ngoài luống, trên mặt, trên tai, 3 s mỗi chỗ; (b) cắt một luống từ trên xuống; (c) bắt đầu từ giữa luống; (d) vuốt ngang qua nhiều luống | (a) Máy chỉ kêu, không cắt, **không trừ**. (b), (c) Đều tính. (d) Không kẹt: chỗ nào lưỡi đi qua trong luống thì ngắn lại |
| L-04 | P1 | Level 10: cắt nửa giữa của một luống rồi sang luống khác. Dừng tay 4 s. Quay lại chỗ sót | Rời luống khoảng 0.35 s thì chỗ sót sáng lên. Dừng khoảng 3 s thì mọi luống còn lại sáng. Chỉ phải cắt chỗ sót, không phải cắt lại. Được khoảng 86% một luống thì phần còn lại tự đi nốt |
| L-05 | P1 | **Vết nằm đúng trên da sau khi cắt.** Level 10: gỡ ba dằm, dán vết xước. Level 25: chụp ngay sau `move`, chữa cả ba vết. Xem cận từng vết | Vết nằm trên lớp len ngắn, không lơ lửng ở chỗ len cũ, không chìm. Dụng cụ chạm đúng chỗ thấy vết. Dằm chỉ cần tweezers, không phải soi. Sang phòng khám bé vẫn là bé đã cắt len |
| L-06 | P1 | **Mũ sau khi cắt.** Thắng level 10 (nơ) và 25 (mũ tiệc), dọc và ngang, chụp từ lúc phụ kiện rơi tới khi có thẻ; so với level 16 (cừu, không cắt) | Phụ kiện chạm đầu như ở level 16, không lơ lửng trên khoảng trống của lớp len cũ (đầu thấp đi khoảng 0.09 đơn vị), không lún. Ảnh `After` là bé đã cắt len |
| L-07 | P1 | Save trống, level 10: đợi 4 s, chụp. Rồi cắt, chụp lúc ngón đang ở giữa một luống | `hand` cầm clipper đi dọc cả luống từ nhúm len. Ngón ở **cán**, không che lưỡi: lưỡi cách tâm ngón từ 34·k px, như G-08 |
| L-08 | P2 | Level 10, đang giữa luống: nhấc tay, đổi dụng cụ, `Paused`, xoay màn, ngón thứ hai, ẩn tab | Len đã cắt giữ nguyên, dải đang cuộn rơi xuống, tiếng máy tắt hẳn. Làm tiếp được từ chỗ dừng |
| L-09 | P1 | Level 10, 25: ghi `drawCalls`, `fps` lúc đứng yên và lúc đang cắt; làm lại với `?q=low` | Dưới 120 draw call. Đang cắt không tụt quá 20% so với lúc yên. `low` vẫn thấy rõ chỗ đã cắt và chỗ chưa |

## Chưa có ca

`shell`, `bones`, `locket`, `mix` (bước 5), `film`, `gash` (bước 6): viết khi có code.
