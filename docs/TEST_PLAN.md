# TEST PLAN: Cozy Paws: Animal Spa

Chạy bằng `mcp__falcon__playtest` và `window.__COZY__.state()`. Luật và con số: `docs/GDD.md`; dữ liệu level: `docs/LEVELS.md`.

`P1*` là nhóm phải chạy trong **lượt QA 3**, xem ngay dưới đây. **P1** chạy sau mỗi lần bàn giao. **P2** chạy trước khi nộp game. Tính năng chưa bàn giao thì ghi "chưa chạy", không ghi "hỏng". Mã TC từ bản 20 level không dùng lại: bảng này đánh số mới, có chữ cái của nhóm.

## Lượt QA 3: các ca phải chạy

Lượt ngắn, sau lần sửa ở TECH_DESIGN mục 17 và 18. Lượt 2 (`docs/QA_REPORT.md`): 43 trên 47 ca đạt, bốn lỗi S2. Chạy đúng thứ tự. Nhóm 1 hỏng thì dừng và báo ngay. Còn thời gian thì chạy tiếp các ca P1 khác.

| Thứ tự | Vì sao | Ca |
|---|---|---|
| 1 | Bản mới có chạy không, khay và câu chữ mới đã vào chưa | A-07, A-06, A-03 |
| 2 | Bốn lỗi S2 của lượt 2 | R-13 (Q2-1), C-10 (Q2-2), R-14 (Q2-3), R-15 (Q2-4), R-08, R-09, D-02 |
| 3 | Góp ý của người chơi: gỡ trước khi tắm, chải bùn trước xà phòng, thứ tự khay, dấu tích | R-11, R-12, R-17, G-03, R-16, D-03, E-06 |
| 4 | Hồi quy cho phần vừa sửa: bọt, siro, quấn băng, nét mặt | R-04, B-04, C-06, C-07, R-10 |

Đã biết, chỉ ghi số đo, không báo lại: A-04 ở level 6 (S3-5), S3-8, S3-9.

Script QA sửa trước khi chạy:
- `group7.mjs` (G-03, dòng 22 tới 32) và `human.mjs` (R-08) còn chờ sponge đi trước; nay scrubber đi trước.
- `looker.mjs` là tay nhìn ảnh của R-13. Nó so ảnh với phim của `human.mjs <level> <cỡ> wide`, nên quay lại phim trên bản mới trước: lông ướt đã đổi màu.

## Cách chạy

- Level trong bảng ghi theo cách người chơi thấy (Level 1). `start_level` nhận `index` = số đó trừ 1.
- Toạ độ trong playtest là số cố định, nên mỗi ca thao tác chạy **hai lượt**: lượt A vào level, đợi `levelStart`, đọc toạ độ; lượt B dùng các số đó. Cùng `orientation` thì vị trí
  lặp lại được vì game không dùng số ngẫu nhiên (bọ và nhịp mở mắt cũng vậy).
- Playtest tối đa 40 bước. Ca ghi **(trình duyệt)** thì dùng skill `falcon-browser`, đọc `state()` trước từng thao tác.
- Đọc trạng thái:
  `(() => { const s = __COZY__.state(); return { p: s.phase, v: s.visit, st: s.station, c: s.comfort, t: s.tool, a: s.ailments.map(a => [a.id, a.visit, a.type, a.stage, a.screen, a.progress, a.todo, a.limb]), q: s.quests, k: s.tools, m: s.petMouth }; })()`
- Vị trí nút: `(() => { const r = document.querySelector('[data-ui="next"]').getBoundingClientRect(); return [(r.x + r.width / 2) / innerWidth, (r.y + r.height / 2) / innerHeight]; })()`
- Save đang có: `FalconSDK.userData.get()` (`letters` là các chương đã xem trang đoàn tụ, tính từ 0).
- `eval` chỉ để đọc. Riêng ca ghi rõ `debug` mới được gọi `debug.win()` / `debug.lose()`.
- **Sai có chủ ý** = giữ yên 700 ms bằng dụng cụ sai.
- Mọi ca đều phải có 0 lỗi trang và 0 lỗi console. Sai số Comfort cho phép 0.01.

### Thao tác chuẩn

Ở màn dọc 540×960 của playtest (`k` = 1.5). `x`, `y` là `screen` của vết; số nhỏ là phần của chiều ngang (theo x) hoặc chiều cao (theo y). **Giữ yên** = `drag` có điểm đầu trùng điểm cuối.

| Dụng cụ | Thao tác cho một việc |
|---|---|
| `sponge` trên `bath` | 9 hàng chia đều từ đỉnh đầu xuống bàn chân, mỗi hàng hai `drag` ngang 700 ms: x 0.15 tới 0.85 rồi ngược lại. Đọc `progress`; còn thiếu thì `drag` qua các điểm `todo`. Đi qua `mud` thì bùn giữ nguyên, kéo nhanh hay chậm cũng vậy |
| `shower`, `dryer` trên `bath` | 6 hàng, mỗi hàng một `drag` 900 ms, tính theo chỗ nước, gió trúng chứ không theo ngón. Đọc `progress`; còn thiếu thì `drag` qua các điểm `todo` |
| `scrubber` trên `mud` | 5 lần `drag` ngang từ x-0.15 tới x+0.15, đổi chiều mỗi lần, 300 ms. Không cần xà phòng |
| `scrubber` trên `grime` | 12 lần `drag` ngang từ x-0.08 tới x+0.08, mỗi lần 200 ms, sau khi chỗ đó đã có xà phòng |
| `shower` rồi `tweezers` trên `goo` | giữ yên 1500 ms; rồi `drag` ra ngoài 0.30 |
| `brush` | giữ yên 5200 ms (đứng yên chạy nửa tốc độ) |
| `bandage` | `tap` |
| `tweezers` | `drag` từ vết ra ngoài theo x: leaf 0.14, thorn 0.18, burr 0.25, stinger 0.15, splinter 0.12. Bọ: `tap` |
| `cotton` | 4 lần `drag` ngang từ x-0.08 tới x+0.08, mỗi lần 400 ms |
| `ointment` trên `cut` | 1 lần `drag` ngang từ x-0.09 tới x+0.09, 600 ms |
| `ointment` trên `rash` | 3 lần `drag` ngang từ x-0.08 tới x+0.08 ở y-0.02, y, y+0.02, mỗi lần 500 ms |
| `icepack` | giữ yên 3000 ms |
| `xray` | một `drag` thẳng từ `limb[0]` (vai) tới `limb[1]` (bàn chân) của vết, 2500 ms. Tay nằm chéo khoảng 40°, kéo thẳng xuống sẽ trượt khỏi hai nút cuối |
| `wrap` | 6 lần `drag` ngang qua điểm giữa của `limb`, từ x-0.10 tới x+0.10, đổi chiều mỗi lần, 350 ms |
| `thermometer` | giữ yên 2600 ms |
| `syrup` | giữ yên 800 ms ở `petMouth` |
| `stethoscope` | giữ yên 1500 ms ở `screen` của vết (là điểm nghe thấy) |
| `eyedrops` | giữ yên 5000 ms |
| `magnifier` | giữ yên 1000 ms |

**Ngón không ở đầu dụng cụ.** Với món cầm ở cán (`shower`, `dryer`, `cotton`, `syrup`, `xray`, `magnifier`) và món nổi trên ngón (`stethoscope`, `thermometer`, `ointment`, `eyedrops`, `treat`), chỗ ghi trong bảng này và trong mọi ca là chỗ **đầu dụng cụ** phải tới; `tap` và `drag` thì nhận chỗ đặt **ngón**. Đổi bằng `a.finger?.[0] ?? a.screen`, siro và bánh dùng `mouthFinger` (TECH_DESIGN mục 20). Riêng R-01 đặt ngón đúng như ghi, vì ca đó thử chính chỗ ngón chạm.

Dòng tắm và dòng `grime` đã thử ở level 1, 4, 14, 23, phủ đủ ngay, **nhưng với bán kính tắm cũ**; bản 07 bán kính nhỏ hơn, có thể phải vuốt thêm theo `todo`. Cần thêm nhát không phải lỗi. Dòng `mud` mới tính trên giấy (khoảng 118 px mỗi nhát, cần 390 px), chưa thử.

Độ cao đỉnh đầu và bàn chân ở màn dọc: puppy 0.24-0.76, kitten 0.21-0.80, bunny 0.17-0.84, panda 0.22-0.78 (tính trên model bộ 1, đọc lại từ ảnh chụp khi có bộ 2). Bước xà phòng của cả ca **(trình duyệt)** thì rê theo `todo`, đọc lại sau mỗi 500 ms.

Thao tác chuẩn không ra kết quả thì đọc lại toạ độ trước khi báo lỗi: thú có thể đã đổi tư thế sau một việc xong.

## R. Hồi quy sau lượt QA 1

Mỗi ca là một lỗi đã có ảnh và số đo ở `docs/QA_REPORT.md`. Từ nay chạy lại sau mỗi lần đổi model, HUD hay vật liệu.

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| R-01 | P1 | **Q1.** Level 23 **(trình duyệt)**, cú chạm thật (`touch`, ngón bán kính 12 px), lần lượt 360×640, 540×960, 768×1024, 390×844, 844×390. Bôi đủ xà phòng, chải xong sô-cô-la bằng scrubber, chọn shower. Đặt ngón **ngay dưới mép hàng `quests`**, ở đầu tai, vuốt thẳng xuống ngực, mỗi tai một cú; đọc `progress` trước và sau từng cú. Xả nốt rồi làm y như vậy với dryer. Chơi hết level. Thêm: chạm cách mép dưới từng icon 4·u px (`u` = `k`, tối đa 1.5); chạm giữa icon; đặt ngón giữa icon rồi vuốt thẳng xuống bé. Cuối cùng chạy `quest_row.mjs` cho cả 30 level | Cú nào `progress` cũng tăng (lượt 1: cả bốn cú đều 0 ở ba cỡ màn đầu), không icon nào nở. Chạm dưới mép 4·u: không icon nào nở (trong 2·u thì tính cho icon, đúng luật). Chạm giữa icon: icon đó nở, bé không phản ứng. Vuốt từ icon xuống: ra khỏi icon là bé nhận tay. Chơi hết được 3 sao (lượt 1: 118.8 s, 2 sao). `quest_row.mjs`: mọi điểm vết và điểm tắm gần hàng đều tới bé |
| R-02 | P1 | **V1.** Chụp cận các vết và băng ở tay chân, trước và sau khi chữa, dọc và ngang: level 2, 5, 15, 22, 27, 30. Chụp cả lúc bé cử động (sau một việc xong) | Mỗi vết và băng ôm sát mặt lông, không mép nào hở, không đầu băng thò ra, vừa bề ngang chi. Nhìn thấy trọn đường rách từ camera, không nhìn từ cạnh, không bị bàn chân che. Không sợi lông nào đâm xuyên, kể cả ở ngực (level 15, 27). Bé cử động thì vết đi theo da |
| R-03 | P1 | **V2.** Level 6, 9, 18 ở 360×640: chụp khi chưa chạm gì và chưa có gợi ý. **Chỉ nhìn ảnh**, đánh dấu các chỗ rối, rồi mới đọc `screen` để so. Đo lệch màu trung bình trước và sau khi chải (thang 0-441, cách đo của lượt 1). Level 19, 23, 26, 30: đo sau khi `bath` `done` | Chỉ đúng mọi chỗ rối, không nhầm chỗ nào khác. Lệch màu từ 30 trở lên ở **từng** chỗ, kể cả ở chân (lượt 1: chân 5-8, bụng 6-24). Búi nhô lên, có vòng xoắn, trông giống icon `q_tangle` |
| R-04 | P1* | **V3.** Level 1, 19, 23, 26, 30: bôi xà phòng tới khi `stage` là `soapy`, đợi 0.6 s, chụp dọc và ngang. Level 11 và 14: chụp thêm khi lá, kẹo còn trên người | Chỉ mắt, mũi, miệng, lòng tai và đệm hồng dưới chân là không có bọt. Lòng bàn chân có bọt, chỗ rối không để lại lỗ. Bọt phủ sát mép lá và kẹo, vật vẫn nhìn rõ. Level 23, chụp thêm khi xà phòng mới phủ một nửa: sợi rối không vẽ xuyên qua bọt (S3-16) |
| R-05 | P1 | **S3-6, S3-7.** Chụp đầu level 6, 12, 14, 16, 19, 21, 23, 24, 26, 28, đặt cạnh câu nhiệm vụ. Lấy màu giữa vật, so với bảng "Màu theo lời kể" trong LEVELS. Đọc chữ ở level 2, 14, 16, 17, 25, 27 | Nhìn hình là nhận ra chất trong câu chữ: lá vàng, mứt tím, cát, lá cây, sơn xanh, sô-cô-la, caramel, dầu mỡ, than. Màu đúng tông đã ghi, không phải bản sẫm của màu gốc, và tách rõ khỏi lông. Bàn chân ghi `paw`, không ghi `leg`. Level 14 ghi `bush leaves`, 16 ghi `tree leaves`; không câu nào còn nhắc rong biển |
| R-06 | P1 | **S3-1, S3-2, S3-3.** `covered.mjs`, cả 30 level, dọc và ngang: ghi mọi lúc `screen` của một vết đang làm được nằm dưới `quest` hoặc bong bóng `quack`, ở đầu level và ở khúc ngoặt | Không lúc nào. Xem kỹ khúc ngoặt level 9, 21, 24, 30 (lượt 1 bị danh sách che) và câu chào level 2, 14, 15, 18 (bị bong bóng che). Màn dọc: bong bóng nằm trọn giữa chân bé và khay |
| R-07 | P1 | **S3-10, S3-11.** Level 5, 7, 23 ở 360×640, 390×844, 540×960, 844×390: tìm `[data-ui="home"]` khi `phase` là `care`, `move`, `treat`; đo khung của khay. Bấm loạn 60 s quanh thanh Comfort và mép trên. Level 5 và 23: chạm vào khe giữa hai nút khay và vào viền khay | Không có nút về vườn khi đang chơi; bưu thiếp vẫn có. Khay nằm trọn trong màn, còn lề hai bên. Bấm loạn không rời level, trừ khi mở `Paused` rồi bấm `Garden`. Khay gồm sáu nút ở 360 px: mỗi nút từ 48 px. Chạm khe hay viền: chọn dụng cụ gần nhất, bé không nhận cú chạm đó |
| R-08 | P1* | **Người chơi thử báo 25-12-2026: hết thấy bẩn mà bước chưa xong.** Level 1 **(trình duyệt)**, cú chạm thật, 390×844 và 844×390, chơi như người: nhát vuốt rộng từ x 0.15 tới 0.85, 400 px/s, nhấc tay sau mỗi hai ba nhát, từ đầu xuống chân. **Không đọc `todo`**, chỉ nhìn ảnh chụp để chọn chỗ vuốt kế. Lần lượt scrubber, sponge, shower, dryer; ghi `progress` mỗi 200 ms. Lượt hai, xà phòng trước: đủ xà phòng rồi vẫn cầm sponge chà lên bùn 6 s, sau đó mới đổi sang scrubber | Bùn xong sau 3 đến 5 nhát scrubber ngang qua nó, mỗi nhát đều nhỏ đi thấy được. Mỗi bước tắm tối đa 14 s chà thật. **Không có quãng nào quá 2 s mà nhìn ảnh không còn thấy việc gì trong khi bước chưa xong.** Cả level tới `win` dưới 60 s. Lượt hai: bùn còn nguyên và nhìn rõ, Comfort không đổi, nút scrubber nảy trong vòng 1 s sau khi đủ xà phòng |
| R-09 | P1* | **Còn việc thì còn thấy.** **(trình duyệt)** Mỗi loại vết: làm tới `progress` 0.85-0.95 rồi nhấc tay, đợi 0.5 s, chụp cận; làm nốt tới `done`, chụp lại đúng chỗ đó. `mud` level 1, `grime` 14, `goo` 11 (cả `sticky` và `soft`), `tangle` 6, `cut` 2 (cả ba stage), thêm `grimy` ở 15 và 27 (lông sẫm, chân), `sting` 3, `bump` 15, `rash` 22 (sau sáu nút), `red_eye` 13 (sau hai giọt), `fracture` 8 (sau năm vòng quấn). `fever` 5 chụp ở `checked`, `tummy` 12 ở `heard`, `scratch` 8 ngay trước khi dán. Ba bước của `bath` ở level 1, chụp cả người | Chỉ nhìn ảnh trước cũng chỉ ra được còn việc ở đâu, đúng như bảng ở GDD mục 5. Ảnh trước khác rõ ảnh sau ở **từng** loại. `mud`, `grime`, `tangle`: phần còn lại rộng từ 40% bề ngang lúc đầu và lệch màu với ảnh sau từ 30 trở lên (thang 0-441). `cut` ở `grimy`: còn **2-3 hạt bụi nhìn ra được ở cỡ 390 px**, ở mọi chỗ đặt vết và mọi màu lông (Q4-2). Không bọt, nước hay lông nào che vết đang làm được. Bước sấy: chỗ còn ướt sẫm và bết, chỉ nhìn ảnh cũng khoanh được |
| R-10 | P1* | **S3-7, nửa sau.** Level 8, 17, 27: chụp trước khi soi X-quang, dọc và ngang, mỗi giây một ảnh trong 6 s; soi xong chụp lại. Level 21 (hai lượt): chụp ở phòng spa, rồi chụp ngay sau khi sang phòng khám. Ở phòng spa làm cho Comfort lên trên 0.55 rồi mới sang | Chỉ nhìn ảnh cũng nói đúng chi nào đau: chân co lên, hai vạch đau bên cạnh, thỉnh thoảng bé liếc xuống. Soi xong thì hết vạch đau, chân vẫn co tới khi quấn bột. Level 21 ở spa: **chỉ co chân, không có vạch đau**, tắm vẫn phủ được chi đó; sang phòng khám mới có vạch đau. Bobo vào phòng khám **không cười** khi tay còn gãy (S3-20) |
| R-11 | P1* | (a) Cả 30 level, mọi lượt, dọc và ngang: đọc `tools` và `quests` của `state()`, khung thật của từng nút và từng icon nhiệm vụ, so với `tray` và `quests` ở LEVELS.md. (b) Chơi hết 30 level với save đã học đủ bài, lúc nào cũng cầm nút **trái nhất** còn việc, làm hết việc của nó rồi mới đổi | (a) Đúng món, đúng nhiệm vụ, **đúng thứ tự cả hai hàng**: khay dọc trái sang phải; ngang trên xuống, hai cột thì hết hàng trên mới tới hàng dưới. Theo luật gỡ, rửa, chữa, băng: có `leaf`, `thorn`, `burr`, `flea`, `sting` thấy được từ đầu thì nhíp đứng đầu khay, và nhiệm vụ gỡ đứng trước nhiệm vụ tắm (level 30: quả ké nằm ngay trong nhiệm vụ tắm). Món đầu khay luôn có việc ngay khi vào lượt, không bao giờ là món thừa (level 15, 18, 22, 25, 29). (b) Không lần nào bị trừ vì dùng sai. Đi hết khay một lượt là xong; chỉ cầm lại `tweezers` ở level 4, 9, 25 và `scrubber` ở level 24, 30 |
| R-12 | P1* | Level 1, save trống, cú chạm thật, dọc và ngang, ba lần: (a) scrubber, sponge, shower, dryer; (b) sponge khắp người, scrubber, shower, dryer; (c) sponge nửa người, scrubber, sponge nốt, shower, dryer. Ghi `stage`, Comfort, thời gian; chụp ngay sau khi hết bùn | Cả ba tới `win`, 3 sao, Comfort không lần nào giảm. (a) `mud` `done` khi `bath` còn `dirty`; chỗ vừa chải lộ lông bẩn giống chung quanh, bôi xà phòng lên được như mọi chỗ; đủ xà phòng là sang `soapy` ngay; không có `thought`. (b) Đủ xà phòng thì `bath` vẫn `dirty`, nút scrubber nảy trong 1 s; hết bùn là sang `soapy` ngay. (b), (c): `thought` nếu có thì chỉ là `scrubber` |
| R-13 | P1* | **Q2-1, bước tắm không được kẹt.** `looker.mjs`, cú chạm thật, tay **chỉ nhìn ảnh**: sau mỗi nhát thì nhấc, chụp, chọn chỗ còn trông chưa xong mà vuốt tiếp. **Không đọc `todo` hay `progress` để chọn chỗ**, chỉ ghi lại để báo cáo. Level 1 ở 390×844 và 844×390, mỗi cỡ ba tốc độ 400, 700, 1000 px/s. Level 4, 14, 23, 28 mỗi level một lượt 700 px/s, xen kẽ dọc và ngang. Mỗi lượt làm hai kiểu khi nhìn không còn gì: (a) cứ chà lại chỗ ngỡ là sót, (b) vuốt rộng khắp người. (c) Level 14, dọc và ngang (`r13c.mjs`), từng bước xà phòng, xả, sấy, không nhấc ngón: chỉ rê ngang bụng 25 s; lượt khác rê bụng và đầu 25 s; lượt khác rê bụng và chân 25 s. Level 1, 4, 14, 23: chà **cả mảng bụng lên xuống** 20 s (`patch`). Level 1, 14, 23: vuốt cả người **trừ đầu**; level 1, 4, 14, 23: vuốt cả người **trừ một chân** (`missing`). Sau mỗi lượt thì làm nốt chỗ còn thiếu | (a), (b): **mỗi** bước xà phòng, xả, sấy xong trong tối đa **14 s chà thật** (chỉ tính lúc ngón ở trên thú với đúng dụng cụ). **Không quãng nào quá 2 s** mà nhìn ảnh không còn việc trong khi bước chưa xong. Vùng sáng nhắc chỗ sót tính là thấy việc nếu nó chỉ đúng chỗ. Không lượt nào `progress` tụt. (c) **Không bước nào tự xong** ở mọi kiểu, dù đã quá 14 s: `progress` đứng ở 0.97 trở xuống, bọt không tự lan ra cả người. Làm nốt thì xong bước; chỉ thiếu đầu hay một chân thì **1-2 nhát** vào đúng chỗ đó là xong. Đứng ở 0.97 thì **chỉ phần còn thiếu** sáng vàng (đỉnh đầu, đôi tai, chân trái hay chân phải). Sót một tai mà xong, và mèo, gấu trúc không đòi tai, là đúng (GDD mục 5). Chỗ sót sáng bằng **dải vàng** chạy mỗi giây một lượt; phủ chưa tới 25% thì phải chà khoảng 7 s dải mới bật, chưa sáng trước đó **không phải lỗi**. Dải không mờ dần, bùn không ngả màu (lượt 2: đứng ở 0.77-0.996 tới 60 s) |
| R-14 | P1* | **Q2-3, tiếng lặp kẹt.** Tắt Music, đo độ to đầu ra. Với `sponge`, `scrubber`, `shower`, `dryer` (level 1), `brush` (6), `cotton` (2), `xray` (8), `thermometer` (5), `stethoscope` (12): (a) làm tới khi bước hoàn tất rồi **giữ nguyên ngón** 2 s; (b) nhấc tay giữa chừng; (c) nhấc tay đúng lúc vừa xong. Level 7: sấy xong rồi để game tự sang phòng khám | Mọi trường hợp: tiếng lặp về 0 trong 0.3 s và im tới cú chạm kế, đo thêm 5 s. Tiếng ngắn (chuông, kêu vui) không tính. Level 7 im trong lúc bong bóng phủ và trong phòng khám (lượt 2: máy sấy kêu trên 20 s) |
| R-15 | P1* | **Q2-4, khối lạ chớp lên.** Mỗi lần một trang **mới mở**, ghi **từng khung hình** trong 10 s đầu có thao tác: level 1 sáu lần (chờ trong bồn, rồi chải, xà phòng, xả), level 11 hai lần (xối và kéo kẹo), 14 hai lần (mảnh `grime`), 6 hai lần (chải búi rối) | Không khung nào có khối lạ. Không có khung đơn lẻ nào khác hẳn cả khung trước lẫn khung sau trên quá 5% màn hình (bóng lấp lánh trên lông ướt khi bé cựa mình đã tới 3.2%; lượt 2: khối xanh che 58%, sáu trên sáu lần mở) |
| R-16 | P1* | **Người chơi góp ý: đừng gạch ngang chữ.** Level 1, 7, 14, dọc và ngang: chụp mỗi 200 ms trong 2.5 s sau khi từng nhiệm vụ xong; rồi mở `Paused`. Đọc `text-decoration-line` của chữ trong `quest` và trong `Paused`. Level 12, 23: chụp icon kẹo | **Không chữ nào bị gạch ngang**, ở đâu cũng vậy. Việc vừa xong: nền bạc hà, chữ đọc rõ, dấu tích to phủ icon rồi thu về góc và **ở lại đó**. Việc chưa xong không có dấu tích, không có nền bạc hà. Liếc một cái là biết còn mấy việc. Icon kẹo tím ở level 12, cam ở level 23 (S3-13) |
| R-17 | P1* | **Người chơi góp ý: gỡ lá, gai trước rồi mới tắm.** **(trình duyệt)** Level 4 và 14, save đã học đủ bài của các level trước. (a) Không chạm gì 5 s, chụp. Gỡ hết lá (level 4 cả cái gai đang thấy) khi người còn khô và bẩn, đợi 5 s, chụp; rồi chơi hết theo khay. (b) Vào lại: tắm xong cả người rồi mới gỡ | (a) Nhíp đứng đầu khay, nhiệm vụ gỡ đứng đầu hàng và xong trước. Level 14 còn bài mới (`grime`): `hand` chỉ lá trước, gỡ hết rồi mới chỉ xà phòng. Level 4 không còn bài nào mới: **không có `hand` là đúng** (GDD mục 11). Chỗ vừa gỡ bôi xà phòng lên được như mọi chỗ, không để lại lỗ trong lớp bọt. Level 4: gai cuối lộ dần từ lúc xối, tắm xong mới gỡ được; nút nhíp chưa có dấu tích cho tới khi gỡ nốt gai đó (GDD mục 5). (b) Vẫn thắng, không bị trừ điểm. Cả hai: 3 sao |

## A. Khởi động và hợp đồng Falcon

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| A-01 | P1 | Mở game lần đầu, không bấm gì, đợi `levelStart` 5 s. Chụp ảnh | Vào thẳng gameplay level 1, không menu, không bưu thiếp. `phase` là `care`, `comfort` 0.50, `tool` null, `station` là `spa`, `visit` 0 |
| A-02 | P1 | Level 3, đợi `levelStart`, rồi `start_level` lại level 3, rồi level 7 | Đúng một `levelStart` cho mỗi lần vào, `index` 2, 2, 6. Không có `win`, `lose` nào |
| A-03 | P1* | Vào lần lượt cả 30 level (chia ba lượt chạy), mỗi level đọc trạng thái | Loài, số vết, loại, `part`, phòng, khay, nhiệm vụ khớp LEVELS.md (vết có `appears` chưa được có mặt). Mọi `screen` khác null và nằm trong 0..1. Chữ nhiệm vụ và `hello` ở level 2, 6, 8, 14, 16, 17, 21, 23, 25, 27, 28, 30 là bản mới. Khay và nhiệm vụ đúng **cả thứ tự** |
| A-04 | P1 | Cùng lượt với A-03, dọc và ngang | Trừ `bath` và bọ, hai vết bất kỳ cách nhau từ 44·k px ở màn dọc, từ 30·k px ở màn ngang (đổi `screen` ra px trước khi đo). Level 6 hỏng đã biết (S3-5) tới khi có model cáo riêng: ghi số đo, không báo lại |
| A-05 | P1 | `debug`: level 2 gọi `debug.win()`, đợi 4 s; level 7 (đang ở lượt 1) gọi `debug.lose()`, đợi 3 s | `win` rồi `log_level:Pass`; `lose` rồi `log_level:Fail`; mỗi sự kiện đúng một lần. Thẻ kết quả và thẻ nghỉ hiện đúng |
| A-06 | P1* | `npm run build`, liệt kê `dist/`. Mở file bằng `falcon-browser` khi chặn mạng | Đúng một file `dist/index.html`, dưới 11 MB. Chơi được khi không có mạng |
| A-07 | P1* | `node tests/check_levels.mjs` (thêm `--pets art/pets_v2/glb` khi có bộ 2) | "all good". Dòng "waiting for" chỉ còn những con chưa có GLB |

## B. Phòng spa

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| B-01 | P1 | Level 1 dọc **(trình duyệt)**, chơi hết: chải bùn bằng scrubber, xà phòng, xả, sấy, đút bánh. Đợi `win` | `bath` đi `dirty`, `soapy`, `wet`, `done`; `mud` thẳng tới `done` trong khi `bath` còn `dirty`. Mỗi việc xong Comfort +0.15 (bốn việc). Hết vết thì `phase` là `treat`, sau khi ăn là `won`, 3 sao |
| B-02 | P1 | Như B-01, màn ngang | Như B-01. Tay với tới được mọi điểm `todo` |
| B-03 | P1 | Level 1: chụp lúc `progress` khoảng 0.5 và 1 của từng bước | Bọt, nước, lông khô hiện **đúng vệt tay** rồi phủ cả người. Mắt, mũi, miệng, lòng tai không dính bọt. Đủ mức cần thì phần còn lại tự lan nốt trong 0.5 s. Nước trong bồn đục dần, trong lại, rồi rút |
| B-04 | P1* | Level 1: (a) sponge khắp người bằng thao tác chuẩn, vuốt thẳng qua cả đốm bùn, rồi giữ yên và chà sponge ngay trên bùn thêm 5 s; đọc, chụp. (b) scrubber 5 nhát trên bùn, đọc sau từng nhát. (c) Vào lại level: scrubber 5 nhát trên bùn **trước khi** có xà phòng, rồi mới sponge khắp người | (a) `bath` là `dirty`, `progress` 1; `mud` vẫn `progress` 0, nhìn rõ trên nền bọt; Comfort không đổi; bùn nhấp nháy, nút scrubber nảy trong 1 s, nút sponge có dấu tích dù bùn còn; chà sponge thêm quá 1.2 s thì `thought` hiện `scrubber`. (b) `progress` tăng sau **mọi** nhát và không bao giờ tụt; `mud` `done` và `bath` sang `soapy` cùng lúc. (c) `mud` `done` khi chưa có xà phòng, không bị trừ; vừa đủ xà phòng là sang `soapy` ngay |
| B-05 | P1 | Level 1, mỗi ý một lần vào level: (a) shower giữ 700 ms lên người khi `dirty`; (b) đủ xà phòng, còn bùn, shower 700 ms gần đốm bùn; (c) dryer 700 ms khi `soapy`; (d) sponge 1500 ms khi `soapy` | (a) -0.05, `thought` là `sponge`. (b) -0.05, `scrubber`. (c) -0.05, `shower`. (d) không đổi. Không lần nào làm mất độ phủ đã có |
| B-06 | P2 | Level 1, xà phòng: phủ khoảng 60%, dừng tay 4 s, chụp. Phủ tiếp tới khoảng 85% (chừa một chỗ nhỏ và cả đốm bùn), dừng 4 s, chụp | Chưa tới 2 s sau khi dừng tay, dải vàng đã chạy qua vùng còn sót, mỗi giây một lượt (từ 70% trở lên thì sáng ngay, không chờ). Hai lần sáng **như nhau**, lần sau không mờ hơn. Bùn không đổi màu |
| B-07 | P2 | Level 1 **(trình duyệt)**: đo thời gian từng bước khi rê theo `todo` ở tốc độ 400 px/s | Mỗi bước không quá 14 s. Ghi số đo để cập nhật GDD mục 5 (mốc cũ 8.9 s, 5.3 s, 5.1 s đo với bán kính lớn hơn, chỉ để so) |
| B-08 | P1 | Level 1: (a) chạm nút sponge rồi mới chà; (b) vào lại, kéo một mạch từ nút sponge lên người và rê tiếp | Cả hai cách `tool` đều là `sponge`, `progress` tăng |
| B-09 | P1 | Level 4: nhíp vào lá id 2, kéo 0.06; đọc; kéo 0.14; đọc. Thorn id 4: kéo 0.10 rồi 0.18. Làm khi người còn `dirty` | Kéo ngắn: vẫn `stuck`, vật bật về. Kéo đủ: `done`. Comfort không bị trừ lần nào |
| B-10 | P1 | Level 4: đang `dirty`, sponge `drag` chậm 2500 ms qua lá và gai. Tweezers giữ 700 ms ở chỗ lông trống | Không lần nào bị trừ |
| B-11 | P1 | Level 6: brush giữ yên trên tangle id 0 | `tangled` thành `done`. Chải tới đâu búi xẹp và sáng lại tới đó; xong thì lông vào nếp, không còn búi, không còn vòng xoắn. Level này không có `bath`, bồn không có nước |
| B-12 | P1 | Level 9: đọc vị trí bọ ngay sau `levelStart`, rồi mỗi 500 ms trong 8 s. Chạy lại lần nữa. Lượt ba: tweezers `tap` lúc bọ đang đậu | Hai lượt cho cùng chuỗi điểm. Bọ không đậu ngoài màn hay sau lưng. Chạm trúng thì `done` |
| B-13 | P1 | Level 11, `goo` id 1: tweezers giữ 700 ms rồi kéo 0.30; rồi shower giữ 1500 ms khi `bath` còn `dirty`; tweezers kéo 0.15; kéo 0.30 | Lần một: vẫn `sticky`, -0.05, `thought` là `shower`. Xối: `soft`, không bị trừ. Kéo ngắn: co về. Kéo dài: dãn ra rồi đứt, `done` |
| B-14 | P1 | Level 14, `grime` id 1: scrubber 12 lần khi chưa có xà phòng; sponge lên chỗ đó 1500 ms; scrubber 12 lần | Lần một: vẫn `caked`, Comfort **không** đổi, `thought` là `sponge`. Sau khi có xà phòng: mảnh vụn bong dần, `done` |
| B-15 | P2 | Level 14, `grime` id 1, sau khi có xà phòng: (a) scrubber `drag` 0.16 trong 1500 ms, 4 lần, đọc `progress`; (b) vào lại, 4 lần y như vậy nhưng mỗi lần 200 ms | (a) `progress` khoảng 0.19. (b) khoảng 0.48. Tỉ lệ (a) / (b) khoảng 0.4: chà chậm chỉ tính 40%. Cả hai còn `caked` là bình thường, không dùng để xét đạt hay hỏng |
| B-16 | P1 | Level 14 **(trình duyệt)**, `scratch` id 5: bandage giữ 700 ms lúc đầu; tắm xong cả người, gồm hai mảng `grime`; bandage `tap` | Lúc đầu `covered`, -0.05, `thought` là `sponge`. Đang `soapy` thì bọt phủ cả vết xước. Tắm xong thành `sore`, vết hiện rõ lại, dán được |
| B-17 | P2 | Level 18: burr id 3 kéo 0.15 rồi 0.25; bắt cả hai con bọ; shower giữ 700 ms trên tangle id 0 | Burr `stuck` rồi `done`. Mỗi lần chạm bắt đúng một con bọ. Shower là món thừa: -0.05, `thought` là `brush` |
| B-18 | P2 | Level 1, 4, 14: sponge giữ 1200 ms lần lượt ở đỉnh đầu, tai, bụng, chân trước, chân sau; chụp từng chỗ | Mỗi vùng một phản ứng đúng bảng GDD mục 9. **Ngón giữ yên thì miếng bọt vẫn nằm trên đúng vùng đó trong mọi khung hình.** Vùng lệch khỏi ngón tối đa, ở 540×960: đầu 60 px, tai 45, chân sau 30, chân trước 18, bụng 18 (40, 30, 20, 12, 12 nhân `k`). Level 1 không có vết ở các vùng này để đo thì chỉ nhìn phim |

## C. Phòng khám

Mỗi ca chạy trên level đầu tiên có vết đó. Ngoài kết quả ghi ở cột cuối, mọi việc xong đều phải: tăng Comfort đúng một phần, có tiếng, bé có phản ứng.

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| C-01 | P1 | Level 2, chơi hết: cả ba vết `cut` bằng thao tác chuẩn | `grimy`, `clean`, `creamed`, `done`. Vết sạch dần, kem nằm trên đường rách, băng dán đè lên và ôm theo chi, không thò đầu ra ngoài. Mỗi việc +0.067 |
| C-02 | P2 | Level 2, cotton trên id 0: (a) giữ yên 3000 ms; (b) vào lại, 3 lần `drag` 0.16 trong 100 ms | (a) và (b): vẫn `grimy`, Comfort không đổi. (b): bé nhăn mặt |
| C-03 | P1 | Level 3, chơi hết: 4 vết `sting` | `stinger` kéo 0.05 thì bật về, kéo 0.15 thì `swollen`. Giữ túi đá thì u xẹp dần rồi `done` |
| C-04 | P1 | Level 3, sau khi nhổ ngòi id 2: (a) icepack giữ 1500 ms, nhấc 1 s, giữ 1500 ms; (b) vào lại, rê nhanh qua lại 3000 ms trong tầm | (a): `done` sau lần hai. (b): vẫn `swollen` |
| C-05 | P1 | Level 5, `fever` id 0: (a) thermometer giữ 1500 ms, nhấc 2 s, giữ 1500 ms; (b) giữ 2600 ms; rồi syrup ở `petMouth` | (a): vẫn `hot`, thuỷ ngân tụt khi nhấc. (b): `checked`, có "ting". Uống xong: `done`, má hết đỏ |
| C-06 | P1* | Level 5, chưa đo: syrup giữ 700 ms ở `petMouth`. Vào lại: syrup giữ 700 ms trên trán. Level 22 **(trình duyệt)**, dọc và ngang, chưa nghe bụng: syrup giữ 700 ms đúng `screen` của `tummy`, rồi `drag` từ bụng tới gần miệng nhưng còn gần bụng hơn; sau cùng giữ ở `petMouth`. Level 5, chưa đo: kéo thìa từ khay thẳng tới miệng trong 2 s, tới nơi nhấc ngay; đọc Comfort suốt đường | Lần đầu: -0.05, `thought` hiện `thermometer`. Lần sau: Comfort không đổi. Level 22: đưa lên bụng thì Comfort không đổi ở cả hai khổ màn (S3-4), đưa vào miệng thì vẫn -0.05. Thìa đang trên đường thì Comfort không đổi ở bất cứ đoạn nào (S3-18); chỉ khi dừng hẳn 700 ms ở miệng mới -0.05 |
| C-07 | P1* | Level 8, `fracture` id 0: xray dọc `limb` 2500 ms, chụp giữa chừng; rồi wrap 6 lần, chụp sau lần 3 và lần 6. Vào lại, soi xong rồi quấn chỉ bằng nhát ngang ngắn 32·k px, đếm số nhát. Level 8, 17, 27: chụp cận hai mép băng khi xong | `hurt`, `cracked`, `done`. Xương chỉ thấy trong kính. Băng lan từ bàn tay lên vai, không hở, không lòi lông. Xong có `sticker`. Nhát ngắn: xong trong tối đa 14 nhát (S3-14). Lông không đâm qua mép băng, kể cả lông đen (S3-12) |
| C-08 | P2 | Level 8: xray quét từ `limb[0]` tới `limb[1]` trong 200 ms. Rồi soi đúng cách, sau đó wrap chỉ bằng `drag` dọc theo `limb`, 500 ms: đọc sau 6 lần và sau 16 lần | Quét nhanh: vẫn `hurt`, `progress` 0. Vuốt dọc cũng quấn được: mỗi nhát ít nhất nửa vòng, sau 6 lần `progress` từ 0.5, sau 16 lần đã `done`; ghi số nhát thật |
| C-09 | P1 | Level 10, `splinter`: đọc trước khi soi; tweezers `tap` đúng chỗ id 0; magnifier 1000 ms; tweezers kéo 0.12 | Trước khi soi: `hidden`, không nhìn thấy dằm trong ảnh, nhíp không có tác dụng và không bị trừ. Sau khi soi: `found`, thấy dằm cả khi bỏ kính. Kéo ra: `done` |
| C-10 | P1* | Level 22 **(trình duyệt)**, làm xong `tummy` để ba vết `rash` hiện ra. Id 2: 3 lần `drag` chuẩn. Id 3: chỉ `tap` một cái vào `screen`, đọc `progress`. Id 4: `tap` lần lượt vào đúng từng nốt đỏ, mỗi nốt một cú, ngón đứng yên. Đếm số nốt đỏ trước khi chạm. Làm ở dọc và ngang; lặp lại cách chấm ở id 2 và ở level 16 | Id 2 `done`, chỗ đã xoa hết đỏ. Id 3: đúng một nút, `progress` khoảng 0.14, chưa `done`. Mỗi vết vẽ **đúng 7 nốt**, nốt nào cũng nhìn thấy và tính là một chỗ. Chấm (Q2-2, Q3-2): mỗi cú được đúng một nốt, **bảy cú là `done`, không cú nào phí**; chấm lại nốt đã có kem thì không thêm gì (lượt 3: vẽ 10-11 nốt, phí 3-5 cú) |
| C-11 | P1 | Level 12, `tummy`: stethoscope giữ 1500 ms cách `screen` 0.08 chiều ngang; rồi giữ đúng `screen`; rồi syrup | Lần một vẫn `achy`, vòng quanh đầu nghe đổi màu khi tới gần. Lần hai `heard`. Uống xong `done` |
| C-12 | P1 | Level 13, `red_eye`: giữ eyedrops 5000 ms trên từng mắt | Mỗi mắt `done` sau ba giọt trúng. Giọt chỉ vào mắt đang chạm. Mắt trong lại |
| C-13 | P2 | Level 13 **(trình duyệt)**: chỉ chạm lúc mắt nhắm, 5 lần | Vẫn `teary`, Comfort không đổi, giọt lăn xuống má |
| C-14 | P1 | Level 22 **(trình duyệt)**: đo và nghe xong cả sốt lẫn đau bụng, rồi giữ syrup 2000 ms ở miệng không nhấc | Cả hai vết `done` lần lượt trong một lần giữ |
| C-15 | P1 | Level 8: xray giữ 1500 ms trên `scratch`; level 10: magnifier giữ 1500 ms trên `scratch` | Comfort không đổi: dụng cụ khám không bao giờ sai |
| C-16 | P1 | Level 15, `bump` id 0: wrap giữ 700 ms; rồi icepack giữ yên 3000 ms, chụp giữa chừng | Lần một: -0.05, `thought` hiện `icepack`. Lần hai: u xẹp dần, `swollen` thành `done` |

## D. Hai lượt, vết ẩn, vết ngủ

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| D-01 | P1 | Level 7 **(trình duyệt)**, chơi hết cả hai lượt, ghi mọi sự kiện | `phase` đi `care`, `move`, `care`, `treat`, `won`. `visit` 0 rồi 1, `station` `spa` rồi `clinic`, khay đổi. Cả level đúng một `levelStart`, một `win`. Id chạy tiếp, không quay về 0 |
| D-02 | P1* | Level 7, trong lúc `move`: đọc Comfort đầu và cuối; chạm và kéo liên tục trên thú; chụp lúc bong bóng phủ kín | Comfort không đổi, không việc nào chạy, `tool` null. Không thấy phòng cũ và phòng mới lẫn nhau. Không kẹt tiếng lặp |
| D-03 | P1* | Level 7: đọc `ailments` và `quests` lúc đầu, rồi ngay khi `bath` id 0 `done`. Màn dọc: chụp mỗi 400 ms trong 6 s | Đầu: 3 vết, 2 nhiệm vụ, bùn đứng trước, tắm đứng sau. Sau: 6 vết, 3 nhiệm vụ. Ba vết mới **đã nằm sẵn trên người, rõ hẳn**: không tấm nào vết to dần hay nảy, chỉ có vòng sáng nhẹ quanh nó. `quack` có `data-line="twist"` với đúng `twist.say` trong LEVELS.md. Màn dọc, hàng nhiệm vụ **vẫn đúng một hàng**: Quack nói trước; nhiệm vụ tắm nở ra với nền bạc hà và dấu tích to, **chữ không bị gạch**, khoảng 1.7 s sau tới nhiệm vụ mới (`peek`), giữ 2.6 s rồi thu. Không gì che ba vết đó. Màn ngang: dòng mới trượt vào cuối danh sách |
| D-04 | P1 | Level 12 (khám trước): ở phòng khám, syrup giữ 700 ms lên `goo` id 3 (ngủ), rồi lên `mud` id 2 | Vết ngủ không đổi, Comfort không đổi ngoài phần tụt theo thời gian. `bath` id 1 vẫn `dirty` |
| D-05 | P1 | Level 21: đọc lúc đầu; làm xong lượt 1; làm xong `fracture` | Từ đầu đã có `fracture` id 4 (ngủ, nhiệm vụ mờ), chưa có `fever`. Sau khi quấn bột thì `fever` hiện ra |
| D-06 | P1 | Level 12: làm lượt khám rồi lượt tắm | Khám trước, tắm sau. Bùn và mứt dính thấy được ngay từ phòng khám. Vào spa thì bé nhảy tõm xuống bồn, bồn đầy nước |
| D-07 | P1 | Level 7: `bath` là việc cuối của lượt | Vết đã rõ hẳn từ trước, Quack nói, khoảng 1.2 s sau bong bóng mới phủ |
| D-08 | P2 | Level 24: tạm dừng giữa `move` 5 s rồi chạy tiếp; lần khác, `Restart` ở lượt 2 | Dừng: đứng hình rồi chạy tiếp đúng chỗ. `Restart`: về lượt 1, mọi vết về ban đầu, một `levelStart` mới |
| D-09 | P2 | Level 7 và level 26: chụp thú ngay sau `move` | Lông sạch, khô, không còn bọt, nước, vết bùn sót. Vết của lượt 2 cùng chỗ, cùng cỡ, cùng màu như lúc còn ở spa |
| D-10 | P1 | **Người chơi góp ý: vết đừng đùng cái hiện ra.** Level 4, 7, 11, 16, 24, 26, 30 **(trình duyệt)**, dọc và ngang: chơi lượt 1 theo khay, xối và sấy bằng nhát vuốt rộng 400 px/s. **Từng khung hình** ghi `stage` của `bath`, trường `peek` của từng vết ẩn, và lúc `quack` có `data-line="twist"`. Level 7 thêm một lượt vuốt tránh chỗ vết `cut`, để hai bước đó tự xong nốt ở đấy | Còn bẩn hoặc còn bọt ở chỗ vết: 0. Xối xong: 0.4-0.6. Đạt 1 **trước** câu của Quack, cả ở lượt vuốt tránh. Chỉ tăng, không bao giờ tụt. **Không khung nào tăng quá 0.15** (khung dài hơn 50 ms thì tính trên mỗi 50 ms). Vết không có trong `ailments` tới khi `bath` `done`. `fever` ở level 16, 26, 30 theo kiểu cũ: chỉ hiện sau khi tắm xong |
| D-11 | P1 | Level 7 **(trình duyệt)**, dọc và ngang, chụp cận từng vết `cut` ở ngực, `scratch` ở chân trước, `scratch` ở tai, luôn cùng một khung cắt: còn bẩn; đủ xà phòng; xối được nửa; xối xong; sấy được nửa; sấy xong; mỗi 100 ms trong 1.5 s từ lúc Quack nói; vừa sang phòng khám. Xếp thành một dải cho mỗi vết rồi **chỉ nhìn ảnh**. Thêm một dải cho `thorn` level 4 và một dải cho `bump` level 24 | Bẩn, bọt: không thấy gì. Xối: vết mờ hiện đúng chỗ bọt vừa trôi. Sấy: rõ lên theo chỗ lông khô. **Không ảnh nào vết nhỏ hơn cỡ thật, to dần hay nảy.** Từ ảnh sấy xong trở đi vết không đổi nữa, sang phòng khám vẫn cùng chỗ, cùng cỡ so với chi, cùng màu. Lúc Quack nói, bé nhìn xuống vết và có vòng sáng nhẹ. Gai và cục u nhô dần lên khỏi da |
| D-12 | P1 | Level 4 **(trình duyệt)**: xối xong, gai id 5 đã thấy mờ (toạ độ lấy từ một lượt chơi trước). Tweezers giữ 700 ms rồi kéo 0.18 ngay trên gai; đọc `ailments`, `quests`, Comfort; đứng yên 15 s. Sấy xong, kéo lại | Lần đầu: không gắp được gì, không có `thought`, Comfort chỉ tụt theo thời gian. Id 5 chưa có trong `ailments`, chưa có dòng `One more thorn!`, gợi ý không chỉ vào gai. Tắm xong: gỡ được ngay, `done` |

## E. Chuyện

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| E-01 | P1 | `start_level` thẳng vào level 1, 7, 13, 19, 25 | **Không bao giờ có `postcard`.** `levelStart` trong 3 s. `quack` nói đúng `hello` |
| E-02 | P1 | Thắng level 1, bấm `next`; đợi 3 s; bấm `help` | `postcard` hiện, có ảnh chương, bé, `call` của level 2. Chưa có `levelStart` khi thẻ còn mở. Bấm `help` thì `levelStart` với `index` 1 |
| E-03 | P1 | Lần lượt: `restart` ở popup dừng (`pause`), `retry` sau khi thua, `care-again` trong vườn, tải lại trang. Rồi `play` trong vườn | Bốn cách đầu vào thẳng level: không có `postcard`, đúng một `levelStart` mỗi lần, Quack vẫn nói `hello`. `play` thì có bưu thiếp |
| E-04 | P1 | Trong lúc `postcard` đang mở, gọi `start_level` level 5 | Thẻ đóng, vào thẳng level 5, một `levelStart` |
| E-05 | P1 | Cả 30 level (cùng lượt A-03): so chữ của nhiệm vụ và `ids` với loại vết | Dòng nào cũng khớp vết của nó, không dòng nào nhắc tới dụng cụ. Vết ẩn không lộ trong nhiệm vụ, HUD, gợi ý, thẻ `Paused`: đọc chữ trong cả trang trước khúc ngoặt, không có câu của nhiệm vụ ẩn. Hình vết lộ dần trên người khi xối, sấy là đúng luật (D-10), không tính là lộ |
| E-06 | P1* | Level 14 dọc (bốn nhiệm vụ): chụp mỗi 400 ms trong 10 s sau `levelStart`. Chạm icon thứ ba, đợi 4 s; chạm lại nó hai lần cách nhau 500 ms. Rồi chà lên thú ngay khi viên đang nở. Mở `Paused`. Sang level 5: làm xong sốt, đọc `quests`. Làm lại cả hai ở màn ngang | Dọc: luôn đúng một hàng, chiều cao `quests` không đổi. Vào level thì từng icon nở lần lượt từ trái sang, mỗi viên khoảng 1.3 s, không bao giờ hai viên cùng lúc. Chạm icon nào icon đó nở 3 s, chạm lại lúc đang nở thì thu ngay, bé không phản ứng. Chà lên thú vẫn làm việc như thường. Level 5, xong sốt: nhiệm vụ đó `done` true, nền bạc hà, dấu tích to rồi thu về góc, chữ không bị gạch; nhiệm vụ của hai vết cắt trượt vào, `done` false. `Paused` có đủ chữ của mọi nhiệm vụ đang thấy. Ngang: danh sách có chữ như bản trước |
| E-07 | P1 | Level 4: để bước sấy lại sau cùng. Dryer rê liên tục, không nhấc tay, tới khi `bath` `done` và thêm 2 s | Gai rõ dần theo chỗ lông khô, không nảy ra. `bath` vừa `done` là Quack nói; dụng cụ không bị giật khỏi tay, không bị trừ |
| E-08 | P1 | Level 2 **(trình duyệt)**: chạm bỏ qua mọi câu, mọi thẻ ngay khi hiện, không đọc gì, chơi tới level 3 | Chơi được trọn. Không câu nào khoá thao tác. Chạm lên thú khi Quack đang nói vẫn làm việc |
| E-09 | P1 | Thắng level 1 thật, chụp thẻ kết quả | Hai ảnh: trước lấm lem và buồn, sau sạch, vui, có phụ kiện. Không ảnh trống, không dính HUD. `ending` đúng LEVELS.md |
| E-10 | P1 | `debug`: thắng lần lượt level 1 tới 6, sau level 6 bấm `next`, đợi 3 s, chụp, đọc `letters`; **tải lại trang** rồi thắng lại level 6, `next` | Lần đầu: trang `reunion` có sáu bé đeo phụ kiện đứng trên **ảnh Sunny Farm của chương** (không phải khu vườn 3D), không bé nào che mặt bé khác, rồi thư của L. (`letter`). `letters` là `[0]`. `reunion-next` mở bưu thiếp level 7. Lần sau: đi thẳng tới bưu thiếp |
| E-11 | P2 | `debug`: thắng level 30 khi 29 level kia đã có sao | Trang đoàn tụ chương 5 trên ảnh Snowy Hill: Lucky to nhất ở giữa, Quack trên đầu, pháo giấy, không có thư. `letters` có thêm 4. `reunion-next` đi tới level ít sao nhất |
| E-12 | P1 | Ở 360×640 và 844×390, chụp các câu dài nhất: `call` level 25, 2, 17; `hello` level 1, 3; `twist` level 30, 7, 22; `ending` level 3, 1; nhiệm vụ level 11, 24, 4 lúc viên thuốc đang nở | Không chữ nào tràn hay bị cắt. Màn dọc: lời Quack **đúng một dòng**, câu dài thì chữ nhỏ lại; ghi cỡ chữ nhỏ nhất đo được, dưới 11 px thì báo. Màn ngang: lời Quack nằm gọn trong dải bên cạnh bé, không chạm vào bé. Viên thuốc nằm gọn trong màn, chữ một dòng, các icon khác vẫn còn đủ trên hàng |
| E-13 | P2 | `debug`: thắng level 6 lần đầu, bấm `garden` thay vì `next`, đọc `letters`; rồi `care-again` level 6, thắng, `next` | Sau `garden`: `letters` chưa có 0. Lần sau trang đoàn tụ vẫn hiện: người chơi không mất thư |

## F. Comfort, sai dụng cụ, thua

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| F-01 | P1 | Level 1: dryer giữ yên 3000 ms trên người khi `dirty` | Trừ đúng 0.05 một lần (0.50 còn 0.45), dù giữ lâu. Bé lắc đầu, `thought` hiện `sponge` |
| F-02 | P1 | Level 1: (a) dryer chạm 200 ms; (b) sponge giữ 1500 ms ở chỗ đã đủ xà phòng; (c) shower giữ 1500 ms khi đã sang `wet` | Cả ba: Comfort không đổi |
| F-03 | P2 | Level 11, `bath` còn `dirty`: shower đặt lên `goo` id 1, giữ 1500 ms cho mềm, rồi `drag` 2500 ms ra lông trống, không nhấc tay | Không bị trừ vì lần chạm này đã làm việc đúng |
| F-04 | P1 | Level 4: đọc Comfort, đợi 20 s, đọc lại. Level 1, 2, 3: như vậy | Level 4 giảm 0.056. Level 1-3 không giảm |
| F-05 | P1 | Level 1: dryer sai có chủ ý 10 lần trên người lúc `dirty`, mỗi lần nhấc tay. Rồi bấm `retry` | Sau lần thứ 10 có `lose` đúng một lần, `phase` là `lost`, thẻ `needs a little rest`. Không treo ở mức 0. `retry`: `levelStart` mới, Comfort 0.50 |
| F-06 | P1 | Level 7 **(trình duyệt)**: qua tới lượt 2 rồi để thua. Bấm `retry` | Thua được ở lượt 2. Chơi lại từ lượt 1 ở phòng spa |
| F-07 | P2 | Level 2: ointment sai có chủ ý lên `cut` còn `grimy` 7 lần rồi chơi hết. Làm lại với 9 lần sai | Comfort lúc vào `treat` khoảng 0.75, 3 sao; rồi khoảng 0.65, 2 sao |
| F-08 | P1 | Level 4: mở popup dừng, đợi 10 s, `resume`. Thử chà lên thú khi popup đang mở. Mở lại popup, bấm `garden` | Comfort không đổi khi dừng, `paused` true. Thú không nhận thao tác. Sau đó chơi tiếp bình thường. `garden` về Khu vườn, không có `win` hay `lose` |
| F-09 | P2 | Level 2 **(trình duyệt)** tới `treat`: (a) `tap` vào miệng trong 0.5 s đầu của `treat`; thả bánh giữa đường; đợi 15 s; `tap` vào miệng. (b) vào lại, kéo bánh từ nút tới miệng ngay khi nút hiện | (a) Cú chạm sớm không tính (`TREAT_CALM_SEC` 0.9). Bánh nảy về nút. Comfort không đổi trong lúc chờ. Chạm miệng sau đó thì thắng. (b) Thắng ngay, không phải đợi 0.9 s |
| F-10 | P1 | **Q6-3, lắc đầu khi dùng sai.** Đủ sáu loài, mỗi loài giữ yên 700 ms, quay từng khung hình trong 1.2 s: level 1 dryer lên người khi `dirty`; 2 ointment lên `cut` id 0; 3 icepack lên `sting` id 0; 5 cotton lên `fever` id 0; 6 brush lên `leaf` id 4; 8 wrap lên `fracture` id 0 | Đầu lắc hai nhịp **cân nhau**, mỗi bên khoảng 20-25°, xong trong 0.7 s. **Khung hình nào cũng thấy cả hai mắt.** Miệng `mouth_sad`; mỗi lần trừ đúng 0.05 (lượt 6: nhịp đầu 80-90°, gần như mất mặt, nhịp sau chỉ khoảng 25°) |

## G. Hình, HUD, hướng dẫn

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| G-01 | P1 | Chụp level 1 tới 6 (đủ sáu loài, hai phòng) dọc và ngang | Thấy trọn thú kể cả tai thỏ; HUD, hàng nhiệm vụ, bong bóng Quack, khay không đè lên thú. Bé trông buồn. Vết nằm trên da, không lơ lửng, không chìm, kể cả ở tay chân (R-02). HUD không có nút về vườn |
| G-02 | P2 | Level 23 (sáu dụng cụ, có tắm) và 26 (hai lượt) ở 360×640, 390×844, 768×1024, 844×390 **(trình duyệt)**. Đang làm thì xoay màn | Nút khay từ 48 px. Xoay xong bố cục lại đúng, độ phủ và tiến độ giữ nguyên, tiếng lặp không kẹt |
| G-03 | P1* | Người chơi mới, level 1, không chạm gì 5 s, chụp ba tấm cách nhau 700 ms. Chải xong bùn, đợi 4 s, chụp. Phủ đủ xà phòng, đợi 4 s, chụp. Xả xong, đợi 4 s, chụp. Thắng level 1, `care-again` level 1, chụp khay. Vào lại với save trống: phủ đủ xà phòng **trước**, chừa bùn, chụp ngay, đợi 4 s, chụp | `hand` cầm **scrubber** chải ngang qua bùn, không có vòng tròn đầy dần. Hết bùn thì cầm sponge vuốt dài **khắp người**, không chà một đốm; rồi shower; rồi dryer. Chạm màn hình là tay biến mất. Nút tới lượt sáng và nhún nhẹ, lần lượt scrubber, sponge, shower, dryer; nút chưa tới lượt mờ còn 55% nhưng chạm vẫn chọn được. Thắng rồi chơi lại: không nút nào mờ. Xà phòng trước: nút sponge có dấu tích, nút scrubber nảy ngay, `hand` chỉ scrubber |
| G-04 | P1 | Save trống, vào thẳng level 2, 3, 5, 6, 8, 10, 12, 13; mỗi level đợi 4 s, chụp. **(trình duyệt)** với save đã học sponge, scrubber, shower, dryer, tweezers: level 11, 14, và level 16 ở lượt 2. Level 6 và 8 làm thêm với save đã học tweezers và bandage: chụp lúc đầu, gỡ hết lá và gai, đợi 4 s, chụp | `hand` luôn chỉ việc đầu tiên theo thứ tự khay, diễn đúng động tác ở bảng GDD mục 11. Level 11: lúc đầu là sponge khắp người, **chưa phải** xối kẹo; bài xối kẹo chỉ tới sau khi xả xong người, và chỉ khi kẹo còn chưa mềm. Level 14: gỡ hết lá thì tới sponge; đủ xà phòng thì tới bài riêng cho bẩn khô (khoá `grime`), scrubber. Level 16 vẽ xoắn ốc. Với `stethoscope` thì không chỉ đúng chỗ nghe thấy. Level 6, 8: còn lá, gai thì `hand` chỉ lá, gai; gỡ hết rồi mới tới bài mới (lược, X-quang) |
| G-05 | P2 | Đã học hết, level 15: đứng yên 9 s, chụp; tới 15 s, chụp | 8 s: vết nhấp nháy, không lộ dụng cụ, không có `hand`. 14 s: nút của dụng cụ đúng nhún. Không bao giờ gợi ý `wrap` (món thừa) |
| G-06 | P2 | Chụp bốn mức mặt của từng loài, đều trong `care`: đầu level; sau 6 lần sai; giữa level (Comfort 0.58-0.79); lúc Comfort từ 0.80 **và không còn vết đau** mà vẫn còn việc (`G-06h`: level 1, 6, 9, 18, 23). Chụp thêm lúc `treat`. Pug ở level 5, 11, 16 chưa có lúc nào đạt mức thứ tư, vì vết đau xong sau cùng; thử level 22, khi chỉ còn vết `rash` cuối | Bốn nét mặt khác nhau rõ, đúng GDD mục 9; mức thứ tư há miệng cười. `treat` có nét mặt riêng, không tính là mức thứ tư. Pug không cười ở 5, 11, 16 là đúng luật. Không có hai miệng hay hai kiểu mắt cùng hiện. Còn vết đau chưa chữa thì mặt nền không cười |
| G-07 | P2 | `debug`: thắng một level của mỗi loài, chụp mỗi 300 ms trong 2.4 s | Động tác thắng đúng loài. Chỉ gấu trúc giơ cả hai tay. Thỏ nhảy tại chỗ, cả người rời đất; các con còn lại luôn có ít nhất một chân trước chống đất |
| G-08 | P1 | **Người chơi góp ý: cầm vòi sen và máy sấy ở cán.** Đủ sáu loài (level 1, 4, 11, 12, 14, 23), mỗi level ở 360×640, 390×844, 844×390, 768×1024 **(trình duyệt)**. Ở bước xối rồi bước sấy: với **mọi** điểm được tính (`todo` chỉ đưa 12 điểm, nên đọc lại sau mỗi nhát), tìm chỗ đặt ngón để nước, gió trúng điểm đó. Level 11, 12, 23 thêm các vết `goo`. Rê một nhát ngang từ mép trái sang mép phải, quay lại. Save trống, level 1: chụp `hand` ở hai bước này | Điểm nào cũng có chỗ đặt ngón **trong màn hình, cách mọi mép từ 12 px**, kể cả tai phải, chân phải và điểm thấp nhất; vuốt từ trên người bé xuống là tới, không phải đặt ngón lên nút khay. **Ngón ở cán, không che chỗ đang làm:** chỗ nước, gió trúng cách tâm ngón từ 34 px (`HOLD_FINGER_PX`), chếch lên trên bên trái. Gần mép phải thì cán xoay dần về thẳng đứng, không giật. `hand` cũng cầm ở cán |
| G-09 | P1 | Cầm ở cán không được làm tắm chậm đi. Level 1 dọc và ngang, cùng một script trên `builds/09-every-part-30-level.html` và trên bản mới: chỗ nước, gió trúng đi cùng một đường, nhát ngang chia đều từ đầu xuống chân, 400 px/s, ba lượt mỗi bản. Rồi tay chỉ nhìn ảnh như R-13 (a), level 1 và 23 ở 390×844 và 844×390 | Bước xối và bước sấy, trung bình ba lượt, **không chậm hơn bản 09** (chênh dưới 5% là sai số đo). Tay nhìn ảnh: mỗi bước vẫn trong 14 s chà thật, không quãng nào quá 2 s mà không thấy việc |

## H. Khu vườn, lưu, hiệu năng

| Mã | Mức | Bước | Mong đợi |
|---|---|---|---|
| H-01 | P1 | Thắng level 1, bấm `garden`; chạm bé; `care-again`; quay lại vườn; `play` | Biscuit ở vườn với nơ và lông vàng. Thẻ có tên, câu kết, sao. `care-again` vào level 1, `play` mở bưu thiếp level 2 |
| H-02 | P2 | `debug`: thắng lần lượt level 1 tới 14, vào vườn | Đúng 12 bé: level 3 tới 14. Không bé nào chồng lên bé khác. Dưới 120 draw call |
| H-03 | P1 | Thắng level 1, `next`, `help`, tắt Music ở level 2, tải lại trang | Vào lại level 2 từ đầu, không bưu thiếp. Vườn còn Biscuit, số sao giữ nguyên, Music vẫn tắt. Vào lại level 1 thì bài dạy scrubber và sponge không tự hiện |
| H-04 | P2 | Level 7: tải lại trang khi đang ở lượt 2 | Vào lại level 7 từ lượt 1 |
| H-05 | P1 | Level 18, 26, 30, chất lượng tự chọn, chơi 20 s, trong đó có lúc cả người đầy bọt; rồi chạy lại với `?q=low` | Dưới 120 draw call ở cả hai phòng và lúc bong bóng phủ. Ghi thêm số đỉnh và fps ở level 6 (năm lá, lông rối) và 27 (băng, bột) để so với lượt 1. Đang bôi xà phòng không tụt quá 20% fps so với lúc yên. Từ 30 fps trên máy thật tầm trung. `low` không mất vết, không đổi luật. Headless đo fps thấp thì chỉ ghi lại, không tính hỏng |
| H-06 | P1 | Level 30 **(trình duyệt)**, chơi hết bằng thao tác thật, đo thời gian | Thắng được. Người thao tác quen tay xong trong không quá 100 s. Trang đoàn tụ chương 5 hiện ra |

## Ghi kết quả

Kết quả vào `docs/QA_REPORT.md`: mã ca, đạt / hỏng / chưa chạy, số đo, ảnh. Ca chưa chạy phải ghi lý do.
