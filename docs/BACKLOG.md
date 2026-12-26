# BACKLOG

Producer giữ file này. Trạng thái: `todo`, `đang làm`, `QA`, `xong`.

## M1: Vòng chơi cứu hộ
| Việc | Vai | Trạng thái |
|---|---|---|
| GDD, 20 level, test plan | game-designer | xong |
| 4 thú: puppy, kitten, bunny, panda | artist-3d | xong |
| Phòng spa, 7 dụng cụ, đồ vật, icon | artist-3d | xong |
| Lõi Three.js, bộ lông, vòng chơi, HUD, âm thanh | gameplay-dev | xong, bản chơi được: `builds/01-spa-20-level.html` |
| Kiểm thử theo TEST_PLAN | qa-tester | lượt 1 xong, xem M7 |

## M2: Khu vườn
| Việc | Vai | Trạng thái |
|---|---|---|
| Vườn 3D, các bé đã cứu ngồi chơi | artist-3d, gameplay-dev | xong |

## M3: Phòng khám (người dùng yêu cầu 25-12-2026: nhiều loại vết thương, không phải màn nào cũng tắm)
| Việc | Vai | Trạng thái |
|---|---|---|
| Luật 9 vết mới, 30 level trộn hai phòng | game-designer | xong |
| Phòng khám và bàn khám | artist-3d | xong |
| 10 dụng cụ, đồ vật, icon phòng khám | artist-3d | xong |
| Lượt khám, 9 vết, chuyển phòng | gameplay-dev | xong, chờ QA; bản chơi: `builds/02-spa-clinic-30-level.html` |
| Kem phải vuốt mới xong, băng bột cộng dồn khi vuốt dọc, X-quang chậm lại | gameplay-dev | xong, đang QA |

## M4: Thú bộ 2 (người dùng yêu cầu 25-12-2026: giống thực tế hơn chút, bớt lặp, giữ bộ cũ)
| Việc | Vai | Trạng thái |
|---|---|---|
| Cất bộ 1 vào `art/archive/pets_v1_plush/` | producer | xong |
| Mẫu thử: cún golden, mèo mướp | artist-3d | có ảnh, chờ người dùng duyệt; đang sửa mèo và mí mắt |
| Bốn con còn lại: pug, thỏ, gấu trúc, cáo | artist-3d | todo, sau khi duyệt mẫu |
| Shader lông theo `_GROOM` | gameplay-dev | todo |
| Kiểm tra lại vị trí vết trên model mới | game-designer | todo |

## M5: Story quest (người dùng yêu cầu 25-12-2026)
| Việc | Vai | Trạng thái |
|---|---|---|
| 5 chương, chuyện và nhiệm vụ cho 30 level | game-designer | xong |
| 16 icon loại vết cho dòng nhiệm vụ | artist-3d | xong |
| 5 ảnh nơi chốn cho bưu thiếp | artist-3d | xong |
| Bưu thiếp, dòng nhiệm vụ, Quack, khúc ngoặt, ảnh trước/sau | gameplay-dev | xong, đang QA; bản chơi: `builds/03-story-30-level.html` |
| Khúc ngoặt ở màn dọc nhỏ: danh sách việc che vết mới (level 24, 360×640). Thu dòng đã xong, chỉ mở dòng mới | gameplay-dev | chuyển sang M7 |

## M6: Tắm cả người (người dùng yêu cầu 25-12-2026)
| Việc | Vai | Trạng thái |
|---|---|---|
| Luật tắm mới, sửa các level spa | game-designer | xong |
| Bàn chải, kẹo nhầy, icon | artist-3d | xong |
| Trường phủ theo đỉnh, bọt cả người, nước trong bồn | gameplay-dev | xong, chờ QA |
| Tắm ngắn lại (24 s còn khoảng 19 s), bùn phải dừng lại chà (`MUD_STAY_SEC` 0.35) | gameplay-dev, game-designer | xong, đang QA |

## M7: Sửa sau QA lượt 1 (`docs/QA_REPORT.md`: 35/36 ca ưu tiên đạt, 0 lỗi S1, 4 lỗi S2)
| Việc | Vai | Trạng thái |
|---|---|---|
| V1 vết và băng ôm theo tay chân, V2 lông rối thấy rõ, V3 bọt phủ kín, `tint` cho lá và vết bẩn, S3-4 | gameplay-dev (chăm sóc) | xong, đã duyệt ảnh, chờ QA |
| Q1 cú chạm bị nút nhiệm vụ nhận mất, nhiệm vụ một hàng ở màn dọc, bỏ nút vườn khi chơi, khay, Quack, dẫn khay ở level 1 | gameplay-dev (giao diện) | xong, chờ QA |
| Màu `tint` theo lời kể, chữ "hurt leg", cập nhật GDD và TEST_PLAN | game-designer | xong; rong biển đổi thành lá bụi cây và lá cây che nắng |
| Chi gãy phải nhìn ra trước khi soi X-quang (co chi, vạch đau) | gameplay-dev (chăm sóc) | xong, chờ QA |
| **Người dùng góp ý:** bùn dùng bàn chải, vết còn việc thì phải còn thấy (TECH_DESIGN mục 16) | gameplay-dev (chăm sóc), game-designer | xong, chờ QA; bản chơi: `builds/04-brush-30-level.html` |
| **Người dùng góp ý:** khay xếp theo thứ tự cần làm, chải bùn trước rồi mới xà phòng (TECH_DESIGN mục 17) | producer, game-designer | code xong, chưa QA; bản chơi: `builds/06-done-tick-30-level.html` |
| **Người dùng góp ý:** gỡ lá, gai trước khi tắm hay chữa (TECH_DESIGN mục 17) | producer | code xong, chưa QA; sẽ có trong bản 07 |
| **Người dùng góp ý:** việc xong không gạch ngang chữ, dùng nền bạc hà và dấu tích | producer | code xong, chưa QA |
| QA lượt 2: 47 ca `P1*`. Sửa script trong `tests/qa` trước, danh sách ở đầu TEST_PLAN | qa-tester | xong trên bản 04: 43/47 đạt, 0 lỗi S1, 4 lỗi S2, xem M8 |
| S3-5 (vết quá gần ở level 6), S3-9 (mắt cười chìm trong lông đen) | chờ thú bộ 2 | todo |
| Ba sao có vẻ quá dễ: cân lại sau khi có người thật chơi thử | game-designer | todo |

## M8: Sửa sau QA lượt 2 (TECH_DESIGN mục 18)
| Việc | Vai | Trạng thái |
|---|---|---|
| Q2-1 ba bước tắm không kẹt, Q2-2 chấm kem, Q2-3 tiếng máy sấy kẹt, Q2-4 khối xanh chớp, S3 kèm theo | gameplay-dev | dev báo xong, bản `builds/07-bath-fix-30-level.html`, QA đã xác nhận. Chưa làm: S3-15, 17, 19, màu mí mắt lúc lông ướt |
| QA lượt 3 (ngắn): kiểm lại Q2-1 tới Q2-4, thứ tự khay mới, dấu tích | qa-tester | xong: 21/22 đạt, hết bốn lỗi S2 cũ. Lỗi mới Q3-1 tới Q3-5, S3-21, xem dưới |
| Chép số mới của `BALANCE` vào GDD | game-designer | xong |
| `BATH_SURE_COVER` 0.4 có làm bước xối, sấy tự xong khi chỉ rê ở bụng không (GDD mục 16). Nếu có: xà phòng 0.4, xối và sấy 0.5, và tìm chỗ gây kẹt 44% ở level 14 | gameplay-dev | xong trong `src/`: xà phòng 0.4, xối và sấy 0.5. Chỉ rê ở bụng 16 s không tự xong (tới giây 23 thì xối tự xong). Bị Q3-1 thay: đường tắt phải đòi cả đầu và chân |
| Vẽ `cut`, `scratch`, `rash` thẳng vào lông thay cho miếng 3D (người dùng: "giống miếng dán, không giống vết xước"). TECH_DESIGN mục 19 | gameplay-dev làm ảnh thử, người dùng chọn, rồi artist-3d vẽ lại 3 icon | cả ba đạt (producer), ảnh `art/renders/wounds_v1_vs_v2.png`, chờ người dùng chọn. fps đạt (level 7 +0,7 %, level 2 nhanh hơn 25 %). Còn 3 icon |
| Ngón không che đầu dụng cụ: kính lúp, X-quang, tăm bông, siro, ống nghe, nhiệt kế, kem, nhỏ mắt, bánh (TECH_DESIGN mục 20) | producer | xong trong `src/`, đã thử level 1, 4, 9, 11, 12, 21 (đếm từ 0), dọc và ngang; QA sửa script theo `finger` rồi chạy lại nhóm C |
| `log_level` luôn gửi `difficulty: normal`: `registerFalconGame` trong `src/falcon-game.ts` (file của IDE) không chuyển `difficulty`, `levelId` từ `levelStart` | bên làm Falcon IDE | game gửi đúng rồi, không sửa được từ phía game; đã báo người dùng |
| Q3-1 (producer nâng lên S2): chỉ chà bụng mà bước tắm tự phủ cả người. Đường tắt chỉ mở khi đầu và chân cũng đã được làm; chỉ rê bụng 25 s thì không bước nào tự xong | gameplay-dev | xong, `builds/08-whole-body-30-level.html`, QA lượt 4 đạt trừ Q4-1 |
| Q3-2 nốt phát ban vẽ ra khớp chỗ được tính, Q3-3 mí mắt theo lông ướt, Q3-5 lời Quack tràn bong bóng, S3-21 chóp tai nếu gọn | gameplay-dev | xong, `builds/08-whole-body-30-level.html`, QA lượt 4 đạt trừ Q4-1 |
| Script QA chạm theo `finger`, phép đo R-13 (c) mới, đếm nốt phát ban | qa-tester | xong |
| QA lượt 4 trên bản 08 | qa-tester | xong: 23 đạt, 2 hỏng (Q4-1, Q4-2) |
| Sau khi dev giao: chép số mới vào GDD; TEST_PLAN R-13 (c) bỏ mốc giây 23, R-15 mốc 5%, R-17 bỏ đòi bàn tay ở level 4 khi đã học hết bài | game-designer | xong |
| Q4-1 (S2): chà cả mảng bụng lên xuống thì xối, sấy vẫn tự xong (level 23 ngang, giây 14,2), bỏ một chân sấy cũng tự xong. Chia riêng trán + đỉnh đầu, tai, chân trái, chân phải | gameplay-dev | xong, `builds/09-every-part-30-level.html`, chờ QA lượt 5 |
| Q4-2 (producer nâng lên S2): vết trầy nhìn đã sạch từ progress 0,4-0,6 mà bước lau chưa xong. Hạt bụi rõ hơn, hạt giữa vùng da mất sau cùng | gameplay-dev | xong, `builds/09-every-part-30-level.html`, chờ QA lượt 5 |
| QA lượt 5 trên bản 09: `r13c.mjs` mọi nhóm, `grit.mjs` hai chiều, `all30.mjs`. Đạt thì thay link chính | qa-tester | xong: 0 lỗi S1/S2, 60/60 lượt thắng. Bản 09 đã lên link chính và `dist/` |
| Q5-1: bỏ sót chân trước mà bước tắm vẫn tự xong. Thêm `arm_L`, `arm_R` vào `BATH_PARTS`, mỗi bên một phần (bản 10) | gameplay-dev | đang làm |
| QA lượt 6: 13 ca P2 chưa chạy lần nào, trên bản 09 | qa-tester | xong: 13/13 đạt, 3 ca cần sửa câu mô tả, 3 lỗi S3 |
| Q6-2 vết ở level 7 nằm giữa hai chân, Q6-3 lắc đầu quay quá mạnh (bản 10) | gameplay-dev | đang làm |
| Q6-1 nới giới hạn lệch vùng trong GDD mục 9; sửa B-15, B-18, G-06, G-07 trong TEST_PLAN; ca mới F-10 cho cú lắc đầu | game-designer | xong. Lượt QA sau: `p2_looks.mjs` đổi B-18 theo bảng giới hạn từng vùng |
| **Người dùng yêu cầu:** đưa lên GitHub và GitHub Pages. `main` = mã nguồn, `gh-pages` = `index.html` của bản đã qua QA. Trang: https://lamdx22.github.io/cozypawsanimalspa/ | producer | xong với bản 09; bản 10 đẩy lên cả hai nhánh sau khi qua QA |
| Tải lại trang ở bưu thiếp của màn kế (đã thắng, chưa bắt đầu màn mới) thì game mở lại màn vừa thắng; sao không mất. Do `src/falcon-game.ts` nhớ màn bắt đầu gần nhất, tệp này của IDE | producer | để sau |
| Kiểm lại phần tắm trên bản 10, rồi thay link chính; cập nhật GDD, TECH_DESIGN 18, TEST_PLAN R-13 (c) theo số của dev | qa-tester, producer | sau khi dev giao |
| Tay vuốt rất nhanh trên máy chậm (vị trí ngón 48 ms một lần) có thể nhảy qua cả một chân nên thanh dừng ở 97 %. Dò thêm điểm giữa hai khung hình trong `src/level.ts` | gameplay-dev | để sau, đợi thử trên điện thoại thật |
| Tắm thật chỉ 11.5 s chứ không phải 19.3 s: tính lại drain cho 14 level có tắm (tăng 7-19%), sửa cùng lúc `levels.ts`, `check_levels.mjs`, LEVELS | game-designer, gameplay-dev | sau khi bản 10 qua QA |
| Q3-4: `bump` giống kẹo mút, `grime` giống miếng vá, `thorn` giống cà rốt. Vẽ lại cùng kiểu với vết mới | chờ người dùng | hỏi người dùng |

## M9: Góp ý khi chơi trên điện thoại thật (26-12-2026)

| Việc | Ai | Trạng thái |
|---|---|---|
| **Người dùng:** level 7 sấy xong vết thương mới "đùng cái xuất hiện". Vết có `appears` trỏ vào bath lộ dần khi xối và sấy, không nảy ra | gameplay-dev, game-designer | xong ở bản 11 |
| **Người dùng:** cầm vòi sen và máy sấy ở cán, không phải ở chỗ nước và gió | gameplay-dev (nhánh `held-handles`), game-designer | xong ở bản 12 (nhánh `b12`) |
| Q8-1: ngón chỉ vuốt trên người thú thì nước, gió không tới bàn chân, tai phải. Thanh đứng yên thì chỗ dưới ngón cũng được tính (`BathRun.help`) | producer | xong ở bản 12, QA lượt 8b đạt |
| Q8b-1: ấn yên trên chỗ đang sáng thì không bao giờ xong | producer | xong ở bản 12 |
| QA lượt 7 bản 11, lên web; rồi QA lượt 8 bản 12, lên web | producer, qa-tester | xong: bản 12 lên web 26-12-2026 |

## M10: Bớt lặp, thêm thú, thêm giải đố (người dùng chơi tới level 20 thấy chán, 26-12-2026)

Số liệu: vết mới cuối cùng xuất hiện ở level 18 (`burr`); 12 level cuối chỉ trộn lại vết cũ. Tắm đủ ba bước ở 14/30 level. Sáu loài nhưng bốn model.

| Việc | Ai | Trạng thái |
|---|---|---|
| Tạm bỏ bước đút bánh cuối level, giữ code và model để bật lại sau | gameplay-dev | vào bản 11 |
| Thiết kế vết mới, dụng cụ mới, câu đố nhẹ, xếp lại level 7-30: `docs/M10_DESIGN.md` | game-designer | xong bản đề xuất; làm hai đợt, thứ tự ở mục 4 |
| Hỏi người dùng: có làm đánh răng không, có xoá sao cũ của level 7-30 không | producer | đang hỏi |
| Bảy thú mới trong Blender (`art/pets_v3/`) | artist-3d | xong cả bảy, đã commit |
| Tám kiểu lông, 13 loài bằng model thật, nén model lúc build (cả game 6,4 MB) | gameplay-dev | xong, nhánh `coats` |
| Dụng cụ, đồ vật, icon đợt 1 (`art/m10/`) | artist-3d | xong, đã commit |
| Dữ liệu 30 level đợt 1: `docs/M10_LEVELS.md`, script `tests/m10/` | game-designer | xong; `drain` tính theo giây đo thật, trừ `fleece`, `rinse` trên rùa, `shell`, `bones`, `locket`, `mix` còn ước lượng |
| Bước 1: lắp 30 level, 13 loài, tắm còn 6 level (nhánh `levels`) | gameplay-dev | xong |
| Bước 2: việc nhỏ (nhánh `jobs`): `stuck`, `sand_ear`, `ice`, `quill`, `shed` xong; `rinse`, `cough`, `dull_shell` | gameplay-dev | xong |
| Bước 3: câu đố `vines`, `germ` (nhánh `puzzles`), bản chơi thử `builds/m10-puzzles-demo.html` | gameplay-dev | xong, chờ người dùng chơi |
| Bước 4: `fleece` với tông đơ; rồi `shell` (nhánh `puzzles`) | gameplay-dev | xong |
| Bước 5: `bones`, `locket`, `mix` | gameplay-dev | xong |
| Bước 6: `gash`, `film` (nhánh `wounds`) | gameplay-dev | xong |
| Gộp tất cả, chơi trọn 30 level dọc và ngang trên một tệp | gameplay-dev | xong: `builds/m10-polish-demo.html` (nhánh `m10-polish`) |
| QA lượt 9 và 9b, gộp vào `main`, lên web | qa-tester, producer | xong: bản 13 lên web 26-12-2026, `builds/13-new-friends-and-puzzles-30-level.html` |
| Bản vá 13b (nhánh `patch-13b`): mí mắt lúc đau (R9b-2), đầu dây cách mép màn hình (R9b-3), quả ké cạnh dây (R9b-1), vườn của người chơi cũ (R9b-4) | gameplay-dev | xong, lên web 26-12-2026, `builds/13b-eyes-and-tongues-30-level.html` |
| **Người dùng:** lưỡi các bé không tự nhiên; làm lại lưỡi 11 loài (`art/blender/tongues.py`) | artist-3d | xong ở bản 13b |
| **Người dùng:** que bông chìm vào chân mèo, tuýp thuốc nằm sau lưng (level 2). Mọi dụng cụ luôn vẽ trước con vật (`NEAR` trong `toolbox.ts`), kiểm bằng `tests/qa/sunk.mjs` | producer | xong ở bản 13c: `builds/13c-tools-in-front-30-level.html` |
| Sửa TEST_PLAN: các ca nhắc level 7 trở lên còn viết cho nội dung bản 12 | game-designer | todo |
| Vườn đủ 30 bé: ba cách ở `docs/M10_DESIGN.md` mục 8 | người dùng chọn | đang hỏi |
| Máy chậm: nối các nhát vuốt nhanh giữa hai khung hình | gameplay-dev | xong ở bản 13 |
| `mix` mức 2 và 3, `germ` mức 3, đảo thứ tự lọ | gameplay-dev | để sau |

Nhớ khi gộp:
- Level 14: `leaf` id 0 trên `arm_L` bị vành xô che, dời sang `leg_L` [0.35, 0.4, 0.85].
- Giây đo thật: `ice` 8,5 (đang giảm), `shed` 10,4, `sand_ear` 3,5 mỗi tai, `stuck` 6,1, `quill` 1,7-2,0. Sửa `WORK` trong `tests/m10/rules.mjs`, chạy `tables.mjs --write`.
- `germ` chỉ cho `tummy`, `fever`; không xếp vết ở chân cùng lượt với `germ`, không xếp vết trên đầu cùng lượt với `fever` có `germ`.
- QA sửa ca F-04, F-06 (dựa vào việc ngồi chờ) khi có `DRAIN_IDLE_SEC`.
- Đo trên điện thoại thật: chưa ai làm. Mở game với `?fps=1`, chơi một level có `fleece`, chụp màn hình bảng số.

## Để sau, chờ người dùng quyết
- Quảng cáo, shop phụ kiện, mạng chơi (SDK Falcon có sẵn, đang tắt).
- Thêm loài thú, thêm phòng.
