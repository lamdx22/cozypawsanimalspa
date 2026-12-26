# M10: vết mới, dụng cụ mới, câu đố nhẹ, xếp lại 30 level

Bản đề xuất, chưa duyệt. Chưa đụng tới GDD, LEVELS, TEST_PLAN; mục 7 ghi những gì phải chép sang đó sau khi duyệt. Loài và kiểu lông: `docs/TECH_DESIGN.md` mục 21.

## 0. Tóm tắt cho người dùng

**Vì sao chán.** Đến level 18 là hết thứ mới. Từ 19 tới 30 chỉ trộn lại việc cũ, và gần một nửa số level bắt tắm từ đầu tới cuối.

**Sẽ khác thế nào**
- **13 loài thay vì 6, 8 kiểu lông thay vì 1.** Mỗi loài có một việc chỉ loài đó có. Cừu thì cắt len, nhím thì gỡ đồ cắm trên gai, rùa thì đánh bóng mai, thỏ thì đổ cát trong tai.
- **8 việc chăm sóc mới, 7 dụng cụ mới**: tông đơ, găng tay, miếng đánh bóng, mặt nạ hơi ấm, ruy băng, bàn chải răng, kéo.
- **4 kiểu câu đố nhẹ**, làm ngay trên người bé, khoảng 10 tới 25 giây: gỡ dây quấn, ghép mảnh, tìm bệnh, pha thuốc. Không cần đọc chữ. Bí thì bé tự gợi ý, sai chỉ mất chút xíu, không bao giờ kẹt.
- **Tắm cả người chỉ còn 6 level** thay vì 14. Chỗ nào cần nước thì rửa đúng chỗ đó.
- **Cứ hai level lại có ít nhất một thứ mới**, tới tận gần cuối game. Có vài level khác hẳn: chú mèo kẹt đầu trong xô, một buổi làm nha sĩ, và level cuối phải cắt mái tóc mới biết bé là ai.
- **Bỏ bước đưa xương.** Chữa xong là bé mừng luôn, mỗi loài một kiểu, mỗi level thêm một trò nhỏ khác nhau.

Tên các bé, thứ tự và câu chuyện năm chương giữ nguyên. Level 1 tới 6 gần như không đổi.

**Bạn chọn giúp ba điều**
1. **Làm một lần hay hai đợt?** Đề nghị hai đợt. Đợt 1 có 5 loài mới, 11 việc mới lớn nhỏ và đủ bốn kiểu câu đố, chơi được trọn 30 level. Đợt 2 thêm cánh cụt, chó lông dài, pug và cáo có dáng riêng, đánh răng, cắt mái.
2. **Có làm phần đánh răng không?** Đây là trò khác hẳn các việc còn lại, nhưng tốn công nhất đợt 2 vì máy quay phải lại sát miệng.
3. **Level 7 tới 30 đổi hết nội dung: có xoá sao cũ của các level đó để chơi lại từ level 7 không?** Đề nghị có. Giữ sao thì game đưa thẳng tới level chưa chơi, bạn sẽ bỏ lỡ phần mới ở trước.

## 1. Vết và dụng cụ mới

Tám việc chính, mỗi việc một động tác tay chưa có trong game. Không kim, không máu, không khoan.

| Vết | Dụng cụ | Động tác | Nhìn là biết | Xong khi | Làm sai thì |
|---|---|---|---|---|---|
| `fleece` len mọc quá dài | `clipper` tông đơ (mới) | **Kéo một đường dài theo luống.** Len ngắn lại sau lưỡi, cuộn thành một dải rồi rơi xuống | Thân phồng như đám mây, len lởm chởm, đầu mỗi luống có một nhúm dựng lên | Đủ 5 luống. Chuyện nằm dưới len lộ dần theo từng luống, không nảy ra | Không có gì để phạt: ra ngoài luống thì tông đơ chạy không |
| `film` lớp khô dính trên da: sơn, vảy mai cũ | `tweezers` nhíp | **Bóc:** nắm góc vênh rồi kéo ngang qua miếng, miếng cuộn theo tay | Một góc vênh lên, phe phẩy; mép miếng bóng hơn lông | Bóc hết bề ngang | Kéo ngược chiều thì miếng căng ra, không nhúc nhích. Kéo quá nhanh thì rách, còn lại nửa miếng để bóc tiếp. Không trừ |
| `dull_shell` mai xỉn | `polish` miếng đánh bóng (mới) | **Xoay tròn** trên từng ô mai | Mai mờ như phủ bụi; ô đã xong bóng loáng, soi được bóng cửa sổ | Đủ 5 ô | Chà qua lại vẫn được, nhưng chậm hơn. Không trừ |
| `stuck` xô kẹt trên đầu | `glove` găng tay (mới) | **Lắc qua lắc lại cho lỏng, rồi nhấc lên** | Cái xô che kín mặt, hai tai ló ra, bé dò dẫm | Lắc đủ lỏng, rồi kéo lên khỏi đầu | Kéo lên ngay thì xô kêu "póc" rồi tụt lại. Không trừ |
| `sand_ear` cát trong tai | `glove` găng tay | **Nâng tai dốc ngược và giữ** cho cát chảy ra như đồng hồ cát | Tai nặng trĩu, rủ xuống, lạo xạo, cát rỉ ở mép | Chảy hết | Thả sớm thì tai rủ lại, phần đã chảy giữ nguyên |
| `cough` ho | `mist` mặt nạ hơi ấm (mới) | **Giữ khi bé hít vào, thả khi bé thở ra** | Bụng phồng xẹp rõ, cứ vài giây húng hắng một tiếng; bong bóng trên mặt nạ phồng theo hơi thở | Ba nhịp thở đúng | Lệch nhịp thì mặt nạ mờ hơi nước, nhịp đó không tính. Không trừ |
| `teeth` răng bẩn | `toothbrush` bàn chải răng (mới) | **Chải dọc từng chiếc**, máy quay lại sát miệng | Bé há miệng, răng dính kem, dâu hay than; vi khuẩn nhỏ nhảy trên răng | Sạch cả 8 chiếc, bé súc miệng "ọc ọc" rồi cười loé sáng | Chải ngang thì chậm. Không trừ |
| `gash` vết rách dài | `ribbon` ruy băng (mới) | **Nối chấm theo thứ tự**, đan chéo như xỏ dây giày, rồi **rút đầu dây** cho hai mép khép lại | Hai mép có sẵn miếng dán hình bàn chân, mỗi miếng một lỗ, lỗ kế tiếp sáng | Đan đủ 6 lỗ và rút dây, thành cái nơ | Đi nhầm lỗ thì dây không bám. Không trừ |

Dùng sai dụng cụ vẫn theo luật cũ (trừ 0.05). `gash` thay cho ý khâu bằng kim: GDD không cho kim tiêm, và đan nơ giữ được cảm giác khâu mà không đáng sợ.

**Số ban đầu, model và công sức.** Px nhân `k`. Công: nhỏ = 1, vừa = 2, lớn = 4 điểm, chỉ để so các việc với nhau.

| Vết | Số ban đầu | Model cần dựng | Cầm | Công | Đợt |
|---|---|---|---|---|---|
| `fleece` | `SHEAR_LANES` 5; mỗi luống 140 px, đi một chiều; lệch luống tối đa 40 px; len còn 30% độ dài | tông đơ; dải len cuộn; đống len dưới chân | ở cán | lớn: shader thêm mặt nạ độ dài lông | 1 |
| `film` | `PEEL_PX` bằng bề ngang miếng, 70-110 px; bắt đầu cách góc vênh dưới 26 px; lệch hướng tối đa 60°; rách từ 900 px/s | miếng mỏng cuộn được, đổi màu theo `tint` | dưới ngón | vừa | 1 |
| `dull_shell` | `POLISH_TURNS` 2 vòng mỗi ô; chà thẳng cũng tính, 600 px bằng một vòng | miếng đánh bóng tròn; mai do shader | dưới ngón (to hơn ngón) | nhỏ | 1 |
| `stuck` | `WIGGLE_COUNT` 6 lần đổi bên, mỗi lần từ 36 px; nhấc lên 80 px | găng tay; xô đồ chơi | dưới ngón | nhỏ | 1 |
| `sand_ear` | `EAR_TILT_DEG` 70; chảy hết sau 1.8 s giữ dốc, tính riêng từng tai | dùng lại găng; hạt cát là hiệu ứng | dưới ngón | nhỏ | 1 |
| `cough` | hít 1.4 s, thở 1.4 s; giữ từ 70% lúc hít vào thì tính; `BREATHS` 3 | mặt nạ có bong bóng | nổi trên ngón | nhỏ | 1 |
| `teeth` | 8 răng, mỗi răng 3 nhát dọc từ 18 px; chải ngang tính 30% | bàn chải; bộ miệng há có răng dùng chung cho mọi loài; 3 vi khuẩn | ở cán | lớn, gồm khung quay cận 2 điểm | 2 |
| `gash` | `LACE_DOTS` 6; trúng khi cách lỗ dưới 22 px; rút dây 50 px | miếng dán có lỗ; ruy băng; nơ | nổi trên ngón | vừa | 1 |

`rinse` (rửa một chỗ, đợt 1, nhỏ): dùng lại bước xối và sấy của tắm, chỉ tính các điểm của một bộ phận, khoảng 4 giây. Da rùa thì không cần sấy.

### Việc riêng của từng loài

| Loài | Việc chỉ loài này có | Cách làm | Công | Đợt | Level |
|---|---|---|---|---|---|
| `lamb` | cắt len theo luống | `fleece` ở trên | đã tính | 1 | 10, 25 |
| `hedgehog` | `quill`: đồ cắm trên gai | nhíp kéo **xuôi chiều gai**, lệch tối đa 35°, 44 px. Kéo ngang thì gai xù, không ra | nhỏ | 1 | 20 |
| `turtle` | ghép mai, đánh bóng mai | câu đố Ghép mảnh; `dull_shell` | đã tính | 1 | 15, 26 |
| `bunny` | đổ cát trong tai dài | `sand_ear` | đã tính | 1 | 13 |
| `kitten` | đầu kẹt trong xô | `stuck` | đã tính | 1 | 14 |
| `golden` | `shed`: rụng lông tơ | lược, 5 nhát dài từ trên xuống, mỗi nhát từ 150 px, nhấc tay giữa các nhát. Lông rụng vo thành một cục tròn có mắt | nhỏ | 1 | 17 |
| `penguin` | `ice`: chân kẹt trong tảng băng | máy sấy, giữ ở 3 mặt băng, mỗi mặt 1.2 s. Đợt 1 dùng tạm cho `golden` | nhỏ | 1 | 27 |
| `tabby` | `puff`: đuôi xù vì sợ | lược, 3 nhát **chậm** từ gốc tới chóp đuôi, dưới 300 px/s. Vuốt ngược thì đuôi lại xù | nhỏ | 2 | 8 |
| `pug` | `folds`: nếp nhăn trên mặt | bông lau, miết dọc 3 nếp, mỗi nếp 60 px, vụn lăn ra ở cuối nếp | nhỏ | 2 | 11 |
| `fox` | `tail`: chóp đuôi bẩn | găng tay cầm đuôi nhúng xô nước 3 lần như cọ vẽ, mỗi lần 70 px | nhỏ | 2 | 12 |
| `panda` | `hug`: ôm chặt không buông | găng tay cù bụng, 8 lần đổi chiều nhanh trong 3 s, bé cười rồi buông ra | nhỏ | 2 | 18 |
| `shihtzu` | `fringe`: mái che kín mắt | `scissors` kéo (mới), cắt theo đường chấm 110 px, lệch tối đa 24 px. Lệch thì kéo dừng, không trừ | vừa, sau `fleece` | 2 | 16, 30 |
| `puppy` | `tooth`: răng sữa lung lay | găng tay lắc nhẹ 5 lần, mỗi lần từ 14 px, răng tự bật ra. Cần khung quay cận | nhỏ | 2 | 24 |

**Đã cân nhắc và bỏ:** cắt móng (vạch chỉ rộng vài px trên bàn chân, dễ bực; làm sau khi có khung quay cận); rửa tai nhỏ tai (giống nhỏ mắt, thay bằng đổ cát); gõ vỡ băng bằng búa (trông như đánh bé); tìm đường cho con bọ (ngón che mất đường đi hẹp).

## 2. Câu đố

Bốn kiểu, mỗi kiểu ba mức. Tất cả diễn ra trên người bé hoặc ngay trên bàn cạnh chân bé, cùng cảnh, cùng khay.

**Luật chung**
- Từ cú chạm đầu tiên tới khi giải xong, Comfort **không tụt theo thời gian**: được nghĩ thoải mái.
- Sai trừ 0.02 (`PUZZLE_WRONG`), mỗi câu đố tối đa 0.06 (`PUZZLE_WRONG_MAX`). Sai hai lần thì một lựa chọn sai tự biến mất.
- 6 s không tiến triển: thứ đúng nhúc nhích và bé liếc về phía đó. 12 s: bàn tay làm mẫu **một** bước; vừa phải nhờ nó ở bước trước thì 4 s (GDD mục 11). Lần đầu gặp mỗi kiểu, bàn tay làm mẫu ngay một bước.
- Không bao giờ chỉ phân biệt bằng màu: luôn kèm hình, vì có người mù màu.
- Dữ liệu cố định, không ngẫu nhiên, để QA lặp lại được.

| Kiểu | Phải nghĩ gì | Làm bằng tay | Mức 1 | Mức 2 | Mức 3 | Công |
|---|---|---|---|---|---|---|
| **Gỡ dây** `vines` | Sợi nào nằm trên cùng? | `tweezers` kéo đầu dây ra 60 px, sợi tuột ra. Kéo sợi bị đè: dây siết lại, chỗ bị đè loé sáng | 3 sợi khác màu, chồng thẳng hàng. 12 s | 5 sợi, hai sợi cùng màu, có lúc hai sợi cùng rút được. 17 s | 7 sợi, vài sợi quấn hai vòng nên đè ở hai chỗ khác nhau. 22 s | vừa |
| **Ghép mảnh** `shell`, `bones`, `locket` | Mảnh nào vừa chỗ nào? | `glove` kéo mảnh vào chỗ trống, cách dưới 28 px thì hút vào. Sai chỗ thì trượt về | 3 mảnh to, hình khác hẳn. 12 s | 4 mảnh, hai mảnh gần giống, phải nhìn vân nối qua mép. 17 s | 5 mảnh cộng một mảnh thừa, có mảnh nằm nghiêng, chạm để xoay, kéo thẳng vào đúng chỗ thì nó tự xoay (GDD mục 4). 22 s | vừa; xương và mặt dây thêm 1 mỗi thứ |
| **Tìm bệnh** `germ` | Con vi trùng này trông thế nào? | `magnifier` soi chỗ đau, thấy vi trùng; chạm lọ có đúng hình đó. Lọ rót vào `syrup` hoặc `ointment` | 3 lọ: sao, tròn, trăng. 10 s | 4 lọ, cùng là sao nhưng khác số chấm. 15 s | Hai con khác nhau, chọn lọ có cả hai hình; rời kính là chúng trốn, phải nhớ. 20 s | nhỏ |
| **Pha thuốc** `mix` | Màu này do hai màu nào? | Chạm lọ để rót vào bát. Đúng màu thì đổ sang `syrup` hoặc `ointment`. Sai thì bát ợ một bong bóng rồi cạn | 3 lọ đỏ, vàng, xanh; rót 2. Cam, tím hoặc xanh lá. 12 s | Thêm lọ trắng; rót 2. Có cả màu nhạt. 16 s | 4 lọ, rót 3. Màu đào, tím nhạt hoặc xanh mạ. 22 s | vừa |

Phần dùng chung (gợi ý, luật sai, `state()`) thêm 1 điểm. Mức 3 của Tìm bệnh và Pha thuốc chưa dùng trong 30 level, để dành cho level thêm sau; đợt này không cần làm. Bảng pha màu cố định: đỏ + vàng = cam, đỏ + xanh = tím, vàng + xanh = xanh lá, thêm trắng thì nhạt đi. Mỗi lọ có một hình riêng: đỏ là tim, vàng là sao, xanh là giọt nước, trắng là mây; bong bóng gợi ý hiện hình các lọ cần dùng.

**Bốn ví dụ giải**

1. **Gỡ dây, mức 2, level 18.** Năm sợi cỏ biển A tới E. A đè B và C; B và C cùng đè D; D đè E.
   Nhìn: chỉ A không bị gì đè. Kéo A. Giờ B và C đều tự do: kéo cái nào trước cũng được. Rồi D, rồi E. Nếu kéo D ngay từ đầu: dây siết, chỗ B và C đè lên D loé sáng, trừ 0.02, người chơi thấy ngay phải gỡ B và C trước.
2. **Ghép mảnh, mức 3, level 30.** Mặt dây trái tim vỡ năm mảnh, trên bàn có sáu.
   Hai mảnh có mép cong tròn là hai vai trái tim: đặt trước. Mảnh nhọn là đáy. Còn hai mảnh giữa mang hai nửa chữ L: chạm một mảnh để xoay cho nét chữ liền nhau rồi đặt vào, hoặc đặt luôn vào đúng chỗ cho nó tự xoay. Mảnh thứ sáu không có nét chữ, không khớp mép nào: đó là mảnh thừa. Ghép xong, trái tim mở ra, trong có hình Quack.
3. **Tìm bệnh, mức 2, level 27.** Soi trán bé thấy vi trùng hình sao có ba chấm.
   Trên bàn có bốn lọ: sao ba chấm, sao năm chấm, tròn ba chấm, trăng. Loại tròn và trăng vì sai hình, đếm chấm để bỏ sao năm. Chạm sao ba chấm, thuốc rót đầy thìa siro.
4. **Pha thuốc, mức 2, level 29.** Bong bóng nghĩ hiện thìa thuốc màu hồng. Trên bàn có đỏ, vàng, xanh, trắng.
   Hồng là đỏ nhạt đi, vậy cần đỏ và trắng. Rót đỏ, bát thành đỏ; rót trắng, bát thành hồng, lấp lánh. Nếu rót vàng thay vì trắng thì ra cam, bát ợ rồi cạn, trừ 0.02.

## 3. Ba mươi level

Đây là bảng khi xong cả hai đợt. **In đậm** ở cột "Thứ mới" là thứ bản 11 chưa có; chữ thường là vết cũ gặp lần đầu trong game. Giây tính theo công thức ở LEVELS mục 5 với số tắm đã đo (11.5 s), bỏ bước đút bánh, tính cho người chơi lần đầu. Giây của việc mới và câu đố là ước lượng, chưa đo.

| # | Bé, loài | Kiểu lông | Việc | Câu đố | Thứ mới | Giây |
|---|---|---|---|---|---|---|
| 1 | Biscuit, `puppy` | `plush` | **spa:** tắm cả người, bùn | - | tắm cả người, bùn | 46 |
| 2 | Mango, `kitten` | `plush` | **khám:** 3 vết trầy | - | vết trầy | 44 |
| 3 | Clover, `bunny` | `plush` | **khám:** 4 ong đốt | - | ong đốt | 41 |
| 4 | Bao, `panda` | `plush` | **spa:** tắm cả người, bùn, 2 lá, 2 gai | - | lá, gai | 46 |
| 5 | Dumpling, `pug` | `velvet` | **khám:** sốt, 2 vết trầy | - | sốt | 45 |
| 6 | Maple, `fox` | `groomed` | **spa:** 5 lá, 4 lông rối | - | lông rối | 39 |
| 7 | Peanut, `golden` | `groomed` | **spa:** tắm cả người, 2 bùn → **khám:** vết trầy, 2 vết xước | - | vết xước | 60 |
| 8 | Pepper, `tabby` | `groomed` | **spa:** 2 lá, đuôi xù → **khám:** gãy xương | - | **đuôi xù**, gãy xương | 40 |
| 9 | Domino, `hedgehog` | `spines` | **khám:** 2 bọ, 2 vết xước | Gỡ dây, mức 1 | **câu đố Gỡ dây**, bọ | 36 |
| 10 | Daisy, `lamb` | `curly` | **spa:** cắt len, 3 dằm (lộ sẵn), vết xước | - | **cắt len**, dằm | 33 |
| 11 | Pudding, `pug` | `velvet` | **spa:** 3 kẹo nhầy, nếp nhăn → **khám:** 2 ong đốt | - | kẹo nhầy, **nếp nhăn** | 57 |
| 12 | Rusty, `fox` | `groomed` | **khám:** đau bụng → **spa:** lá, nhúng đuôi | Tìm bệnh, mức 1 | đau bụng, **câu đố Tìm bệnh**, **nhúng đuôi** | 53 |
| 13 | Cocoa, `bunny` | `plush` | **khám:** 2 đổ cát trong tai, 2 mắt đỏ, vết xước | - | **đổ cát trong tai**, mắt đỏ | 36 |
| 14 | Smokey, `kitten` | `plush` | **spa:** 2 lá, gỡ cái xô, rửa một chỗ | - | **gỡ cái xô**, **rửa một chỗ** | 34 |
| 15 | Brownie, `turtle` | `skin` | **khám:** cục u, vết trầy | Ghép mai, mức 1 | **câu đố Ghép mảnh**, cục u | 40 |
| 16 | Noodle, `shihtzu` | `long` | **spa:** bùn, tắm cả người, 2 lông rối, cắt mái → **khám:** sốt | - | **cắt mái** | 73 |
| 17 | Scout, `golden` | `groomed` | **khám:** rụng lông, vết trầy, 2 dằm | - | **rụng lông** | 48 |
| 18 | Momo, `panda` | `plush` | **spa:** 2 quả ké, lông rối, cù cho buông tay | Gỡ dây, mức 2 | quả ké, **cù cho buông tay** | 43 |
| 19 | Luna, `tabby` | `groomed` | **khám:** 4 bóc lớp khô, 2 mắt đỏ | - | **bóc lớp khô** | 34 |
| 20 | Juniper, `hedgehog` | `spines` | **khám:** 5 đồ cắm trên gai, dằm, cục u | - | **đồ cắm trên gai** | 35 |
| 21 | Bobo, `penguin` | `down` | **spa:** lá, rửa một chỗ → **khám:** gãy xương | Ghép xương, mức 2 | - | 56 |
| 22 | Bean, `pug` | `velvet` | **khám:** đánh răng, 2 nốt ngứa | Pha thuốc, mức 1 | **đánh răng**, nốt ngứa, **câu đố Pha thuốc** | 44 |
| 23 | Mochi, `bunny` | `plush` | **spa:** tắm cả người, bẩn khô, kẹo nhầy | - | bẩn khô | 44 |
| 24 | Sunny, `puppy` | `plush` | **khám:** cục u, răng sữa lung lay | Gỡ dây, mức 3 | **răng sữa lung lay** | 43 |
| 25 | Snowball, `lamb` | `curly` | **spa:** cắt len, 2 lá → **khám:** khép vết bằng nơ, vết xước | - | **khép vết bằng nơ** | 46 |
| 26 | Olive, `turtle` | `skin` | **spa:** 2 bùn, xối mai, 2 bóc lớp khô, đánh bóng mai | - | **đánh bóng mai** | 42 |
| 27 | Truffle, `penguin` | `down` | **khám:** chân kẹt băng, sốt | Tìm bệnh, mức 2 | **chân kẹt băng** | 43 |
| 28 | Bamboo, `panda` | `plush` | **spa:** quả ké, rửa một chỗ → **khám:** đánh răng | - | - | 39 |
| 29 | Frost, `fox` | `groomed` | **khám:** ho, sốt | Pha thuốc, mức 2 | **ho** | 48 |
| 30 | Lucky, `shihtzu` | `long` | **spa:** cắt mái, bùn, tắm cả người, lông rối → **khám:** 2 vết trầy | Ghép mặt dây trái tim, mức 3 | - | 102 |

**Đợt 1 khác ở các level sau**, vì chưa có loài và việc của đợt 2. Các level còn lại giống bảng trên.

| # | Bé, loài | Kiểu lông | Việc | Câu đố | Giây |
|---|---|---|---|---|---|
| 8 | Pepper, `tabby` | `groomed` | **spa:** 2 lá, gai → **khám:** gãy xương, 2 vết xước | - | 40 |
| 11 | Pudding, `pug` | `plush (mượn)` | **spa:** 3 kẹo nhầy → **khám:** 2 ong đốt | - | 47 |
| 12 | Rusty, `fox` | `plush (mượn)` | **khám:** đau bụng → **spa:** 2 lá, rửa một chỗ | Tìm bệnh, mức 1 | 56 |
| 16 | Noodle, `lamb` | `curly` | **spa:** 2 lá, bùn, tắm cả người → **khám:** sốt | - | 56 |
| 18 | Momo, `panda` | `plush` | **spa:** 3 quả ké, 2 lông rối | Gỡ dây, mức 2 | 41 |
| 21 | Bobo, `kitten` | `plush` | **spa:** lá, rửa một chỗ → **khám:** gãy xương | Ghép xương, mức 2 | 56 |
| 22 | Bean, `pug` | `plush (mượn)` | **khám:** 3 nốt ngứa, sốt | Pha thuốc, mức 1 | 41 |
| 24 | Sunny, `puppy` | `plush` | **khám:** cục u, vết trầy | Gỡ dây, mức 3 | 50 |
| 27 | Truffle, `golden` | `groomed` | **khám:** chân kẹt băng, sốt | Tìm bệnh, mức 2 | 43 |
| 28 | Bamboo, `panda` | `plush` | **spa:** 2 quả ké, rửa một chỗ → **khám:** đau bụng, sốt | - | 49 |
| 29 | Frost, `fox` | `plush (mượn)` | **khám:** ho, sốt, 2 cục u | - | 44 |
| 30 | Lucky, `puppy` | `plush` | **spa:** quả ké, bùn, tắm cả người, lông rối → **khám:** 2 vết trầy | Ghép mặt dây trái tim, mức 3 | 98 |

Đợt 1, `pug` và `fox` còn mượn dáng cún và mèo, nên hai loài cộng lại chỉ có ở 6 level (5, 11, 22 và 6, 12, 29).

### Chuyện

Số level, tên bé, chương và mạch chỉ đường tới bé kế giữ nguyên. Câu tiếng Anh viết lại ở bước LEVELS.

| # | Chuyện | Khác thường |
|---|---|---|
| 7 Peanut | Trốn dưới mương bùn. Gần như giữ nguyên bản 11 | - |
| 8 Pepper | Trèo cây, cành gãy. Sợ quá nên đuôi xù như chổi: vuốt cho hết sợ rồi mới xem chân | - |
| 9 Domino | Trốn trong khúc gỗ đầy bọ, bị dây leo quấn quanh người | - |
| 10 Daisy | Chui dưới hàng rào gỗ. Cắt len ra mới thấy cái gì đang chọc bé | cả màn là cắt len |
| 11 Pudding | Trốn trong giỏ dã ngoại, kẹo hồng chảy, vụn kẹo kẹt trong nếp mặt | - |
| 12 Rusty | Ăn hết bụi dâu: đau bụng, chóp đuôi tím ngắt | - |
| 13 Cocoa | Gió thổi cát vào mắt và vào hai cái tai dài | - |
| 14 Smokey | Đào cát tìm mảnh bản đồ, chui đầu vào xô đồ chơi rồi không rút ra được | đầu bé ở trong xô |
| 15 Brownie | Đuổi theo con cua, rất chậm, rồi trượt đá: mấy mảnh vảy mai bật ra | - |
| 16 Noodle | Ngủ dưới bóng cây, bóng cây đi mất. Lông dài quá nên nóng sốt | - |
| 17 Scout | Nhảy khỏi cầu tàu lấy mảnh thứ năm, gỗ cũ để lại dằm | - |
| 18 Momo | Lăn trong cỏ biển, cỏ quấn quanh người, vẫn ôm chặt mảnh cuối không buông | - |
| 19 Luna | Tô mặt đi hội, sơn khô cứng như mặt nạ | cả màn là bóc |
| 20 Juniper | Tự dựng sân khấu: giấy màu, ruy băng, nút bần cắm đầy gai | - |
| 21 Bobo | Gõ trống trên vòng đu quay, văng xuống ao | - |
| 22 Bean | Canh bàn cupcake. Giờ răng dính đầy kem | - |
| 23 Mochi | Rơi vào đài phun sô-cô-la | - |
| 24 Sunny | Xe diễu hành lao dốc, dây đèn quấn khắp người | - |
| 25 Snowball | Xe trượt đâm hàng rào. Dưới lớp len có một vết rách dài | - |
| 26 Olive | Đuổi theo đốm sáng, rất chậm. Mai đóng bùn và vảy cũ | - |
| 27 Truffle | Đi tắt qua mặt băng, đứng yên lâu quá nên chân đông vào băng | - |
| 28 Bamboo | Ăn người tuyết, ăn luôn cả than: răng đen sì | máy quay sát miệng, làm nha sĩ |
| 29 Frost | Mải ném tuyết nên ho | - |
| 30 Lucky | Đi bộ cả đêm tới, lông dài che kín mặt. Cắt mái mới nhận ra bạn cũ, mặt dây trái tim thì vỡ | chưa biết bé là ai |

### Kiểm điều kiện

Đếm bằng script từ chính hai bảng trên, xét **mọi** cụm level liền nhau chứ không chỉ các cụm chia sẵn.

| Điều kiện | Cần | Xong cả hai đợt | Xong đợt 1 |
|---|---|---|---|
| Mỗi cặp level liền nhau có thứ mới (kể cả vết cũ gặp lần đầu) | mọi cặp từ 7 tới 30 | đạt | đạt |
| Như trên, chỉ tính thứ bản 11 chưa có | càng nhiều càng tốt | đạt mọi cặp, 19/24 level | 14/24 level; hụt cặp 7-8, 23-24 |
| Thứ chưa từng có, từ level 19 tới 30 | bản 11: 0 | 9 thứ, ở 8 level | 7 thứ, ở 7 level |
| Mỗi ba level liền nhau có câu đố | ít nhất 1 | đạt: 9, 12, 15, 18, 21, 22, 24, 27, 29, 30 | đạt: 9, 12, 15, 18, 21, 22, 24, 27, 30 |
| Cùng loài lặp lại | cách từ 4 level | gần nhất 6 | gần nhất 6 |
| Việc chính (việc tốn nhiều giây nhất) | khác nhau trong 3 level liền | đạt | đạt |
| Tắm đủ ba bước | tối đa 8/30 | 6: 1, 4, 7, 16, 23, 30 | 6, cùng các level đó |
| Dài ngắn xen kẽ | không hai level từ 55 giây liền nhau; ba level liền có một level từ 45 giây trở xuống | đạt, level 7-30 từ 33 tới 102 giây | đạt, từ 33 tới 98 giây |
| Số món trong khay | tối đa 6 mỗi lượt | đạt | đạt |
| Cùng một phòng | không quá hai lượt liền | đạt | đạt |
| Trong một chương | sáu bé sáu loài | đạt | đạt |

Việc chính từng level: 7 tắm cả người · 8 gãy xương · 9 gỡ dây · 10 cắt len · 11 kẹo nhầy · 12 tìm bệnh · 13 đổ cát trong tai · 14 gỡ cái xô · 15 ghép mảnh · 16 tắm cả người · 17 dằm · 18 gỡ dây · 19 bóc lớp khô · 20 đồ cắm trên gai · 21 ghép mảnh · 22 pha thuốc · 23 tắm cả người · 24 gỡ dây · 25 cắt len · 26 đánh bóng mai · 27 tìm bệnh · 28 đánh răng · 29 pha thuốc · 30 ghép mảnh.

Ba điều nói thẳng:
- Level 21, 28 và 30 không có thao tác nào mới hẳn. Level 21 có mức 2 của Ghép mảnh, 28 là nha sĩ, 30 là câu đố khó nhất cộng màn nhận ra Lucky.
- Level 12 và 22 mỗi level dạy ba thứ mới, nhiều nhất game. QA nên xem người chơi có rối không; rối thì bỏ `tail` ở 12 và `rash` ở 22.
- Sau đợt 1, cặp level 23-24 vẫn không có gì mới hẳn, chỉ là câu đố Gỡ dây lên mức 3. Đây là đoạn sát chỗ người dùng thấy chán, nên `tooth` ở level 24 cần làm sớm trong đợt 2.

## 4. Thứ tự làm

Tổng 26 điểm cho đợt 1, 11 điểm cho đợt 2, chỉ tính vết, dụng cụ và câu đố. Thú và kiểu lông là phần riêng, nhưng phải tới trước việc của loài đó: `hedgehog`, `turtle` trước bước 2, `lamb` trước bước 4.

**Đợt 1.** Mỗi bước xong là chơi được; vết chưa làm thì tạm giữ vết cũ.

| Bước | Việc | Điểm | Vì sao ở đây |
|---|---|---|---|
| 1 | Bỏ đút bánh, xếp lại level bằng vết đang có, tắm còn 6 level, đưa `golden` và `tabby` vào | gần như chỉ sửa dữ liệu | bớt lặp nhiều nhất mà gần như không tốn công |
| 2 | Găng tay với `stuck` và `sand_ear`; `quill`, `shed`, `ice`, `cough`, `rinse`, `dull_shell` | 8 | tám việc nhỏ, thêm thứ mới cho tám level |
| 3 | Phần chung của câu đố, Gỡ dây, Tìm bệnh | 4 | câu đố ở 9, 12, 18, 24, 27 |
| 4 | `fleece` | 4 | đáng xem nhất, nhưng phải đợi shader tám kiểu lông xong |
| 5 | Ghép mảnh cho mai, xương, mặt dây; Pha thuốc mức 1 | 6 | câu đố ở 15, 21, 22, 30 |
| 6 | `film`, `gash` | 4 | level 19, 25, 26 |

Muốn đợt 1 nhẹ hơn thì chuyển `film` (2 điểm) sang đợt 2: đã đếm lại, các điều kiện ở mục 3 vẫn đạt. Đừng chuyển `quill`, `shed`, `gash`, `ice`, `cough`: mỗi thứ đang là thứ mới duy nhất của một cặp level.

**Đợt 2:** khung quay cận và `teeth` (4), `tooth` (1), `fringe` (2), rồi `folds`, `tail`, `puff`, `hug` (mỗi thứ 1) vào cùng lúc với loài tương ứng.

**Model cho artist**

| Đợt | Dụng cụ (`tools_clinic.glb`) | Đồ vật | Icon |
|---|---|---|---|
| 1 | `clipper`, `glove`, `polish`, `mist`, `ribbon` | dải len, đống len, miếng bóc, xô đồ chơi, tảng băng, cục lông có mắt, 3 thứ cắm trên gai, miếng dán có lỗ và nơ, dây (thân tạo bằng code, cần 2 kiểu đầu dây), 3 mảnh mai, 4 mảnh xương, 6 mảnh trái tim, lọ thuốc 4 màu, bát, 4 vi trùng | 5 dụng cụ, 14 nhiệm vụ |
| 2 | `toothbrush`, `scissors` | bộ miệng có răng, 3 vi khuẩn răng, răng sữa, xô nước, mảnh bản đồ cho panda ôm | 2 dụng cụ, 7 nhiệm vụ |

Giới hạn mỗi món như TECH_DESIGN mục 5 và 11.

**Rủi ro kỹ thuật cần dev xem trước**
- `fleece` và `fringe` cần thêm một mặt nạ độ dài lông theo đỉnh, trên cả `curly` và `long`. Thử trên một con trước khi chốt.
- Dây quấn nằm trên lông cong: thứ tự đè phải nhìn rõ ở màn 360×640. Sợi trên cùng cần bóng đổ và cao hơn hẳn. Nếu không đọc được thì giảm số sợi.
- Dung lượng: bản 09 đã 8.8 MB trong một file. Chín file thú mới cộng lại khoảng 3.5 MB, thành 4.7 MB sau khi mã hoá vào file. Có thể phải nén model, hoặc bỏ dáng cũ không còn dùng.

## 5. Kết level, không còn đút bánh

Công tắc `TREAT_ON: false` trong `balance.ts` (tên do dev đặt). Bật lại thì phase `treat`, nút bánh và bài dạy chạy y như bản 11.

| Từ lúc việc cuối xong | Chuyện xảy ra |
|---|---|
| 0.0 s | Khay trượt xuống, dụng cụ rời tay. Sao chốt theo Comfort lúc này, như cũ |
| 0.2 s | **Các chỗ vừa chăm sáng lên lần lượt**, đúng thứ tự người chơi đã làm, mỗi chỗ một nốt cao dần |
| 1.0 s | Bé nhìn lại mình, nhìn người chơi, mắt mở to, cười. Nhạc thắng vào |
| 1.4 s | Động tác mừng của loài, phụ kiện rơi xuống |
| 2.4 s | Chi tiết nhỏ riêng của level |
| 3.2 s | Thẻ kết quả trượt lên |

Bước "sáng lên lần lượt" thay cho cảm giác thưởng của bánh: người chơi thấy lại mọi việc mình đã làm. Chạm màn hình thì tới thẳng thẻ kết quả.

**Động tác mừng của loài mới** (sáu loài cũ giữ như GDD mục 9): `golden` há miệng cười, vẫy đuôi tới lắc cả mông · `tabby` rướn dài người rồi dụi má · `lamb` nhún như quả bóng, "be" một tiếng · `hedgehog` lăn tròn một vòng rồi ngồi dậy, gai rung lách cách · `turtle` thụt đầu vào mai rồi ú oà · `penguin` vỗ hai cánh, lắc người trái phải · `shihtzu` lắc đầu cho tóc xoè thành vòng.

**Chi tiết nhỏ của từng level**, dùng hiệu ứng và đồ vật sẵn có, bỏ bớt được nếu thiếu thời gian:

| Chương | Level: chi tiết |
|---|---|
| 1 | 1 bong bóng đậu trên mũi rồi vỡ · 2 bướm đậu lên băng dán · 3 con ong mang hoa tới xin lỗi · 4 lá cuối cùng rơi trúng đầu · 5 lau mồ hôi, thở phào · 6 ngáp một cái rồi mới tỉnh |
| 2 | 7 giũ ra vịt cao su tí hon · 8 đuôi quấn thành dấu hỏi · 9 hai con bọ vẫy tay chào · 10 đội cục len lên đầu như tóc giả · 11 liếm mép, "chẹp" · 12 ợ ra bong bóng tím |
| 3 | 13 vỏ ốc rơi ra từ tai · 14 cái xô lại úp lên đầu Quack · 15 con cua leo lên mai ngồi · 16 mái tóc mới bay trong gió · 17 cục lông rụng chớp mắt · 18 giơ cao mảnh bản đồ |
| 4 | 19 in dấu chân sơn lên màn hình · 20 bắn giấy màu từ gai · 21 "bùm, bùm, bùm" trên bụng · 22 răng loé sáng · 23 liếm chút sô-cô-la còn sót · 24 dây đèn sáng lên |
| 5 | 25 tuyết rơi, đậu lên mũi · 26 mai phản chiếu đốm sáng trên đồi · 27 trượt một vòng quanh bàn · 28 cười nụ cười trắng tinh vào màn hình · 29 ném trượt quả cầu tuyết vào Quack · 30 hai nửa trái tim, Lucky và Quack ôm nhau |

## 6. Dữ liệu và số thứ tự vết

- Số thứ tự giữ luật cũ: chạy liên tục qua các lượt, theo đúng thứ tự viết.
- `vines`, `shell`, `locket` là vết bình thường, có số riêng. `bones`, `germ`, `mix` là **một bước thêm vào vết có sẵn** (gãy xương, sốt, đau bụng, nốt ngứa), không có số riêng: trường `puzzle: { kind, hard: 1 | 2 | 3 }`.
- Vết nằm dưới len, dưới xô, dưới mái tóc lộ dần theo tay người chơi, cùng tinh thần với luật lộ dần ở GDD mục 5.
- Mỗi việc xong vẫn cộng `0.60 / tổng số việc`. Một câu đố tính là một việc.
- `drain` và số giây: theo số đo ở `docs/M10_LEVELS.md` mục 3.

## 7. Sau khi duyệt, phải sửa ở đâu

- **GDD:** mục 5, 6 (vết, dụng cụ, thêm mục câu đố), 8 (số mới), 9 (bảy loài mới, động tác mừng), 11 (bài dạy cho dụng cụ mới), 12 (kết level không còn đút bánh).
- **LEVELS:** dữ liệu level 7-30, câu chuyện, màu, bộ lông, vị trí vết theo model mới.
- **TEST_PLAN:** ca mới cho từng việc và từng mức câu đố; bỏ các ca đút bánh hoặc đánh dấu tạm nghỉ.
- **`tests/check_levels.mjs` phải nới:** bùn trên mai không cần tắm; dằm lộ sẵn ở spa; lược và máy sấy ở phòng khám; hai việc đặt trên đuôi; mỗi level "đúng một điều mới" thành tối đa ba. Nên thêm luôn các phép đếm ở mục 3 để lần sau xếp lại level không bị lặp.

## 8. Vườn cho đủ 30 bé (đề xuất, chưa làm, chờ bạn chọn)

**Vấn đề.** Vườn chỉ có 12 chỗ, nên cứu tới bé 13 là bé 1 biến mất. Người chơi hết game chỉ còn thấy 12 trong 30 bạn. 12 bé cũng đã chật: ở màn dọc, bé hàng sau bị bé hàng trước che mặt.

### Ba cách

| Cách | Người chơi thấy | Máy yếu | Công |
|---|---|---|---|
| **A. Năm góc vườn** (đề nghị) | Mỗi chương một trang, sáu bé, vuốt qua lại. Đủ 30 bé 3D, bé to và rõ mặt hơn bây giờ | Nhẹ hơn bây giờ: mỗi lúc chỉ sáu bé | dev vừa, artist vừa |
| **B. Vườn như cũ, thêm cuốn album** | 12 bé trong vườn, nút album mở 30 tấm ảnh nhỏ. Chạm một ảnh thì bé đó ra vườn, thay bé cũ nhất | Như bây giờ. Ảnh chụp dần, mỗi lúc một tấm | dev vừa, artist không |
| **C. Một vườn rộng, 30 bé cùng lúc** | Kéo máy quay đi khắp vườn | Nặng gấp hai lần rưỡi bây giờ, máy yếu sẽ giật | nhiều nhất. Không nên |

Chọn A vì hợp với chuyện: sáu bé của một chương vốn đã chơi với nhau và đã chụp chung ở trang đoàn tụ. Trong một chương không loài nào lặp, nên trang nào nhìn cũng khác nhau.

### Cách A chạy thế nào

- **Năm trang:** Sunny Farm (level 1-6), Bramble Wood (7-12), Pebble Beach (13-18), Lantern Fair (19-24), Snowy Hill (25-30). Tên chương ở trên, dưới tên là sáu dấu chân nhỏ, bé nào về rồi thì dấu chân sáng.
- **Mỗi bé có chỗ cố định** theo số level, không ai bị thay. Chỗ của bé chưa cứu có một dấu chân in trên cỏ. Không cần lưu thêm gì: bé nào có sao thì có mặt, nên người đang chơi dở mở lên là thấy đủ các bé cũ.
- **Đổi trang:** vuốt ngang, hoặc chạm mũi tên hai bên (cho bé chưa biết vuốt). Ngón đi quá 40 px theo chiều ngang mới là vuốt; dưới 10 px là chạm vào bé, như cũ. Trang đầu và trang cuối không vòng lại.
- **Trang mở sẵn:** vừa cứu xong thì mở trang của bé đó, bé rơi xuống chỗ như bây giờ. Vào từ nơi khác thì mở trang của level sắp chơi. Chương chưa tới thì chưa vuốt sang được, mũi tên bên đó ẩn.
- **Lúc đổi trang**, bong bóng ào qua che kín màn hình như khi đổi phòng nhưng nhanh hơn, khoảng 0.7 giây. Trang cũ được dọn lúc đang che, nên **không bao giờ có hơn sáu bé**. Trang mới chưa sẵn thì bong bóng đợi thêm.
- Thẻ của bé, `Care again`, nút `Play` và `Level N` giữ nguyên. Vẫn không tiền, không trang trí.

### Việc phải làm

| Ai | Việc |
|---|---|
| dev | `Garden.show` nhận số chương, lấy bé từ `stars` thay cho `slots` (vẫn ghi `slots` để quay về bản cũ được) · vuốt, mũi tên, phân biệt vuốt với chạm · che màn, dọn trang cũ, nạp trước model của trang kế lúc rảnh · hàng sáu dấu chân, dấu chân trên cỏ · `state().garden` cho test: trang nào, bé nào |
| artist | `garden.glb`: thêm sáu chỗ `seat_1` tới `seat_6`, hai hàng ba, không bé nào che mặt bé nào ở 360×640 và 844×390 · mỗi chương một bộ đồ nhỏ đặt lên bãi cỏ (cổng hoa, khúc gỗ rỗng, xô và biển chỉ đường, dây đèn lồng, người tuyết) và một màu trời, theo năm ảnh nền chương đang có. Mỗi bộ tối đa 40 KB |
| QA | H-02 viết lại: thắng đủ 30 level, năm trang đủ 30 bé, dưới 120 draw call. Thêm ca vuốt, ca chạm bé khi tay hơi trượt, ca lưu cũ đang có 12 bé |

**Làm gọn trước cũng được:** bỏ bộ đồ của artist, năm trang dùng chung bãi cỏ hiện nay và chỉ đổi màu trời. Đủ 30 bé ngay, đồ trang trí thêm sau. Khi đó artist chỉ còn việc đặt sáu chỗ.

**Phải thử trước khi chốt:** thời gian mở một trang trên máy yếu (chưa đo), và sáu dấu chân có dễ hiểu với trẻ nhỏ không.

**Bạn chọn giúp:** A đầy đủ, A bản gọn, hay B?
