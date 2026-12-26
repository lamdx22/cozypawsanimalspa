# GDD: Cozy Paws: Animal Spa

Tên node, asset, kiến trúc: `docs/TECH_DESIGN.md`. Dữ liệu 30 level: `docs/LEVELS.md`. Mọi con số cân bằng nằm ở mục 8, là khối code chép
vào `src/data/balance.ts`; chỗ khác trong tài liệu nhắc tới số thì lấy mục 8 làm chuẩn.

**Bước đút bánh đang tắt từ bản 11** (`TREAT_STEP: false` trong `src/data/balance.ts`; người dùng: "tạm thời bỏ qua bước này, nhưng sau này có thể bổ sung lại"). Việc cuối xong là thắng ngay.
Mọi chỗ dưới đây nói về `treat`, nút bánh, đút bánh (mục 2, 6, 9, 11, 12) chỉ đúng khi bật lại cờ này.

**Khác gì với bản 20 level đang có trong `src/`**, để dev lần theo; xoá đoạn này khi đã làm xong (Comfort, sao, thua, nhíp, lược, băng dán, bọ: giữ nguyên):
- **Tắm cả người**: một vết `bath` phủ khắp thú thay cho ba bước tại từng đốm bùn. `mud` còn một bước, thêm `grime` và `goo`. Bỏ trường `under` (mục 5).
- Level có 1 hoặc 2 lượt ở hai phòng, thêm phase `move` (mục 3), thêm 9 loại vết và 10 dụng cụ (mục 6).
- Vết có thể ẩn tới giữa chừng (`appears`). Vết của lượt sau vẽ sẵn nhưng ngủ (mục 5).
- Chấm vết trên HUD thay bằng dòng nhiệm vụ. Thẻ tên thay bằng bong bóng thoại của Quack (mục 10).
- Bài hướng dẫn gắn với **dụng cụ chưa từng dùng**, không gắn với số level nữa (mục 11).
- Bưu thiếp trước level, ảnh trước / sau ở thẻ thắng, trang đoàn tụ cuối chương (mục 12).
- Sáu loài thú, phản ứng theo loài (mục 9).

## 1. Game là gì

Một bé thú gặp chuyện: ngã xuống mương bùn, thò mũi vào tổ ong, ăn hết bàn cupcake. Người chơi nhận cuộc gọi, nhìn bé cần gì, chọn đúng dụng cụ và chăm bằng tay cho tới khi bé hết đau, được ăn bánh, đeo phụ kiện và về Khu vườn.

- Người chơi: trẻ em và người chơi casual, một ngón tay, mỗi level 40-100 giây.
- Chỗ phải nghĩ: **dụng cụ nào, cho vết nào, vết nào làm trước**. Game không tự chọn hộ.
- Đa dạng: mỗi loại vết là một động tác tay riêng (kỳ cọ khắp người, chà mạnh, kéo dãn, giữ yên, kéo, vuốt ziczac, dò tìm, canh lúc mở mắt). Không quá hai lượt liền ở cùng một phòng; hai level liền nhau khác loài và khác bộ dụng cụ.
- Cảm xúc: buồn lúc vào, vui lúc ra. Thua là bé cần nghỉ, không trách phạt, không máu, không kim tiêm.
- Không có: shop, quảng cáo, coin, mạng chơi, đếm ngược bằng số.

## 2. Cốt truyện

**Quack** là chú vịt cao su của phòng spa: tốt bụng, hay đùa, nói câu ngắn. Quack nhận cuộc gọi cứu hộ, và suốt game nhận được những lá thư ký tên **"L."**: ai đó đang trên đường tới thăm. Người chơi đoán L. là ai cho tới level cuối.

Sáu bé trong mỗi chương là một nhóm bạn, mỗi loài một bé. **Mỗi bé cứu xong chỉ đường tới bé kế tiếp** (câu `ending`), nên bấm `Next` luôn có lý do.

1. **Sunny Farm: cánh cổng mở.** Sau đêm mưa, gió thổi bật cổng trang trại, sáu bạn nhỏ chạy ra chơi trước bữa sáng. Biscuit nhảy vào mọi vũng nước. Mango trèo tường tìm Biscuit rồi ngã. Clover ngửi hoa, ngửi luôn cái tổ ong. Bao lăn từ trên đồi xuống như
   quả bóng. Dumpling chạy đi gọi người giúp dưới nắng gắt nên bị sốt. Còn Maple thì cả làng đi tìm, hoá ra ngủ trong đống lá vàng từ đầu tới cuối. *Khép:* cả sáu ăn sáng cùng nhau, và người đưa thư mang tới lá thư đầu tiên của L.
2. **Bramble Wood: trốn tìm.** Quack đi tìm, sáu bạn trốn quá giỏi: Peanut dưới mương bùn, Pepper trên ngọn cây (cành gãy), Domino trong khúc gỗ đầy bọ, Daisy dưới hàng rào gỗ nhiều dằm, Pudding trong giỏ dã ngoại có kẹo hồng chảy nhão (ong cũng mê kẹo), Rusty trong bụi mâm xôi (và ăn hết bụi mâm xôi). Bé nào bị tìm thấy cũng
   cười khúc khích chỉ chỗ bé kế. *Khép:* Rusty thắng trốn tìm. Thư thứ hai: L. vừa đi qua khu rừng.
3. **Pebble Beach: bản đồ sáu mảnh.** Cocoa nhặt được một mảnh bản đồ kho báu thì gió thổi cát vào mắt. Smokey đào dưới từng bụi cây tìm mảnh hai, Brownie đuổi con cua cắp mảnh ba, Noodle ngủ dưới bóng cây, bóng cây đi chỗ khác mà bé thì không, nằm đè lên mảnh bốn, Scout nhảy khỏi cầu tàu lấy mảnh năm, Momo lăn trong cỏ biển cùng mảnh sáu.
   *Khép:* ghép đủ bản đồ, kho báu là một hộp mũ tiệc. Mũ tiệc để làm gì? Thư thứ ba: L. xin để phần một cái.
4. **Lantern Fair: đêm diễu hành.** Hộp mũ là để cho hội chợ đèn lồng tối nay, nhưng ai cũng gặp nạn trước giờ diễn: Luna vẽ mặt lem cả vào mắt, Juniper tự đóng sân khấu, Bobo tập trống trên vòng đu quay rồi văng xuống ao vịt, Bean canh bàn cupcake (giờ hết cupcake), Mochi rơi vào đài phun sô-cô-la, Sunny
   kéo xe diễu hành xuống dốc quá nhanh. *Khép:* đoàn diễu hành sáng rực. Thư thứ tư: "Look for my light!"
5. **Snowy Hill: đốm sáng trên đồi.** Đêm nào trên đồi tuyết cũng có một đốm sáng nhấp nháy. Snowball trượt tuyết lên xem thì đâm hàng rào, Olive đuổi theo thì ngã xuống bùn băng, Truffle đi tắt qua mặt băng, Bamboo ăn mất người tuyết, Frost thấy được ai cầm đèn nhưng còn mải ném tuyết. *Khép:* đốm sáng là chiếc đèn của **Lucky**, bạn lâu năm nhất của Quack, đã đi bộ cả đêm để tới thăm. L. là Lucky. Cả vườn đón bạn mới.

Quen nhau: Biscuit và Mango là bạn thân; Maple, Rusty, Scout, Juniper, Frost là năm bạn cáo khác nhau, không phải một; Quack và Lucky quen nhau từ lâu. Không ai bị bỏ rơi, bị đánh hay biến mất: chuyện nào cũng do bé ham chơi, tò mò hoặc tốt bụng quá mức.

**Khúc ngoặt** là bất ngờ hợp lý: chuyện mới luôn nằm sẵn ở đó mà chưa ai thấy (vết rách dưới lớp bùn, cháy nắng dưới lớp cát, người nóng khi vừa khám xong chân). Vết nằm dưới lớp bẩn thì **lộ dần** khi xối và sấy, không nhảy ra lúc tắm xong (mục 5): người chơi thấy trước, Quack nói sau. Ở level hai lượt, nó chính là lý do chuyển sang phòng khám.

Giọng văn: câu ngắn, từ dễ, trẻ 6 tuổi đọc được. Đùa vào **chuyện vừa xảy ra**, không đùa vào nỗi đau của bé.

## 3. Vòng chơi và phase

`phase` là giá trị trong `window.__COZY__.state()`.

| Phase | Chuyện gì xảy ra | Ra khỏi phase khi |
|---|---|---|
| `intro` | 1.2 s. Bé nhún một cái (lượt có `bath`: nhảy tõm xuống bồn, nước bắn), mặt buồn, khay trượt lên, Quack nói `hello`. Chưa nhận thao tác trên thú | Hết 1.2 s, hoặc người chơi chạm bất kỳ đâu (cú chạm đó chỉ để bỏ qua) |
| `care` | Chăm sóc. Comfort tụt theo `drain` của level | Mọi vết của lượt `done`: còn lượt sau thì `move`, hết lượt thì `treat`. Comfort cạn -> `lost` |
| `move` | Chuyển phòng, 1.7 s, không nhận thao tác. Comfort đứng yên | Tự hết -> `care` |
| `treat` | Khay đổi thành một nút bánh. Comfort **đứng yên**, không thể thua nữa | Bánh tới miệng -> `won` |
| `won` | Bé ăn, vui, nhận phụ kiện, rồi thẻ kết quả | Nút trên thẻ |
| `lost` | Bé ngáp, nhắm mắt, rồi thẻ nghỉ ngơi | Nút trên thẻ |
| `garden` | Khu vườn, bưu thiếp, trang đoàn tụ | Nút chơi |

**Chuyển phòng** (`move`):
1. 0.0-0.5 s: lấp lánh ở vết vừa xong, bé cười. Dụng cụ trả về khay, `tool` thành null.
2. 0.5-0.85 s: bé nhún rồi nhảy lên khỏi khung hình. Màn bong bóng to nhỏ quét từ trái sang phải; tới 0.95 s thì phủ kín màn hình.
3. Lúc phủ kín: đổi phòng, đổi khay, đổi nhạc nền, ngắt mọi tiếng lặp. Băng, sticker, bột đã quấn vẫn ở trên người bé. Rời phòng spa thì lông khô, không còn bọt hay nước.
4. 0.95-1.7 s: bong bóng trôi hết sang phải, bé rơi xuống đệm và nhún, khay mới trượt lên. Nhiệm vụ của lượt mới sáng lên. Hết 1.7 s thì vào `care`.

Nếu việc cuối của lượt cũng chính là việc làm vết ẩn hiện ra (thường gặp: sấy khô xong, vết rách đã lộ rõ) thì bước 1 dài thêm 1.2 s, để người chơi kịp nhìn vết và đọc câu của Quack trước khi bong bóng phủ.
`pause()` giữa `move` thì đứng hình rồi chạy tiếp từ đúng chỗ đó.

Sự kiện Falcon: phát `levelStart` đúng lúc `intro` -> `care`, **một lần cho cả level**, không phát lại khi đổi phòng. Phát `win` lúc vào `won`, `lose` với `canRevive: false` lúc vào `lost`.
`startLevel(index)` đóng mọi popup, bưu thiếp và Khu vườn rồi vào thẳng `intro`, **không bao giờ mở bưu thiếp**. `difficulty`: level 1-6 `easy`, 7-18 `normal`, 19-30 `hard`.
`getProgress()` = `round(100 * việc đã xong / tổng số việc của cả level)`, tính cả vết còn ẩn. `debug.win()` và `debug.lose()` vào `won` / `lost` bằng đúng đường của người chơi, từ lượt nào cũng được.

Mở game: `registerFalconGame` gọi `startLevel` với level **bắt đầu gần nhất** (nó ghi lại ở `levelStart`, không nhích lên khi thắng), vào thẳng gameplay, không có màn hình chính. Vậy tắt game ngay ở thẻ thắng rồi
mở lại sẽ gặp lại đúng bé vừa cứu; bấm `Next` thì đi tiếp.

## 4. Điều khiển

- **Chọn dụng cụ**: chạm nút ở khay. Hoặc nhấn vào nút rồi kéo luôn lên người thú trong cùng một lần chạm. Cả hai cách đều phải chạy.
- **Dùng dụng cụ**: đặt ngón tay lên thú và kéo. Dụng cụ 3D bám theo ngón. Món to hơn ngón (`sponge`, `scrubber`, `brush`, `icepack`, `wrap`) và món chạm thẳng vào vật (`tweezers`, `bandage`) thì đầu làm việc nằm ngay dưới ngón. Với các món còn lại, **đầu dụng cụ không bao giờ nằm dưới ngón**:
  - **cầm ở cán:** `shower`, `dryer`, `magnifier`, `xray`, `cotton`, `syrup`. Với vòi sen và máy sấy, ngón ở cán, nước và gió trúng chếch **lên trên, bên trái** ngón. Ngón tới gần mép phải thì cán xoay dần về thẳng đứng, nên vẫn tới được tai phải và chân phải;
  - **nổi ngay trên ngón:** `stethoscope`, `thermometer`, `ointment`, `eyedrops` và miếng bánh. Chạm thẳng vào mắt hay vào nốt mẩn vẫn tính.

  Ngón xuống gần mép dưới thì chuyển dần sang bên phải dụng cụ, nên chỗ thấp nhất vẫn tới được. Bàn tay gợi ý cũng cầm đúng như vậy. Trong tài liệu này, **"điểm chạm" là chỗ đầu dụng cụ làm việc**, với món cầm ở cán thì không phải chỗ ngón. Chi tiết: TECH_DESIGN mục 20.
- Dụng cụ đã chọn giữ nguyên tới khi chọn món khác. Đầu mỗi lượt chưa chọn món nào.
- Chưa chọn dụng cụ mà vuốt lên thú: bé được vuốt ve, một tim nhỏ, không đổi Comfort. Nút khay nhún một lượt để nhắc.
- **Chạm không tính giờ.** Trẻ nhỏ ấn 0.5 tới 1 giây, bàn tay gợi ý cũng ấn chừng 0.6 giây. Thứ gì chỉ cần chạm (lọ thuốc, mảnh ghép nằm nghiêng, bọ, nút) thì ấn bao lâu cũng được; chỉ xét ngón có rời chỗ hay không.
- **Mảnh ghép nằm nghiêng** (level 30): ấn rồi nhấc mà ngón không đi quá 16·k px (`FIT_TAP_PX`) thì mảnh xoay 90°. Thả thẳng nó vào đúng chỗ trống của nó cũng được: nó tự xoay rồi vào khớp, không trừ gì. Thả vào chỗ trống khác thì sai như mọi mảnh, về kệ lắc đầu rồi nhúc nhích như muốn xoay; thả ra ngoài thì chỉ về kệ và nhúc nhích.
- Chỉ nhận một ngón, ngón đầu tiên. `pointercancel`, cửa sổ mất focus hoặc `pause()` coi như nhấc tay.
- Đầu dụng cụ ra ngoài thú: dụng cụ vẫn theo ngón, không tác dụng, không bị phạt. Vào lại thì làm tiếp. Ngón ở ngoài thú mà nước hay gió vẫn trúng bé thì vẫn tính. Vòi sen và máy sấy vẫn phun, vẫn thổi khi nhắm ra ngoài thú, để người chơi thấy nước và gió đang tới đâu.
- Tiến độ của mỗi vết được giữ khi nhấc tay, trừ nhiệt kế (mục 6).
- Khi có ngón trên thú, đầu và thân giảm biên độ chuyển động còn 30% để vết không chạy khỏi ngón.

**Tầm với.** `k = min(rộng, cao) / 360` theo px CSS. Vết nằm trong tầm khi khoảng cách 3D từ điểm chạm tới tâm vết nhỏ hơn `REACH` (0.16 đơn vị), hoặc khoảng cách trên màn hình nhỏ hơn 30·k px. Ngoại lệ:

| Trường hợp | Tầm với |
|---|---|
| `bath` | cả người: chạm chỗ nào trên lông cũng là trong tầm |
| nhíp, mọi vật gỡ, ngòi ong, dằm đã thấy | 34·k px trên màn hình; bọ 44·k px |
| `goo` | 44·k px với cả `shower` và `tweezers` |
| `fracture` | cách **đoạn trục chi** dưới 56·k px, không phải chỉ quanh chỗ nứt |
| `fever` | cách điểm trên trán dưới 46·k px |
| `tummy` | trong vòng 0.20 đơn vị quanh **tâm bụng** (`body`, `dir` [0, -0.1, 1]) |
| `red_eye` | cách tâm mắt dưới 40·k px |
| `splinter` còn `hidden` | chỉ `magnifier` với tới; với dụng cụ khác, coi như không có ở đó |
| `syrup` | xét ở **miệng** (`petMouth`), 44·k px, xem mục 6 |

## 5. Vết và thứ tự làm

`stage` là giá trị trong `state()`. Chín vết phòng khám ở mục 6.

| Vết | Các `stage` | Xong khi | Số việc |
|---|---|---|---|
| `bath` | `dirty` -(sponge)-> `soapy` -(shower)-> `wet` -(dryer)-> `done` | Cả người đã xà phòng, xả, sấy | 3 |
| `mud` | `mud` -(scrubber)-> `done` | Chải sạch đốm bùn đặc | 1 |
| `grime` | `caked` -(scrubber)-> `done` | Chà bong hết mảng bẩn khô | 1 |
| `goo` | `sticky` -(shower)-> `soft` -(tweezers)-> `done` | Xối mềm rồi kéo đứt | 2 |
| `leaf`, `thorn`, `burr` | `stuck` -(tweezers)-> `done` | Kéo ra | 1 |
| `scratch` | (`covered` ->) `sore` -(bandage)-> `done` | Dán băng. Băng ở lại trên người tới hết level | 1 |
| `tangle` | (`covered` ->) `tangled` -(brush)-> `done` | Chải mượt | 1 |
| `flea` | `loose` -(tweezers)-> `done` | Chạm trúng | 1 |

`bath`, `mud`, `grime`, `goo`, `tangle` chỉ có ở spa; chín vết mới chỉ có ở phòng khám; các vết còn lại có ở cả hai phòng. `mud`, `grime`, `goo` chỉ có trong lượt có `bath`. `bath` luôn là vết **đầu tiên** của lượt, nên có id nhỏ nhất. Id chỉ để gọi tên: thứ tự gợi ý là thứ tự khay (mục 10), không phải thứ tự id.

### Thứ tự làm: gỡ, rửa, chữa, băng

Khay, hàng nhiệm vụ và bàn tay đều dẫn theo bảng này, ở cả hai phòng. **Gợi ý, không phải khoá**: làm khác vẫn được, tắm trước rồi gỡ lá hay bôi xà phòng trước rồi chải bùn đều không bị trừ điểm.

| | Việc | Thứ tự dụng cụ |
|---|---|---|
| 1. Gỡ | mọi thứ dính hay cắm trên người: `leaf`, `thorn`, `burr`, `flea`, `sting`, `splinter` | `tweezers` (dằm thì `magnifier` trước) |
| 2. Rửa, có `mud` | chải lớp bùn ra rồi mới xoa xà phòng | `scrubber` -> `sponge` -> `shower` -> `dryer` |
| 2. Rửa, có `grime` | xà phòng cho mềm rồi mới chải bong | `sponge` -> `scrubber` -> `shower` -> `dryer` |
| 2. Rửa, có cả hai (level 24, 30) | bùn, xà phòng, rồi mới tới bẩn khô | `scrubber` -> `sponge` -> `scrubber` -> `shower` -> `dryer` |
| 3. Chữa | lông rối, và các vết phòng khám | theo từng nhiệm vụ, từng bước của vết |
| 4. Băng | `scratch`, bước cuối của `cut` | `bandage` |

Việc 3 và 4 đi theo từng nhiệm vụ, băng là bước cuối của **một** vết: level 27 và 30 dán băng xong vết này rồi mới chườm đá hay đo sốt.

Hai ngoại lệ: `goo` phải xối nước cho mềm mới kéo ra được, nên làm sau khi tắm; vết ẩn (`appears`) xếp cuối, vì lúc đầu chưa ai thấy.

### Tắm cả người (`bath`)

Hình ảnh (trường theo đỉnh, bọt, nước trong bồn) ở TECH_DESIGN mục 14. Luật và số:

- **Điểm phủ.** Lúc dựng level, rải `BATH_POINTS` (300) điểm đều theo diện tích trên lông, **chỉ ở chỗ người chơi thấy và chạm được**. Bỏ điểm ở rìa bóng dáng (mặt da nhìn về camera dưới `BATH_FACING`), điểm sát hoặc dưới mặt nước, điểm khuất sau thành bồn, điểm bị phần khác che. Bé cúi đầu hay cụp tai thì chỗ khuất đổi theo, nên đầu mỗi bước, và mỗi lần dải vàng nhắc chỗ sót bật lên, game lọc lại theo dáng ngồi lúc đó. Chỗ không thấy thì không bao giờ đòi. Mỗi điểm có một giá trị 0..1, về 0 ở đầu mỗi bước.
- **Quét.** Mỗi khung hình điểm chạm (với `shower`, `dryer` là chỗ nước, gió trúng) ở trên lông, điểm phủ cách nó `d` (3D) nhận thêm `w * dt / SEC`, với `w` = 1 khi `d` < 0.6 bán kính, giảm thẳng về 0 ở mép bán kính.
  Ngón đi nhanh thì nội suy: chia đường đi giữa hai khung hình thành các bước không quá nửa bán kính, chia đều `dt`. Máy chậm (dưới 40 fps) mà ngón đi nhanh, hơn `TRACE_FROM_PX` giữa hai khung, thì khung đó được chơi thành từng bước 1/60 giây theo đúng đường ngón đã đi, kể cả chỗ quay đầu ở giữa; mọi dụng cụ đều vậy. Tổng thời gian không đổi nên nhát chà không mạnh hơn. Ngón chạm vào chòm lông ngoài cùng, như chóp tai, thì tính là chạm chỗ ngay bên trong (`RIM_PX`).

| Bước | Dụng cụ | Bán kính | `SEC` | Cả người, đo ở bản 07 | Riêng |
|---|---|---|---|---|---|
| `dirty` | `sponge` | 0.20 | 0.17 | 4.4 s | đứng yên thì chậm một nửa |
| `soapy` | `shower` | 0.27 | 0.16 | 3.5 s | rê hay giữ yên như nhau |
| `wet` | `dryer` | 0.26 | 0.17 | 3.6 s | rê hay giữ yên như nhau |

  Thời gian do QA đo ở lượt 3, level 1 màn dọc, vuốt 400 px/s, nhát ngang chia đều từ đầu xuống chân, tính cả lúc ngón quét ra ngoài mép lông: cả lượt 11.5 s. Chỉ tính giây chà trên người thì 7 tới 8.5 s. Bản đầu mất 24 s, bản 06 khoảng 19 s. Đổi model thì đo lại, vì thời gian tỉ lệ với diện tích lông nhìn thấy.
- **Điểm nào nhìn đã xong thì tính là xong.** Mỗi bước một ngưỡng riêng, chỉnh theo mắt chứ không theo số. Lông ướt phải sẫm và bết hơn hẳn lông khô, để chỗ chưa sấy nhìn ra ngay.
- **Đủ.** `progress` = (số điểm đã xong / tổng) / mức cần, chặn ở 1; còn thiếu đỉnh đầu, đôi tai hay một trong bốn chân thì chặn ở 0.97 (xem "Tắm là tắm cả người" dưới đây). Khi bằng 1, phần còn lại kể cả lưng tự lan nốt trong 0.5 s kèm lấp lánh và chuỗi chuông.
- **Càng chà càng dễ**, tính riêng cho từng bước, theo số giây **chà thật** (điểm chạm đang ở trên thú, đúng dụng cụ):

  | Chà thật | Mức cần |
  |---|---|
  | tới 7 s (`BATH_EASE_FROM_SEC`) | 0.90 (`BATH_ENOUGH`) |
  | 7 tới 12 s (`BATH_EASE_TO_SEC`) | giảm đều tới 0.65 (`BATH_ENOUGH_LEAST`), rồi đứng ở đó |
  | từ 14 s (`BATH_SURE_SEC`) | đã phủ từ 0.35 (`BATH_SURE_COVER`) thì tự hoàn tất |

  Đích cho mọi kiểu vuốt khắp người: mỗi bước tối đa **14 s chà thật**, và không quãng nào quá 2 s mà nhìn không còn việc. `progress` chỉ tăng, không bao giờ tụt. Không báo luật này cho người chơi: họ chỉ thấy là xong.
- **Tắm là tắm cả người.** Sáu phần phải được làm **riêng từng phần**, phần này không bù cho phần kia. Thiếu phần nào thì `progress` dừng ở **0.97**, và **chỉ phần đó** sáng liên tục tới khi được làm (xem "Không bắt mò").

  | Phần | Chạm tới ít nhất | Ghi chú |
  |---|---|---|
  | đỉnh đầu và trán, trên tầm mắt | 50% số điểm (`BATH_PARTS`) | cằm và má dưới không tính: chà bụng cũng quệt trúng |
  | đôi tai, tính chung | 15% | chỉ đòi khi đôi tai hiện từ 30 điểm (`BATH_EARS_FROM`): mèo và gấu trúc tai nhỏ thì không đòi. Sót một trong hai tai vẫn xong |
  | chân sau `leg_L` | 30% | mỗi chân một phần; `_L` ở bên phải màn hình |
  | chân sau `leg_R` | 30% | như trên |
  | chân trước `arm_L` | theo từng bước, bảng dưới (`BATH_ARM`) | mỗi chân một phần; ở gấu trúc là tay |
  | chân trước `arm_R` | như trên | như trên |

  Một điểm là đã chạm tới khi **chính dụng cụ của bước đó** làm ở đấy được 0.1 (`BATH_TOUCHED`); nước tự chảy xuống không tính.

  Chân trước nằm sát bụng, mà vòng nước và vòng gió rộng hơn bọt biển: chà mỗi bụng cũng lan sang gần cả chân. Vì vậy mỗi bước đòi chân trước một mức riêng:

  | Bước | Mỗi điểm phải được làm từ | Ở ít nhất | Tay vuốt rộng bình thường đạt sẵn |
  |---|---|---|---|
  | `dirty` | 0.1 | 60% số điểm | 83% |
  | `soapy` | 0.4 | 90% | 100% |
  | `wet` | 0.3 | 80% | 95% |

  Sáu phần này áp cho **mọi** đường xong bước của xà phòng, xả và sấy, kể cả đường tắt từ giây 14.
  Vì sao: người chơi yêu cầu tắm phải bôi xà phòng và xối nước cả người. Bản 07 chỉ chà bụng 14 giây là xong. Bản 08 tính trung bình đầu với tai, chân với chân, nên chà cả mảng bụng hoặc bỏ hẳn một chân vẫn xong. Bản 09 chưa đòi chân trước, nên chừa cả hai chân trước vẫn xong (Q5-1). Người đã xoa khắp người thì không phải làm gì thêm.
- **Sang bước.** `soapy` sang `wet` và `wet` sang `done` ngay khi đủ. Riêng `dirty` sang `soapy` cần thêm điều kiện **mọi `mud` và `grime` đã xong**. Đủ xà phòng mà còn vết bẩn nặng: `stage` vẫn là `dirty`, `progress` là 1, và game chỉ ngay việc còn lại (mục 11, "Đủ xà phòng mà còn bẩn").
- **Không bắt mò.** Một **dải sáng vàng** chạy qua các vùng còn sót, mỗi giây một lượt. Dải bật lên khi gặp một trong ba lúc:
  - đã phủ từ 25% (`BATH_MISSED_FROM`), mà quá 0.9 s (`BATH_MISSED_SEC`) phủ thêm chưa được 4% (`BATH_MISSED_STEP`). Tính cả lúc nhấc tay;
  - chưa tới 25% nhưng đã chà quá 7 s: người chơi đang chà mãi một chỗ;
  - đã phủ từ 70% (`BATH_LAST_FROM`): sáng tới khi xong, không cần chờ.

  Riêng khi thanh dừng ở 0.97 vì thiếu một phần bắt buộc thì các chỗ sót khác tắt, chỉ phần đó sáng, và sáng mạnh hơn: **nền vàng không tắt, một dải hẹp chạy lên mỗi giây một lượt**.
  - Dải gần trắng ở bước xà phòng và bước sấy. Ở bước xả thì dải vàng sáng, vì dải trắng chìm trong bọt.
  - Đầu, tai, chân sau: chỗ chưa làm mới sáng. Chân trước: **cả chân sáng**, kể cả chỗ nước hay gió đã lan tới, vì phần còn sót chỉ là một dải mỏng, khó nhìn ra.

  Dải sáng như nhau dù còn nhiều hay ít, không chiếu lên bùn, bẩn khô, vết thương hay chỗ rối. Ở bước sấy, giữa hai lượt sáng lông ướt vẫn giữ màu sẫm, để không bị nhầm là đã khô. Phải kịp sáng trước 2 s, để không có quãng nào nhìn mà không thấy việc.
- **Ngón không rời người bé vẫn tắm xong.** Nước và gió rơi lệch khỏi ngón, nên ai chỉ vuốt trên người bé thì không bao giờ tới được bàn chân và tai bên phải. Vì vậy với `shower` và `dryer`: đã phủ từ 25% mà vuốt 1.2 s (`BATH_UNDER_SEC`) không phủ thêm được, thì từ đó tới hết bước **chỗ ngay dưới ngón cũng được xối, sấy**. Khi thanh đã dừng ở 0.97 và chỗ sót đang sáng thì ngón ấn yên cũng tính vào 1.2 s đó. Phần nào cả nước lẫn ngón đều chưa tới thì vẫn phải làm.
- Độ phủ không bao giờ mất: xối nước lúc còn `dirty` không làm trôi xà phòng đã phủ.
- **Bọt phủ kín.** Lúc `bath` sang `soapy`, chỉ mắt, mũi, miệng và lòng tai là không có bọt. Lòng bàn chân cũng có bọt, trừ các đệm hồng. Chỗ đang bị che (`tangle`, `scratch` ở `covered`) phủ bọt như mọi chỗ khác: chừa ra thì trông y như chỗ bôi sót. Sợi rối nằm dưới bọt, không vẽ xuyên qua, kể cả khi mới bôi một nửa.
- Quanh `leaf`, `thorn`, `burr`, `goo` chưa xong, lớp bọt phủ sát tới mép vật. Trong vòng 0.10 đơn vị chỉ bỏ các viên bọt cầu, để vật nổi lên mà không có vòng lông trơ quanh nó. `mud` và `grime` chưa chà thì vẫn lộ, vì chúng là việc còn phải làm.
- `scratch` và `tangle` cùng lượt tự ở `covered` tới khi `bath` `done`, vẽ từ đầu. Không cần khai báo gì trong dữ liệu. `leaf`, `thorn`, `burr`, `flea`, `goo` làm lúc nào cũng được.
- `state()`: `bath` có `progress` và `todo` (tối đa 12 điểm màn hình chưa đầy, gần nhau trước); `screen` của nó là điểm `todo` đầu tiên, hết điểm thì là tâm thân.

### Chỗ bẩn hơn

**Bọt biển cho cả người, bàn chải cho chỗ bẩn nặng.** Người chơi chỉ cần nhớ một câu đó.

- **`mud`, bùn đặc.** Chải bằng `scrubber`, **bất cứ lúc nào** khi `bath` còn `dirty`, chưa có xà phòng cũng được. Đo bằng quãng đường ngón đi trong tầm, đủ `MUD_PATH_PX` (260·k px), khoảng 3 đến 4 nhát ngang qua đốm bùn. Nhát nào cũng tính, nhanh hay chậm như nhau, cộng dồn qua các lần nhấc tay, không bao giờ tụt lại, không phải dừng ở một chỗ.
  Mỗi nhát: bùn nhão ra, bắn vài giọt, chảy một vệt cùng màu xuống dưới, đốm co lại từ mép vào. Xong thì chỗ đó lộ ra lông giống hệt chung quanh: có bọt nếu đã bôi, còn bẩn nếu chưa.
  `sponge` đi qua chỗ bùn vẫn bôi xà phòng cho lông quanh đó, nhưng **không làm bùn nhỏ đi và không bị trừ điểm**. Chà bọt biển trên bùn, hoặc còn chà khi cả người đã đủ xà phòng, quá `SPONGE_VAIN_SEC` (1.2 s) thì bong bóng nghĩ hiện `scrubber`.
- **`grime`, bẩn khô cứng**, nứt nẻ, màu gốc nâu xám `#635546`. Khác bùn ở hai điểm: phải có xà phòng trước, và phải chải nhanh. `sponge` trượt qua, chỉ để lại bọt trên mặt. `scrubber` chỉ ăn khi chỗ đó **đã có xà phòng**: giá trị trung bình của các điểm phủ trong 0.12 đơn vị từ 0.5 trở lên, hoặc `bath` đã đủ xà phòng.
  Đo bằng quãng đường trong tầm, đủ 480·k px là xong; chậm hơn 150·k px/s thì chỉ tính 40%. Ngược hẳn với `cotton`: ở đây phải chà **mạnh và nhanh**. Cứ mỗi 1/5 quãng đường, một mảnh `grime_chip` bong ra bay đi kèm tiếng "rắc".
  Chà khi chưa có xà phòng: tiếng khô "kít", bong bóng nghĩ hiện `sponge`, **không trừ** Comfort.
- **`goo`, kẹo nhầy.** Màu gốc là hồng kẹo. `shower` trong tầm 1.2 s, rê hay giữ yên đều được: mảng kẹo bóng lên, chảy xệ, rung như thạch. Rồi `tweezers` kéo xa 72·k px: kẹo dãn thành dải mỏng dần theo ngón, lông bên dưới bị kéo theo, đứt "bụp", hai đầu co lại. Thả giữa chừng: kẹo co về, không mất gì.
  Kéo khi còn `sticky` là sai: kẹo dính chặt, bong bóng nghĩ hiện `shower`. Sau khi `bath` xong mới gỡ kẹo vẫn được; chỗ ướt do xối tự khô.

**Dụng cụ spa:**

| Dụng cụ | Cách dùng | Tốc độ | Phản hồi ngay ở khung hình đó |
|---|---|---|---|
| `sponge` | Vuốt dài khắp người | bảng trên | Bọt trắng phồng lên theo vệt tay, bong bóng bay |
| `scrubber` | Chải qua lại trên `mud`; chà nhanh qua lại trên `grime` đã có xà phòng | `mud` 260·k px; `grime` 480·k px | `mud`: bùn nhão ra, chảy, đốm co lại sau từng nhát. `grime`: mảng bẩn nứt, mảnh vụn bắn, bọt ngả màu |
| `shower` | Cầm ở cán, rê cho nước đi khắp người; rê hoặc giữ cho nước trúng `goo` | bảng trên; `goo` 1.2 s | Tia nước từ đầu vòi, bọt trôi thành dòng xuống bồn, lông sẫm và xẹp |
| `dryer` | Cầm ở cán, rê cho gió đi khắp người | bảng trên | Luồng gió, lông rạp theo hướng thổi, sáng và bông trở lại |
| `brush` | Chải lên lông rối | 2.4 s khi di chuyển, giữ yên thì chậm một nửa | Lông vào nếp theo ngón, sợi lông nhỏ bay |
| `bandage` | Chạm vào vết | Dán ngay khi chạm, diễn 0.35 s | Băng ép xuống, một nhịp nảy, `plaster` thay vết |
| `tweezers` | Chạm vào vật rồi kéo ra xa điểm bắt đầu, hướng nào cũng được | `leaf` 36, `thorn` 52, `burr` 72, `goo` 72, `stinger` 40, `splinter` 30, đều nhân k px | Vật căng theo ngón, da nhô nhẹ; đủ xa thì "póc" ra |
| `treat` | Kéo bánh tới miệng | Trong 60·k px quanh `a_mouth` | Mục 12 |

- Nhiều vết đúng loại cùng nằm trong tầm: tất cả cùng tiến một lúc.
- Nhíp giữ mỗi lần một vật, lấy vật gần ngón nhất; bọ được ưu tiên hơn vật gỡ. Đang giữ tay mà trượt vào vật thì cũng gắp. Nhấc tay khi chưa đủ xa: vật bật về, không mất gì. Gỡ xong mà chưa nhấc tay thì trượt sang gắp tiếp được.
- Vật đã gỡ bay cong khỏi người rồi mờ đi.

### Vết phải nhìn là biết

Không có gợi ý, nhìn màn rộng 360 px một lần, người chơi phải chỉ ra được mọi vết đang làm được.

- **Còn việc thì còn thấy, không thấy nữa là xong.** Luật cho **mọi** vết, ở mọi lúc `done` còn là `false`:
  - Vết nhỏ dần theo `progress` nhưng giữ nguyên độ đậm, và trước nhát cuối vẫn còn ít nhất khoảng 40% bề ngang lúc đầu. Nó biến mất hẳn đúng lúc `done`, kèm lấp lánh.
  - Bọt, nước, lông không bao giờ che một vết đang làm được. (`scratch`, `tangle` còn `covered` thì chưa làm được, nên nằm dưới bọt là đúng.)
  - Nhìn không ra mà chưa `done` là lỗi, dù luật bên dưới vẫn chạy đúng.

  | Vết | Ngay trước nhát cuối vẫn phải thấy |
  |---|---|
  | `bath` | chỗ còn thiếu khác hẳn chỗ đã xong: lông bẩn trơ giữa bọt, bọt còn sót giữa lông ướt, mảng sẫm ướt giữa lông khô. Chỗ sót nhỏ thì tự xong nốt, không bắt đi tìm |
  | `mud` | một đốm bùn nhỏ, còn bóng, đúng màu, nằm **trên** bọt |
  | `grime` | mảnh nứt cuối cùng còn dính |
  | `goo` | cả mảng kẹo, chỉ đổi từ khô sang bóng chảy, tới khi đứt |
  | `tangle` | lõi búi còn sẫm và còn vòng xoắn |
  | `leaf`, `thorn`, `burr`, `stinger`, `splinter` đã soi, `scratch` | nguyên vẹn tới khi rời ra hoặc dán băng |
  | `cut` | `grimy`: ít nhất hai hạt bụi to nhất còn nguyên. `clean`: đoạn rách chưa có kem còn đỏ. `creamed`: đường rách phủ kem, chờ băng |
  | `bump`, `sting` đã nhổ ngòi | u còn nhô và còn hồng, chưa phẳng |
  | `rash` | chỗ chưa có kem còn đỏ đậm như lúc đầu |
  | `fever` | má và trán còn đỏ, còn hơi nóng, tới khi uống siro. Đo xong không bớt đỏ |
  | `tummy` | bụng còn phập phồng tới khi uống siro |
  | `red_eye` | trước giọt thứ ba, lòng trắng vẫn còn đỏ rõ |
  | `fracture` | `hurt`: chân co và hai vạch đau (ở lượt chưa chữa được thì chỉ co chân). `cracked`: vết nứt nhấp nháy và đoạn chi chưa quấn |

  Ngoại lệ duy nhất là dằm `hidden`: việc của người chơi chính là đi tìm, có nhịp lấp lánh nhẹ dẫn đường.
- **Ôm theo chi.** `cut`, `scratch`, `rash`, băng dán nằm sát mặt lông tại chính chỗ đó, kể cả khi quấn vòng quanh cẳng chân: không mép nào hở ra không khí, không đầu băng nào thò ra ngoài. Trên tay chân thì thu nhỏ cho vừa bề ngang chi. Mặt vết quay về camera, thấy trọn đường rách chứ không nhìn từ cạnh. Lông dưới vết rạp xuống, không đâm xuyên lên.
- **Lông rối là một búi thật.** Lông bết lại, nhô lên, sẫm và xỉn hơn hẳn chung quanh, có vài vòng xoắn như icon `q_tangle`. Lệch màu với chính chỗ đó sau khi chải từ 30 trở lên, trên thang 0-441 QA đang đo. Chải tới đâu búi xẹp và sáng lại tới đó.
- **Đúng chất trong lời kể.** `tint` trong dữ liệu level là màu chính của `leaf`, `mud`, `grime`, `goo`: lá vàng, cát, sơn, sô-cô-la, caramel, dầu mỡ, than. Mảnh vụn, vệt chảy, sợi kẹo dãn ở đó cũng theo màu này. Danh sách ở LEVELS, mục "Màu theo lời kể". Màu phải lệch với lông quanh đó, và với bọt trắng nếu lượt đó có tắm (ΔE từ 30); `tests/check_levels.mjs` kiểm việc này.

### Vết bị che, vết ẩn, vết ngủ

| | Trường | Người chơi thấy | Luật |
|---|---|---|---|
| **Bị che** | không cần khai báo | `scratch`, `tangle` trong lượt có `bath`: vẽ ngay từ đầu, lông quanh đó còn bẩn. Bôi xà phòng thì bọt phủ lên cả chỗ này | `stage` là `covered` tới khi `bath` của lượt `done`. Mở ra thì nhún một cái kèm vòng sáng |
| **Ẩn** | `appears: n`, với `n` không phải `bath`. `fever`, `tummy`, `flea` thì luôn theo kiểu này | Không thấy gì, không có trong `state()`, không có dòng nhiệm vụ | Khi `n` `done`: sau 0.3 s vết hiện ra. Xem "Khúc ngoặt" ở mục 12 |
| **Lộ dần** | `appears: n`, với `n` là `bath`: `cut`, `scratch`, `rash`, `bump`, `sting`, `splinter`, `thorn`, `red_eye` | Hiện mờ khi xối, rõ hẳn khi sấy. Chưa có dòng nhiệm vụ | Trước khi `n` `done` chỉ là hình, trừ nét mặt bé. Xem "Lộ dần" ngay dưới |
| **Ngủ** | vết của lượt sau | Vẽ bình thường nhưng đứng yên, dòng nhiệm vụ mờ 50% | Không nằm trong tầm với của dụng cụ nào, nên không làm được và không bị tính sai. Thức dậy khi vào lượt của nó |

**Lộ dần** (level 4, 7, 11, 16, 24, 26, 30). Vết vẫn ở đó từ đầu, chỉ là bẩn và bọt che mất. Tính theo **chính chỗ có vết**, không theo `progress` của cả bước:

| Lúc | Thấy gì ở chỗ đó |
|---|---|
| còn bẩn, hoặc còn bọt | chưa thấy gì |
| đang xối | bọt trôi tới đâu, vết hiện mờ tới đó, đậm khoảng một nửa |
| đang sấy | lông khô tới đâu, vết rõ tới đó |
| tắm xong | rõ hẳn. **Không phóng to, không nảy.** Khúc ngoặt ở mục 12 |
| sang phòng khám | y nguyên chỗ, cỡ, màu |

- Cỡ luôn là cỡ thật, chỉ độ đậm đổi. Vết là model (`thorn`, `sting`, `splinter`, `bump`) thì nhô dần lên khỏi da.
- Chỉ đậm lên, không bao giờ mờ đi, và không có bước nhảy nào nhìn ra được. Bước tắm tự xong nốt cũng vậy: chỗ có vết chuyển mềm, và rõ hẳn trong 0.3 s sau khi `bath` `done`, dù lông quanh đó còn đang tự khô.
- `red_eye`: mắt không bao giờ có bọt, nên lấy theo lông quanh mắt.
- Trước khi tắm xong, vết chỉ là hình: không dụng cụ nào chạm được, không bị trừ, không có trong `ailments` của `state()`, không có dòng nhiệm vụ, gợi ý không nhắc tới.
- **Riêng nét mặt bé thì tính sớm hơn.** Vết đau (danh sách ở mục 9) lộ từ 0.6 (`LIGHT_HURTS`) trở lên là bé đã đau, mặt nền thôi cười, dù chưa ai chữa được vết đó. Người chơi thấy rõ vết lúc nào thì mặt bé đổi lúc đó, không đợi tắm xong.
- Hook cho QA có trường `peek`: độ lộ 0 tới 1 của từng vết này (xối xong khoảng 0.5, sấy xong là 1). Đừng nhầm với class `peek` của nhiệm vụ đang nở (mục 10).

Vết ẩn hay lộ dần của lượt sau thì ngủ tiếp tới khi chuyển phòng. Dụng cụ của lượt này còn vết ẩn cần tới thì **chưa** hiện dấu tích. Lượt chỉ kết thúc khi mọi vết của lượt, kể cả vết của khúc ngoặt, đã `done`.

### Bọ

- Đậu 1.8 s, nhảy 0.35 s theo hình cầu vồng tới điểm kế trong `FLEA_HOPS`, mỗi con có vị trí riêng trong danh sách (con thứ m bắt đầu từ mục `m * 3`). Bỏ qua điểm cách vết chưa xong hoặc con bọ khác dưới 0.16 đơn vị; không còn điểm nào hợp lệ thì vẫn lấy điểm kế.
- **Không dùng số ngẫu nhiên**, để QA lặp lại được.
- Mỗi lần nhảy, thời gian đậu dài thêm 0.2 s, tối đa 4 s: bắt càng lâu càng dễ.
- Chạm nhíp trong tầm là bắt được, kể cả đang nhảy. Bọ bị nhốt trong một bong bóng, vẫy tay, bay lên khỏi màn hình. Không giết bọ.

### Đúng hay sai

Chép thẳng vào `src/data/care.ts`. `STEPS`: các bước chữa, mỗi bước là `stage` và dụng cụ kết thúc nó. `HARMLESS`: dụng cụ vô hại ở một `stage`. **Còn lại là sai.** Bốn điều cần để ý:
- `bath` lúc nào cũng trong tầm, nên có luật riêng cho bốn dụng cụ tắm (`WASH`), ghi ngay dưới khối code.
- Bốn dụng cụ khám (`EXAM`) không bao giờ sai: nhìn và nghe thì không làm đau ai.
- Vì vậy phải xét "đúng" **trước**, rồi mới xét "vô hại".
- `syrup` xét ở miệng, không xét ở vết (mục 6).

```ts
export type StageId =
  | 'dirty' | 'soapy' | 'wet' | 'mud' | 'caked' | 'sticky' | 'soft'
  | 'stuck' | 'covered' | 'sore' | 'tangled' | 'loose' | 'done'
  | 'grimy' | 'clean' | 'creamed' | 'stinger' | 'swollen' | 'itchy' | 'hurt' | 'cracked'
  | 'hot' | 'checked' | 'achy' | 'heard' | 'teary' | 'hidden' | 'found';

export const STEPS: Record<AilmentType, readonly Step[]> = {
  bath: [['dirty', 'sponge'], ['soapy', 'shower'], ['wet', 'dryer']],
  mud: [['mud', 'scrubber']],
  grime: [['caked', 'scrubber']],
  goo: [['sticky', 'shower'], ['soft', 'tweezers']],
  leaf: [['stuck', 'tweezers']],
  thorn: [['stuck', 'tweezers']],
  burr: [['stuck', 'tweezers']],
  scratch: [['sore', 'bandage']],
  tangle: [['tangled', 'brush']],
  flea: [['loose', 'tweezers']],
  cut: [['grimy', 'cotton'], ['clean', 'ointment'], ['creamed', 'bandage']],
  sting: [['stinger', 'tweezers'], ['swollen', 'icepack']],
  bump: [['swollen', 'icepack']],
  rash: [['itchy', 'ointment']],
  fracture: [['hurt', 'xray'], ['cracked', 'wrap']],
  fever: [['hot', 'thermometer'], ['checked', 'syrup']],
  tummy: [['achy', 'stethoscope'], ['heard', 'syrup']],
  red_eye: [['teary', 'eyedrops']],
  splinter: [['hidden', 'magnifier'], ['found', 'tweezers']],
};

/** Looking and listening never hurts: harmless on every stage they do not end. */
export const EXAM: readonly RubberTool[] = ['xray', 'thermometer', 'stethoscope', 'magnifier'];

/** The tools of the bath. While the bath is not done, it alone decides whether one of them is wrong. */
export const WASH: readonly RubberTool[] = ['sponge', 'scrubber', 'shower', 'dryer'];

/** 'all': nothing is wrong there. */
export const HARMLESS: Partial<Record<StageId, readonly RubberTool[] | 'all'>> = {
  dirty: ['scrubber'],
  soapy: ['sponge', 'scrubber'],
  wet: ['shower', 'scrubber'],
  sticky: ['sponge', 'scrubber', 'dryer'],
  soft: ['sponge', 'scrubber', 'shower', 'dryer'],
  loose: 'all',
  clean: ['cotton'],
  creamed: ['ointment'],
  swollen: ['tweezers'],
};
```

Khi ngón đang ở trên thú, chia làm hai nhóm: **vết điểm** (chưa xong, đang thức và trong tầm) và **`bath`** của lượt nếu chưa xong. Xét theo đúng thứ tự này:

1. Vết điểm nào hoặc `bath` có `V` với dụng cụ: làm việc trên **mọi** `V` cùng lúc (một nhát bàn chải ngang qua hai đốm bùn làm cả hai cùng nhỏ đi). Không phạt.
2. Chọn nhóm để xét sai: dụng cụ thuộc `WASH` và `bath` chưa xong thì **chỉ xét `bath`**; mọi trường hợp khác **chỉ xét vết điểm**.
3. Nhóm đó rỗng, hoặc có ít nhất một `-`: chỉ có hiệu ứng vui. Không phạt, không thưởng.
4. Toàn `X`: **sai**, khi ngón đã ở đó liên tục 0.8 s (`WRONG_DWELL_SEC`).

Nghĩa là: nhíp, lược, băng chạm trượt ra lông trống không bao giờ bị phạt. Vòi sen và máy sấy dùng sớm thì sai ở bất kỳ đâu trên người, trừ khi vòi sen đang ở trên `goo` còn dính. Bọt biển lướt qua lá hay gai lúc đang tắm không bao giờ sai; bọt biển lên bùn cũng vậy, chà bao lâu cũng chỉ là chưa ăn thua.

Bảng cho QA (`V` làm được, `-` vô hại, `X` sai). Khi `bath` chưa xong, bốn cột `WASH` chỉ theo bảng thứ nhất, trừ các ô `V` ở bảng thứ hai:

| `bath` đang ở | sponge | scrubber | shower | dryer | mọi dụng cụ khác |
|---|---|---|---|---|---|
| `dirty` | V | - | X | X | - |
| `soapy` | - | - | V | X | - |
| `wet` | X | - | - | V | - |

| Vết điểm đang ở | tweezers | sponge | scrubber | shower | dryer | bandage | brush | cotton | ointment | icepack | xray | wrap | thermometer | syrup | stethoscope | eyedrops | magnifier |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `mud` | X | bath | V | bath | bath | X | X | X | X | X | - | X | - | X | - | X | - |
| `caked` | X | bath | V | bath | bath | X | X | X | X | X | - | X | - | X | - | X | - |
| `sticky` | X | - | - | V | - | X | X | X | X | X | - | X | - | X | - | X | - |
| `soft` | V | - | - | - | - | X | X | X | X | X | - | X | - | X | - | X | - |
| `stuck` | V | X | X | X | X | X | X | X | X | X | - | X | - | X | - | X | - |
| `sore` | X | X | X | X | X | V | X | X | X | X | - | X | - | X | - | X | - |
| `tangled` | X | X | X | X | X | X | V | X | X | X | - | X | - | X | - | X | - |
| `covered` | X | bath | bath | bath | bath | X | X | X | X | X | - | X | - | X | - | X | - |
| `loose` | V | - | - | - | - | - | - | - | - | - | - | - | - | - | - | - | - |
| `grimy` | X | X | X | X | X | X | X | V | X | X | - | X | - | X | - | X | - |
| `clean` | X | X | X | X | X | X | X | - | V | X | - | X | - | X | - | X | - |
| `creamed` | X | X | X | X | X | V | X | X | - | X | - | X | - | X | - | X | - |
| `stinger` | V | X | X | X | X | X | X | X | X | X | - | X | - | X | - | X | - |
| `swollen` | - | X | X | X | X | X | X | X | X | V | - | X | - | X | - | X | - |
| `itchy` | X | X | X | X | X | X | X | X | V | X | - | X | - | X | - | X | - |
| `hurt` | X | X | X | X | X | X | X | X | X | X | V | X | - | X | - | X | - |
| `cracked` | X | X | X | X | X | X | X | X | X | X | - | V | - | X | - | X | - |
| `hot` | X | X | X | X | X | X | X | X | X | X | - | X | V | miệng | - | X | - |
| `checked` | X | X | X | X | X | X | X | X | X | X | - | X | - | miệng | - | X | - |
| `achy` | X | X | X | X | X | X | X | X | X | X | - | X | - | miệng | V | X | - |
| `heard` | X | X | X | X | X | X | X | X | X | X | - | X | - | miệng | - | X | - |
| `teary` | X | X | X | X | X | X | X | X | X | X | - | X | - | X | - | V | - |
| `found` | V | X | X | X | X | X | X | X | X | X | - | X | - | X | - | X | - |

`bath`: vết này chỉ có khi `bath` chưa xong, nên xem bảng thứ nhất. `mud` chỉ tồn tại khi `bath` còn `dirty`, nên với nó `sponge` luôn vô hại, còn `shower` và `dryer` sai như ở mọi chỗ khác lúc `dirty`. `V` của `scrubber` trên `caked` cần chỗ đó đã có xà phòng, chưa có thì vô hại; trên `mud` thì không cần gì. `miệng`: không xét tại vết, xem `syrup` ở mục 6. `hidden` (dằm chưa soi) không có dòng nào, vì chỉ `magnifier` với tới được nó.

Khi sai: Comfort -0.05, bé lắc đầu và rụt lại, dụng cụ nảy ra, tiếng "bụp" mềm, một bong bóng nghĩ trên đầu bé hiện icon dụng cụ **đúng** trong 1.6 s:

- **Sai theo vết điểm:** lấy vết gần ngón nhất. Icon là dụng cụ ở `STEPS` cho `stage` của nó; vết `covered` thì là dụng cụ `bath` đang cần.
- **Sai theo `bath`:** có `mud` hoặc `caked` trong tầm thì theo vết đó, không thì là dụng cụ `bath` đang cần. Không bao giờ chỉ sang lá, gai hay kẹo.
- **Dụng cụ `bath` đang cần:** `dirty` chưa đủ xà phòng là `sponge`; `dirty` đã đủ mà còn `mud` hoặc `grime` là `scrubber`; `soapy` là `shower`; `wet` là `dryer`.
- **`mud`:** luôn là `scrubber`. **`caked`:** `scrubber` nếu chỗ đó đã có xà phòng, không thì `sponge`.

Không phạt oan:
- Mỗi lần chạm (từ lúc đặt tới lúc nhấc ngón) bị phạt nhiều nhất **một** lần.
- Lần chạm đã làm được việc đúng thì không bị phạt nữa cho tới khi nhấc tay.
- Chạm sai dưới 0.8 s rồi nhấc: bé nghiêng đầu, tiếng "bụp" nhỏ, không trừ. Ấn thử rồi nhấc là cách trẻ nhỏ tìm hiểu (0.5 tới 1 s một lần), không phải lỗi.

## 6. Phòng khám: chín vết, mười dụng cụ

Mỗi dụng cụ là một động tác khác. `progress` là 0..1 trong stage hiện tại, giữ lại khi nhấc tay trừ chỗ ghi khác. Px đều nhân `k`.

| Vết | Các `stage` | Số việc |
|---|---|---|
| `cut` | `grimy` -(cotton)-> `clean` -(ointment)-> `creamed` -(bandage)-> `done` | 3 |
| `sting` | `stinger` -(tweezers)-> `swollen` -(icepack)-> `done` | 2 |
| `bump` | `swollen` -(icepack)-> `done` | 1 |
| `rash` | `itchy` -(ointment)-> `done` | 1 |
| `fracture` | `hurt` -(xray)-> `cracked` -(wrap)-> `done` | 2 |
| `fever` | `hot` -(thermometer)-> `checked` -(syrup)-> `done` | 2 |
| `tummy` | `achy` -(stethoscope)-> `heard` -(syrup)-> `done` | 2 |
| `red_eye` | `teary` -(eyedrops)-> `done` | 1 |
| `splinter` | `hidden` -(magnifier)-> `found` -(tweezers)-> `done` | 2 |

### `cotton`: lau nhẹ và chậm
- **Đo:** cộng quãng đường ngón đi được **bên trong tầm với**, đủ 200 px là xong. Đứng yên không tiến. Đi nhanh hơn 260 px/s thì quãng đường chỉ tính 35%.
- **Hình, tiếng:** bụi mất dần **theo thứ tự**: các vệt lem trước, hết khi `progress` tới 0.5; rồi các hạt nhỏ, hạt gần đầu bông trước; rồi các hạt to. **Hai hạt to nhất ở lại tới đúng lúc xong**, nên còn việc thì còn thấy bẩn. Đầu bông sẫm dần. Tiếng sột soạt mềm. Khi đi quá nhanh: bé nhăn mặt và kêu khẽ, không trừ Comfort.
- **Bé:** cắn môi, hơi rụt, thả lỏng khi xong.

### `ointment`: vẽ kem
- **Trên `cut` (`clean`):** 5 nút cách đều trên đoạn dài 0.18 đơn vị, tâm là tâm vết, nằm ngang theo màn hình (chiếu trục X màn hình lên mặt da). Xoay prop `cut_*` cho vết rách nằm đúng theo đoạn này. Ngón đi qua cách nút dưới 26 px thì nút có một chấm kem. (Bản đầu 18 px: vết nằm nghiêng thì vuốt một nhát hay sót nút đầu.) Sau nút đầu, mỗi nút tiếp theo chỉ ăn khi ngón đã đi thêm 8 px kể từ nút trước (cộng dồn qua các lần nhấc tay). `progress` = nút đã có / 5. Một đường vuốt ngang là xong; chấm từng nút cũng được, cùng luật với `rash` dưới đây.
- **Trên `rash` (`itchy`):** 7 nút: một ở tâm, sáu trên vòng tròn bán kính 0.075 đơn vị trên mặt da. Vẽ **đúng 7 nốt đỏ**, mỗi nốt là một nút; nốt nào bị cằm, tay hay đệm chân che thì dời sang chỗ trống gần nhất. Ngón đi qua cách nút dưới 26 px thì nút được phủ. Đủ 7 nút là xong. Chỗ đỏ mờ đi quanh nút đã phủ, nên người chơi thấy ngay chỗ còn sót. Hai cách làm đều phải chạy:
  - **chấm từng nốt:** đặt ngón trúng một nốt chưa có kem (cách tâm nốt dưới `CREAM_TAP_PX`, 12 px) thì nốt đó có kem ngay, không cần đi thêm quãng đường. Một cú chạm chỉ được một nốt; chấm lại nốt đã có kem thì không thêm gì;
  - **quệt:** sau nút đầu, mỗi nút tiếp theo ăn khi ngón đã đi thêm 20 px kể từ nút trước (cộng dồn qua các lần nhấc tay).
- **Hình, tiếng:** đốm `cream` nảy ra ở từng nút, tiếng "bẹp" nhỏ, cao dần theo nút. Xong thì các đốm tan vào lông trong 0.4 s (với `cut`: ở lại tới khi dán băng).
- **Bé:** mát, nhắm mắt cười.

### `bandage` trên `creamed`
Như trên `scratch`: chạm là dán.

### `icepack`: giữ yên
- **Đo:** `progress` tăng `dt / 2.6 s` khi tốc độ ngón dưới 40 px/s; nhanh hơn thì chỉ 30%.
- **Hình, tiếng:** cục u xẹp dần theo `progress` nhưng còn nhô rõ tới lúc xong mới phẳng hẳn, hơi lạnh toả quanh túi, tinh thể nhỏ lấp lánh. Mỗi giây một tiếng "ting" băng, bé rùng mình nhẹ rồi thả lỏng.
- Khi rê đi rê lại: túi đá lắc và nhíu mày, không có hơi lạnh, để người chơi hiểu cần giữ yên.

### `xray`: rê chậm dọc chi
- **Trục chi:** đoạn từ gốc xoay của `part` (vai) tới đỉnh lông xa gốc nhất. Chiếu điểm vết lên trục cho vị trí nứt `s`, kẹp trong 0.3..0.7.
- **Đo:** 5 nút cách đều trên trục, từ 0.15 tới 0.9. Nút nào cách tâm kính dưới 0.08 đơn vị (tối thiểu 30 px) thì tích thời gian; đủ 0.35 s thì sáng. Đủ 5 nút là xong. Rê quá nhanh thì không nút nào kịp sáng.
- **Cho QA:** `state()` của `fracture` có `limb`: hai đầu đường soi trên màn hình, đầu vai trước, đầu bàn chân sau. Chi thường gập hoặc nằm nghiêng, nên rê theo `limb`, không rê thẳng xuống.
- **Hình, tiếng:** trong kính thấy xương nền xanh; ngoài kính thú vẫn bình thường. Năm vạch nhỏ quanh viền kính sáng theo nút. Tiếng rù khẽ, mỗi nút một "tích". Xong: chỗ nứt loé vàng hai lần, "ting", rồi **vết nứt vẫn nhấp nháy mờ xuyên qua lông** suốt stage `cracked`.
- **Bé:** tò mò cúi nhìn chân mình.

### `wrap`: vuốt ziczac
- **Đo:** lấy khoảng cách có dấu từ ngón tới trục chi trên màn hình, chỉ khi ngón cách đoạn trục dưới 56 px. Mỗi lần ngón sang hẳn bên kia (đi từ quá 12 px bên này sang quá 12 px bên kia) là một vòng. Nhấc tay thì giữ số vòng; lần chạm sau, bên đầu tiên ngón vượt quá 12 px là bên xuất phát. Đủ 6 vòng là xong. Hai đường dự phòng, đều **cộng dồn cả khi nhấc tay**:
  - nhát ngắn không sang được bên kia: đi từ 18 px (`WRAP_STROKE_PX`) thì được nửa vòng, mỗi nhát một lần. Quấn toàn bằng nhát ngắn thì 12 nhát là xong;
  - vuốt dọc chi hay vòng vèo: cứ 160 px trong tầm (`WRAP_PATH_PX`) là một vòng.
- **Hình, tiếng:** mỗi vòng, băng trắng ngà lan thêm 1/6 chi, từ bàn chân lên vai. Tiếng vải "xoạt" theo mỗi vòng. Mép băng gọn, lông không đâm qua. Xong: `bone_ok` loé lên, `sticker` trái tim dán vào, bé tự hào nhìn chân.
- Từ lúc `hurt` tới khi `done`, bé co hẳn chân đó lên, không chống xuống; quấn xong thì đặt xuống lại. Riêng lúc `hurt`: thêm hai vạch đau đỏ cạnh bàn chân và cứ vài giây bé liếc nhìn chân mình, để trước khi soi X-quang đã biết chi nào đau. Ở level hai lượt (level 21), lượt chưa chữa được vết này thì bé **chỉ co chân**, chưa có vạch đau và chưa liếc: vạch đau nghĩa là "làm chỗ này ngay".

### `thermometer`: một hơi liền
- **Đo:** `progress` tăng `dt / 2.2 s` khi ngón trong tầm trán. Nhấc tay hoặc trượt ra thì **tụt với tốc độ gấp đôi**, nên phải giữ một hơi.
- **Hình, tiếng:** vạch đỏ (`level`) dâng theo `progress`, hơi nóng bốc trên đầu, tích tắc nhanh dần. Đầy: "ting!", số đo hiện bằng một mặt cười đỏ má, không hiện con số.
- **Bé:** đứng yên, mắt lé nhìn lên trán.

### `syrup`: đưa thìa tới miệng
- **Xét ở miệng, không xét ở vết.** Khi ngón cách `petMouth` dưới 44 px và lượt này còn `fever` hoặc `tummy` chưa xong:
  - có vết ở `checked` hoặc `heard`: đúng. Giữ 0.5 s là uống xong **một** vết (id nhỏ trước). Giữ tiếp 0.6 s thì thìa tự đầy lại và chữa vết kế.
  - không có, nhưng có `hot` hoặc `achy`: sai (chưa khám đã cho uống). Bong bóng nghĩ hiện `thermometer` hoặc `stethoscope`. **Trừ khi** ngón đang ở gần điểm nghe của `tummy` hơn gần miệng: đó là đưa thìa lên bụng, vô hại.
  - không còn vết nào như vậy: bé liếm mép, vô hại.
- **Chỉ tính sai khi thìa đã dừng** ở chỗ sai: chậm dưới 40 px/s (`SYRUP_STILL_PX_PER_SEC`). Nhanh hơn thế là còn đang trên đường, chưa tính gì, dù đi ngang vết khác.
- Trong vùng miệng chỉ xét ba dòng trên, bỏ qua mọi vết khác ở gần (mắt, má). Ngoài vùng miệng, `fever` và `tummy` không bao giờ nằm trong tầm với của siro: đưa thìa lên trán hay bụng là vô hại, bé há miệng để gợi ý. Điểm nghe bụng chỉ cách miệng 36 đến 45 px, nên hai vùng chồng lên nhau và phải so xem ngón gần bên nào hơn. Các vết khác theo bảng mục 5.
- **Hình, tiếng:** miệng há dần khi thìa cách dưới 100 px, ực một cái, siro cạn. Với `fever`: má và trán hết đỏ, hơi nóng tan. Với `tummy`: bụng hết phập phồng.
- **Bé:** nhăn mũi 0.3 s rồi cười, vì siro ngọt.

### `stethoscope`: dò tìm
- **Đo:** `d` là khoảng cách 3D từ điểm chạm tới điểm `dir` của vết. Dưới 0.07 đơn vị (tối thiểu 20 px) là trúng, tích thời gian, đủ 1.2 s thì xong; rời ra thì giữ nguyên tiến độ.
- **Hình, tiếng:** tiếng tim đập to và nhanh dần từ `d` = 0.16 về 0. Vòng tròn quanh đầu nghe nhịp theo tiếng: xám ở xa, hồng ở gần, đỏ tim khi trúng. Người chơi tắt tiếng vẫn dò được nhờ vòng này.
- Bụng `achy`: cả bụng phập phồng nhẹ và có xoáy nhỏ ở **tâm bụng**, không lộ đúng điểm.
- **Bé:** ngoan ngoãn nín thở, cười khúc khích khi dò lệch (nhột).

### `eyedrops`: canh lúc mở mắt
- Nhịp mắt khi `teary`: mở 1.3 s, nhắm 0.7 s, đều đặn, hai mắt cùng nhịp, bắt đầu bằng mở ở đầu lượt. Không ngẫu nhiên.
- **Đo:** mỗi lần đặt ngón trong tầm là một giọt; giữ yên thì cứ 1.0 s ra một giọt. Giọt chỉ vào **một** mắt, mắt gần ngón nhất chưa xong. Lúc giọt được nhỏ mà mắt đang **mở**: tính một. Đủ 3 giọt là xong mắt đó. Mắt nhắm: giọt lăn xuống má, không tính, không phạt, bé phì cười. Sau mỗi giọt trúng, mắt nhắm lại 0.6 s rồi nhịp chạy tiếp từ đầu pha mở.
- **Hình, tiếng:** giọt rơi 0.2 s, "tõm". Mỗi giọt trúng bớt một phần ba màu đỏ; đủ ba thì mắt trong và lấp lánh.

### `magnifier`: soi cho thấy
- **Đo:** dằm cách tâm kính dưới 0.10 đơn vị thì tích thời gian, đủ 0.7 s cộng dồn là thấy.
- **Hình, tiếng:** trong kính lông xẹp xuống, thấy da và dằm phóng to 1.4 lần. Ngoài kính, trong vòng 0.15 đơn vị quanh dằm, cứ 2.5 s có một nhịp lấp lánh rất nhẹ. Thấy rồi: "a ha" hai nốt, dằm nhô hẳn lên khỏi lông và **ở lại đó** khi bỏ kính ra.
- Khi còn dằm `hidden`, thỉnh thoảng bé liếc và ngọ nguậy đúng bộ phận có dằm.

Dụng cụ khám dùng ở chỗ không có gì vẫn vui: X-quang thấy xương khoẻ, ống nghe nghe tim đập đều, kính lúp thấy lông mượt, nhiệt kế hiện mặt cười xanh. Không đổi Comfort.

## 7. Comfort, thua, sao

- Bắt đầu 0.50. Mỗi việc xong cộng `0.60 / tổng số việc của cả level` (mọi lượt, cả vết còn ẩn). `bath` là ba việc. Kẹp trong 0..1.
- **Việc dài cộng dần theo phần đã làm** (`COMFORT_PARTS`): mỗi bước tắm chia 4 phần, `fleece` theo từng luống, `shed` theo từng hàng, `dull_shell` theo từng ô. Xong phần nào thì một tim bay lên từ chỗ ngón tay. Tổng của cả việc vẫn như trên, nên Comfort lúc xong không đổi; người làm chậm mà đúng thì không thua giữa chừng.
- Tụt `drain * DRAIN_SCALE` mỗi giây, chỉ trong `care`. Dừng khi tạm dừng, popup mở, tab ẩn, `move`, và khi không ngón nào chạm màn hình quá `DRAIN_IDLE_SEC` (M10_LEVELS mục 3), và **khi bàn tay làm mẫu đang hiện**: người đang xem cách làm không phải là người bỏ mặc bé. Level 1-3 có `drain` = 0.
- Không mốc nào khác làm đổi Comfort.
- **Thua** khi Comfort <= 0.001 trong `care`. So với 0.001 chứ không phải 0, vì trừ 0.05 mười lần từ 0.50 để lại số dư rất nhỏ. Level 1-3 vẫn thua được nếu sai 10 lần mà chưa xong việc nào.
- **Sao** tính theo Comfort lúc `care` cuối cùng kết thúc: từ 0.70 là 3 sao, từ 0.40 là 2 sao, còn lại 1 sao. Thắng luôn có ít nhất 1 sao.

Nghĩa là: Comfort cuối = 1.10 - (Comfort tụt theo thời gian) - 0.05 × (số lần sai). Người chơi đi đúng nhịp ước tính và không sai lần nào kết thúc từ 0.77 trở lên; thấp nhất là level 30.

## 8. Bảng cân bằng (`src/data/balance.ts`)

```ts
export const BALANCE = {
  // Comfort
  COMFORT_START: 0.5,
  COMFORT_GAIN_TOTAL: 0.6, // chia đều cho số việc của cả level
  COMFORT_PARTS: { bath: 4, fleece: 5, shed: 5, dull_shell: 5 }, // việc dài cộng dần theo từng phần bằng nhau, tổng của một việc không đổi
  COMFORT_WRONG: 0.05,
  COMFORT_LOSE_AT: 0.001,
  DRAIN_SCALE: 1, // núm chỉnh độ khó cả game
  DRAIN_IDLE_SEC: 8, // ngón cuối cùng rời màn hình chừng này thì Comfort ngừng tụt, chạm lại thì tụt tiếp
  STAR3: 0.7,
  STAR2: 0.4,

  // Thời gian làm mỗi vết, giây
  BRUSH_SEC: 2.4,
  BRUSH_RADIUS: 0.08, // đơn vị 3D: búi rối dưới răng lược xẹp trước
  BRUSH_SPOT_SEC: 0.7, // chải chừng này thì chỗ ngay dưới lược hết rối
  STILL_RATE: 0.5, // sponge và brush khi ngón đứng yên
  MOVE_PX_PER_SEC: 30, // nhân k
  BANDAGE_ANIM_SEC: 0.35,

  // Tắm cả người
  BATH_POINTS: 300,
  SOAP_RADIUS: 0.2, // đơn vị 3D
  SOAP_SEC: 0.17, // để một điểm ngay dưới ngón đầy từ 0 tới 1
  RINSE_RADIUS: 0.27,
  RINSE_SEC: 0.16,
  DRY_RADIUS: 0.26,
  DRY_SEC: 0.17,
  BATH_FLAT: 0.6, // trong phần này của bán kính thì đầy hết tốc độ
  BATH_FACING: 0.4, // chỉ đếm da nhìn về phía camera hơn chừng này (cosin); rìa bóng dáng thì bỏ
  BATH_ENOUGH: 0.9,
  BATH_EASE_FROM_SEC: 7, // chà thật tới đây mà chưa xong thì mức cần phủ bắt đầu giảm
  BATH_EASE_TO_SEC: 12, // tới đây thì còn BATH_ENOUGH_LEAST
  BATH_ENOUGH_LEAST: 0.65,
  BATH_SURE_SEC: 14, // từ đây, đã phủ BATH_SURE_COVER thì tự hoàn tất
  BATH_SURE_COVER: 0.35,
  // Tắm là tắm cả người: đỉnh đầu và trán (trên tầm mắt), đôi tai, từng chân sau, từng chân trước. Phần nào chưa được chạm tới chừng này số điểm của nó thì không bước nào xong
  BATH_PARTS: { crown: 0.5, ears: 0.15, leg: 0.3 },
  BATH_EARS_FROM: 30, // đôi tai hiện ra ít điểm đếm hơn chừng này (mèo, gấu trúc) thì không đòi: nhỏ quá, khó chạm trúng
  BATH_TOUCHED: 0.1, // một điểm coi là đã chạm tới khi dụng cụ làm ở đó được chừng này (0 tới 1)
  // Chân trước nằm sát bụng: nước và gió rộng hơn bọt biển, chà mỗi bụng cũng lan sang gần cả chân. Nên mỗi bước đòi một mức riêng:
  // `share` số điểm của chân được dụng cụ làm ít nhất `touched`. Tay vuốt rộng bình thường đạt sẵn từ 0,83 (bọt biển), 1 (vòi), 0,95 (máy sấy)
  BATH_ARM: { dirty: { touched: 0.1, share: 0.6 }, soapy: { touched: 0.4, share: 0.9 }, wet: { touched: 0.3, share: 0.8 } },
  BATH_SPREAD_SEC: 0.5,
  BATH_MISSED_FROM: 0.25,
  BATH_MISSED_SEC: 0.9, // chừng này mà phủ thêm chưa được BATH_MISSED_STEP thì chỗ sót sáng lên
  BATH_MISSED_STEP: 0.04,
  BATH_UNDER_SEC: 1.2, // vuốt chừng này mà không phủ thêm được: chỗ ngay dưới ngón cũng được xối, sấy, vì nước và gió rơi lệch khỏi ngón
  BATH_LAST_FROM: 0.7, // phủ tới đây thì phần còn lại sáng luôn, khỏi đợi: chỉ còn mép và góc, dễ tưởng là đã xong
  FOAM_CLEAR: 0.1, // bọt mỏng quanh vết khác
  LIGHT_HURTS: 0.6, // vết lộ dần mà đã lộ chừng này (0 tới 1) thì tính là đang đau: mặt nền thôi cười (mục 9)

  // Chỗ bẩn hơn
  MUD_PATH_PX: 260, // nhân k; nhát nào cũng tính, cộng dồn, không cần xà phòng
  SPONGE_VAIN_SEC: 1.2, // bọt biển chà trên bùn chừng này thì bé nghĩ tới bàn chải
  SCRUB_PATH_PX: 480, // nhân k
  SCRUB_SLOW_PX_PER_SEC: 150, // nhân k
  SCRUB_SLOW_RATE: 0.4,
  SCRUB_CHIPS: 5,
  SCRUB_SOAP_RADIUS: 0.12,
  SCRUB_SOAP_MIN: 0.5,
  GOO_SEC: 1.2,
  GOO_PX: 44, // nhân k

  // Tầm với. Đơn vị 3D, hoặc px nhân k với k = min(rộng, cao) / 360
  REACH: 0.16,
  REACH_MIN_PX: 30,
  TRACE_FROM_PX: 16, // nhân k; máy chậm: giữa hai khung ngón đi xa hơn chừng này thì khung đó được chơi thành từng bước 1/60 giây, theo đúng đường ngón đã đi
  RIM_PX: 8, // lúc tắm: ngón chạm chòm lông ngoài cùng (chóp tai), dưới đó không có da, thì tính là chạm vào trong chừng này
  PICK_PX: 34,
  FLEA_PX: 44,
  TREAT_PX: 60,
  TREAT_CALM_SEC: 0.9, // vừa xong vết cuối, tay còn đang vuốt dở thì chưa tính là đút bánh; cầm bánh từ nút thì được ngay
  PULL_PX: { leaf: 36, thorn: 52, burr: 72, goo: 72, stinger: 40, splinter: 30 },

  // Kích thước vết, đơn vị 3D
  MUD_RADIUS: 0.13,
  GRIME_RADIUS: 0.11,
  TANGLE_RADIUS: 0.12,

  // Phòng khám. Mọi *_PX nhân k
  COTTON_PATH_PX: 200,
  COTTON_FAST_PX_PER_SEC: 260,
  COTTON_FAST_RATE: 0.35,
  CREAM_CUT_LENGTH: 0.18,
  CREAM_CUT_DOTS: 5,
  CREAM_CUT_PX: 26, // 18 thì vuốt ngang một nhát hay sót nút đầu khi vết nằm nghiêng
  CREAM_CUT_STEP_PX: 8, // ngón phải đi thêm chừng này mới được nút kế, để chạm một cái không xong cả vết
  CREAM_RASH_RING: 0.075, // một nút ở tâm và sáu nút trên vòng này
  CREAM_RASH_PX: 26,
  CREAM_RASH_STEP_PX: 20,
  CREAM_TAP_PX: 12, // chạm thẳng vào nút trống gần hơn chừng này thì được kem ngay
  ICE_SEC: 2.6,
  ICE_STILL_PX_PER_SEC: 40,
  ICE_MOVE_RATE: 0.3,
  XRAY_DOTS: 5,
  XRAY_FROM: 0.15, // vị trí trên trục chi, 0 là vai
  XRAY_TO: 0.9,
  XRAY_RADIUS: 0.08,
  XRAY_MIN_PX: 30, // tay gập vào lòng, chấm cuối hay trượt khỏi ngón khi kéo thẳng xuống
  XRAY_DOT_SEC: 0.35,
  LIMB_PX: 56,
  WRAP_TURNS: 6,
  WRAP_SIDE_PX: 12,
  WRAP_PATH_PX: 160, // quãng đường cũng đổi được một vòng
  WRAP_STROKE_PX: 18, // nhát ngắn không sang bên kia: đi được chừng này là nửa vòng
  THERMO_PX: 46,
  THERMO_SEC: 2.2,
  THERMO_FALL_RATE: 2,
  SYRUP_PX: 44,
  SYRUP_SEC: 0.5,
  SYRUP_STILL_PX_PER_SEC: 40, // nhân k; nhanh hơn là còn đang trên đường, chưa tính sai
  SYRUP_REFILL_SEC: 0.6,
  TUMMY_REACH: 0.2,
  STETHO_NEAR: 0.16,
  STETHO_HIT: 0.07,
  STETHO_MIN_PX: 20,
  STETHO_SEC: 1.2,
  EYE_PX: 40,
  EYE_DROPS: 3,
  EYE_OPEN_SEC: 1.3,
  EYE_SHUT_SEC: 0.7,
  EYE_WINCE_SEC: 0.6,
  DROP_EVERY_SEC: 1,
  LENS_RADIUS: 0.1,
  LENS_SEC: 0.7,

  // Ngón cầm cán, không che đầu dụng cụ (tools/aim.ts)
  HOLD_FINGER_PX: 34, // từ mép đầu dụng cụ tới tâm ngón, ít nhất chừng này
  HOLD_EDGE_PX: 40, // ngón cách mép dưới màn hình chừng này thì đã sang hẳn bên phải dụng cụ; vòi sen, máy sấy: cách mép phải chừng này thì chỗ nước, gió đã tới tận mép

  // Sai dụng cụ
  WRONG_DWELL_SEC: 0.8,
  WRONG_BUBBLE_SEC: 1.6,

  // Bọ
  FLEA_SIT_SEC: 1.8,
  FLEA_SIT_ADD_SEC: 0.2,
  FLEA_SIT_MAX_SEC: 4,
  FLEA_HOP_SEC: 0.35,
  FLEA_CLEAR: 0.16,

  // Nhịp màn hình
  INTRO_SEC: 1.2,
  MOVE_SEC: 1.7,
  MOVE_COVERED_AT_SEC: 0.95,
  MOVE_REVEAL_ADD_SEC: 1.2, // khi vết ẩn vừa hiện ra ở việc cuối của lượt
  SAY_SEC: 2.8, // bong bóng của Quack
  SAY_MIN_SEC: 0.6,
  SAY_LETTERS_PER_SEC: 60,
  QUEST_READ_SEC: 1.3, // đầu level: mỗi dòng nhiệm vụ mở chữ chừng này rồi tới dòng kế
  QUEST_TOUCH_SEC: 3, // mở bằng tay
  QUEST_NEWS_SEC: 2.6, // tự mở khi có dòng mới
  QUEST_DONE_SEC: 1.7, // dòng vừa xong còn hiện chữ
  REVEAL_DELAY_SEC: 0.3,
  WIN_PRESENT_SEC: 0.9, // phụ kiện rơi xuống
  WIN_SKIP_SEC: 1.6, // từ lúc thắng tới đây mọi cú chạm bị bỏ qua: tay còn đang vuốt dở việc cuối
  AFTER_PRINT_SEC: 0.7, // ảnh "After" chụp sau khi phụ kiện bắt đầu rơi chừng này
  WIN_CARD_DELAY_SEC: 2.4,
  LETTER_SEC: 1.5, // trang đoàn tụ mở chừng này thì thư rơi xuống
  LOSE_CARD_DELAY_SEC: 1.6,

  // Gợi ý khi người chơi không làm được việc gì
  HINT_TUTORIAL_SEC: 3, // level có dụng cụ chưa từng dùng
  HINT_SOFT_SEC: 8,
  HINT_STRONG_SEC: 14,
  HINT_HAND_SEC: 20, // level nào cũng vậy: tới đây thì bàn tay làm mẫu
  HINT_CALM_SEC: 0.4, // ngón rời màn hình chừng này thì bàn tay mới hiện
  HAND_MORE: 1.3, // bàn tay làm mẫu luôn làm quá mức game đòi chừng này lần (mục 11)
  HINT_LEAN_SEC: 4, // vừa phải nhờ bàn tay ở bước trước

  GARDEN_SLOTS: 12,
} as const;
```

Không còn dùng: `NAME_CARD_SEC` (thẻ tên đã thay bằng bong bóng của Quack), `SPONGE_SEC`, `SHOWER_SEC`, `DRYER_SEC` (thay bằng nhóm tắm cả người), `MUD_SEC`, `MUD_STAY_SEC` (bùn nay đo bằng quãng chải), `QUEST_OPEN_SEC` (thay bằng `QUEST_READ_SEC`). Mô phỏng trên giấy với tốc độ người chơi phân tán rộng cho tỉ lệ thua lần đầu dưới 3% ở mọi level. Đây là ước tính, chưa phải số đo.

## 9. Cảm xúc của thú

Nét mặt nền theo Comfort. Chuyển mức trong 0.4 s; muốn xuống mức thấp hơn phải tụt quá ngưỡng 0.03 để mặt không nhấp nháy.

| Comfort | Mắt | Mày | Miệng | Thân |
|---|---|---|---|---|
| < 0.25 kiệt sức | mí +40°, giọt lệ mỗi 2.5 s | xếch lên ở giữa 20° | `mouth_sad` | đầu cúi 10°, run nhẹ |
| 0.25 - 0.55 buồn | mí +28°, nhìn xuống | xếch 12° | `mouth_sad` | đầu cúi 5°, thở chậm |
| 0.55 - 0.80 đỡ hơn | mí +8°, nhìn theo ngón tay | thẳng | `mouth_smile` | ngồi thẳng |
| >= 0.80 vui | mở to, chớp mắt | nhướn 6° | `mouth_open` | lắc lư |

Khi còn `red_eye` thì mí không quá +10° để người chơi còn thấy mắt mà nhỏ thuốc.

Mắt **nhắm hẳn** mà không cười (mắt cay theo nhịp, nước xối lên đầu, thở ra khi xông mũi, ho, ngủ khi thua) thì không vẽ mí phẳng (nhìn như hốc mắt trống) mà vẽ **một đường mí cong xuống**, đậm, hai đuôi mắt chếch lên: là đường của mắt cười lật ngược. Mí hạ xuống tới nửa chừng rồi mới thành đường, đường đang thẳng thì cong dần; từ mắt cười sang nhắm hẳn thì đường cười duỗi thẳng rồi cong xuống, mắt không mở ra ở giữa. Chớp mắt thường (0,1 s) vẫn chỉ là mí. Lông quanh mắt đen tuyền (gấu trúc đen) thì đường ấy màu sáng, lông nào khác cũng nâu đậm, cả khi cười. Ngủ khi thua thì mắt cay cũng nhắm luôn, không theo nhịp nữa.

**Còn vết đau chưa chữa thì mặt nền không cười**, dù Comfort cao tới đâu: Bobo không vào phòng khám với cánh tay gãy và nụ cười. Phản ứng ngắn khi một việc vừa xong, và phản ứng theo vùng khi được tắm, thì vẫn được vui.

- Vết đau: `thorn`, `scratch`, `cut`, `sting`, `bump`, `fracture`, `fever`, `tummy`, `red_eye`, `splinter`. Các loại khác không làm bé hết cười.
- Bắt đầu tính từ lúc nào, theo ba kiểu ở mục 5: vết thường và vết **bị che** thì từ đầu level, kể cả vết của lượt sau; vết **ẩn** thì từ lúc hiện ra; vết **lộ dần** thì từ lúc lộ tới 0.6 (`LIGHT_HURTS`), tức là giữa lúc sấy chỗ đó, không đợi tắm xong.
- Vết chỉ lộ thêm chứ không mờ đi, nên mặt đổi đúng một lần, mềm trong 0.4 s như mọi lần chuyển mức.

### Phản ứng chung

Đè lên mặt nền rồi trả về. Phản ứng riêng của từng dụng cụ phòng khám ở mục 6.

| Sự kiện | Phản ứng | Dài |
|---|---|---|
| Đang chà, chải, bôi đúng một vết | nhắm mắt cười (`eyeHappy`), nghiêng đầu về phía ngón tay. Riêng `bath` theo bảng vùng bên dưới | tới khi dừng |
| Đang sấy đúng | nheo mắt (mí +45°), tai bay ngược hướng gió | tới khi dừng |
| Đang kéo gai, quả ké, ngòi, dằm | một mắt nhắm, mày nhíu, người nghiêng theo lực kéo | tới khi ra hoặc thả |
| Gỡ xong, dán xong | `mouth_open`, nhún một cái, tim bay | 0.7 s |
| Một `mud`, `grime` hay `goo` `done` | nhìn chỗ vừa sạch, nhướn mày, lấp lánh ở đó | 0.6 s |
| Vết ẩn hiện ra | giật mình nhẹ, nhìn xuống chỗ đó rồi nhìn người chơi | 0.8 s |
| Tắm xong, vết đã lộ rõ | không giật mình: nhìn xuống vết rồi nhìn người chơi | 0.8 s |
| Sai dụng cụ | lắc đầu hai nhịp **cân nhau**, mỗi bên 22°, lúc nào cũng thấy cả hai mắt; `mouth_sad`. Cả sáu loài như nhau | 0.7 s |
| Bọ nhảy sang chỗ mới | liếc theo con bọ, giật tai | 0.4 s |
| Không ai chạm 8 s | nhìn về phía một vết chưa xong rồi nhìn người chơi | 1.5 s |
| Vào `treat` | mắt mở to dán theo cái bánh, miệng há khi bánh ở gần | hết phase |
| Thua | ngáp (`mouth_open` với mí +50°), rồi nhắm hẳn, thở đều, "z z" | tới khi đổi màn |

### Khi được tắm, theo từng vùng

Vùng là node lông ở điểm chạm: dưới ngón với bọt biển và bàn chải, chỗ nước, gió trúng với vòi sen và máy sấy. Làm trên cùng một vùng 0.5 s thì phản ứng bắt đầu, giữ tới 0.4 s sau khi ngón rời đi, rồi chuyển mềm sang vùng mới. Tiếng kêu của bé cách nhau ít nhất 2.5 s.

**Ngón giữ yên thì dụng cụ vẫn phải nằm trên đúng vùng đó**, trong mọi khung hình, và vết ở đó vẫn xong với tốc độ bình thường. Đây là điều kiện quan trọng nhất. Trong khuôn khổ đó, phản ứng được đẩy vùng đang làm lệch khỏi điểm chạm tối đa:

| Vùng | Lệch tối đa | Ở 540×960 | QA đo được (lượt 6) |
|---|---|---|---|
| đầu | 40·k px | 60 px | 43-49 px; vết ở đầu trôi tới 36·k px |
| tai | 30·k px | 45 px | 30-41 px |
| chân sau, lúc đạp | 20·k px | 30 px | 23-26 px |
| chân trước | 12·k px | 18 px | 12-13 px |
| bụng, ngực | 12·k px | 18 px | 2-6 px |


| Vùng | Bôi xà phòng, kỳ cọ | Xả nước | Sấy |
|---|---|---|---|
| đỉnh đầu, gáy (`head`) | nhắm mắt cười, **rướn gáy lên theo ngón**, đầu ngả dần ra sau | nhắm tịt, mím miệng, tai cụp, nước chảy qua mũi rồi phì một cái | tóc bông dựng ngược, lắc đầu nhẹ |
| tai (`ear_*`) | tai giật hai cái rồi mềm ra, đầu nghiêng về phía đó, nhắm **một** mắt | tai gập lại che lỗ tai | tai bay phần phật |
| bụng, ngực (`body`) | **cười khúc khích**: `mouth_open`, bụng rung, người hơi gập xuống | thở phào, vai thả lỏng | lông xù, cúi nhìn bụng mình ngạc nhiên |
| chân trước (`arm_*`) | nhấc chân đó lên 8° cho mình kỳ | rũ chân hai cái | xoè ngón |
| chân sau (`leg_*`) | **chân đạp nhẹ theo nhịp kỳ** như khi được gãi đúng chỗ | co ngón chân | duỗi dài khoan khoái |

Nét riêng: puppy đạp chân sau mạnh nhất; pug khò khè khi được kỳ gáy; kitten rù rù khi kỳ tai, nhăn mặt khi xả đầu; bunny mũi động thật nhanh khi kỳ bụng; panda ôm bụng cười; fox quẫy đuôi khi kỳ gáy.

Cuối mỗi bước: đủ xà phòng thì bé đội một chỏm bọt trên đầu và hắt xì ra một bong bóng; xả xong thì **rũ nước** ba nhịp, giọt bắn ra ngoài; sấy xong thì lông bung ra một cái "pòm", lấp lánh khắp người.

### Theo loài

Thú bốn chân ngồi **chống hai chân trước**, nên không bao giờ nhấc cả hai cùng lúc, trừ thỏ khi nhảy mừng thắng. Chỉ gấu trúc giơ được hai tay.

| Loài | Lúc yên (luôn có, cả khi buồn) | Khi buồn | Thắng | Vuốt ve |
|---|---|---|---|---|
| `puppy` | thở lè lưỡi khi Comfort từ 0.55, đuôi quét sàn | tai cụp sát, rên khẽ, đuôi im | giơ **một chân trước** bắt tay, đuôi vẫy tới lắc cả mông | dụi trán vào ngón tay |
| `pug` | nghiêng đầu, khịt mũi, đuôi xoắn rung | trán nhăn thêm, mắt long lanh, ngồi bệt hẳn | lắc mông và đuôi xoắn, nghiêng đầu hai bên, lè lưỡi | ngả người sang bên, khò khè |
| `kitten` | chóp đuôi phẩy, chớp mắt chậm, tai xoay riêng từng bên | tai ép ngang, đuôi quấn chặt, người thấp xuống | duỗi **một chân trước** vẫy, đuôi dựng đứng, chớp mắt chậm | rù rù, dụi má |
| `bunny` | mũi động đậy liên tục, thỉnh thoảng một tai xoay | tai rạp ra sau, thu mình thấp, mũi động chậm lại | **nhún hai chân sau** nhảy tại chỗ, xoay nhẹ trên không, tai tung | tai mềm ra, mắt lim dim |
| `panda` | lắc lư, gãi bụng | vai sụp, hai tay ôm bụng | giơ **cả hai tay**, lắc sang hai bên | ôm lấy ngón tay |
| `fox` | tai quay theo ngón, đuôi phẩy chóp trắng | đuôi quấn quanh chân, tai hạ | chúi ngực xuống kiểu rủ chơi, **quẫy đuôi to**, rồi ngồi dậy | nghiêng cổ, đuôi quét chậm |

Đi kèm: thở, chớp mắt mỗi 2-5 s. Không lúc nào bé đứng hình. Khi chân đang quấn bột, động tác thắng dùng chân kia.

## 10. HUD

Kích thước theo px CSS trên màn 360 px, nhân `k` nhưng không quá 1.5 lần. Cộng thêm vùng an toàn (`env(safe-area-inset-*)`). Phong cách: bo tròn lớn, nền kem `#FFF6EC`, viền hồng
đào, bóng mềm, chữ nâu `#6B4A3A`, Fredoka. Vùng chạm nhỏ nhất 44 px. Ở phòng khám, viền khay và popup đổi sang bạc hà `#8ED3C0`; mọi thứ khác giữ nguyên.

**Màn dọc**

```
+--------------------------------+
| [♥ comfort =====*===*=]   (II) |  cao 56
|    (o) (o Cool the bump) (o)   |  hàng nhiệm vụ, luôn một dòng, icon 32
|                                |
|              THÚ               |
|                                |
| <vịt> (Ouch! Mango has a few…) |  Quack, một dòng, 2.8 s, giữa chân bé và khay
|  [ khay: 2 đến 6 dụng cụ ]     |  cao 84
+--------------------------------+
```

**Màn ngang**: nút dừng ở góc trên trái, dưới đó là danh sách nhiệm vụ; thanh Comfort ở giữa trên, rộng tối đa 320; khay là cột bên phải, một cột nếu đủ cao, không đủ thì hai cột; Quack ở góc dưới trái, trong dải bên cạnh bé. Thú vẫn ở giữa màn hình.

- **Thanh Comfort**: icon `heart` bên trái, hai vạch mốc ở 40% và 70% kèm sao nhỏ. Màu theo mức: hồng `#FF7FA3` từ 0.55, cam `#FFB05C` từ 0.25, đỏ san hô `#F2685F` dưới 0.25 kèm nhịp đập.
  Tăng thì nảy và có tim bay từ vết về thanh; giảm vì sai thì rung.
- **Nhiệm vụ** (`quests`, thay cho chấm vết): mỗi nhiệm vụ một icon **loại vết** và vài chữ. Icon `leaf` và `goo` lấy màu theo `tint` của vết: mứt thì tím, caramel thì cam. Hàng nhiệm vụ xếp theo thứ tự làm ở mục 5: gỡ, chải bùn, tắm, chữa; nhiệm vụ của vết ẩn ở cuối.
  - **Dọc: luôn đúng một hàng**, không bao giờ mở thành nhiều dòng đè lên bé. Bình thường là các icon tròn 32 px, viền là vòng tiến độ (số việc xong / số việc của nhiệm vụ; bước tắm đang dở tính theo `progress`).
    Nhiệm vụ đang được nói tới thì icon của nó **nở ngang thành viên thuốc có chữ**, các icon khác giữ nguyên, rồi thu lại. Mỗi lúc chỉ một viên nở:
    - vào level: đọc lần lượt từng nhiệm vụ từ trái sang, mỗi cái 1.3 s (`QUEST_READ_SEC`);
    - xong một nhiệm vụ: chính nó nở ra ngay, viên thuốc đổi sang nền bạc hà, chữ vẫn đọc rõ (**không gạch ngang**), dấu tích to phủ lên icon rồi thu về góc, một tiếng chuông, 1.7 s;
    - khúc ngoặt: Quack nói trước. Nhiệm vụ vừa xong hiện dấu tích, khoảng 1.7 s sau mới tới nhiệm vụ mới, giữ 2.6 s. Những cái đang chờ đọc thì bỏ qua;
    - chạm vào một icon: icon đó, 3 s; chạm lại thì thu ngay. Muốn đọc hết thì mở `Paused`.
  - **Không cướp cú chạm của bé.** Hàng nhiệm vụ không phải nút của trình duyệt; game tự so toạ độ với khung thật của từng icon, nới thêm 3·u hai bên, 8·u phía trên và chỉ 2·u phía dưới. Ngoài vùng đó là của bé. Vuốt bắt đầu trên icon rồi đi ra thì từ chỗ ra là của bé. Đúng ở mọi cỡ màn (`u` = `k`, tối đa 1.5).
  - Ngang: danh sách có chữ nếu dải trái rộng từ 125 px, không thì như màn dọc nhưng xếp thành cột.
  - Nhiệm vụ của lượt sau mờ 50% tới khi chuyển phòng.
  - Nhiệm vụ gồm toàn vết ẩn không tồn tại cho tới khúc ngoặt, kể cả khi vết đã lộ mờ từ lúc xối; lúc đó dòng nhiệm vụ trượt vào cuối hàng và nảy.
- **Khay**: nút bằng nhau, màn dọc cạnh ô = `(w - lề an toàn trái phải - 32u - 6u(n-1)) / n`, tối đa 64u, tối thiểu 44 px; 6 món ở 360 px thì mỗi nút gần 50. Khung khay 20u, chừa 6u mỗi bên. Chỉ có icon, không chữ. Món đang chọn nhô lên 8 px, to 1.12 lần, viền hồng đậm. Cả khay kể viền không bao giờ rộng hơn màn hình trừ lề an toàn.
  **Xếp theo thứ tự cần làm** (mục 5), ở mọi level: màn dọc trái sang phải; màn ngang trên xuống, hai cột thì hết hàng trên mới tới hàng dưới. Gỡ trước, rồi rửa, rồi lần lượt từng nhiệm vụ, trong mỗi nhiệm vụ theo từng bước của vết; vết ẩn xếp sau. Món thừa (từ level 15) nằm cạnh món dễ nhầm với nó, không bao giờ đứng đầu.
  Cứ dùng món trái nhất còn việc thì đi hết khay một lượt là xong. Năm level phải cầm lại một món đã dùng: `tweezers` ở level 4, 9, 25 (khúc ngoặt lộ thêm gai, bọ, dằm) và `scrubber` ở level 24, 30 (có cả bùn lẫn bẩn khô). Luật xếp nằm ở `tests/tray_order.mjs`; `tests/check_levels.mjs` báo lỗi khi khay hay nhiệm vụ sai thứ tự.
  **Cả khung khay nhận chạm:** chạm vào khe hay viền là chọn dụng cụ gần nhất.
  Khi **mọi** việc của một dụng cụ trong lượt đã xong thì nút có dấu tích xanh, vẫn bấm được. Riêng `sponge` có dấu tích ngay khi cả người đủ xà phòng, dù còn bùn chưa chải: phần của bọt biển đã xong. Món thừa không bao giờ có dấu tích.
- **Quack**: ảnh render của model `duck`, cao 64 px, nhún khi nói. Câu `hello` có thêm dòng nhỏ `Level N · tên bé` ở trên.
  - Dọc: lời nói **đúng một dòng**, nằm trong dải giữa chân bé và khay, không đè lên bé. Câu dài quá thì chữ tự nhỏ lại cho vừa.
  - Ngang: ở góc dưới trái, nằm gọn trong dải bên cạnh bé, xuống dòng theo bề ngang của dải.
  - Hiện 2.8 s. Không chặn chạm: ngón chạm đâu trên màn hình cũng làm việc như thường; cú chạm đầu cho hiện hết câu, cú sau (từ 0.6 s) đóng bong bóng. Câu mới thay câu cũ, không xếp hàng.
- **Khung hình an toàn**: trong mọi cỡ màn, cả con thú kể cả tai và mép trước của bồn hoặc bàn phải nằm giữa mép dưới của HUD trên và khay. Màn dọc chừa 90·u phía trên, và ô khay + 42·u phía dưới (khay cộng dòng của Quack). Màn ngang chừa 56·u phía trên. Không đủ chỗ thì lùi hoặc dời camera, không để HUD đè lên tai.
- **Chạm sát nút.** Cú chạm bắt đầu trên bé, dù sát nút dừng hay sát khay tới đâu, vẫn là của bé.
- **Nút dừng**: mở popup "Paused" với công tắc Sound, công tắc Music, danh sách nhiệm vụ có chữ, và ba nút `Resume`, `Restart` (từ lượt 1), `Garden`. **Đang chơi thì đây là đường duy nhất về Khu vườn**: trên HUD không có nút về vườn, vì nó nằm sát thanh Comfort và chạm nhầm là mất cả level. Bưu thiếp vẫn có nút `home`. Bỏ dở level không phát `win` hay `lose`.
- **Móc cho QA**: mỗi nút DOM có `data-ui`: `home` (chỉ trên bưu thiếp), `pause`, `resume`, `restart`, `garden`, `sound`, `music`, `next`, `retry`, `play`, `care-again`, `help` (nút trên bưu thiếp), `reunion-next`. Ngoài ra: `ending` (thẻ thắng); `letter` (thư của L.); `quests` (cả hàng, có class `open` khi có một viên đang nở); `stars` với `data-value="1..3"`; `thought` với `data-tool="<id>"`; `hand` với `data-tool="<id>"`;
  `quack` với `data-line="hello|twist"`; `postcard` và `reunion` với `data-chapter="0..4"`; mỗi nhiệm vụ `quest` với `data-index` và `data-done`, đang nở thì có class `peek`. Hàng nhiệm vụ không nhận sự kiện DOM: muốn biết cú chạm rơi vào đâu thì xem `peek`, đừng xem `event.target`.

Chữ cố định trong game: `Level N`, `Paused`, `Resume`, `Restart`, `Garden`, `Sound`, `Music`, `Help!`, `All better!`, `Next`, `needs a little rest`, `Try again`, `Play`, `Care again`, `New friend!`, `Before`, `After`, `Chapter N`. Còn lại lấy từ `LEVELS` và `CHAPTERS`. Không chữ nào khác.

## 11. Hướng dẫn

Bàn tay trắng trong mờ, diễn thao tác thật bằng dụng cụ mờ; không có chữ, không khoá thao tác. Người chơi chạm đâu cũng tắt bàn tay ngay.

**Bài dạy gắn với dụng cụ, không gắn với số level.** Khoá bài là id dụng cụ, cộng bốn khoá riêng: `grime`, `goo`, `flea` (nhíp trên bọ), `rash` (kem trên mảng đỏ), cộng `treat`. **Bàn tay luôn chỉ việc kế tiếp**, tức việc đầu tiên theo thứ tự khay (định nghĩa ở cuối mục). Đã học hay chưa chỉ quyết định **chỉ bằng cách nào và sớm tới đâu**, không bao giờ đổi việc nào được chỉ trước. Vì vậy bài mới chờ tới lượt nó: level 6 và 8 gỡ lá xong mới dạy lược và X-quang, level 11 xoa xà phòng và xả xong mới dạy xối kẹo. Khoá được đánh dấu đã học khi người chơi
hoàn thành việc đầu tiên bằng nó, và được lưu.

**Bàn tay luôn làm quá mức game đòi 1.3 lần** (`HAND_MORE`): quãng đường, thời gian giữ, số vòng, số lần. Người chép hụt một chút thì vẫn xong việc trong một lần. Mọi con số của động tác ở `src/data/gestures.ts`, tính ra từ bảng mục 8, không ghi riêng ở đâu khác. `node tests/hand_check.mjs` diễn lại từng động tác theo luật của dụng cụ và báo lỗi khi có động tác nào quá dưới 1.25 lần; đổi số cân bằng thì chạy lại nó. Kéo tới gần mép màn hình thì phần còn lại đi lên hoặc xuống; gai (`quill`) gần mép thì đòi ít đi, để bàn tay vẫn còn chỗ làm quá.

| Khoá | Bàn tay làm gì trên vết |
|---|---|
| `sponge` | chạm nút ở khay, rồi **vuốt dài hình chữ S khắp người**, từ đỉnh đầu xuống ngực, bụng, hai chân, để lại vệt bọt mờ. Đi theo `todo`, nên lần diễn sau chỉ vào chỗ còn thiếu |
| `shower`, `dryer` | tay cầm ở cán; nước, gió đi như `sponge`, vuốt dài từ trên xuống |
| `scrubber` | bài của `mud`: chạm nút ở khay, rồi chải ba bốn nhát dài ngang qua đốm bùn. Không vẽ vòng tròn "chà tại chỗ" |
| `grime` | chỗ đó chưa có xà phòng thì chỉ `sponge` lên đó trước; có rồi thì `scrubber` chà nhanh, ngắn, qua lại |
| `goo` | mang `shower` tới cho nước trúng kẹo, giữ; rồi mang `tweezers` tới, kéo một đường dài |
| `brush` | chạm nút ở khay, rồi chải qua lại |
| `tweezers` | đặt lên vật, kéo ra ngoài |
| `flea` | chạm con bọ |
| `bandage` | chạm một cái |
| `cotton` | vuốt qua lại **chậm**, biên độ nhỏ |
| `ointment` | một đường ngang chậm dọc vết |
| `rash` | vẽ một vòng xoắn ốc từ tâm ra |
| `icepack` | đặt xuống, đứng yên, một vòng tròn đầy dần quanh ngón |
| `thermometer` | đặt lên trán, đứng yên, vòng tròn đầy dần |
| `xray` | rê chậm từ vai xuống bàn chân |
| `wrap` | ziczac ngang qua chân, đi dần lên |
| `syrup` | mang thìa từ khay tới miệng, dừng ở đó |
| `stethoscope` | rê một vòng trên bụng, dừng lại **ở tâm bụng** rồi nhấc: không chỉ đúng chỗ |
| `eyedrops` | chạm bốn cái, cách nhau vừa đủ để mắt kịp mở lại sau cái nhăn; một cái rơi trúng lúc nhắm thì vẫn đủ ba giọt |
| `magnifier` | rê chậm trên bộ phận có dằm, dừng |
| `treat` | kéo bánh tới miệng |

Khoá `mud` cũ bỏ đi. `grime` phải có khoá riêng: người chơi đã học `scrubber` từ level 1, không có khoá này thì level 14 không còn bài dạy nào về "xà phòng trước, chải sau".

**Thứ tự ở level 1:** mỗi lúc chỉ một món, đúng thứ tự khay `scrubber`, `sponge`, `shower`, `dryer`. Bốn việc, mỗi việc một món và một động tác. Người chơi bôi xà phòng trước thì cũng đúng và không bị trừ: bàn tay và nút sáng vẫn chỉ `scrubber` tới khi hết bùn, rồi mới tới món kế.

**Khay của level 1 khi chưa thắng lần nào:** nút của dụng cụ tới lượt có viền sáng và nhún nhẹ; các nút chưa tới lượt mờ còn 55% nhưng **vẫn bấm được** và đúng sai như thường. Nút đã có dấu tích, đang cầm, hoặc đang được bong bóng nghĩ nhắc tới thì không mờ. Thắng level 1 rồi thì không bao giờ hiện lại, kể cả khi chơi lại level 1.

**Đủ xà phòng mà còn bẩn** (`mud` hoặc `grime`), ở **mọi** level kể cả khi đã học hết: vết còn lại nhấp nháy và nút `scrubber` ở khay nảy nhẹ **ngay lập tức**, lặp lại tới khi cầm bàn chải. Cùng lúc đó nút `sponge` có dấu tích. Thêm 3 s (`HINT_TUTORIAL_SEC`) vẫn chưa làm được gì thì bàn tay chải thử trên vết gần nhất. Đây là chỗ duy nhất gợi ý lộ dụng cụ sớm, vì cả người đã trắng bọt nên người chơi dễ tưởng là xong. Người đi theo khay chỉ gặp lúc này với `grime`; với `mud` thì chỉ khi bôi xà phòng trước.

**Việc kế tiếp** = việc làm được ngay (tính cả dằm `hidden`) của dụng cụ đứng trái nhất trong khay còn việc; cùng dụng cụ thì id nhỏ trước. Ngoại lệ duy nhất là lúc đủ xà phòng mà còn bẩn, ngay trên đây: vết bẩn nặng đi trước mọi việc khác. Bong bóng nghĩ khi dùng sai không theo luật này mà theo chỗ ngón chạm (mục 5).

Các lúc khác, khi người chơi không làm được việc đúng nào. **Mọi mốc tính từ lần cuối có việc nhích lên**, không phải từ lần chạm cuối: chạm mãi mà không được gì thì đồng hồ vẫn chạy. Ngón đang ở trên màn hình thì bàn tay không hiện; nhấc ra 0.4 s (`HINT_CALM_SEC`) thì hiện, chạm xuống là tắt ngay.

- Việc kế tiếp có khoá chưa học: bàn tay diễn bài đó gần như ngay, khoảng 1 s sau lần chạm cuối, ở level nào cũng vậy.
- Việc kế tiếp đã học, nhưng level có ít nhất một khoá chưa học lúc bắt đầu: sau 3 s, bàn tay chỉ việc kế tiếp.
- Level khác, sau 8 s: vết của việc kế tiếp nhấp nháy và bé nhìn về đó; nếu là `bath` thì dải vàng chạy qua cả vùng chưa phủ. Không lộ dụng cụ.
- Level khác, sau 14 s: nút của việc kế tiếp nhún nhảy.
- Level khác, sau 20 s (`HINT_HAND_SEC`): bàn tay làm mẫu việc kế tiếp. Không ai phải ngồi mãi mà không biết làm gì, kể cả với việc đã học.
- **Câu đố gặp lần đầu:** bàn tay hiện ngay ở mỗi động tác mới, không chỉ ở bước một. Tìm vi trùng có hai động tác: soi kính, rồi chạm lọ; tìm ra vi trùng là bàn tay chỉ lọ ngay. Các bước lặp lại đúng động tác vừa dạy thì vẫn để người chơi nghĩ (6 s nhún, 12 s bàn tay).
- **Vừa phải nhờ bàn tay thì bước sau nó tới sớm:** bước trước chỉ xong sau khi bàn tay hiện ra vì chờ lâu (20 s ở việc thường, 12 s ở câu đố, 3 s lúc đủ xà phòng mà còn bẩn), thì bước này bàn tay hiện sau 4 s (`HINT_LEAN_SEC`), ở mọi level. Tự làm được một bước mà không cần nó thì về nhịp thường. Bài dạy lần đầu, vốn hiện ngay, và bàn tay 3 s của level có khoá mới không tính là "phải nhờ": ai cũng gặp hai cái đó, tính vào thì câu đố lộ lời giải ngay từ bước hai.

"Bị che" được dạy bằng chính lần sai: chạm băng lên vết `covered` thì bong bóng nghĩ hiện icon dụng cụ mà `bath` đang cần. Gợi ý không bao giờ nhắc tới vết ẩn, vết đang lộ dần hay vết ngủ.

## 12. Nhịp kể chuyện, đút bánh, thắng, thua

**Bưu thiếp.** Chỉ mở từ `Next` trên thẻ thắng và `Play` trong vườn. `Restart`, `Try again`, `Care again`, mở game và `startLevel` gọi trực tiếp đều vào thẳng level.
- Thẻ giấy hơi nghiêng, trượt vào 0.35 s. Trên cùng là ảnh `ch<n>.webp`; ảnh chụp 3D của chính bé, tư thế buồn, đủ các vết **đang thấy được**, đứng ở giữa dưới tấm ảnh. Góc phải là con tem hình vịt đóng dấu `Level N`. Dưới ảnh là `call`, rồi nút lớn `Help!`. Góc trái có nút `home` về vườn.
- Level đầu chương: thêm dải ruy băng `Chapter N` và tên chương.
- Trong lúc bưu thiếp mở, game nạp sẵn thú và phòng. Bấm `Help!` mới gọi `startLevel`. Dọc: thẻ rộng 88% màn. Ngang: ảnh bên trái, chữ và nút bên phải.

**Mở đầu.** Quack nói `hello` ngay từ `intro`.

**Khúc ngoặt.** Sau khi vết `n` `done` 0.3 s: tiếng "ồ" hai nốt, bé nhìn xuống vết, Quack nói `twist.say`, rồi nhiệm vụ mới trượt vào hàng và nở ra cho đọc (mục 10). Còn vết thì tuỳ kiểu (mục 5):
- **lộ dần** (`n` là `bath`): vết đã nằm đó, rõ hẳn, đúng cỡ từ trước câu của Quack. Chỉ thêm một vòng sáng nhẹ quanh nó, không phóng to, không nảy. Vì vậy câu của Quack không được nói như vừa phát hiện ra, mà là "nhìn kìa, sạch rồi mới thấy rõ".
- **ẩn** (`n` là việc khác; `fever`, `tummy`, `flea` ở mọi level): nảy từ 0 lên cỡ thật kèm vòng sáng, bé giật mình nhẹ.

Level 16, 26, 30 có cả hai kiểu: `fever` hiện ra cùng lúc với câu của Quack. Không gì được che các vết này. Không dừng thời gian, không khoá thao tác, không ngắt lần chạm đang làm dở.

**Đút bánh**: khay trượt xuống, nút bánh to (84 px) trượt lên giữa, đã chọn sẵn. Kéo từ nút tới miệng, hoặc chạm thẳng vào miệng, đều được. Miệng há dần khi bánh cách dưới 120·k px. Thả giữa đường: bánh nảy về nút.
Trong `TREAT_CALM_SEC` (0.9 s) đầu của `treat`, chạm thẳng vào miệng chưa tính: tay người chơi có thể còn đang vuốt dở vết cuối. Cầm bánh từ nút thì đút được ngay.
Vào tầm 60·k px: bánh hút vào miệng, ba nhịp nhai trong 1.2 s, vụn bánh và tim. Vào `won` ở nhịp nhai đầu tiên.

**Thắng** (từ lúc vào `won`):
1. 0.0 s: tim và lấp lánh nổ ra, nhạc thắng, băng dán biến mất, lông mượt lên hết cỡ. Bột và sticker ở lại.
2. 0.9 s: phụ kiện rơi xuống từ trên, nảy vào `a_hat` (hoặc xoay vào `a_collar`). Bé làm động tác thắng của loài. Nút tạm dừng mờ đi ngay từ 0.0 s. Tay có khi còn đang làm dở việc cuối, nên chạm chỉ rút ngắn được từ 1.6 s (`WIN_SKIP_SEC`).
3. 2.4 s: thẻ kết quả trượt lên từ dưới, che không quá 50% chiều cao để vẫn thấy mặt bé. Màn ngang thì thẻ nằm bên phải. Nội dung từ trên xuống:
   - hai tấm polaroid lệch nhau, `Before` ở sau và `After` ở trước, chụp từ canvas, chỉ lấy khung quanh con thú, không có HUD. `Before` chụp ở khung hình đầu của `care`, `After` chụp ở giây 1.6 của `won`;
   - `All better!`, tên bé, `ending`; sao nảy ra từng cái cách nhau 0.25 s;
   - nút lớn `Next`, nút nhỏ `Garden`. Lần đầu cứu bé này thì có thêm dòng `New friend!`.

**Chạm lúc đang mừng.** Trong 1.6 s đầu (`WIN_SKIP_SEC`) mọi cú chạm lên màn chơi bị bỏ qua: tay người chơi còn đang vuốt dở việc cuối, chạm nhầm thì mất màn mừng. Từ 1.6 s, một cú chạm **mới** ở bất kỳ đâu gọi thẻ ra ngay (bước 3). Ngón đặt xuống từ trước đó mà chưa nhấc thì không tính. Không ai chạm thì thẻ tự ra ở 2.4 s.
Ảnh `After` chụp ngay sau khi render, trong cùng khung hình, không thì canvas trống. Tới 1.6 s thì phụ kiện đã nằm yên và ảnh đã chụp xong, nên gọi thẻ sớm không làm hỏng ảnh.

**Cuối chương** (level 6, 12, 18, 24, 30): bấm `Next` trên thẻ thắng thì mở trang đoàn tụ trước, **mỗi chương đúng một lần**. Ảnh chụp 3D các bé đã cứu của chương, đeo phụ kiện, đứng cùng nhau trên cảnh của chương (`ch<n>.webp`), chữ `CHAPTERS[n].reunion`. Sau 1.5 s một phong thư rơi xuống và mở ra: `letter`. Nút `reunion-next` đi tiếp tới bưu thiếp kế.
Trang vừa hiện là chương đó được ghi vào `letters` và không hiện lại, kể cả khi chơi lại hay tải lại trang. Thắng xong mà bấm `Garden` thì chưa tính: lần sau thắng lại level đó và bấm `Next` vẫn được xem.
Chương 5 không có thư: Lucky đứng giữa, Quack đậu trên đầu Lucky, pháo giấy. Chạm bất kỳ để bỏ qua chờ.

`Next` đưa tới, theo thứ tự ưu tiên: (1) level kế nếu level đó chưa có sao; (2) level đầu tiên chưa có sao; (3) khi cả 30 level đã có sao thì level ít sao nhất, bằng nhau thì lấy
số nhỏ hơn. Nhờ vậy chơi lại bé cũ rồi bấm `Next` vẫn về đúng chỗ đang chơi dở, và hết level vẫn có việc làm.
**Save từ trước M10** (`set` nhỏ hơn 10): level 7 tới 30 đã đổi thú và đổi việc, nên những level từ 7 trở lên đã có sao được ghi vào `redo` và **coi như chưa chơi** ở mọi chỗ của luật trên. Sao và vườn giữ nguyên, không xoá gì. Lần mở đầu tiên sau khi cập nhật vào thẳng level nhỏ nhất trong `redo`, đúng một lần. Thắng một level thì nó ra khỏi `redo`, sao lấy số cao hơn, thẻ thắng ghi `New friend!`; level cuối chương thì trang đoàn tụ hiện lại một lần, vì trên đó là các bé mới.

**Thua**: nhạc chậm lại, đèn dịu, bé ngáp và ngủ, tấm `towel` phủ lên. Sau 1.6 s hiện thẻ `<tên> needs a little rest`, nút lớn `Try again` (chơi lại chính level đó, từ lượt 1), nút nhỏ `Garden`.
Không có dấu X, không chữ "fail", không âm thanh gắt.

Trẻ chưa biết chữ phải chơi trọn được game: câu nào của Quack cũng đi kèm hình ảnh nói cùng điều đó (vết hiện ra, icon nhiệm vụ, mặt bé).

## 13. Khu vườn

- 12 chỗ `slot_01` đến `slot_12`. Rùa để đầu lệch sang trái mai: ngồi ở nửa phải thì xích sang 0.2 và xoay một chút, để mặt lọt vào khe giữa hai bé phía trước (`ASIDE` trong `src/garden/garden.ts`). Bé mới vào chỗ trống kế tiếp; đầy thì thay bé cũ nhất, nên luôn là 12 bé gần nhất và các bé khác không đổi chỗ. Lưu `slots` (12 ô, chỉ số level hoặc null) và `nextSlot`.
  Cứu lại bé đang ở trong vườn thì chỗ giữ nguyên.
- **Người chơi cũ** (save có `redo`, mục 12): bé của level còn trong `redo` là con vật họ chưa gặp nên chưa hiện. Chỗ đó tạm cho các bé level 1 đến 6 họ đã cứu ngồi, mỗi bé một lần. Thắng lại level nào thì bé của level đó về đúng chỗ của mình. Chỉ đổi lúc vẽ, `slots` trong save giữ nguyên (`guests()` trong `src/core/save.ts`).
- Bé giữ đúng loài, bộ lông và phụ kiện, mặt vui, mỗi bé lệch nhịp. Mỗi bé gộp thành một hai mesh, nhún cả con, không vỏ lông, để giữ ngân sách draw call.
- Chạm một bé: bé nhảy, kêu, tim bay, và hiện thẻ nhỏ: tên, `ending`, sao cao nhất, nút `Care again` (chơi lại level của bé, vào thẳng). Chạm chỗ khác thì đóng thẻ.
- Nút lớn `Play` ở giữa dưới, kèm `Level N`: mở bưu thiếp của level đầu tiên chưa có sao; đủ sao cả 30 thì theo quy tắc (3) của `Next`. Chưa cứu bé nào thì vườn trống, bàn tay chỉ vào `Play`.
- Khi vừa thắng rồi bấm `Garden`: bé mới rơi nhẹ xuống chỗ của mình, kèm lấp lánh.
- Không có kéo camera, không trang trí, không tiền.

## 14. Âm thanh

Tổng hợp bằng WebAudio, mở khoá ở lần chạm đầu. Tối đa 8 tiếng cùng lúc. Tiếng lặp phải vào và ra êm trong 60 ms, và **tắt ngay khi bước hoàn tất hoặc ngón nhấc lên**, với mọi dụng cụ. Xong việc rồi mà ngón còn đè thì cũng im.

| Tiếng | Khi nào | Tính chất |
|---|---|---|
| chọn dụng cụ | chạm khay | "tóc" gỗ, mỗi dụng cụ một cao độ |
| sponge, shower, dryer (lặp) | đang chà / xả / sấy | bọt lép nhép theo tốc độ ngón / nước mềm / ù ấm, nhỏ |
| splash, drain | bé nhảy xuống bồn / nước rút khi sấy xong | "tõm" to, nước vỗ / ùng ục xuống dần |
| scrub (lặp), chip | chà bàn chải / một mảnh `grime` bong | xoẹt xoẹt cứng theo tốc độ ngón, trên bùn thì ướt và lép nhép / "rắc" giòn |
| goo | kẹo mềm / dãn / đứt | bép bép / rít cao dần theo độ dãn / "bụp" |
| bath_step | đủ một bước tắm | chuỗi chuông lướt lên |
| giggle | kỳ bụng, kỳ chân | cười khúc khích theo giọng loài |
| brush | mỗi lần đổi hướng chải | "xoẹt" nhẹ |
| cotton (lặp) | đang lau | sột soạt bông, rất nhỏ |
| cream | mỗi nút kem | "bẹp" nhỏ, cao dần |
| ice | mỗi giây giữ yên | "ting" băng |
| xray (lặp), dot, done | rê, sáng một nút, thấy nứt | rù khẽ / tích / hai nốt sáng |
| wrap | mỗi vòng | vải "xoạt" |
| thermo (lặp), ding | đang đo / đầy | tích tắc nhanh dần / "ting!" |
| gulp | uống siro | ực, rồi một nốt vui |
| stetho (lặp) | dò bụng | tim đập, to và nhanh dần khi gần |
| drop | giọt trúng / trượt | "tõm" trong / "tạch" khẽ |
| found | thấy dằm | "a ha" hai nốt đi lên |
| pop | gỡ xong | leaf cao, thorn vừa, burr trầm có hai nấc, stinger và splinter nhỏ gọn |
| bandage | dán | vỗ mềm |
| flea | nhảy / bị bắt | "boing" nhỏ / bong bóng khép lại |
| wrong | sai | "bụp" trầm mềm, không còi |
| job | xong một việc (bước tắm thì dùng bath_step) | một nốt, lên dần theo thang ngũ cung trong level |
| quest | xong một dòng nhiệm vụ | chuông hai nốt |
| twist | khúc ngoặt, cùng lúc với câu của Quack | "ồ" hai nốt, tò mò, không giật mình |
| quack | Quack bắt đầu nói | một hai tiếng "quạc" nhỏ, cao độ đổi theo câu |
| move | chuyển phòng | bong bóng ào qua |
| card | bưu thiếp, polaroid, thư | giấy sột soạt / "tách" máy ảnh / phong bì mở |
| pet_sad, pet_happy, pet_yawn | theo cảm xúc | giọng riêng: puppy trầm ấm, pug khịt mũi, kitten cao trượt, bunny rất cao ngắn, panda ấm chậm, fox "yip" lanh, golden trầm hơn puppy, tabby một tiếng dài, lamb một tiếng dài run run, hedgehog ba tiếng chít ngắn, turtle một tiếng chậm êm, penguin hai tiếng, shihtzu ba tiếng nhỏ liền nhau |
| munch | nhai | ba nhịp giòn |
| win, star x3, accessory | thắng | chuông nhạc, sao cao dần |
| rest | thua | ru ba nốt đi xuống |
| ui | nút, popup | "tách" nhỏ |
| nhạc spa (lặp) | spa | hộp nhạc chậm, khoảng 76 bpm, nhỏ hơn tiếng dụng cụ |
| nhạc khám (lặp) | phòng khám | cùng giai điệu, đổi sang đàn mộc cầm, thưa hơn |
| nhạc vườn (lặp) | vườn, bưu thiếp, đoàn tụ | cùng giai điệu, thêm chim |

`Sound` và `Music` tắt riêng, được lưu. `pause()` và tab ẩn thì im hết.

## 15. Lưu

Qua `SDK.userData`: sao cao nhất từng level (30 số, 0 là chưa thắng), `slots`, `nextSlot`, `letters` (mảng số chương đã xem trang đoàn tụ, 0..4), các khoá bài hướng dẫn đã học, `sound`, `music`, `set` (bộ level mà sao được thắng trên đó, nay là 10), `redo` (mục 12: level của bộ cũ đã có sao, chưa chơi lại). Lưu ngay lúc vào `won`, khi trang đoàn tụ hiện và khi đổi cài đặt.
Không lưu giữa level: tải lại trang thì level bắt đầu lại từ lượt 1. Tiến độ level do `registerFalconGame` giữ. Ảnh polaroid không lưu.

## 16. Phải chơi thử mới chốt

Còn chờ, chưa giao ai:
- Ba sao có vẻ quá dễ: cả 13 level QA chơi trọn ở lượt 2 đều được 3 sao. Đợi người thật chơi rồi mới chỉnh `DRAIN_SCALE`.

Còn lại, xem khi có người chơi thử:
- Tắm cả người khoảng 11.5 s mỗi lần, 14 trong 30 level: có thành việc lặp không, hay lại quá nhanh. Chỉnh `SOAP_SEC` trước.
- `BATH_ARM` mới đo trên bốn dáng cún, mèo, thỏ, gấu trúc; `pug` và `fox` đang mượn thân cún và mèo. Có model thật thì đo lại cả ba bước: chỉ chà bụng thì không được xong, vuốt rộng khắp người thì phải đạt sẵn mà không cần nhát nào thêm. Loài mới cũng vậy.
- Dải vàng nhắc chỗ sót nay bật sớm, tính cả lúc nhấc tay: có bật tắt liên tục giữa các nhát ngắn làm rối mắt không. Nếu có, tăng `BATH_MISSED_SEC`, nhưng không quá 1.8 s.
- Trẻ có thấy ngay chỗ còn sót không, hay chỉ xong nhờ vùng sáng nhắc và luật "càng chà càng dễ".
- Người chơi có tự đi theo khay từ trái sang không, hay vẫn với bọt biển trước. Cả hai đều chơi được.
- Level 4: gai cuối lộ mờ từ lúc xối mà nhíp đã có sẵn trong khay. Trẻ có thử gỡ sớm, không được gì rồi tưởng game hỏng không. Không bị trừ, nhưng xem có ai bỏ cuộc hay bối rối ở đó.
- Trẻ có hiểu "giữ yên" (`icepack`, `thermometer`) khác với chà không, hay cần vòng tròn đầy dần quanh ngón cả ngoài bài dạy.
- Ziczac 6 vòng của `wrap`: đủ sướng hay mỏi. Dự phòng vuốt dọc có làm mất động tác không.
- `eyedrops`: nhịp mở 1.3 s, nhắm 0.7 s với trẻ nhỏ.
- `stethoscope`: vùng trúng 0.07 đơn vị trên bụng thú bốn chân, vốn chỉ lộ phần ngực giữa hai chân trước.
- Level 5 có 5 dụng cụ, trong đó 2 món mới: có quá sớm không.
- Đọc bưu thiếp mỗi level: vui hay làm chậm. Đo tỉ lệ bấm `Help!` trong 2 s đầu.
- Tỉ lệ 3 sao ở level 24-30. Mô phỏng cho khoảng một phần tư tới ba phần tư người chơi lần đầu, thấp nhất ở level 30.
