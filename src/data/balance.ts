// Copied from docs/GDD.md section 8. Every tuning number of the rules lives here.
export const BALANCE = {
  // Comfort
  COMFORT_START: 0.5,
  COMFORT_GAIN_TOTAL: 0.6, // chia đều cho số việc của cả level
  COMFORT_PARTS: { bath: 4, fleece: 5, shed: 5, dull_shell: 5 } as { [type: string]: number | undefined }, // việc dài cộng dần theo từng phần bằng nhau: mỗi bước tắm 4 phần, mỗi luống len, mỗi hàng lông, mỗi ô mai. Tổng của một việc không đổi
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

  // Vết lộ dần khi tắm (GDD mục 5): theo các điểm đếm nằm trong LIGHT_RADIUS quanh chính nó
  LIGHT_RADIUS: 0.1,
  LIGHT_WET: 0.5, // hết bọt mà lông còn ướt đẫm thì vết đậm chừng này; lông khô là 1
  LIGHT_BARE: 0.85, // như trên, cho da trần (rùa): không có lông che, mà vết mờ trên da xanh thì thành màu bùn
  LIGHT_HURTS: 0.6, // vết hiện rõ tới đây thì bé thấy đau, hết cười
  LIGHT_SEC: 0.5, // từ chưa thấy tới rõ hẳn không bao giờ nhanh hơn chừng này. Phần còn lại lúc tắm xong phải hiện hết trước REVEAL_DELAY_SEC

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
  TREAT_STEP: false, // bước đút bánh cuối level (GDD mục 12). Tắt: việc cuối xong là `won` ngay, không có phase `treat`; bật lại thì chạy như cũ
  TREAT_PX: 60,
  TREAT_CALM_SEC: 0.9, // vừa xong vết cuối, tay còn đang vuốt dở thì chưa tính là đút bánh; cầm bánh từ nút thì được ngay
  PULL_PX: { leaf: 36, thorn: 52, burr: 72, goo: 72, stinger: 40, splinter: 30 },

  // Kích thước vết, đơn vị 3D
  MUD_RADIUS: 0.13,
  GRIME_RADIUS: 0.11,
  TANGLE_RADIUS: 0.12,

  // Câu đố nhẹ (M10_DESIGN mục 2)
  PUZZLE_WRONG: 0.02, // Comfort mất mỗi lần sai
  PUZZLE_WRONG_MAX: 0.06, // cả câu đố không mất quá chừng này
  PUZZLE_DROP_AFTER: 2, // sai tới lần này thì lựa chọn sai vừa thử tự biến mất
  PUZZLE_NUDGE_SEC: 6, // chừng này không tiến triển thì thứ đúng nhúc nhích, bé liếc về đó
  PUZZLE_NUDGE_AGAIN_SEC: 3,
  PUZZLE_HAND_SEC: 12, // bàn tay làm mẫu một bước
  BOARD_EDGE_PX: 32, // chỗ chạm được của mảnh và lọ trên kệ cách mép dưới màn hình ít nhất chừng này: vuốt lên từ mép là về màn hình chính
  // Ghép mảnh: khoảng cách tới giữa chỗ trống
  FIT_ROOM_PX: 10, // chạm hụt ra ngoài mảnh chừng này vẫn nắm được
  FIT_PX: 28, // gần tới mức này thì mảnh tự hút vào
  FIT_LOOSE_PX: 46, // buông tay gần chỗ của nó tới mức này cũng tính là đúng
  FIT_WRONG_PX: 40, // buông tay ở chỗ trống khác gần tới mức này là sai, xa hơn thì chỉ trượt về
  FIT_LIFT_PX: 44, // mảnh nằm trên ngón tay chừng này để không bị che
  FIT_TAP_PX: 16, // ấn vào mảnh nằm nghiêng mà ngón không rời xa hơn mức này: nhấc lên là mảnh xoay 90°, ấn bao lâu cũng được

  // Gỡ dây. Mọi *_PX nhân k
  VINE_PULL_PX: 60,
  VINE_LEAST_PX: 20, // đầu dây nằm sát mép màn hình thì kéo ra tới mép là đủ, nhưng không ít hơn chừng này
  VINE_TIGHT_PX: 26, // kéo sợi bị đè tới đây thì tính là sai một lần
  VINE_EDGE_PX: 46, // px CSS, không nhân k: màn dọc, camera lùi cho mọi đầu dây cách mép trái, phải ít nhất chừng này. Vuốt từ mép vào là lệnh "quay lại" của Android; bé cựa còn mất vài px, luật là 40
  VINE_GIVE: 0.035, // đơn vị 3D: sợi bị đè chỉ nhích được chừng này
  VINE_END_PX: 40, // chạm cách đầu dây chừng này thì nắm được
  VINE_BODY_PX: 15, // chạm vào thân dây thì cả sợi sáng lên

  // Cắt len (M10_DESIGN mục 1). Các luống ở data/fleece.ts
  SHEAR_OFF_PX: 40, // nhân k; lệch khỏi luống hơn chừng này thì tông đơ chạy không
  SHEAR_STEPS: 28, // một luống chia chừng này khúc
  SHEAR_BLADE: 0.045, // đơn vị 3D: lưỡi cắt tới chừng này trước và sau chỗ nó đứng
  SHEAR_ENOUGH: 0.86, // cắt chừng này của một luống thì phần còn lại tự đi nốt
  SHEAR_BITE_SEC: 0.09, // len dưới lưỡi ngắn hẳn lại sau chừng này
  SHEAR_REST_SEC: 0.35, // phần tự đi nốt chạy từ lưỡi ra tới đầu luống trong chừng này
  SHEAR_LEFT_SEC: 0.35, // rời một luống dở dang chừng này thì chỗ sót sáng lên
  SHEAR_QUIET_SEC: 3, // đã bắt đầu cắt mà chừng này không cắt thêm được gì thì mọi luống còn lại sáng lên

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

  // Việc chăm sóc nhỏ (M10_DESIGN mục 1), mã ở src/play/jobs. Mọi *_PX nhân k
  WIGGLE_COUNT: 6, // stuck: đổi bên chừng này lần thì xô lỏng
  WIGGLE_PX: 36, // mỗi lần sang bên ít nhất chừng này
  BUCKET_SLIP_PX: 50, // xô còn chặt mà nhấc quá chừng này thì tuột tay, rơi lại
  BUCKET_LIFT_PX: 80,
  EAR_TILT_DEG: 70, // sand_ear: nghiêng tai khỏi đầu chừng này thì cát chảy hết cỡ
  EAR_SOFT_DEG: 45, // từ đây cát đã rỉ, chảy chậm
  EAR_POUR_SEC: 1.8, // giữ cộng dồn cho mỗi tai
  BREATHS: 3, // cough: số nhịp thở qua mặt nạ
  BREATH_IN_SEC: 1.4,
  BREATH_OUT_SEC: 1.4,
  BREATH_HELD: 0.7, // áp mặt nạ chừng này phần của một lần hít thì tính
  BREATH_LET_SEC: 0.45, // hít xong mà chưa nhấc ra trong chừng này thì mặt nạ bắt đầu mờ
  MASK_PX: 62, // mặt nạ (hoặc ngón) cách miệng chừng này thì áp vào
  POLISH_TURNS: 1.3, // dull_shell: số vòng cho một ô mai; một lần xoay tay đi được chừng 1,25 vòng vì quãng đường cũng tính
  POLISH_PX: 600, // chà thẳng từng này px cũng bằng một vòng
  POLISH_RADIUS: 0.15, // miếng đánh bóng làm sáng rộng chừng này, đơn vị 3D
  STAIN_RADIUS: 0.16, // rinse: vòi và máy sấy rửa rộng chừng này trên bộ phận đang bẩn, đơn vị 3D
  STAIN_RINSE_SEC: 0.7, // để một điểm ngay dưới vòi sạch hẳn
  STAIN_DRY_SEC: 0.5,
  STAIN_ENOUGH: 0.9, // sạch (hoặc khô) chừng này phần thấy được thì phần còn lại tự xong
  STAIN_ENOUGH_LEAST: 0.72, // làm quá STAIN_SURE_SEC giây thì chừng này là đủ: không ai bị kẹt
  STAIN_SURE_SEC: 7,
  STAIN_MISSED: 0.1, // nhưng còn quá chừng này chưa hề được chạm tới (BATH_TOUCHED) thì vẫn đòi STAIN_ENOUGH: mảng bỏ sót không tự sạch
  QUILL_PX: 44, // quill: kéo dọc theo gai chừng này thì tuột ra
  QUILL_OFF_DEG: 35, // lệch khỏi chiều gai quá chừng này thì gai xù lên, không ra
  QUILL_SHOW_AFTER: 2, // sau chừng này lần kéo lệch thì món đồ tự rướn dọc theo gai, chấm sáng chạy nhanh
  SHED_STROKES: 5, // shed: số nhát chải
  SHED_PX: 150, // mỗi hàng lông cần chừng này px chải xuống, nhát ngắn thì cộng dồn; không quá chiều cao thân bé trên màn hình
  SHED_BACK_PX: 60, // không nhấc tay: đưa lược ngược lên chừng này thì được nhát kế
  MELT_SEC: 1.0, // ice: gió ấm trên mỗi mặt băng, cộng dồn
  LACE_HIT_PX: 22, // gash: đầu ruy băng cách lỗ dưới chừng này thì xỏ qua
  LACE_PULL_PX: 50, // xỏ đủ lỗ rồi thì rút dây chừng này, hai mép khép lại
  PEEL_WIDE: 0.3, // film: bề ngang miếng khô trên da, đơn vị thế giới; trên màn dọc 360 px là khoảng 70 px
  PEEL_GRAB_PX: 26, // nắm được khi cách góc vênh dưới chừng này
  PEEL_OFF_DEG: 60, // kéo lệch quá chừng này thì miếng chỉ căng ra
  PEEL_TEAR_PX_PER_SEC: 900, // nhanh hơn thế thì rách, phần chưa bóc vẫn còn đó

  // Ngón cầm cán, không che đầu dụng cụ (tools/aim.ts)
  HOLD_FINGER_PX: 34, // từ mép đầu dụng cụ tới tâm ngón, ít nhất chừng này
  HOLD_EDGE_PX: 40, // ngón cách mép dưới màn hình chừng này thì đã sang hẳn bên phải dụng cụ; vòi sen, máy sấy: cách mép phải chừng này thì chỗ nước, gió đã tới tận mép

  // Sai dụng cụ
  WRONG_DWELL_SEC: 0.8, // ấn thử rồi nhấc sớm hơn thế thì chỉ ngơ ngác, không trừ: trẻ nhỏ ấn 0,5 tới 1 giây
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
  WIN_PRESENT_SEC: 0.9, // phụ kiện rơi xuống. Trước đó bé nhai bánh; TREAT_STEP tắt thì bé nhìn người chơi và vui lên
  WIN_SKIP_SEC: 1.6, // từ đây chạm vào thì ra thẻ thắng ngay. Trước đó tay có khi còn đang làm dở việc cuối
  AFTER_PRINT_SEC: 0.7, // ảnh "After" chụp sau khi phụ kiện bắt đầu rơi chừng này
  WIN_CARD_DELAY_SEC: 2.4,
  LETTER_SEC: 1.5, // trang đoàn tụ mở chừng này thì thư rơi xuống
  LOSE_CARD_DELAY_SEC: 1.6,

  // Gợi ý khi người chơi không làm được việc gì. Tính từ lần cuối có việc nhích lên, dù ngón có đang chạm hay không
  HINT_TUTORIAL_SEC: 3, // level có dụng cụ chưa từng dùng
  HINT_SOFT_SEC: 8,
  HINT_STRONG_SEC: 14,
  HINT_HAND_SEC: 20, // level nào cũng vậy: tới đây thì bàn tay làm mẫu, không ai phải ngồi mãi mà không biết làm gì
  HINT_CALM_SEC: 0.4, // ngón vừa rời màn hình chừng này thì bàn tay mới hiện, để không chớp giữa hai cái chạm
  HAND_MORE: 1.3, // bàn tay làm mẫu luôn làm quá mức game đòi chừng này lần (quãng đường, thời gian giữ, số vòng, số lần): chép hụt một chút vẫn xong
  HINT_LEAN_SEC: 4, // vừa phải nhờ bàn tay ở bước trước: bước này nó tới sớm chừng này, ở level nào và câu đố nào cũng vậy

  GARDEN_SLOTS: 12,
} as const;
