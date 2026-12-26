# M10 đợt 1: dữ liệu 30 level

Dữ liệu cho đợt 1 của `docs/M10_DESIGN.md`, cùng định dạng với `docs/LEVELS.md` để chép thẳng vào `src/data/levels.ts`. Trong lúc QA còn kiểm bản 11 thì `docs/LEVELS.md` vẫn là bản đúng; file này chỉ thay nó khi producer bảo.
Cách đọc `id`, `part`, `dir`, `appears`, `twist`, thứ tự khay và thứ tự nhiệm vụ: giữ như `docs/LEVELS.md`. Chỉ ghi ở đây những gì khác.

**Đã kiểm:** chữ, thứ tự khay, màu, vị trí trên file GLB thật, số giây, mức sao và các phép đếm chống lặp, cho **cả sáu bước**, bằng `node tests/m10/check.mjs`. Mọi vết của `FINAL` đã ngắm trong game, dọc và ngang (mục 5). **Chưa kiểm:** chưa có người chơi thử; số giây do máy đo (mục 3), riêng `fleece`, `shell`, `bones`, `locket`, `mix` còn là ước lượng.

## 1. Bật dần theo sáu bước

Dữ liệu ở đây có hai mảng:

- `FINAL`: 30 level khi xong cả đợt 1, cũng là 30 level game đang chơi (`LEVELS = FINAL` trong `src/data/levels.ts`).
- `EARLIER`: nội dung tạm của các bước 1 tới 5. Mỗi mục là một level đầy đủ, viết cho lúc chưa xong bước `before`. Cả sáu bước đã xong nên game không còn mang mảng này (bớt 19 KB trong bản dựng); nó chỉ còn ở đây cho các script kiểm.

`node tests/check_levels.mjs` kiểm đúng 30 level game đang chơi, và báo lỗi khi một level cần thứ chưa có code.

Sáu bước dưới đây là thứ tự làm, và là sáu bộ 30 level mà `tests/m10/check.mjs` kiểm sẵn (rồi kiểm thêm bộ game đang chơi, `--step now`).

| Bước | Cần có trong game | Level đổi khi bật |
|---|---|---|
| 1 | vết và dụng cụ của bản 11; đủ 13 loài bằng model thật và màu lông mới ở mục 4; `DRAIN_IDLE_SEC` (mục 3); bỏ đút bánh; `goo` ở lượt không tắm | cả bảng ở mục 2 |
| 2 | `glove` (`stuck`, `sand_ear`), `quill`, `shed`, `ice`, `cough`, `rinse`, `dull_shell` | 13, 14, 17, 20, 21, 26, 27, 28, 29 |
| 3 | phần chung của câu đố, `vines`, `germ` | 9, 12, 18, 24, 27 |
| 4 | `fleece` | 10, 25 |
| 5 | `shell`, `bones`, `locket`, `mix` | 15, 21, 22, 30 |
| 6 | `film`, `gash` | 19, 25, 26 |

- **Mỗi bé giữ một loài, một màu, một phụ kiện từ bước 1 tới bước 6.** Nội dung tạm chỉ đổi việc và câu chuyện, không đổi thú. Nhờ vậy ngay bước 1 đã có đủ 13 loài, và người chơi thử từng bản không thấy một bé đổi loài.
- Bước nào cũng đạt: không loài nào lặp trong bốn level liền, không việc chính nào lặp trong ba level liền, sáu level có tắm (1, 4, 7, 16, 23, 30).

## 2. Ba mươi level

### Khi xong đợt 1

Số sau tên câu đố là mức. **In đậm** ở cột "Lần đầu gặp" là thứ bản 11 chưa có. Giây là cả level, tính cho người chơi lần đầu.

<!-- tables.mjs: overview -->
| # | Bé, loài, màu | Việc | Lần đầu gặp | Giây | Có từ bước |
|---|---|---|---|---|---|
| 1 | Biscuit, `puppy` gold | **spa:** tắm cả người, bùn | tắm cả người, bùn | 52 | 1 |
| 2 | Mango, `kitten` orange | **khám:** 3 vết trầy | vết trầy | 48 | 1 |
| 3 | Clover, `bunny` gray | **khám:** 4 ong đốt | ong đốt | 45 | 1 |
| 4 | Bao, `panda` classic | **spa:** tắm cả người, bùn, 2 lá, 2 gai | lá, gai | 55 | 1 |
| 5 | Dumpling, `pug` fawn | **khám:** sốt, 2 vết trầy | sốt | 49 | 1 |
| 6 | Maple, `fox` red | **spa:** 4 lông rối, 5 lá | lông rối | 44 | 1 |
| 7 | Peanut, `golden` honey | **spa:** tắm cả người, 2 bùn → **khám:** vết trầy, 2 vết xước | vết xước | 67 | 1 |
| 8 | Pepper, `tabby` silver | **spa:** 2 lá, gai → **khám:** gãy xương, 2 vết xước | gãy xương | 43 | 1 |
| 9 | Domino, `hedgehog` brown | **khám:** Gỡ dây 1, 2 bọ, 2 vết xước | **Gỡ dây**, bọ | 39 | 3 |
| 10 | Daisy, `lamb` blackface | **spa:** cắt len, 3 dằm, vết xước | **cắt len**, dằm | 36 | 4 |
| 11 | Pudding, `pug` apricot | **spa:** 3 kẹo nhầy → **khám:** 2 ong đốt | kẹo nhầy | 49 | 1 |
| 12 | Rusty, `fox` amber | **khám:** đau bụng + Tìm bệnh 1 → **spa:** 2 lá, rửa một chỗ | đau bụng, **Tìm bệnh**, **rửa một chỗ** | 61 | 3 |
| 13 | Cocoa, `bunny` agouti | **khám:** 2 tai đầy cát, 2 mắt đỏ, vết xước | **tai đầy cát**, mắt đỏ | 46 | 2 |
| 14 | Smokey, `kitten` gray_tabby | **spa:** 2 lá, gỡ cái xô, rửa một chỗ | **gỡ cái xô** | 42 | 2 |
| 15 | Brownie, `turtle` sea | **khám:** Ghép mai 1, cục u, vết trầy | **Ghép mảnh**, cục u | 43 | 5 |
| 16 | Noodle, `lamb` cocoa | **spa:** tắm cả người, bùn, 2 lá → **khám:** sốt | - | 62 | 1 |
| 17 | Scout, `golden` red | **khám:** rụng lông, vết trầy, 2 dằm | **rụng lông** | 58 | 2 |
| 18 | Momo, `shihtzu` gold | **spa:** Gỡ dây 2, 3 quả ké, 2 lông rối | quả ké | 47 | 3 |
| 19 | Luna, `tabby` ginger | **khám:** 4 lớp khô, 2 mắt đỏ | **lớp khô** | 37 | 6 |
| 20 | Juniper, `hedgehog` chestnut | **khám:** 5 đồ cắm trên gai, dằm, cục u | **đồ cắm trên gai** | 46 | 2 |
| 21 | Bobo, `penguin` gray | **spa:** lá, rửa một chỗ → **khám:** gãy xương + Ghép xương 2 | - | 62 | 5 |
| 22 | Bean, `pug` silver | **khám:** nốt ngứa + Pha thuốc 1, 2 nốt ngứa, sốt | nốt ngứa, **Pha thuốc** | 44 | 5 |
| 23 | Mochi, `bunny` dutch | **spa:** tắm cả người, bẩn khô, kẹo nhầy | bẩn khô | 52 | 1 |
| 24 | Sunny, `puppy` cream | **khám:** Gỡ dây 3, 2 ong đốt, cục u | - | 56 | 3 |
| 25 | Snowball, `lamb` cream | **spa:** 2 lá, cắt len → **khám:** khép vết rách, vết xước | **khép vết rách** | 48 | 6 |
| 26 | Olive, `turtle` moss | **spa:** 2 bùn, rửa một chỗ, 2 lớp khô, đánh bóng mai | **đánh bóng mai** | 50 | 6 |
| 27 | Truffle, `penguin` cocoa | **khám:** chân kẹt băng, sốt + Tìm bệnh 2 | **chân kẹt băng** | 43 | 3 |
| 28 | Bamboo, `panda` cocoa | **spa:** 2 quả ké, rửa một chỗ → **khám:** đau bụng, 2 mắt đỏ | - | 59 | 2 |
| 29 | Frost, `fox` arctic | **khám:** gỡ cái xô, ho, cục u | **ho** | 43 | 2 |
| 30 | Lucky, `puppy` red | **spa:** tắm cả người, bùn, lông rối, quả ké → **khám:** 2 vết trầy, Ghép mặt dây 3 | - | 106 | 5 |
<!-- / -->

### Nội dung tạm

Level không có trong bảng này thì đã là bản cuối ngay từ bước 1.

<!-- tables.mjs: interim -->
| # | Ở bước | Bé, loài, màu | Việc | Giây | `drain` |
|---|---|---|---|---|---|
| 9 | 1 tới 2 | Domino, `hedgehog` brown | **khám:** 2 gai, 2 bọ, 2 vết xước | 31 | 0.0093 |
| 10 | 1 tới 3 | Daisy, `lamb` blackface | **spa:** 2 gai, 3 lông rối, 2 vết xước | 39 | 0.0074 |
| 12 | 1 tới 2 | Rusty, `fox` amber | **khám:** đau bụng → **spa:** 2 lá, kẹo nhầy | 39 | 0.0077 |
| 13 | 1 | Cocoa, `bunny` agouti | **khám:** 2 mắt đỏ, 2 vết xước, vết trầy | 45 | 0.0063 |
| 14 | 1 | Smokey, `kitten` gray_tabby | **spa:** 2 lá, 2 kẹo nhầy, lông rối | 36 | 0.0079 |
| 15 | 1 tới 4 | Brownie, `turtle` sea | **khám:** 2 cục u, vết trầy | 33 | 0.0087 |
| 17 | 1 | Scout, `golden` red | **khám:** vết trầy, cục u, 2 dằm | 51 | 0.0055 |
| 18 | 1 tới 2 | Momo, `shihtzu` gold | **spa:** 2 lông rối, 3 quả ké, 2 bọ | 39 | 0.0073 |
| 19 | 1 tới 5 | Luna, `tabby` ginger | **khám:** 2 mắt đỏ, 2 nốt ngứa, cục u | 39 | 0.0073 |
| 20 | 1 | Juniper, `hedgehog` chestnut | **khám:** 3 dằm, cục u, vết trầy | 55 | 0.0051 |
| 21 | 1 | Bobo, `penguin` gray | **spa:** 2 lá, lông rối → **khám:** gãy xương, sốt | 48 | 0.0062 |
| 21 | 2 tới 4 | Bobo, `penguin` gray | **spa:** lá, rửa một chỗ → **khám:** gãy xương | 42 | 0.0071 |
| 22 | 1 tới 4 | Bean, `pug` silver | **khám:** 3 nốt ngứa, sốt | 32 | 0.0091 |
| 24 | 1 tới 2 | Sunny, `puppy` cream | **khám:** 2 gai, cục u, 2 vết trầy | 45 | 0.0063 |
| 25 | 1 tới 3 | Snowball, `lamb` cream | **khám:** 2 cục u, 2 gai, 2 dằm | 43 | 0.0066 |
| 25 | 4 tới 5 | Snowball, `lamb` cream | **spa:** 2 lá, cắt len → **khám:** vết trầy, 2 vết xước | 50 | 0.0059 |
| 26 | 1 | Olive, `turtle` moss | **spa:** 3 lá, 2 gai, 2 kẹo nhầy | 36 | 0.0081 |
| 26 | 2 tới 5 | Olive, `turtle` moss | **spa:** 2 bùn, rửa một chỗ, đánh bóng mai | 41 | 0.007 |
| 27 | 1 | Truffle, `penguin` cocoa | **khám:** gãy xương, vết trầy, cục u | 43 | 0.0066 |
| 27 | 2 | Truffle, `penguin` cocoa | **khám:** chân kẹt băng, sốt, cục u | 36 | 0.008 |
| 28 | 1 | Bamboo, `panda` cocoa | **spa:** 3 quả ké, lông rối → **khám:** đau bụng, sốt | 45 | 0.0067 |
| 29 | 1 | Frost, `fox` arctic | **khám:** 3 cục u, 2 mắt đỏ, sốt | 50 | 0.0056 |
| 30 | 1 tới 4 | Lucky, `puppy` red | **spa:** tắm cả người, bùn, bẩn khô, lông rối, quả ké → **khám:** vết trầy, vết xước, sốt | 94 | 0.003 |
<!-- / -->

## 3. `drain` và số sao

**Mục tiêu:** người chơi lần đầu, không làm sai, được 3 sao; sai 3 lần thì còn 2 sao. Theo số của bản 11, sai 3 lần vẫn được 3 sao ở mọi level tới level 19.

Giữ nguyên `STAR3` 0.70, `STAR2` 0.40, `COMFORT_WRONG` 0.05, vì vạch sao trên thanh Comfort và luật cũ đang dựa vào chúng. Chỉ đổi `drain`.

```
Comfort lúc xong = 0.50 + 0.60 - D - 0.05 * số lần sai         D = lượng mất theo thời gian
sai 2 lần vẫn 3 sao:  D <= 0.30          sai 3 lần còn 2 sao:  D > 0.25
chọn D = 0 ở level 1-3,  0.26 ở level 4-6,  0.275 ở level 7-30: chính giữa, sai 2 lần mà chậm hơn 9% vẫn 3 sao

giây chăm sóc = 2 s + 1.25 * ( tổng(giây làm việc + 1.2 s mỗi bước) + 2.2 s * số lần cầm dụng cụ lên ) + 3 s * số dụng cụ gặp lần đầu trong game
                + 4 s nhìn mỗi câu đố
drain         = D / max(24, giây chăm sóc), làm tròn 4 chữ số
tổng level    = giây chăm sóc + (giây nghĩ câu đố - 4 s) + 1.5 s + 2.2 s nếu đổi phòng
```

- **2 giây đầu** là lúc nhìn bé mới vào, đã đo.
- **Số lần cầm dụng cụ lên**: cầm lại món đã cất cũng tính. Ví dụ level 14 của bước 1: nhíp gỡ lá, vòi sen làm mềm kẹo, rồi nhíp lần nữa. Bản trước chỉ đếm số món, nên đúng các level có `goo` hay vết hiện ra sau (bước 1: 4, 12, 14, 23, 25, 26, 30) bị thiếu giây.
- **Câu đố**: Comfort ngừng tụt từ cú chạm đầu tiên tới khi giải xong, nên chỉ 4 giây nhìn trước cú chạm đó tính vào giây chăm sóc (ước lượng). Cột "Giây câu đố" ở bảng dưới là cả câu, gồm 4 giây này.
- **Giây làm việc, đo được.** Vết của bản 11, đo trọn 30 level ở nhịp người: `bath` 13.5, `red_eye` 4.5, `mud` 1.8, `grime` 2.4, `cut` 3.7, `tangle` 2.8 (trên cừu 3.6), `fracture` 4.8, `sting` 3.5, `splinter` 3.3 (có `found` 0.6), `rash` 2.2, `leaf` 0.7, `tummy` 2.5, `burr` 0.7. Việc mới, đo bằng máy đi theo tay gợi ý chậm: `stuck` 6.5, `sand_ear` 3.6 mỗi tai, `ice` 6.3, `quill` 1.9 mỗi món, `shed` 10.5, `rinse` 6.9, `cough` 8.8, `dull_shell` 9, `film` 1.5 mỗi miếng, `gash` 4.5.
- **Giữ số cũ:** `flea` 4 (máy tìm ra con bọ ngay, người thì phải tìm); `goo` 2.4, `fever` 3.4, `scratch` 0.5, `thorn` 0.7, `bump` 2.6 (đo lệch không quá 0.2). **Còn ước lượng:** `fleece` 9, `rinse` trên da rùa 3.5. `vines`, `shell`, `locket` là 0, tính ở giây nghĩ.
- Giây nghĩ theo mức 1, 2, 3: `vines` 13, 21, 27; `germ` 10, 12 (đo, lấy giữa người đã biết và người làm theo bàn tay; mức 3 chưa dùng, đặt 15). **Còn ước lượng:** `shell`, `bones`, `locket` 12, 17, 22; `mix` 12, 16, 22.
- Sai trong câu đố trừ riêng, mỗi câu tối đa 0.06. Chỉ sai trong câu đố thì vẫn 3 sao; sai 2 dụng cụ cộng sai hết mức ở câu đố thì còn 2 sao.
- Level nào giữ nguyên qua nhiều bước mà số tính ra hơi khác nhau (một dụng cụ gặp lần đầu ở đó tại bước này, đã gặp ở level trước tại bước khác) thì lấy một số ở giữa, lệch không quá 0.0004.
- Level 1-3 cố ý để `drain` 0 vì là phần dạy, nên sai 3 lần vẫn 3 sao. Muốn áp cùng luật thì đặt 0.0052, 0.0056, 0.0060.

Kết quả, bước 6. Tính cả sáu bước: không sai 0.82-0.84, sai 2 lần 0.72-0.74, sai 3 lần 0.67-0.69.

<!-- tables.mjs: stars -->
| # | Giây chăm sóc | Giây câu đố | `drain` | Không sai | Không sai, chậm hơn 1.3 lần | Sai 2 | Sai 3 |
|---|---|---|---|---|---|---|---|
| 1 | 50 | - | 0 | 1.00 | 1.00 | 1.00 | 0.95 |
| 2 | 47 | - | 0 | 1.00 | 1.00 | 1.00 | 0.95 |
| 3 | 43 | - | 0 | 1.00 | 1.00 | 1.00 | 0.95 |
| 4 | 53 | - | 0.0049 | 0.84 | 0.76 | 0.74 | 0.69 |
| 5 | 47 | - | 0.0055 | 0.84 | 0.76 | 0.74 | 0.69 |
| 6 | 42 | - | 0.0061 | 0.84 | 0.76 | 0.74 | 0.69 |
| 7 | 64 | - | 0.0043 | 0.83 | 0.75 | 0.73 | 0.68 |
| 8 | 39 | - | 0.007 | 0.82 | 0.74 | 0.72 | 0.67 |
| 9 | 29 | 13 | 0.0096 | 0.82 | 0.74 | 0.72 | 0.67 |
| 10 | 35 | - | 0.0079 | 0.82 | 0.74 | 0.72 | 0.67 |
| 11 | 46 | - | 0.006 | 0.83 | 0.74 | 0.73 | 0.68 |
| 12 | 51 | 10 | 0.0054 | 0.82 | 0.74 | 0.72 | 0.67 |
| 13 | 45 | - | 0.0062 | 0.82 | 0.74 | 0.72 | 0.67 |
| 14 | 41 | - | 0.0068 | 0.82 | 0.74 | 0.72 | 0.67 |
| 15 | 34 | 12 | 0.0082 | 0.82 | 0.74 | 0.72 | 0.67 |
| 16 | 58 | - | 0.0047 | 0.83 | 0.74 | 0.73 | 0.68 |
| 17 | 57 | - | 0.0047 | 0.83 | 0.75 | 0.73 | 0.68 |
| 18 | 29 | 21 | 0.0096 | 0.83 | 0.74 | 0.73 | 0.68 |
| 19 | 35 | - | 0.0078 | 0.83 | 0.74 | 0.73 | 0.68 |
| 20 | 44 | - | 0.0062 | 0.83 | 0.74 | 0.73 | 0.68 |
| 21 | 46 | 17 | 0.006 | 0.83 | 0.75 | 0.73 | 0.68 |
| 22 | 34 | 12 | 0.008 | 0.83 | 0.74 | 0.73 | 0.68 |
| 23 | 50 | - | 0.0055 | 0.82 | 0.74 | 0.72 | 0.67 |
| 24 | 31 | 27 | 0.0089 | 0.82 | 0.74 | 0.72 | 0.67 |
| 25 | 44 | - | 0.0062 | 0.83 | 0.74 | 0.73 | 0.68 |
| 26 | 49 | - | 0.0056 | 0.83 | 0.74 | 0.73 | 0.68 |
| 27 | 34 | 12 | 0.0082 | 0.82 | 0.74 | 0.72 | 0.67 |
| 28 | 55 | - | 0.005 | 0.82 | 0.74 | 0.72 | 0.67 |
| 29 | 42 | - | 0.0066 | 0.83 | 0.74 | 0.73 | 0.68 |
| 30 | 84 | 22 | 0.0033 | 0.82 | 0.74 | 0.72 | 0.67 |
<!-- / -->

### Không chạm thì Comfort ngừng tụt

`DRAIN_IDLE_SEC: 8` trong `balance.ts`. Cần có vì `drain` cao nhất nay là 0.0096 (bản 11: 0.0065): không có luật này thì bé bỏ máy xuống lúc mới vào level đó sẽ thua sau khoảng 52 giây.

- Đồng hồ đếm từ lúc **ngón tay cuối cùng rời màn hình**. Đủ 8 giây thì `drain` coi như 0. Chạm lại bất cứ đâu trong màn chơi (bé, khay, chỗ trống) thì tụt tiếp ngay, đồng hồ về 0.
- Giữ yên ngón **vẫn là đang chạm**: đo nhiệt độ, giữ túi đá, giữ mặt nạ hơi ấm thì Comfort tụt như thường.
- Đồng hồ về 0 khi vào `care`, sau `move`, sau khi câu đố đóng lại, và khi `resume`.
- Không trả lại phần đã tụt, không có hình hay chữ báo. Mặt bé giữ nguyên.
- **Gợi ý chạy như cũ**, theo đồng hồ riêng của chúng (3, 8, 14 giây). Sai dụng cụ vẫn trừ 0.05 như cũ.

**Vẫn thua được.** `node tests/m10/comfort.mjs` chơi thử trên giấy đủ 30 level, sáu bước:

| Người chơi | Kết quả |
|---|---|
| bỏ máy ngay từ đầu | không thua, Comfort dừng ở 0.42-0.48 |
| ngón luôn trên màn hình mà không làm xong việc nào | thua ở mọi level từ 4, sau 52-166 giây |
| 12 giây mới chạm một cái, không làm xong việc nào | thua ở mọi level từ 4, sau 74-240 giây |
| chỉ toàn làm sai | thua ở **mọi** level, kể cả 1-3, sau 9 hoặc 10 lần sai |
| chậm gấp 2 và cứ 6 giây sai một lần | thua ở cả 27 level từ 4 (bước 6) |
| chậm gấp 3, không sai | thắng, 1 sao |
| chậm gấp 5, không sai | thua ở mọi level từ 4 |

Ca kiểm thử: F-04 và F-06 đổi, thêm F-12, F-13, F-14. Viết sẵn trong `docs/M10_TESTS.md`.

### Đo giây

Dev đã cho máy chơi trọn 30 level ở nhịp người (`tests/qa/through.mjs`: 1.5 giây tìm chỗ, 2.75 giây đổi dụng cụ, tắm theo hàng). So với công thức:

- **Bước 1:** giây đo bằng 0.95-1.07 lần giây tính ở mọi level chỉ có vết cũ, trừ level 29 (0.86) và hai level có bọ (9, 18), nơi máy nhanh hơn người. Trước lần chỉnh này là 0.97-1.28.
- **Nội dung bước 6** (chưa có `bones`, `locket`, `mix`): 0.94-1.04 ở các level không có việc mới. Level có việc mới là 0.66-0.93, vì ở đó máy làm nhanh hơn số "gợi ý chậm" đã nhập, và `rinse` được sấy luôn mà không tính giây đổi dụng cụ. Ai nhanh như máy thì ở các level đó sai 3 lần vẫn có thể 3 sao. Cố ý để lệch về phía dễ.
- **Sai 2 lần, theo đúng giây đo được:** mọi level từ 4 còn 0.71 trở lên, ở cả bước 1 lẫn bước 6. Bảy level từng mất sao thứ ba: 10, 13, 14, 19, 25, 26 nay còn 0.72-0.73, level 23 còn 0.71.

Đo thêm thì sửa `WORK` và `THINK` trong `tests/m10/rules.mjs`, chạy `node tests/m10/tables.mjs --write` rồi `node tests/m10/copy.mjs`: `drain` và mọi bảng được tính lại. Nếu lệch đều một phía thì chỉ cần chỉnh `DRAIN_SCALE` = giây tính / giây đo.

## 4. Loài, màu lông, phụ kiện

Số ở đây chép từ `src/data/species.ts` và `src/data/coats.ts` của nhánh `coats`. Từ nay **sửa ở docs trước**. Đợt 1 dùng đủ 13 loài, tất cả bằng model thật.

### Loài mới

Góc mặt buồn tính bằng độ, bên trái; bên phải lấy đối xứng. `tail`, `paw` là góc lớn nhất, tính bằng radian; `-` là không giới hạn riêng. Cột `cheer` chỉ ghi chỗ khác `STILL`.

| Loài | `hide` | Buồn: `lid`, `brow`, `ear` | `tears` | `tail` | `paw` | `cheer` | Trông ra sao khi thắng |
|---|---|---|---|---|---|---|---|
| `golden` | `groomed` | [20, -6], -20, [0, 0, 0] | 0 | 0.42 | 0.62 | beat 2, paws one, lift 0.42, swing 0.1, tilt 0.12, rump 0.05, wag 0.42, wagHz 4.2 | giơ một chân trước, đuôi quét sàn |
| `tabby` | `groomed` | [17, -15], -32, [8, 22, -34] | 0 | 0.21 | 0.4 | beat 0.9, sway 0.03, tilt 0.2, wag 0.21, wagHz 0.9, slowBlink true | nhắm mở mắt thật chậm, ngả đầu |
| `lamb` | `curly` | [19, -11], -30, [6, 0, -26] | 0 | - | 0.3 | beat 1.8, hop 0.13, twist 0.12, wag 0.5, wagHz 6 | nhảy cẫng cả bốn chân |
| `hedgehog` | `spines` | [20, -10], -26, [8, 0, -14] | 0 | - | - | beat 1.5, paws both, lift 0.7, swing 0.25, sway 0.13 | lắc lư như quả bóng, hai tay giơ |
| `turtle` | `skin` | [21, -8], -22, [0, 0, 0] | 1 | - | 0.35 | beat 0.6, sway 0.07, tilt 0.2, wag 0.3, wagHz 1.4 | chậm rãi nghiêng hai bên |
| `penguin` | `down` | [21, -9], -22, [0, 0, 0] | 0 | - | - | beat 2.6, paws both, lift 0.75, swing 0.9, sway 0.05, hop 0.07; `wings`: hai chi trước dang sang bên và vỗ cùng lúc | vỗ cánh, nhún |
| `shihtzu` | `long` | [17, -13], -30, [6, 0, 5] | 0 | - | - | beat 1.2, sway 0.09, tilt 0.16, rump 0.08, wag 0.6, wagHz 3.4 | cả tấm rèm lông đung đưa |
| `pug` | `velvet` | [19, -9], -16, [10, 0, -6] | 0 | - | - | beat 0.8, tilt 0.24, rump 0.16, wag 0.5, wagHz 3.2 | lắc mông, ngả đầu hai bên |
| `fox` | `groomed` | [10, -17], -36, [8, 20, -30] | 0 | 0.17 | - | bow 0.6, rump 0.05, wag 0.17, wagHz 2.6 | rạp ngực xuống, vểnh mông |

- `puppy`, `kitten`, `bunny`, `panda` là `plush`, vẫn có mặt: cún ở level 1, 24, 30, mèo ở 2, 14, thỏ ở 3, 13, 23, gấu trúc ở 4, 28.
- `pug`, `fox` nay dùng model thật, `BORROWS` đã bỏ. Đuôi cáo nằm vòng bên hông: chỉ quét được 10 độ mỗi bên, quá nữa thì chui xuống sàn hoặc đâm vào chân, nên lúc mừng dựa vào cú rạp ngực.
- Góc mặt buồn của `penguin`, `shihtzu`, `pug`, `fox` lấy từ script dựng model (`pet.sad`), đã so với ảnh `*_sad.png` trong `art/pets_v3/renders/`.
- **`shihtzu` vẽ với mái đã cắt** (`_SHORN` của đầu = 1) cho tới khi có việc cắt mái ở đợt 2. Mái dài che gần hết mắt, người chơi sẽ không đọc được bé vui hay buồn. Túm tóc giữ nguyên. Bật mái dài lại: bỏ `cropped` của loài này trong `src/data/species.ts`.

### Màu lông mới

Mã màu ở khối `NEW_COATS`, mục 10: thêm vào `COATS`, sau `fox`. Khối này trùng với nhánh `coats`, không thêm màu nào.

- **Rùa:** Olive (level 26) là `moss`, con xanh lá, **không đổi**: bùn màu `#4A6282` của level này sẽ chìm vào mai của `sea`. Brownie (level 15) đổi từ `sand` sang `sea`, vì `sand` nhìn nhạt trên nền phòng; chuyện của Brownie không nhắc màu. `sea` **chưa ai xem trong game**.
- Mỗi màu mới dùng cho đúng một bé, như luật cũ. Màu chưa giao cho level nào: `golden` cream; `tabby` brown; `hedgehog` snow; `turtle` sand; `penguin` slate; `shihtzu` gray, caramel.

### Phụ kiện

- **Nhím:** Domino và Juniper đội `acc_crown`. Không `acc_collar`, không `acc_leafhat`. Số gai xuyên qua mũ, đo trên GLB, trong 147 gai ở đầu: vương miện 6, hoa 7, nơ 9, mũ tiệc 22, mũ lá 67. Từ M10 game ép gai nằm rạp dưới `acc_leafhat` và `acc_partyhat` (`HOLLOW` trong `src/pet/dress.ts`), nên hai mũ này cũng dùng được.
- **Rùa:** cổ khuất sau đầu nên không đeo `acc_collar`. Brownie `acc_bow`, Olive `acc_leafhat`.
- **Bobo** (level 21) đội `acc_leafhat`, để hai bé liền nhau không cùng đội vương miện.
- **Momo** (level 18, `shihtzu`) cài `acc_flower` ngay gốc túm tóc: đo trên GLB thì thấy 98% bông hoa, che bớt cái nơ hồng có sẵn. `acc_collar` chỉ thấy 56% vì râu che, `acc_partyhat` và `acc_leafhat` bị túm tóc đâm xuyên: đừng dùng ba món này. `acc_bow` che trọn nơ hồng và gốc túm tóc, `acc_crown` ôm quanh túm tóc: dùng được.
- **Truffle** (level 27, `penguin`) đeo `acc_collar`, thấy trọn. Cánh cụt và cáo hợp cả sáu món.
- **Pug:** hợp cả năm món đội đầu. Không `acc_collar`: cổ ngắn, vòng cổ nằm ngang miệng.
- **Vương miện** của mọi loài lông thật được hạ theo độ dài lông quanh vành (`rim` trong `src/pet/model.ts`), không còn lơ lửng trên đầu lông ngắn.
- **Cừu cạo len xong thì mũ bay lơ lửng** (level 10 nơ, level 25 mũ tiệc): `a_hat` ở độ cao 0.935, đỉnh đầu có len 0.974, cạo rồi còn 0.879. Hạ mũ khoảng 0.09 theo phần len đã cạo trên đầu.

### Màu của vết

`tint` nay dùng thêm được cho `rinse` (màu vết bẩn) và `film` (màu miếng khô). Bỏ trống thì `rinse` là nâu bùn `#6B4930`, `film` là kem `#E9DDC0`.

| Level | Vết | Màu |
|---|---|---|
| 6 | lá | `#F2C12E` |
| 12 (tạm) | kẹo nhầy | `#8C1CA9` |
| 12 | rửa một chỗ | `#8C1CA9` |
| 14 | rửa một chỗ | `#C39A58`, `grit` |
| 16 | bùn | `#E3B25C` |
| 16 | lá | `#8FB52C` |
| 19 | lớp khô | `#2F7BD9` |
| 19 | lớp khô | `#8A4FD0` |
| 19 | lớp khô | `#17A398` |
| 19 | lớp khô | `#E0408F` |
| 21 | lá | `#3F9A4A` |
| 21 | rửa một chỗ | `#5B4636` |
| 23 | bẩn khô | `#4B2417` |
| 23 | kẹo nhầy | `#D98A2B` |
| 26 (tạm) | lá | `#D9482E` |
| 26 (tạm) | kẹo nhầy | `#E8A21C` |
| 26 | bùn | `#4A6282` |
| 26 | rửa một chỗ | `#4A6282` |
| 26 | lớp khô | `#E9DDC0` |
| 28 | rửa một chỗ | `#4B413A`, `grit` |

`grit: true` (chỉ cho `rinse`): hạt rời nằm trên lông, không phải nước màu đã thấm. Có hạt lấm tấm, mép thưa dần chứ không thành đường viền, nên không ai nhầm với mảng lông khác màu. Dùng cho cát (14) và bụi than (28).

## 5. Vị trí vết

Mọi `dir` đã thử bằng tia trên GLB thật, ở bốn khổ màn, tư thế buồn: không trúng mặt, không bị che, đủ xa nhau, không chìm màu. Model lấy ở `src/assets/pets/`, chưa có thì ở `art/pets_v3/glb/` (riêng `golden`, `tabby` là `puppy.glb`, `kitten.glb` trong `art/pets_v2/glb/`).

**`// n, cần đo`** đánh dấu chỗ tia chưa nói hết được: vết trên thân và trán cừu, đồ cắm trên gai, mọi thứ trên mai rùa, miếng khô của mèo mướp, quả ké trên chân chó lông dài. Ngắm trong game rồi sửa số **ở đây** và xoá dấu. Trong `FINAL` đã ngắm hết (390x844 và 844x390); dấu chỉ còn ở `EARLIER`, nội dung không còn chơi.

**Đổi thú cho một level thì phải ngắm lại mọi `dir` của level đó.** Tai mỗi loài một cỡ: vết cào ở `ear_R` viết cho `puppy` đã trượt khỏi tai `tabby` ở level 7. Các `dir` dưới đây đo trên đúng loài của level.

- **Rùa:** tia vào `body` trúng mai. Mai nằm bên phải màn hình, đầu che góc dưới trái, nên hai miếng `film` nằm phía trên mai.
- **Cừu, còn len:** không đặt vết nhỏ lên len vì khó đọc giữa các lọn. Vết nhỏ chỉ ở tai, trán, chân; riêng lông rối thì được nằm trên len. Trong level có cắt len, trước đó chỉ có lá ở tai, vì vật nằm trên len sẽ lơ lửng nếu bé cạo trước. Level 16 không cạo nên bùn nằm trên **đầu**.
- **Cừu, sau khi cạo** (level 10, 25): vị trí đo trên **thân đã cạo** (`_SHORN`), ở ngực và sườn bên phải màn hình. `dir` vẫn bắn vào thân có len như cũ, rồi đi theo đỉnh đó vào trong. `settle()` trong `src/pet/seat.ts` đang xét trên thân còn len: với vết chờ `fleece` thì phải xét trên thân đã cạo, không thì vết bị dời nhầm chỗ.
- **Nhím:** vết trên `body` nằm ở bụng. `quill` cắm ở **vành gai**, `dir` chĩa sang bên và lên trên, nên luật "da quay về camera" không áp cho nó.
- **Cánh cụt:** không có tai nên lá nằm trên đầu. Cánh là `arm_*`, quấn bột vào cánh. Bụng trắng là chỗ vết đỏ rõ nhất.
- **Chó lông dài:** lông phủ như cái chuông, chân chỉ lộ bàn. Đặt ở tai, thân, bàn chân; không đặt gì trên đầu, vì mái dài hay ngắn sẽ làm lệch chỗ.
- **Cáo thật** ngồi chống chân trước, chân sau nép hai bên: `dir` ở level 6 viết lại hết. Nếu game còn vẽ cáo bằng thân mèo thì level 6 trông lệch; đó là lỗi model, đừng sửa số ở đây.
- **Mèo mướp, level 8:** chân trước ngắn, chỉ thấy 56% chiều dài, 41 px ở màn 360. Thấp hơn luật cũ (65%, 50 px). Xem thật trên máy nhỏ; khó quấn thì nới vùng chạm của `wrap`, đừng đổi loài.
- **`FLEA_HOPS[4]`** đổi thành `{ part: 'body', dir: [0, -0.2, 0.98] }`: số cũ rơi vào miệng của nhím, mèo mướp và golden. Số mới đúng trên mọi loài đang có bọ ở cả sáu bước.
- **Trong bồn tắm:** thành bồn che mọi thứ thấp hơn mép trước của nó: chân sau, bàn chân, mặt dưới của thân. `check.mjs` báo `hidden by the tub`, và `settle()` cũng không dời vết xuống dưới mép đó. Ngang chân thì chỉ đặt vật lớn (`tangle`, `goo`) ở nửa trên của chân.
- Các loại không đọc `dir`: `bath`, `vines`, `fleece`, `shed`, `ice`, `cough`, `shell`, `dull_shell`, `stuck`, `locket`. `sand_ear` và `rinse` chỉ đọc `part`.

## 6. Luật đi kèm dữ liệu

**Trường mới của `AilmentDef`**

| Trường | Ý nghĩa |
|---|---|
| `puzzle: { kind, hard }` | Cùng kiểu `PuzzleDef` của nhánh `puzzles`; `kind` cần thêm `shell`, `bones`, `locket`, `mix`. Với `vines`, `shell`, `locket` thì `kind` trùng `type` và câu đố **là** cả vết. `germ`, `bones`, `mix` là **một bước thêm** |
| `found: true` | Dằm đã lộ sẵn: chỉ cần `tweezers`, được nằm ở spa |
| `look` | Đồ cắm trên gai: `apple`, `leaf`, `paper`, khớp model `quill_*` |

**Bước và số việc**

- **Loài thiếu tai hoặc đuôi** (`turtle`, `penguin` không có tai): lúc tắm không đòi phần đó, cả ở thanh tiến độ lẫn chỗ bé chỉ cho người chơi. Đợt 1 không có level nào tắm hai loài này.
- `germ` đứng ngay trước thuốc: `thermometer` hoặc `stethoscope`, rồi `magnifier`, rồi `syrup`. `bones`: `xray`, `glove`, `wrap`. `mix`: pha xong mới bôi được `ointment`, và **mọi** `rash` của lượt cùng chờ.
- Số việc để chia Comfort là tổng số bước của `stepsOf` trong `src/data/care.ts`: mỗi bước dụng cụ một việc. `stuck` và `gash` là **hai** việc (cùng một dụng cụ), `germ` và `bones` là **một** việc thêm, `vines`, `shell`, `locket` là một việc. `mix` không có dụng cụ riêng, vẫn cộng một việc.
- `rinse` trên da rùa chỉ cần `shower`. Loài khác cần `shower` rồi `dryer`.
- Khay: `vines` đứng đầu, `quill` xếp chung với những thứ gỡ ra trước, `mud` đứng trước cả `rinse` như đứng trước `bath`.

**Chỗ dữ liệu cần code hiểu đúng**

- **`appears` chờ `fleece` hoặc `stuck`** (level 10, 14, 25, 29): vết lộ dần theo tay người chơi như lúc tắm, không nảy ra. Các loại khác thì hiện khi vết kia xong.
- **Level 9, 18, 24:** khi dây còn quấn, nhíp chỉ nắm đầu dây. Vết khác vẫn thấy và vẫn chữa được bằng dụng cụ khác. Ngón đặt gần quả ké hơn đầu dây thì cả lần chạm đó là của quả ké: chưa gắp được, dây siết nhẹ, không trừ, kéo qua đầu dây cũng không nắm dây.
- **Level 9, 18, 24, màn dọc:** khi dây còn quấn, camera lùi vừa đủ để mọi đầu dây cách mép trái và phải ít nhất 40 px CSS (`VINE_EDGE_PX`), vì vuốt từ mép vào là lệnh "quay lại" của Android. Gỡ xong thì camera về như thường.
- **Level 26:** xối lên mai còn bùn đặc thì chỉ ướt, đánh bóng lên mai còn bẩn thì chưa bóng. Cả hai **không tính sai**; bé nghĩ tới dụng cụ cần trước.
- **Level 11, 14 (tạm) và 26 (tạm):** `goo` nằm ở lượt không có tắm. Đọc code bản 11 thì đã chạy được, chưa thử trong game.

**Câu hỏi của từng câu đố**, cố định theo mức

| Level | Câu đố | Trên bàn | Đáp án |
|---|---|---|---|
| 9, 18, 24 | `vines` 1, 2, 3 | `KNOTS` trong `src/data/puzzles.ts` (nhánh `puzzles`); mức 3 có 6 sợi, không phải 7 như M10_DESIGN | sợi trên cùng trước |
| 12 | `germ` 1 | ba lọ: `germ_star`, `germ_round`, `germ_moon` | sao |
| 27 | `germ` 2 | bốn lọ: sao 3 chấm, sao 5 chấm, tròn 3 chấm, trăng | sao 3 chấm |
| 15 | `shell` 1 | `shard_3_1` tới `shard_3_3` | mỗi mảnh một chỗ |
| 21 | `bones` 2 | `bone_shard_1` tới `bone_shard_4`; mảnh 2 và 3 gần giống nhau | theo vạch hồng nối qua mép |
| 30 | `locket` 3 | `heart_shard_1` tới `heart_shard_5`, thừa `heart_shard_x`; mảnh 3 và 4 nằm xoay 90° | nối liền hình bàn chân ở giữa |
| 22 | `mix` 1 | đỏ, vàng, xanh; bong bóng hỏi màu tím | đỏ và xanh |

Mặt dây trái tim: artist làm **dấu chân** thay cho chữ L ở ví dụ 2 của M10_DESIGN. Dễ hiểu hơn cho bé chưa biết đọc, nên giữ theo model.

## 7. Chuyện: câu nào đổi

Tên bé, năm chương, trang đoàn tụ và thư giữ nguyên. Level 1 tới 7 không đổi câu nào. Từ level 8, dưới đây là câu của **bản cuối** khác với bản 11; dòng nhiệm vụ xem trong dữ liệu. Nội dung tạm có câu riêng khi việc của nó khác.

| # | Câu mới |
|---|---|
| 8 Pepper | `hello`: Easy now. Leaves first, then that paw!<br>`ending`: A heart sticker for a brave cat! Who is in the log? |
| 9 Domino | `call`: Domino hid in a hollow log full of fleas. The vines hugged him tight!<br>`hello`: All tied up! Which vine is on top?<br>`twist`: Free! Oh, one more flea was in there! |
| 10 Daisy | `hello`: So much wool! And something in it pokes.<br>`twist`: Look, splinters! So that was the poking. |
| 11 Pudding | `hello`: Candy in his fur! Bees love candy too!<br>bỏ `twist` |
| 13 Cocoa | `call`: Cocoa found a torn treasure map! Then the wind blew sand everywhere.<br>`hello`: Sand in her eyes! Sand in her ears, too!<br>bỏ `twist` |
| 14 Smokey | `call`: Smokey dug for map piece two. Is it in this bucket? Pop! Stuck!<br>`hello`: Hello? Is there a cat in that bucket?<br>`twist`: There you are! With sand on your nose! |
| 15 Brownie | `call`: Brownie ran after the crab. Slowly. Then came a slippery rock!<br>`hello`: Bonk! Three bits of shell popped off. |
| 16 Noodle | `hello`: Is that a lamb or a sand castle?<br>`twist`: All clean! But oh, he feels so hot. |
| 17 Scout | `hello`: What a jump! And what a lot of loose fur!<br>`twist`: Hm? The old wood left splinters too! |
| 18 Momo | `hello`: All rolled up! Which grass is on top? |
| 19 Luna | `hello`: Oh, Luna! That paint is dry as a mask! |
| 20 Juniper | `call`: Juniper built the stage all by herself. Everything stuck to her. OUCH!<br>`hello`: Is she a hedgehog or a party table?<br>`twist`: A tiny splinter! Wood is pokey too. |
| 21 Bobo | `ending`: One wing can still go boom, boom, boom!<br>bỏ `twist` |
| 22 Bean | `hello`: Itchy spots! Was it the berry cupcake?<br>bỏ `twist` |
| 24 Sunny | `call`: Sunny pulled the parade cart. Downhill. Right into a beehive!<br>`hello`: Is that Sunny or a string of lights?<br>bỏ `twist` |
| 25 Snowball | `twist`: Oh! A long scrape under all that wool. |
| 26 Olive | `call`: Olive ran after the light. Slowly. Crunch... crunch... SPLASH! Icy mud!<br>`hello`: Brrr! Is there a turtle under that mud?<br>bỏ `twist` |
| 27 Truffle | `call`: Truffle took a short cut over the ice. He stopped to look. Too long!<br>`hello`: Brrr! His feet are frozen in! |
| 28 Bamboo | `hello`: So much coal dust! And prickly burrs! |
| 29 Frost | `hello`: Frost! A bucket is not a helmet!<br>`twist`: Cough, cough! And look, a bump! |

## 8. Script kiểm

| Lệnh, chạy từ thư mục game | Làm gì |
|---|---|
| `node tests/check_levels.mjs` | kiểm 30 level game đang chơi, và việc nào chúng cần thì đã có code |
| `node tests/m10/check.mjs` | kiểm đủ sáu bước rồi tới bộ game đang chơi. Thêm `--step 1`, `--step now`, `--level 7`, `--suggest` (gợi ý `dir`), `--data-only` (không cần model) |
| `node tests/m10/comfort.mjs` | người chơi nhanh, chậm, sai, bỏ máy: ai thua, ai mấy sao |
| `node tests/m10/tables.mjs` | báo `drain` và bảng nào trong file này đã cũ; `--write` thì ghi lại |

Ba lệnh sau đọc thẳng file này; thêm `--levels src/data/levels.ts` để kiểm chính dữ liệu trong game. `node tests/m10/copy.mjs --check` báo khi hai nơi lệch nhau, `node tests/tray_order.mjs docs/M10_LEVELS.md` xếp lại khay.

### Luật đã nới so với script của bản 11

1. **Chạy đủ sáu bước** và bộ game đang chơi, kiểm từng bộ 30 level. Không còn `--write` cho `dir`: script chỉ in gợi ý.
2. **Dụng cụ cần có** phụ thuộc bé và câu đố, không còn là bảng `NEEDS` cố định: dùng `stepsOf(def)`, thêm `rinse` trên da trơn (chỉ `shower`), `splinter` có `found` (chỉ `tweezers`), `bones` (thêm `glove`), `germ` (thêm `magnifier`).
3. **Phòng.** Chỉ ở spa: thêm `rinse`, `fleece`. Chỉ ở phòng khám: thêm `sand_ear`, `quill`, `shed`, `ice`, `cough`, `shell`, `locket`, `gash`. `splinter` có `found` thì được ở spa, không có thì vẫn chỉ ở phòng khám. Hai phòng đều được: `vines`, `film`, `dull_shell`, `stuck`. Lược và máy sấy được có ở phòng khám.
4. **Bẩn nặng khi không tắm.** `goo` được phép. `mud` được phép khi lượt có `rinse`. `grime` vẫn phải có tắm. Lượt có tắm giữ luật cũ: một hoặc hai chỗ bẩn nặng. Bỏ luật "có `scrubber` thì phải tắm".
5. **Thời gian** theo mục 3: một level từ 28 tới 110 giây (cũ 40 tới 100), `bath` 13.5 (cũ 19.3), bỏ 4 giây đút bánh, thêm giây nghĩ của câu đố. Kiểm thêm `drain`: lệch công thức quá 0.0004 là lỗi.
6. **Độ dài lông.** `bald skin` đang chặn ở 0.2, trong khi lông ngắn thật của golden, pug, nhím chỉ 0.06 tới 0.2. Đổi theo `bare` của `MAKES` trong `src/pet/hide.ts`: `plush` 0.25, các kiểu khác 0.1, `skin` không kiểm. Áp cho `mud`, `grime`, `goo` và vết phẳng (`cut`, `scratch`, `rash`, `film`, `gash`), vì `settle()` dời vết phẳng khỏi chỗ ngắn hơn số này. `tangle` giữ 0.2.
7. **Loài thiếu bộ phận.** `turtle`, `penguin` có `ear_*` là node rỗng: không báo lỗi khi thiếu lông, chỉ báo khi có vết đặt vào đó.
8. **`quill`** nằm ở vành gai: không kiểm "bị che", góc nhìn chỉ cần từ -0.3.
9. **`fracture`:** thấy từ 55% chiều dài chi và từ 40 px (cũ 65%, 50 px), vì mèo mướp chân ngắn.
10. **Vết không có một điểm** (danh sách "không đọc `dir`" ở mục 5, thêm `sand_ear`, `rinse`): bỏ qua khi kiểm vị trí và khoảng cách.
11. **`tint`** được dùng cho `rinse`, `film`; kiểm lệch màu với lông như các loại kia.
12. **`FLEA_HOPS`** chỉ kiểm trên loài có bọ ở bước đang xét. Cừu, cáo, cánh cụt, rùa còn điểm nhảy rơi vào mắt, vào len hoặc bị che (`--all-fleas` để xem), nên chưa giao bọ cho bốn loài này.
13. **`film`:** hai miếng cách nhau ít nhất 1.35 lần khoảng cách thường, vì miếng to.
14. **Vết chờ `fleece`** đo trên thân đã cạo: lấy tam giác tia trúng trên thân có len, cộng `_SHORN` vào ba đỉnh, rồi mới kiểm mặt, bị che và khoảng cách.
15. **Vết nhỏ trên len** của cừu chưa cạo là lỗi, trừ `mud` và `tangle`.
16. **Thứ tự khay:** thêm bước của vết mới vào `STEPS`; thêm `quill` vào `PULL`; `vines` hạng -1, trước cả nhóm gỡ ra; `mud` hạng 1 khi lượt có `bath` **hoặc** `rinse`. Nhiệm vụ toàn vết ẩn vẫn xếp cuối.

Ngoài script: câu "mỗi level thêm đúng một điều mới" ở `docs/LEVELS.md` mục 4 thành **tối đa ba**.

### Phép đếm chống lặp

Xét **mọi** cụm level liền nhau, không chỉ các cụm chia sẵn. Ba tên `shell`, `bones`, `locket` tính chung là một thứ "Ghép mảnh".

| Phép đếm | Báo lỗi khi | Từ bước |
|---|---|---|
| Loài | hai bé cùng loài trong 4 level liền | 1 |
| Loài trong chương | một chương 6 level có hai bé cùng loài | 1 |
| Việc chính (loại vết tốn nhiều giây nhất của level, tính cả giây nghĩ; `germ`, `bones`, `mix` tính riêng) | trùng nhau trong 3 level liền | 1 |
| Tắm cả người | nhiều hơn 8 level | 1 |
| Level dài | hai level liền đều từ 62 giây | 1 |
| Việc dài | `shed` và `dull_shell`, hai việc dài nhất, ở hai level liền | 1 |
| Level ngắn | 3 level liền không có level nào từ 51 giây trở xuống | 1 |
| Phòng | 3 lượt liền cùng một phòng (đã có) | 1 |
| Khay một món | mọi lượt của level chỉ có một dụng cụ | 1 |
| Thứ mới | từ level 7, hai level liền không có loại vết hay câu đố nào gặp lần đầu | 6 |
| Câu đố | từ level 7, 3 level liền không có câu đố | 6 (đạt từ bước 5) |
| Số sao | theo `drain` và giây chăm sóc: không sai mà dưới 0.70, kể cả khi chậm 1.3 lần; sai 2 mà dưới 0.70; sai 3 mà vẫn từ 0.70. Bỏ qua level 1-3 | 1 |
| Kết level | hai level liền có dòng nhiệm vụ cuối cùng loại vết; hai level bất kỳ có hai dòng cuối giống hệt nhau | 6 |
| Khớp câu đố | `puzzle.kind` không hợp với `type`: `bones` chỉ ở `fracture`, `germ` ở `tummy` hoặc `fever`, `mix` ở `rash`; `vines`, `shell`, `locket` thiếu `puzzle` | 3 |

Mốc giây dời theo số đo: cùng nội dung, 30 level nay tính ra dài hơn 1.12 lần, nên 55, 45, 105 giây thành 62, 51, 110.

Hiện nay:

<!-- tables.mjs: repeat -->
| Bước | Số loài | Level 7-30 có thứ gặp lần đầu | Level có câu đố | Ngắn nhất - dài nhất |
|---|---|---|---|---|
| 1 | 13 | 11/24 | - | 31-94 giây |
| 2 | 13 | 16/24 | - | 31-94 giây |
| 3 | 13 | 16/24 | 9, 12, 18, 24, 27 | 32-94 giây |
| 4 | 13 | 17/24 | 9, 12, 18, 24, 27 | 32-94 giây |
| 5 | 13 | 18/24 | 9, 12, 15, 18, 21, 22, 24, 27, 30 | 36-106 giây |
| 6 | 13 | 19/24 | 9, 12, 15, 18, 21, 22, 24, 27, 30 | 36-106 giây |
<!-- / -->

### Ca kiểm thử trong game

Script ở trên chỉ kiểm dữ liệu. Phần chơi thật nằm ở `docs/M10_TESTS.md`, cùng dạng với TEST_PLAN. Khi M10 lên cây chính thì sửa `docs/TEST_PLAN.md` theo bảng này:

| Phải làm | Ca |
|---|---|
| Thay hai ca đang có, vì `DRAIN_IDLE_SEC` | F-04, F-06 |
| Thêm ca không chạm | F-12, F-13, F-14 |
| Thêm ca cho tám việc nhỏ (bước 2) | J-01 tới J-22: `stuck` J-01 tới J-03; `sand_ear` J-04, J-05; `quill` J-06 tới J-08; `shed` J-09, J-10; `ice` J-11, J-12; `rinse` J-13 tới J-15; `dull_shell` J-15, J-16; `cough` J-17, J-18; chung J-19 tới J-22 |
| Thêm ca cho hai câu đố (bước 3) | K-01 tới K-17: `vines` K-01 tới K-08; `germ` K-09 tới K-12, K-14, K-17; chung K-13, K-15, K-16 |
| Thêm ca cho `fleece` (bước 4) | L-01 tới L-09 |
| Dò lại ca nhắc tới level từ 8 trở lên | danh sách trong M10_TESTS, mục "Ca cũ phải đổi" |

## 9. Nếu sau này `bunny` và `panda` có dáng mới

**`bunny`**
- Dáng: đứng nhón trên hai chân sau dài, hai tay co trước ngực, tai dựng cao hơn cả đầu. Bóng dáng cao và mảnh nhất đội, chưa con nào có.
- Việc riêng: giữ `sand_ear`, thêm "tai thắt nút": hai tai dài quấn vào nhau, đeo găng cầm chóp tai đi ngược vòng xoắn rồi kéo ra.

**`panda`**
- Dáng: ngồi ngả lưng như trên ghế lười, bụng tròn ở giữa, bốn lòng bàn chân hồng quay ra trước, ôm một món đồ trên bụng.
- Việc riêng: `hug` của đợt 2 (cù bụng cho cười rồi buông tay). Dáng này sinh ra cho việc đó, và lòng bàn chân lộ ra là chỗ nhổ dằm, gỡ quả ké dễ thấy.

## 10. Dữ liệu

### Kiểu dữ liệu

Chỉ ghi phần khác `src/data/levels.ts`. `treat` giữ lại trong `ToolId` để sau này mở lại phần thưởng cuối level.

```ts
import type { PuzzleDef } from './puzzles';

export type PetId = 'puppy' | 'pug' | 'kitten' | 'bunny' | 'panda' | 'fox' | 'golden' | 'tabby' | 'lamb' | 'hedgehog' | 'turtle' | 'penguin' | 'shihtzu';
export type ToolId =
  | 'tweezers' | 'sponge' | 'scrubber' | 'shower' | 'dryer' | 'bandage' | 'brush' | 'treat'
  | 'cotton' | 'ointment' | 'icepack' | 'xray' | 'wrap' | 'thermometer' | 'syrup' | 'stethoscope' | 'eyedrops' | 'magnifier'
  | 'glove' | 'clipper' | 'polish' | 'mist' | 'ribbon';
export type AilmentType =
  | 'bath' | 'mud' | 'grime' | 'goo' | 'leaf' | 'thorn' | 'burr' | 'scratch' | 'tangle' | 'flea'
  | 'cut' | 'sting' | 'bump' | 'rash' | 'fracture' | 'fever' | 'tummy' | 'red_eye' | 'splinter'
  | 'rinse' | 'stuck' | 'sand_ear' | 'quill' | 'shed' | 'ice' | 'cough' | 'dull_shell'
  | 'vines' | 'fleece' | 'shell' | 'locket' | 'film' | 'gash';

export interface AilmentDef {
  type: AilmentType;
  part: PartId;
  dir: Dir;
  /** Id vết phải xong trước. Tới lúc đó vết này không tồn tại với người chơi. */
  appears?: number;
  /** Màu chính của leaf, mud, grime, goo, rinse, film, dạng '#rrggbb'. Bỏ trống là màu gốc. */
  tint?: string;
  /** rinse: hạt rời nằm trên lông (cát, than), không phải nước màu đã thấm. */
  grit?: true;
  /** Câu đố. `vines`, `shell`, `locket` luôn có; `germ`, `bones`, `mix` là một bước thêm vào vết có sẵn. */
  puzzle?: PuzzleDef;
  /** splinter: đã lộ sẵn, không phải soi. */
  found?: true;
  /** quill: vật cắm trên gai. */
  look?: 'apple' | 'leaf' | 'paper';
}

/** Nội dung tạm của một level (đếm từ 1), từ trước khi xong bước `before` (docs/M10_LEVELS.md mục 1). */
export interface EarlierDef { level: number; before: number; def: LevelDef }
```

Trong `src/data/puzzles.ts`: `export type PuzzleKind = 'vines' | 'germ' | 'shell' | 'bones' | 'locket' | 'mix';`

### `FINAL`: khi xong đợt 1

```ts
export const FINAL: readonly LevelDef[] = [
  // 1. Dạy: tắm cả người (xà phòng, xả, sấy). Bàn chải cho đốm bùn đặc trước. Như bản 11
  {
    pet: 'puppy', name: 'Biscuit', coat: 'gold', accessory: 'acc_bow', drain: 0,
    story: {
      chapter: 0,
      call: 'The farm gate blew open! Biscuit ran out and jumped in every puddle.',
      hello: "Hi, I'm Quack! Biscuit needs a big bath.",
      ending: 'All clean! But where is Mango? She went out to find him.',
    },
    quests: [
      { text: 'Get the thick mud off', icon: 'mud', ids: [1] },
      { text: 'Wash Biscuit all over', icon: 'bath', ids: [0] },
    ],
    visits: [
      {
        station: 'spa', tray: ['scrubber', 'sponge', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'body', dir: [0, 0.15, 1] }, // 1
        ],
      },
    ],
  },
  // 2. Dạy: phòng khám, vết rách: thấm sạch -> bôi kem -> dán. Như bản 11
  {
    pet: 'kitten', name: 'Mango', coat: 'orange', accessory: 'acc_flower', drain: 0,
    story: {
      chapter: 0,
      call: 'Mango climbed the garden wall to look for Biscuit. Oops! Down she came.',
      hello: 'Ouch! Mango has a few scrapes.',
      ending: 'Purr! Mango saw Clover hop to the beehives. Uh-oh!',
    },
    quests: [
      { text: 'Care for her sore paws', icon: 'cut', ids: [0, 1] },
      { text: 'Care for her sore head', icon: 'cut', ids: [2] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['cotton', 'ointment', 'bandage'],
        ailments: [
          { type: 'cut', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
          { type: 'cut', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 1
          { type: 'cut', part: 'head', dir: [-0.4, 0.78, 0.48] }, // 2
        ],
      },
    ],
  },
  // 3. Dạy: ong đốt: nhổ ngòi -> giữ yên túi đá. Như bản 11
  {
    pet: 'bunny', name: 'Clover', coat: 'gray', accessory: 'acc_leafhat', drain: 0,
    story: {
      chapter: 0,
      call: 'Clover sniffed a flower. Then a beehive. The bees did not like that!',
      hello: 'Buzz! Look at all those little stings.',
      ending: 'Clover saw Bao go up the hill. Then Bao came DOWN the hill.',
    },
    quests: [
      { text: 'Soothe her stung ears', icon: 'sting', ids: [0, 1] },
      { text: 'Soothe her stung head', icon: 'sting', ids: [3] },
      { text: 'Soothe her stung chest', icon: 'sting', ids: [2] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['tweezers', 'icepack'],
        ailments: [
          { type: 'sting', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 0
          { type: 'sting', part: 'ear_R', dir: [0, -0.3, 0.95] }, // 1
          { type: 'sting', part: 'body', dir: [0, 0.15, 1] }, // 2
          { type: 'sting', part: 'head', dir: [0, 0.8, 0.6] }, // 3
        ],
      },
    ],
  },
  // 4. Mới: Comfort bắt đầu tụt theo thời gian, lá và gai, khúc ngoặt đầu tiên. Như bản 11
  {
    pet: 'panda', name: 'Bao', coat: 'classic', accessory: 'acc_collar', drain: 0.0049,
    story: {
      chapter: 0,
      call: 'Bao rolled down the hill like a big fluffy ball. Wheee! Bump!',
      hello: 'Bao rolled through everything!',
      twist: { at: 5, say: 'Look, all clean! One more thorn to go!' },
      ending: 'Good as new! Bao says Dumpling ran to get help.',
    },
    quests: [
      { text: 'Clear leaves and thorns', icon: 'leaf', ids: [2, 3, 4] },
      { text: 'Wash Bao all over', icon: 'bath', ids: [0, 1] },
      { text: 'One more thorn!', icon: 'thorn', ids: [5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'scrubber', 'sponge', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'leaf', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 2
          { type: 'leaf', part: 'arm_L', dir: [0, 0.1, 1] }, // 3
          { type: 'thorn', part: 'head', dir: [0.88, -0.1, 0.45] }, // 4
          { type: 'thorn', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 5
        ],
      },
    ],
  },
  // 5. Dạy: sốt: đo nhiệt độ -> siro. Như bản 11
  {
    pet: 'pug', name: 'Dumpling', coat: 'fawn', accessory: 'acc_bow', drain: 0.0055,
    story: {
      chapter: 0,
      call: 'Dumpling ran for help in the hot sun. His short legs got so tired!',
      hello: 'Phew! Dumpling feels very hot.',
      twist: { at: 1, say: 'Oh! The hot road hurt his paws too.' },
      ending: 'Dumpling did his best! Now only Maple is missing.',
    },
    quests: [
      { text: 'Bring down his fever', icon: 'fever', ids: [0] },
      { text: 'Care for his sore paws', icon: 'cut', ids: [1, 2] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['thermometer', 'syrup', 'cotton', 'ointment', 'bandage'],
        ailments: [
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6] }, // 0
          { type: 'cut', part: 'arm_L', dir: [0, -0.6, 0.8], appears: 0 }, // 1
          { type: 'cut', part: 'arm_R', dir: [0, -0.6, 0.8], appears: 0 }, // 2
        ],
      },
    ],
  },
  // 6. Dạy: lược chải lông rối. Spa không tắm. Như bản 11
  {
    pet: 'fox', name: 'Maple', coat: 'red', accessory: 'acc_flower', drain: 0.0061,
    story: {
      chapter: 0,
      call: 'No one can find Maple. Wait... why is that pile of leaves snoring?',
      hello: 'She slept in the leaves all day!',
      ending: 'Six friends, one big breakfast! And a letter for Quack.',
    },
    quests: [
      { text: 'Pick out all the leaves', icon: 'leaf', ids: [4, 5, 6, 7, 8] },
      { text: 'Smooth her messy fur', icon: 'tangle', ids: [0, 1, 2, 3] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'brush'],
        ailments: [
          { type: 'tangle', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'tangle', part: 'head', dir: [-0.36, 0.83, 0.43] }, // 1
          { type: 'tangle', part: 'leg_L', dir: [0.45, 0.53, 0.72] }, // 2
          { type: 'tangle', part: 'leg_R', dir: [0.26, 0.28, 0.92] }, // 3
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98], tint: '#F2C12E' }, // 4
          { type: 'leaf', part: 'ear_R', dir: [-0.08, 0.83, 0.55], tint: '#F2C12E' }, // 5
          { type: 'leaf', part: 'head', dir: [-0.76, -0.53, 0.37], tint: '#F2C12E' }, // 6
          { type: 'leaf', part: 'head', dir: [0.7, -0.53, 0.47], tint: '#F2C12E' }, // 7
          { type: 'leaf', part: 'body', dir: [0.18, -0.74, 0.64], tint: '#F2C12E' }, // 8
        ],
      },
    ],
  },
  // 7. Mới: hai lượt, tắm xong chuyển sang phòng khám. Như bản 11, đổi loài
  {
    pet: 'golden', name: 'Peanut', coat: 'honey', accessory: 'acc_leafhat', drain: 0.0043,
    story: {
      chapter: 1,
      call: 'Hide and seek! Peanut hid in a ditch. It was a very muddy ditch.',
      hello: 'Found you, Peanut! Bath time.',
      twist: { at: 3, say: 'All clean! See the scrapes? To the clinic!' },
      ending: 'Peanut giggles and points up. Pepper is in that tree!',
    },
    quests: [
      { text: 'Get the thick mud off', icon: 'mud', ids: [1, 2] },
      { text: 'Wash Peanut all over', icon: 'bath', ids: [0] },
      { text: 'Care for his scrapes', icon: 'cut', ids: [3, 4, 5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['scrubber', 'sponge', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'body', dir: [0, 0, 1] }, // 1
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['cotton', 'ointment', 'bandage'],
        ailments: [
          { type: 'cut', part: 'body', dir: [0, 0, 1], appears: 0 }, // 3
          { type: 'scratch', part: 'arm_L', dir: [0, 0.1, 1], appears: 0 }, // 4
          { type: 'scratch', part: 'ear_R', dir: [-0.14, -0.14, 0.98], appears: 0 }, // 5
        ],
      },
    ],
  },
  // 8. Dạy: gãy xương: soi X-quang -> quấn bột. Gỡ lá ở spa trước, rồi mới sang phòng khám
  {
    pet: 'tabby', name: 'Pepper', coat: 'silver', accessory: 'acc_partyhat', drain: 0.007,
    story: {
      chapter: 1,
      call: 'Pepper hid at the top of a tall tree. Then the branch went CRACK!',
      hello: 'Easy now. Leaves first, then that paw!',
      ending: 'A heart sticker for a brave cat! Who is in the log?',
    },
    quests: [
      { text: 'Clear leaves and thorns', icon: 'leaf', ids: [0, 1, 2] },
      { text: 'Cover the scratches', icon: 'scratch', ids: [4, 5] },
      { text: 'Help his hurt paw', icon: 'fracture', ids: [3] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers'],
        ailments: [
          { type: 'leaf', part: 'head', dir: [0, 0.8, 0.6] }, // 0
          { type: 'leaf', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 1
          { type: 'thorn', part: 'arm_L', dir: [-0.53, 0, 0.85] }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['bandage', 'xray', 'wrap'],
        ailments: [
          { type: 'fracture', part: 'arm_R', dir: [0, 0.1, 1] }, // 3
          { type: 'scratch', part: 'body', dir: [0, 0, 1] }, // 4
          { type: 'scratch', part: 'ear_L', dir: [-0.4, 0.14, 0.9] }, // 5
        ],
      },
    ],
  },
  // 9. Dạy: Gỡ dây mức 1 và bọ nhảy. Gỡ xong dây mới thấy con bọ thứ hai. Từ bước 3
  {
    pet: 'hedgehog', name: 'Domino', coat: 'brown', accessory: 'acc_crown', drain: 0.0096,
    story: {
      chapter: 1,
      call: 'Domino hid in a hollow log full of fleas. The vines hugged him tight!',
      hello: 'All tied up! Which vine is on top?',
      twist: { at: 4, say: 'Free! Oh, one more flea was in there!' },
      ending: 'The fleas waved bye-bye. Now, who is under the fence?',
    },
    quests: [
      { text: 'Untangle the vines', icon: 'vines', ids: [0] },
      { text: 'Help the flea go home', icon: 'flea', ids: [1] },
      { text: 'Cover the scratches', icon: 'scratch', ids: [2, 3] },
      { text: 'One more flea!', icon: 'flea', ids: [4] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['tweezers', 'bandage'],
        ailments: [
          { type: 'vines', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'vines', hard: 1 } }, // 0
          { type: 'flea', part: 'head', dir: [-0.45, 0.76, 0.48] }, // 1
          { type: 'scratch', part: 'body', dir: [0, 0.15, 1] }, // 2
          { type: 'scratch', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 3
          { type: 'flea', part: 'arm_R', dir: [0, 0.1, 1], appears: 0 }, // 4
        ],
      },
    ],
  },
  // 10. Dạy: cắt len theo luống. Dằm lộ ra dưới len, nhổ thẳng bằng nhíp (`found`), chưa cần kính lúp. Từ bước 4
  {
    pet: 'lamb', name: 'Daisy', coat: 'blackface', accessory: 'acc_bow', drain: 0.0079,
    story: {
      chapter: 1,
      call: 'Daisy squeezed under an old wooden fence. It was a very tight fit.',
      hello: 'So much wool! And something in it pokes.',
      twist: { at: 1, say: 'Look, splinters! So that was the poking.' },
      ending: 'No more pokes! Look, the picnic basket is giggling.',
    },
    quests: [
      { text: 'Give Daisy a haircut', icon: 'fleece', ids: [0] },
      { text: 'Pull the splinters out', icon: 'splinter', ids: [1, 2, 3] },
      { text: 'Cover the scratch', icon: 'scratch', ids: [4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['clipper', 'tweezers', 'bandage'],
        ailments: [
          { type: 'fleece', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'splinter', part: 'body', dir: [-0.57, -0.21, 0.79], found: true, appears: 0 }, // 1
          { type: 'splinter', part: 'body', dir: [0.4, -0.21, 0.89], found: true, appears: 0 }, // 2
          { type: 'splinter', part: 'body', dir: [0.79, -0.41, 0.46], found: true, appears: 0 }, // 3
          { type: 'scratch', part: 'body', dir: [-0.19, -0.41, 0.89], appears: 0 }, // 4
        ],
      },
    ],
  },
  // 11. Dạy: kẹo nhầy: xối mềm -> kéo dãn. Spa không tắm
  {
    pet: 'pug', name: 'Pudding', coat: 'apricot', accessory: 'acc_leafhat', drain: 0.006,
    story: {
      chapter: 1,
      call: 'Pudding hid in the picnic basket. The pink candy had melted. Oops!',
      hello: 'Candy in his fur! Bees love candy too!',
      ending: 'All smooth again! Only Rusty is still hiding.',
    },
    quests: [
      { text: 'Get the sticky candy off', icon: 'goo', ids: [0, 1, 2] },
      { text: 'Soothe his bee stings', icon: 'sting', ids: [3, 4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['shower', 'tweezers'],
        ailments: [
          { type: 'goo', part: 'head', dir: [-0.08, 0.83, 0.55] }, // 0
          { type: 'goo', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 1
          { type: 'goo', part: 'arm_R', dir: [0, 0.1, 1] }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['tweezers', 'icepack'],
        ailments: [
          { type: 'sting', part: 'ear_R', dir: [-0.14, 0.14, 0.98] }, // 3
          { type: 'sting', part: 'body', dir: [0, 0.15, 1] }, // 4
        ],
      },
    ],
  },
  // 12. Dạy: đau bụng: nghe bụng -> Tìm bệnh mức 1 -> siro. Khám trước, rồi rửa một chỗ. Từ bước 3
  {
    pet: 'fox', name: 'Rusty', coat: 'amber', accessory: 'acc_crown', drain: 0.0054,
    story: {
      chapter: 1,
      call: 'Rusty hid in the berry patch. Then he ate the berry patch.',
      hello: 'His tummy makes funny sounds!',
      ending: 'Rusty wins hide and seek! And Quack gets a new letter.',
    },
    quests: [
      { text: 'Help his sore tummy', icon: 'tummy', ids: [0] },
      { text: 'Pick out the leaves', icon: 'leaf', ids: [1, 2] },
      { text: 'Wash off the berry juice', icon: 'rinse', ids: [3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['stethoscope', 'magnifier', 'syrup'],
        ailments: [
          { type: 'tummy', part: 'body', dir: [0.15, -0.1, 1], puzzle: { kind: 'germ', hard: 1 } }, // 0
        ],
      },
      {
        station: 'spa', tray: ['tweezers', 'shower', 'dryer'],
        ailments: [
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 1
          { type: 'leaf', part: 'head', dir: [-0.76, -0.53, 0.37] }, // 2
          { type: 'rinse', part: 'arm_L', dir: [0, 0.1, 1], tint: '#8C1CA9' }, // 3
        ],
      },
    ],
  },
  // 13. Dạy: dốc cát trong tai, rồi mắt đỏ: nhỏ thuốc lúc bé mở mắt. Từ bước 2
  {
    pet: 'bunny', name: 'Cocoa', coat: 'agouti', accessory: 'acc_flower', drain: 0.0062,
    story: {
      chapter: 2,
      call: 'Cocoa found a torn treasure map! Then the wind blew sand everywhere.',
      hello: 'Sand in her eyes! Sand in her ears, too!',
      ending: 'Now Cocoa can see it. The map has six pieces!',
    },
    quests: [
      { text: 'Pour the sand out', icon: 'sand_ear', ids: [0, 1] },
      { text: 'Soothe her sandy eyes', icon: 'red_eye', ids: [2, 3] },
      { text: 'Cover the scratch', icon: 'scratch', ids: [4] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['glove', 'eyedrops', 'bandage'],
        ailments: [
          { type: 'sand_ear', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 0
          { type: 'sand_ear', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 1
          { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 2
          { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 3
          { type: 'scratch', part: 'arm_R', dir: [0, 0.1, 1] }, // 4
        ],
      },
    ],
  },
  // 14. Dạy: gỡ cái xô (lắc rồi nhấc), rửa một chỗ. Mặt dính cát chỉ thấy khi xô ra. Từ bước 2
  {
    pet: 'kitten', name: 'Smokey', coat: 'gray_tabby', accessory: 'acc_leafhat', drain: 0.0068,
    story: {
      chapter: 2,
      call: 'Smokey dug for map piece two. Is it in this bucket? Pop! Stuck!',
      hello: 'Hello? Is there a cat in that bucket?',
      twist: { at: 3, say: 'There you are! With sand on your nose!' },
      ending: 'He got piece two! But a crab ran off with piece three.',
    },
    quests: [
      { text: 'Pick off the leaves', icon: 'leaf', ids: [0, 1] },
      { text: 'Free him from the bucket', icon: 'stuck', ids: [2] },
      { text: 'Wash the sand off', icon: 'rinse', ids: [3] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'glove', 'shower', 'dryer'],
        ailments: [
          { type: 'leaf', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 0
          { type: 'leaf', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 1
          { type: 'stuck', part: 'head', dir: [0, 0.8, 0.6] }, // 2
          { type: 'rinse', part: 'head', dir: [0, 0.8, 0.6], tint: '#C39A58', grit: true, appears: 2 }, // 3
        ],
      },
    ],
  },
  // 15. Dạy: Ghép mảnh mức 1 trên mai, rồi cục u: giữ yên túi đá. Từ bước 5
  {
    pet: 'turtle', name: 'Brownie', coat: 'sea', accessory: 'acc_bow', drain: 0.0082,
    story: {
      chapter: 2,
      call: 'Brownie ran after the crab. Slowly. Then came a slippery rock!',
      hello: 'Bonk! Three bits of shell popped off.',
      ending: 'The crab is a friend now. It gave back piece three!',
    },
    quests: [
      { text: 'Put the shell together', icon: 'shell', ids: [0] },
      { text: 'Cool the sore bump', icon: 'bump', ids: [1] },
      { text: 'Care for the scrape', icon: 'cut', ids: [2] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['glove', 'icepack', 'cotton', 'ointment', 'bandage'],
        ailments: [
          { type: 'shell', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'shell', hard: 1 } }, // 0
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'cut', part: 'arm_L', dir: [0, 0.1, 1] }, // 2
        ],
      },
    ],
  },
  // 16. Level tắm lớn giữa game: lá, cát ướt, tắm cả người, rồi sốt hiện ra
  {
    pet: 'lamb', name: 'Noodle', coat: 'cocoa', accessory: 'acc_partyhat', drain: 0.0047,
    story: {
      chapter: 2,
      call: 'Noodle napped under a shady tree. The shade moved. Noodle did not.',
      hello: 'Is that a lamb or a sand castle?',
      twist: { at: 4, say: 'All clean! But oh, he feels so hot.' },
      ending: 'Noodle was sleeping on piece four the whole time!',
    },
    quests: [
      { text: 'Pick off the tree leaves', icon: 'leaf', ids: [2, 3] },
      { text: 'Get the wet sand off', icon: 'mud', ids: [1] },
      { text: 'Wash Noodle all over', icon: 'bath', ids: [0] },
      { text: 'Bring down his fever', icon: 'fever', ids: [4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'scrubber', 'sponge', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6], tint: '#E3B25C' }, // 1
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98], tint: '#8FB52C' }, // 2
          { type: 'leaf', part: 'ear_R', dir: [-0.3, 0, 0.95], tint: '#8FB52C' }, // 3
        ],
      },
      {
        station: 'clinic', tray: ['thermometer', 'syrup'],
        ailments: [
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 4
        ],
      },
    ],
  },
  // 17. Mới: chải lông rụng thành cục lông có mắt. Dằm nằm dưới lớp lông đó, phải soi kính lúp. Từ bước 2
  {
    pet: 'golden', name: 'Scout', coat: 'red', accessory: 'acc_bow', drain: 0.0047,
    story: {
      chapter: 2,
      call: 'Scout saw piece five under the pier. He jumped. It was a long way down!',
      hello: 'What a jump! And what a lot of loose fur!',
      twist: { at: 2, say: 'Hm? The old wood left splinters too!' },
      ending: 'Sticker on, tail up! Only one more piece to go.',
    },
    quests: [
      { text: 'Tidy his loose fur', icon: 'shed', ids: [0] },
      { text: 'Care for his sore paw', icon: 'cut', ids: [1] },
      { text: 'Find the tiny splinters', icon: 'splinter', ids: [2, 3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['brush', 'cotton', 'ointment', 'bandage', 'magnifier', 'tweezers'],
        ailments: [
          { type: 'shed', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'cut', part: 'arm_L', dir: [0, 0.1, 1] }, // 1
          { type: 'splinter', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 2
          { type: 'splinter', part: 'leg_R', dir: [-0.35, 0.4, 0.85], appears: 0 }, // 3
        ],
      },
    ],
  },
  // 18. Gỡ dây mức 2. Mới: quả ké phải kéo xa hơn. Vòi sen là món thừa. Từ bước 3
  {
    pet: 'shihtzu', name: 'Momo', coat: 'gold', accessory: 'acc_flower', drain: 0.0096,
    story: {
      chapter: 2,
      call: 'Momo has the last map piece! She rolled in the beach grass with it.',
      hello: 'All rolled up! Which grass is on top?',
      ending: 'The treasure is a box of party hats! What are they for?',
    },
    quests: [
      { text: 'Untangle the beach grass', icon: 'vines', ids: [0] },
      { text: 'Pull off the burrs', icon: 'burr', ids: [1, 2, 3] },
      { text: 'Smooth her messy fur', icon: 'tangle', ids: [4, 5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'shower', 'brush'],
        ailments: [
          { type: 'vines', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'vines', hard: 2 } }, // 0
          { type: 'burr', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 1
          { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] }, // 2
          { type: 'burr', part: 'leg_R', dir: [0, 0, 1] }, // 3
          { type: 'tangle', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 4
          { type: 'tangle', part: 'body', dir: [0, 0, 1] }, // 5
        ],
      },
    ],
  },
  // 19. Mới: bóc lớp sơn khô, mỗi miếng một màu, rồi nhỏ mắt. Từ bước 6
  {
    pet: 'tabby', name: 'Luna', coat: 'ginger', accessory: 'acc_partyhat', drain: 0.0078,
    story: {
      chapter: 3,
      call: 'Hats and painted faces for the fair! Luna painted hers. And her eyes.',
      hello: 'Oh, Luna! That paint is dry as a mask!',
      ending: 'Luna looks lovely. Now the stage needs some help!',
    },
    quests: [
      { text: 'Peel off the dry paint', icon: 'film', ids: [0, 1, 2, 3] },
      { text: 'Soothe her teary eyes', icon: 'red_eye', ids: [4, 5] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['tweezers', 'eyedrops'],
        ailments: [
          { type: 'film', part: 'head', dir: [0, 0.8, 0.6], tint: '#2F7BD9' }, // 0
          { type: 'film', part: 'body', dir: [0, 0, 1], tint: '#8A4FD0' }, // 1
          { type: 'film', part: 'arm_L', dir: [0.25, -0.41, 0.88], tint: '#17A398' }, // 2
          { type: 'film', part: 'arm_R', dir: [-0.4, -0.3, 0.87], tint: '#E0408F' }, // 3
          { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 4
          { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 5
        ],
      },
    ],
  },
  // 20. Mới: đồ cắm trên gai, kéo xuôi chiều gai. Từ bước 2
  {
    pet: 'hedgehog', name: 'Juniper', coat: 'chestnut', accessory: 'acc_crown', drain: 0.0062,
    story: {
      chapter: 3,
      call: 'Juniper built the stage all by herself. Everything stuck to her. OUCH!',
      hello: 'Is she a hedgehog or a party table?',
      twist: { at: 5, say: 'A tiny splinter! Wood is pokey too.' },
      ending: 'The stage is ready! Now, where is the drummer?',
    },
    quests: [
      { text: 'Clear her busy spikes', icon: 'quill', ids: [0, 1, 2, 3, 4] },
      { text: 'Cool the sore bump', icon: 'bump', ids: [6] },
      { text: 'Find the tiny splinter', icon: 'splinter', ids: [5] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['tweezers', 'icepack', 'magnifier'],
        ailments: [
          { type: 'quill', part: 'head', dir: [-0.75, 0.6, 0.3], look: 'leaf' }, // 0
          { type: 'quill', part: 'head', dir: [0, 0.95, 0.3], look: 'paper' }, // 1
          { type: 'quill', part: 'head', dir: [0.75, 0.6, 0.3], look: 'leaf' }, // 2
          { type: 'quill', part: 'body', dir: [-0.95, 0.1, 0.3], look: 'apple' }, // 3
          { type: 'quill', part: 'body', dir: [0.95, 0.1, 0.3], look: 'apple' }, // 4
          { type: 'splinter', part: 'body', dir: [0, 0.15, 1], appears: 4 }, // 5
          { type: 'bump', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 6
        ],
      },
    ],
  },
  // 21. Ghép xương mức 2, sau khi soi X-quang. Từ bước 5
  {
    pet: 'penguin', name: 'Bobo', coat: 'gray', accessory: 'acc_leafhat', drain: 0.006,
    story: {
      chapter: 3,
      call: 'Bobo drummed on the merry-go-round. Round, round, round, SPLASH!',
      hello: 'That duck pond was muddy!',
      ending: 'One wing can still go boom, boom, boom!',
    },
    quests: [
      { text: 'Pick off the pond leaf', icon: 'leaf', ids: [0] },
      { text: 'Wash off the pond mud', icon: 'rinse', ids: [1] },
      { text: 'Help his hurt wing', icon: 'fracture', ids: [2] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'shower', 'dryer'],
        ailments: [
          { type: 'leaf', part: 'head', dir: [0, 0.8, 0.6], tint: '#3F9A4A' }, // 0
          { type: 'rinse', part: 'leg_R', dir: [-0.35, 0.4, 0.85], tint: '#5B4636' }, // 1
        ],
      },
      {
        station: 'clinic', tray: ['xray', 'glove', 'wrap'],
        ailments: [
          { type: 'fracture', part: 'arm_L', dir: [0, 0.1, 1], puzzle: { kind: 'bones', hard: 2 } }, // 2
        ],
      },
    ],
  },
  // 22. Dạy: Pha thuốc mức 1 cho kem bôi. Mới: nốt ngứa. Băng dán là món thừa. Từ bước 5
  {
    pet: 'pug', name: 'Bean', coat: 'silver', accessory: 'acc_flower', drain: 0.008,
    story: {
      chapter: 3,
      call: 'Bean guarded the cupcake table. Now there are no cupcakes.',
      hello: 'Itchy spots! Was it the berry cupcake?',
      ending: 'Bean will sing tonight. Sing, not snack!',
    },
    quests: [
      { text: 'Calm the itchy spots', icon: 'rash', ids: [0, 1, 2] },
      { text: 'Bring down his fever', icon: 'fever', ids: [3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['ointment', 'bandage', 'thermometer', 'syrup'],
        ailments: [
          { type: 'rash', part: 'body', dir: [0.59, 0.41, 0.7], puzzle: { kind: 'mix', hard: 1 } }, // 0
          { type: 'rash', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 1
          { type: 'rash', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 2
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6] }, // 3
        ],
      },
    ],
  },
  // 23. Mới: sô-cô-la khô cứng: xà phòng trước rồi chải thật nhanh mới bong. Có cả caramel
  {
    pet: 'bunny', name: 'Mochi', coat: 'dutch', accessory: 'acc_bow', drain: 0.0055,
    story: {
      chapter: 3,
      call: 'Mochi took one tiny sip from the chocolate fountain. Plop!',
      hello: 'That is one chocolate bunny!',
      ending: 'Mochi still smells yummy. The parade starts soon!',
    },
    quests: [
      { text: 'Wash Mochi all over', icon: 'bath', ids: [0] },
      { text: 'Get the chocolate off', icon: 'grime', ids: [1] },
      { text: 'Get the caramel off', icon: 'goo', ids: [2] },
    ],
    visits: [
      {
        station: 'spa', tray: ['sponge', 'scrubber', 'shower', 'dryer', 'tweezers'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'grime', part: 'body', dir: [0, 0.15, 1], tint: '#4B2417' }, // 1
          { type: 'goo', part: 'head', dir: [0, 0.8, 0.6], tint: '#D98A2B' }, // 2
        ],
      },
    ],
  },
  // 24. Gỡ dây mức 3: dây đèn. Rồi ngòi ong, vẫn cái nhíp đang cầm. Từ bước 3
  {
    pet: 'puppy', name: 'Sunny', coat: 'cream', accessory: 'acc_crown', drain: 0.0089,
    story: {
      chapter: 3,
      call: 'Sunny pulled the parade cart. Downhill. Right into a beehive!',
      hello: 'Is that Sunny or a string of lights?',
      ending: 'The parade glows! And L. writes: "Look for my light!"',
    },
    quests: [
      { text: 'Untangle the lights', icon: 'vines', ids: [0] },
      { text: 'Soothe the bee stings', icon: 'sting', ids: [1, 2] },
      { text: 'Cool the sore bump', icon: 'bump', ids: [3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['tweezers', 'icepack'],
        ailments: [
          { type: 'vines', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'vines', hard: 3 } }, // 0
          { type: 'sting', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 1
          { type: 'sting', part: 'ear_R', dir: [0, -0.3, 0.95] }, // 2
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 3
        ],
      },
    ],
  },
  // 25. Mới: khép vết rách bằng ruy băng. Vết nằm dưới lớp len. Từ bước 6
  {
    pet: 'lamb', name: 'Snowball', coat: 'cream', accessory: 'acc_partyhat', drain: 0.0062,
    story: {
      chapter: 4,
      call: 'A light blinks on Snowy Hill! Snowball went to see. Her sled hit a fence.',
      hello: 'Brrr! That was a bumpy ride.',
      twist: { at: 3, say: 'Oh! A long scrape under all that wool.' },
      ending: 'The light moved! Olive ran after it.',
    },
    quests: [
      { text: 'Pick off the leaves', icon: 'leaf', ids: [0, 1] },
      { text: 'Give her a haircut', icon: 'fleece', ids: [2] },
      { text: 'Close the long scrape', icon: 'gash', ids: [3] },
      { text: 'Cover the scratch', icon: 'scratch', ids: [4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'clipper'],
        ailments: [
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 0
          { type: 'leaf', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 1
          { type: 'fleece', part: 'body', dir: [0, 0, 1] }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['ribbon', 'bandage'],
        ailments: [
          { type: 'gash', part: 'body', dir: [0.82, -0.3, 0.48], appears: 2 }, // 3
          { type: 'scratch', part: 'body', dir: [-0.4, -0.3, 0.86], appears: 2 }, // 4
        ],
      },
    ],
  },
  // 26. Mới: đánh bóng mai. Bùn, xối mai, bóc vảy cũ, rồi mới bóng được. Từ bước 6
  {
    pet: 'turtle', name: 'Olive', coat: 'moss', accessory: 'acc_leafhat', drain: 0.0056,
    story: {
      chapter: 4,
      call: 'Olive ran after the light. Slowly. Crunch... crunch... SPLASH! Icy mud!',
      hello: 'Brrr! Is there a turtle under that mud?',
      ending: 'Olive says the light went over the ice.',
    },
    quests: [
      { text: 'Get the icy mud off', icon: 'mud', ids: [0, 1] },
      { text: 'Wash her shell', icon: 'rinse', ids: [2] },
      { text: 'Peel off the old flakes', icon: 'film', ids: [3, 4] },
      { text: 'Make her shell shine', icon: 'dull_shell', ids: [5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['scrubber', 'shower', 'tweezers', 'polish'],
        ailments: [
          { type: 'mud', part: 'body', dir: [0, 0.15, 1], tint: '#4A6282' }, // 0
          { type: 'mud', part: 'head', dir: [-0.29, 0.87, 0.4], tint: '#4A6282' }, // 1
          { type: 'rinse', part: 'body', dir: [0, 0, 1], tint: '#4A6282' }, // 2
          { type: 'film', part: 'body', dir: [0.48, 0.59, 0.65], tint: '#E9DDC0' }, // 3
          { type: 'film', part: 'body', dir: [-0.33, 0.66, 0.68], tint: '#E9DDC0' }, // 4
          { type: 'dull_shell', part: 'body', dir: [0, 0, 1] }, // 5
        ],
      },
    ],
  },
  // 27. Mới: sấy tan tảng băng quanh chân. Tìm bệnh mức 2. Từ bước 3
  {
    pet: 'penguin', name: 'Truffle', coat: 'cocoa', accessory: 'acc_collar', drain: 0.0082,
    story: {
      chapter: 4,
      call: 'Truffle took a short cut over the ice. He stopped to look. Too long!',
      hello: 'Brrr! His feet are frozen in!',
      ending: 'He saw a tiny lantern! It went past the snowman.',
    },
    quests: [
      { text: 'Free his frozen feet', icon: 'ice', ids: [0] },
      { text: 'Bring down his fever', icon: 'fever', ids: [1] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['dryer', 'thermometer', 'magnifier', 'syrup'],
        ailments: [
          { type: 'ice', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], puzzle: { kind: 'germ', hard: 2 } }, // 1
        ],
      },
    ],
  },
  // 28. Rửa bụi than trên mặt, rồi mới biết trong bụng toàn tuyết, mắt thì cay vì bụi. Từ bước 2
  {
    pet: 'panda', name: 'Bamboo', coat: 'cocoa', accessory: 'acc_partyhat', drain: 0.005,
    story: {
      chapter: 4,
      call: 'Where did the snowman go? Bamboo ate it. Coal and all.',
      hello: 'So much coal dust! And prickly burrs!',
      twist: { at: 3, say: 'Listen! Her tummy is full of snow!' },
      ending: 'No more snowmen for Bamboo! Who holds that light?',
    },
    quests: [
      { text: 'Pull off the burrs', icon: 'burr', ids: [0, 1] },
      { text: 'Wash off the coal dust', icon: 'rinse', ids: [2] },
      { text: 'Help her sore tummy', icon: 'tummy', ids: [3] },
      { text: 'Soothe her dusty eyes', icon: 'red_eye', ids: [4, 5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'shower', 'dryer'],
        ailments: [
          { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
          { type: 'burr', part: 'leg_R', dir: [0, 0, 1] }, // 1
          { type: 'rinse', part: 'head', dir: [0, 0.8, 0.6], tint: '#4B413A', grit: true }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['stethoscope', 'syrup', 'eyedrops'],
        ailments: [
          { type: 'tummy', part: 'body', dir: [0.15, -0.1, 1], appears: 2 }, // 3
          { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1], appears: 2 }, // 4
          { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1], appears: 2 }, // 5
        ],
      },
    ],
  },
  // 29. Cái xô đội làm mũ bảo hiểm: gỡ ra mới nghe bé ho và thấy cục u. Mới: ho: giữ mặt nạ hơi ấm theo nhịp thở. Băng bột là món thừa. Từ bước 2
  {
    pet: 'fox', name: 'Frost', coat: 'arctic', accessory: 'acc_flower', drain: 0.0066,
    story: {
      chapter: 4,
      call: 'Frost saw who holds the light! But first, a giant snowball fight.',
      hello: 'Frost! A bucket is not a helmet!',
      twist: { at: 1, say: 'Cough, cough! And look, a bump!' },
      ending: 'She says the light belongs to a small, happy dog!',
    },
    quests: [
      { text: 'Get the bucket off', icon: 'stuck', ids: [0] },
      { text: 'Help her breathe easy', icon: 'cough', ids: [1] },
      { text: 'Cool the sore bump', icon: 'bump', ids: [2] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['glove', 'wrap', 'mist', 'icepack'],
        ailments: [
          { type: 'stuck', part: 'head', dir: [0, 0.8, 0.6] }, // 0
          { type: 'cough', part: 'head', dir: [0, 0, 1], appears: 0 }, // 1
          { type: 'bump', part: 'head', dir: [0, 0.9, 0.44], appears: 0 }, // 2
        ],
      },
    ],
  },
  // 30. Kết: ca lớn nhất, và Ghép mặt dây trái tim mức 3. Từ bước 5
  {
    pet: 'puppy', name: 'Lucky', coat: 'red', accessory: 'acc_crown', drain: 0.0033,
    story: {
      chapter: 4,
      call: 'The light is here! L. is for Lucky! He walked all night to see Quack.',
      hello: 'Lucky! My oldest friend! Come in!',
      twist: { at: 4, say: 'You walked so far! Let me see your paws.' },
      ending: 'Lucky is home with Quack. Welcome to the garden, all!',
    },
    quests: [
      { text: 'Get him clean and warm', icon: 'bath', ids: [0, 1, 3] },
      { text: 'Smooth his travel fur', icon: 'tangle', ids: [2] },
      { text: 'Care for his sore paws', icon: 'cut', ids: [4, 5] },
      { text: 'Mend his heart locket', icon: 'locket', ids: [6] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'scrubber', 'sponge', 'shower', 'dryer', 'brush'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 2
          { type: 'burr', part: 'ear_R', dir: [-0.1, -0.2, 0.97] }, // 3
        ],
      },
      {
        station: 'clinic', tray: ['cotton', 'ointment', 'bandage', 'glove'],
        ailments: [
          { type: 'cut', part: 'arm_L', dir: [0, -0.6, 0.8], appears: 0 }, // 4
          { type: 'cut', part: 'arm_R', dir: [0, -0.6, 0.8], appears: 0 }, // 5
          { type: 'locket', part: 'body', dir: [0, 0.15, 1], puzzle: { kind: 'locket', hard: 3 }, appears: 0 }, // 6
        ],
      },
    ],
  },
];
```

### `EARLIER`: nội dung tạm

Trong một level, mục có `before` nhỏ đứng trước. Game và script đều dựa vào đó, nên **đừng đổi thứ tự**.

```ts
export const EARLIER: readonly EarlierDef[] = [
  // 9. Domino, hedgehog: bước 1 tới 2
  {
    level: 9, before: 3,
    def: {
      pet: 'hedgehog', name: 'Domino', coat: 'brown', accessory: 'acc_crown', drain: 0.0093,
      story: {
        chapter: 1,
        call: 'Domino hid in a hollow log. The log was already full of fleas!',
        hello: 'Scratch, scratch! He has a visitor.',
        twist: { at: 5, say: 'Hop! Another flea was in there!' },
        ending: 'The fleas waved bye-bye. Now, who is under the fence?',
      },
      quests: [
        { text: 'Pull out the thorns', icon: 'thorn', ids: [0, 1] },
        { text: 'Help the flea go home', icon: 'flea', ids: [2] },
        { text: 'Cover the scratches', icon: 'scratch', ids: [3, 4] },
        { text: 'One more flea!', icon: 'flea', ids: [5] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['tweezers', 'bandage'],
          ailments: [
            { type: 'thorn', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
            { type: 'thorn', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 1
            { type: 'flea', part: 'head', dir: [-0.45, 0.76, 0.48] }, // 2
            { type: 'scratch', part: 'body', dir: [0, 0.15, 1] }, // 3
            { type: 'scratch', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 4
            { type: 'flea', part: 'arm_R', dir: [0, 0.1, 1], appears: 2 }, // 5
          ],
        },
      ],
    },
  },
  // 10. Daisy, lamb: bước 1 tới 3
  {
    level: 10, before: 4,
    def: {
      pet: 'lamb', name: 'Daisy', coat: 'blackface', accessory: 'acc_bow', drain: 0.0074,
      story: {
        chapter: 1,
        call: 'Daisy squeezed under an old wooden fence. It was a very tight fit.',
        hello: 'The fence pulled her wool every way!',
        ending: 'No more pokes! Look, the picnic basket is giggling.',
      },
      quests: [
        { text: 'Pull out the thorns', icon: 'thorn', ids: [0, 1] },
        { text: 'Smooth her messy wool', icon: 'tangle', ids: [2, 3, 4] },
        { text: 'Cover the scratches', icon: 'scratch', ids: [5, 6] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'brush', 'bandage'],
          ailments: [
            { type: 'thorn', part: 'arm_R', dir: [-0.5, 0, 0.87] }, // 0
            { type: 'thorn', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 1
            { type: 'tangle', part: 'body', dir: [-0.74, 0, 0.67] }, // 2
            { type: 'tangle', part: 'head', dir: [0, 0.8, 0.6] }, // 3
            { type: 'tangle', part: 'body', dir: [0.8, 0.3, 0.5] }, // 4
            { type: 'scratch', part: 'ear_L', dir: [0.43, 0.74, 0.51] }, // 5
            { type: 'scratch', part: 'arm_L', dir: [0.3, 0.2, 0.9] }, // 6
          ],
        },
      ],
    },
  },
  // 12. Rusty, fox: bước 1 và 2
  {
    level: 12, before: 3,
    def: {
      pet: 'fox', name: 'Rusty', coat: 'amber', accessory: 'acc_crown', drain: 0.0077,
      story: {
        chapter: 1,
        call: 'Rusty hid in the berry patch. Then he ate the berry patch.',
        hello: 'His tummy makes funny sounds!',
        ending: 'Rusty wins hide and seek! And Quack gets a new letter.',
      },
      quests: [
        { text: 'Help his sore tummy', icon: 'tummy', ids: [0] },
        { text: 'Pick out the leaves', icon: 'leaf', ids: [1, 2] },
        { text: 'Get the berry jam off', icon: 'goo', ids: [3] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['stethoscope', 'syrup'],
          ailments: [
            { type: 'tummy', part: 'body', dir: [0.15, -0.1, 1] }, // 0
          ],
        },
        {
          station: 'spa', tray: ['tweezers', 'shower'],
          ailments: [
            { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 1
            { type: 'leaf', part: 'head', dir: [-0.76, -0.53, 0.37] }, // 2
            { type: 'goo', part: 'arm_L', dir: [0, 0.1, 1], tint: '#8C1CA9' }, // 3
          ],
        },
      ],
    },
  },
  // 13. Cocoa, bunny: bước 1
  {
    level: 13, before: 2,
    def: {
      pet: 'bunny', name: 'Cocoa', coat: 'agouti', accessory: 'acc_flower', drain: 0.0063,
      story: {
        chapter: 2,
        call: 'Cocoa found a torn treasure map! Then the wind blew sand in her eyes.',
        hello: 'Blink, blink! So much sand.',
        twist: { at: 4, say: 'Look, a sharp shell scraped her!' },
        ending: 'Now Cocoa can see it. The map has six pieces!',
      },
      quests: [
        { text: 'Soothe her sandy eyes', icon: 'red_eye', ids: [0, 1] },
        { text: 'Cover the scratches', icon: 'scratch', ids: [2, 3] },
        { text: 'Care for the scrape', icon: 'cut', ids: [4] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['eyedrops', 'cotton', 'ointment', 'bandage'],
          ailments: [
            { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 0
            { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 1
            { type: 'scratch', part: 'ear_L', dir: [-0.82, 0.14, 0.55] }, // 2
            { type: 'scratch', part: 'arm_R', dir: [0, 0.1, 1] }, // 3
            { type: 'cut', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 4
          ],
        },
      ],
    },
  },
  // 14. Smokey, kitten: bước 1
  {
    level: 14, before: 2,
    def: {
      pet: 'kitten', name: 'Smokey', coat: 'gray_tabby', accessory: 'acc_leafhat', drain: 0.0079,
      story: {
        chapter: 2,
        call: 'Smokey dug for map piece two. First he dug up a lost, sticky lollipop!',
        hello: 'Leaves, fluff, and so much sticky candy!',
        ending: 'He got piece two! But a crab ran off with piece three.',
      },
      quests: [
        { text: 'Pick off the leaves', icon: 'leaf', ids: [0, 1] },
        { text: 'Get the sticky candy off', icon: 'goo', ids: [2, 3] },
        { text: 'Smooth his messy fur', icon: 'tangle', ids: [4] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'shower', 'brush'],
          ailments: [
            { type: 'leaf', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 0
            { type: 'leaf', part: 'arm_L', dir: [0, 0.1, 1] }, // 1
            { type: 'goo', part: 'head', dir: [0, 0.8, 0.6] }, // 2
            { type: 'goo', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 3
            { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 4
          ],
        },
      ],
    },
  },
  // 15. Brownie, turtle: bước 1 tới 4
  {
    level: 15, before: 5,
    def: {
      pet: 'turtle', name: 'Brownie', coat: 'sea', accessory: 'acc_bow', drain: 0.0087,
      story: {
        chapter: 2,
        call: 'Brownie ran after the crab. Slowly. Then came a slippery rock!',
        hello: 'Bonk! Those are two big bumps.',
        ending: 'The crab is a friend now. It gave back piece three!',
      },
      quests: [
        { text: 'Cool the sore bumps', icon: 'bump', ids: [0, 1] },
        { text: 'Care for the scrape', icon: 'cut', ids: [2] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['icepack', 'cotton', 'ointment', 'wrap', 'bandage'],
          ailments: [
            { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 0
            { type: 'bump', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 1
            { type: 'cut', part: 'arm_L', dir: [0, 0.1, 1] }, // 2
          ],
        },
      ],
    },
  },
  // 17. Scout, golden: bước 1
  {
    level: 17, before: 2,
    def: {
      pet: 'golden', name: 'Scout', coat: 'red', accessory: 'acc_bow', drain: 0.0055,
      story: {
        chapter: 2,
        call: 'Scout saw piece five under the pier. He jumped. It was a long way down!',
        hello: 'Careful! He landed on his paw.',
        twist: { at: 2, say: 'Hm? The old wood left splinters too!' },
        ending: 'Sticker on, tail up! Only one more piece to go.',
      },
      quests: [
        { text: 'Care for his sore paw', icon: 'cut', ids: [0] },
        { text: 'Cool the sore bump', icon: 'bump', ids: [1] },
        { text: 'Find the tiny splinters', icon: 'splinter', ids: [2, 3] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['cotton', 'ointment', 'bandage', 'icepack', 'magnifier', 'tweezers'],
          ailments: [
            { type: 'cut', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
            { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 1
            { type: 'splinter', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 2
            { type: 'splinter', part: 'leg_R', dir: [-0.35, 0.4, 0.85], appears: 0 }, // 3
          ],
        },
      ],
    },
  },
  // 18. Momo, shihtzu: bước 1 tới 2
  {
    level: 18, before: 3,
    def: {
      pet: 'shihtzu', name: 'Momo', coat: 'gold', accessory: 'acc_flower', drain: 0.0073,
      story: {
        chapter: 2,
        call: 'Momo has the last map piece! She rolled in the beach grass with it.',
        hello: 'Sticky burrs and hopping fleas!',
        ending: 'The treasure is a box of party hats! What are they for?',
      },
      quests: [
        { text: 'Pull off the burrs', icon: 'burr', ids: [2, 3, 4] },
        { text: 'Help the fleas go home', icon: 'flea', ids: [5, 6] },
        { text: 'Smooth her messy fur', icon: 'tangle', ids: [0, 1] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'shower', 'brush'],
          ailments: [
            { type: 'tangle', part: 'body', dir: [0, -0.34, 0.94] }, // 0
            { type: 'tangle', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 1
            { type: 'burr', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 2
            { type: 'burr', part: 'body', dir: [0.6, -0.34, 0.72] }, // 3
            { type: 'burr', part: 'body', dir: [-0.6, -0.34, 0.72] }, // 4
            { type: 'flea', part: 'arm_R', dir: [0, 0.1, 1] }, // 5
            { type: 'flea', part: 'leg_L', dir: [0, 0, 1] }, // 6
          ],
        },
      ],
    },
  },
  // 19. Luna, tabby: bước 1 tới 5
  {
    level: 19, before: 6,
    def: {
      pet: 'tabby', name: 'Luna', coat: 'ginger', accessory: 'acc_partyhat', drain: 0.0073,
      story: {
        chapter: 3,
        call: 'Hats and painted faces for the fair! Luna painted hers. And her eyes.',
        hello: 'Oh, Luna! Paint makes eyes cry.',
        twist: { at: 4, say: 'She walked into a door! Eyes shut. Bonk!' },
        ending: 'Luna looks lovely. Now the stage needs some help!',
      },
      quests: [
        { text: 'Soothe her teary eyes', icon: 'red_eye', ids: [0, 1] },
        { text: 'Calm the itchy spots', icon: 'rash', ids: [2, 3] },
        { text: 'Cool the sore bump', icon: 'bump', ids: [4] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['eyedrops', 'ointment', 'icepack'],
          ailments: [
            { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 0
            { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 1
            { type: 'rash', part: 'body', dir: [0, 0, 1] }, // 2
            { type: 'rash', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 3
            { type: 'bump', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 4
          ],
        },
      ],
    },
  },
  // 20. Juniper, hedgehog: bước 1
  {
    level: 20, before: 2,
    def: {
      pet: 'hedgehog', name: 'Juniper', coat: 'chestnut', accessory: 'acc_crown', drain: 0.0051,
      story: {
        chapter: 3,
        call: 'Juniper built the stage all by herself. Bang! Bang! OUCH!',
        hello: 'Wood is pokey! Poor Juniper.',
        twist: { at: 4, say: 'A loose board scraped her leg too!' },
        ending: 'The stage is ready! Now, where is the drummer?',
      },
      quests: [
        { text: 'Find the tiny splinters', icon: 'splinter', ids: [0, 1, 2] },
        { text: 'Cool the sore bump', icon: 'bump', ids: [3] },
        { text: 'Care for the scrape', icon: 'cut', ids: [4] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['magnifier', 'tweezers', 'icepack', 'cotton', 'ointment', 'bandage'],
          ailments: [
            { type: 'splinter', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
            { type: 'splinter', part: 'arm_R', dir: [0, 0.1, 1] }, // 1
            { type: 'splinter', part: 'body', dir: [0, -0.2, 0.98] }, // 2
            { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 3
            { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85], appears: 3 }, // 4
          ],
        },
      ],
    },
  },
  // 21. Bobo, penguin: bước 1
  {
    level: 21, before: 2,
    def: {
      pet: 'penguin', name: 'Bobo', coat: 'gray', accessory: 'acc_leafhat', drain: 0.0062,
      story: {
        chapter: 3,
        call: 'Bobo drummed on the merry-go-round. Round, round, round, SPLASH!',
        hello: 'That duck pond was full of leaves!',
        twist: { at: 4, say: 'Hm... Bobo feels very warm too!' },
        ending: 'One wing can still go boom, boom, boom!',
      },
      quests: [
        { text: 'Pick off the pond leaves', icon: 'leaf', ids: [0, 1] },
        { text: 'Smooth his messy fluff', icon: 'tangle', ids: [2] },
        { text: 'Help his hurt wing', icon: 'fracture', ids: [3] },
        { text: 'Bring down his fever', icon: 'fever', ids: [4] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'brush'],
          ailments: [
            { type: 'leaf', part: 'head', dir: [0, 0.8, 0.6], tint: '#3F9A4A' }, // 0
            { type: 'leaf', part: 'arm_R', dir: [0, 0.1, 1], tint: '#3F9A4A' }, // 1
            { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 2
          ],
        },
        {
          station: 'clinic', tray: ['xray', 'wrap', 'thermometer', 'syrup'],
          ailments: [
            { type: 'fracture', part: 'arm_L', dir: [0, 0.1, 1] }, // 3
            { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 3 }, // 4
          ],
        },
      ],
    },
  },
  // 21. Bobo, penguin: bước 2 tới 4
  {
    level: 21, before: 5,
    def: {
      pet: 'penguin', name: 'Bobo', coat: 'gray', accessory: 'acc_leafhat', drain: 0.0071,
      story: {
        chapter: 3,
        call: 'Bobo drummed on the merry-go-round. Round, round, round, SPLASH!',
        hello: 'That duck pond was muddy!',
        ending: 'One wing can still go boom, boom, boom!',
      },
      quests: [
        { text: 'Pick off the pond leaf', icon: 'leaf', ids: [0] },
        { text: 'Wash off the pond mud', icon: 'rinse', ids: [1] },
        { text: 'Help his hurt wing', icon: 'fracture', ids: [2] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'shower', 'dryer'],
          ailments: [
            { type: 'leaf', part: 'head', dir: [0, 0.8, 0.6], tint: '#3F9A4A' }, // 0
            { type: 'rinse', part: 'leg_R', dir: [-0.35, 0.4, 0.85], tint: '#5B4636' }, // 1
          ],
        },
        {
          station: 'clinic', tray: ['xray', 'wrap'],
          ailments: [
            { type: 'fracture', part: 'arm_L', dir: [0, 0.1, 1] }, // 2
          ],
        },
      ],
    },
  },
  // 22. Bean, pug: bước 1 tới 4
  {
    level: 22, before: 5,
    def: {
      pet: 'pug', name: 'Bean', coat: 'silver', accessory: 'acc_flower', drain: 0.0091,
      story: {
        chapter: 3,
        call: 'Bean guarded the cupcake table. Now there are no cupcakes.',
        hello: 'Itchy spots! Was it the berry cupcake?',
        ending: 'Bean will sing tonight. Sing, not snack!',
      },
      quests: [
        { text: 'Calm the itchy spots', icon: 'rash', ids: [0, 1, 2] },
        { text: 'Bring down his fever', icon: 'fever', ids: [3] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['ointment', 'bandage', 'thermometer', 'syrup'],
          ailments: [
            { type: 'rash', part: 'body', dir: [0.59, 0.41, 0.7] }, // 0
            { type: 'rash', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 1
            { type: 'rash', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 2
            { type: 'fever', part: 'head', dir: [0, 0.8, 0.6] }, // 3
          ],
        },
      ],
    },
  },
  // 24. Sunny, puppy: bước 1 tới 2
  {
    level: 24, before: 3,
    def: {
      pet: 'puppy', name: 'Sunny', coat: 'cream', accessory: 'acc_crown', drain: 0.0063,
      story: {
        chapter: 3,
        call: 'Sunny pulled the parade cart. Downhill. Very, very fast!',
        hello: 'The cart stopped. In a thorny bush!',
        ending: 'The parade glows! And L. writes: "Look for my light!"',
      },
      quests: [
        { text: 'Pull out the thorns', icon: 'thorn', ids: [0, 1] },
        { text: 'Cool the sore bump', icon: 'bump', ids: [2] },
        { text: 'Care for the scrapes', icon: 'cut', ids: [3, 4] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['tweezers', 'icepack', 'cotton', 'ointment', 'bandage'],
          ailments: [
            { type: 'thorn', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
            { type: 'thorn', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 1
            { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 2
            { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 3
            { type: 'cut', part: 'body', dir: [0, 0.15, 1] }, // 4
          ],
        },
      ],
    },
  },
  // 25. Snowball, lamb: bước 1 tới 3
  {
    level: 25, before: 4,
    def: {
      pet: 'lamb', name: 'Snowball', coat: 'cream', accessory: 'acc_partyhat', drain: 0.0066,
      story: {
        chapter: 4,
        call: 'A light blinks on Snowy Hill! Snowball went to see. Her sled hit a fence.',
        hello: 'Brrr! That was a bumpy ride.',
        twist: { at: 4, say: 'The fence left some splinters too!' },
        ending: 'The light moved! Olive ran after it.',
      },
      quests: [
        { text: 'Pull out the thorns', icon: 'thorn', ids: [2, 3] },
        { text: 'Cool the sore bumps', icon: 'bump', ids: [0, 1] },
        { text: 'Find the tiny splinters', icon: 'splinter', ids: [4, 5] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['tweezers', 'cotton', 'icepack', 'magnifier'],
          ailments: [
            { type: 'bump', part: 'head', dir: [0, 0.61, 0.79] }, // 0
            { type: 'bump', part: 'arm_R', dir: [-0.27, 0.14, 0.95] }, // 1
            { type: 'thorn', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 2
            { type: 'thorn', part: 'arm_L', dir: [0, 0.7, 0.7] }, // 3
            { type: 'splinter', part: 'arm_L', dir: [0.19, -0.41, 0.89], appears: 0 }, // 4
            { type: 'splinter', part: 'leg_L', dir: [0.88, -0.34, 0.32], appears: 0 }, // 5
          ],
        },
      ],
    },
  },
  // 25. Snowball, lamb: bước 4 tới 5
  {
    level: 25, before: 6,
    def: {
      pet: 'lamb', name: 'Snowball', coat: 'cream', accessory: 'acc_partyhat', drain: 0.0059,
      story: {
        chapter: 4,
        call: 'A light blinks on Snowy Hill! Snowball went to see. Her sled hit a fence.',
        hello: 'Brrr! That was a bumpy ride.',
        twist: { at: 3, say: 'Oh! Some scrapes under all that wool.' },
        ending: 'The light moved! Olive ran after it.',
      },
      quests: [
        { text: 'Pick off the leaves', icon: 'leaf', ids: [0, 1] },
        { text: 'Give her a haircut', icon: 'fleece', ids: [2] },
        { text: 'Care for the scrape', icon: 'cut', ids: [3] },
        { text: 'Cover the scratches', icon: 'scratch', ids: [4, 5] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'clipper'],
          ailments: [
            { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 0
            { type: 'leaf', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 1
            { type: 'fleece', part: 'body', dir: [0, 0, 1] }, // 2
          ],
        },
        {
          station: 'clinic', tray: ['cotton', 'ointment', 'bandage'],
          ailments: [
            { type: 'cut', part: 'body', dir: [-0.4, -0.21, 0.89], appears: 2 }, // 3, cần đo
            { type: 'scratch', part: 'body', dir: [0.79, -0.41, 0.46], appears: 2 }, // 4, cần đo
            { type: 'scratch', part: 'arm_L', dir: [0, 0.1, 1], appears: 2 }, // 5
          ],
        },
      ],
    },
  },
  // 26. Olive, turtle: bước 1
  {
    level: 26, before: 2,
    def: {
      pet: 'turtle', name: 'Olive', coat: 'moss', accessory: 'acc_leafhat', drain: 0.0081,
      story: {
        chapter: 4,
        call: 'Olive ran after the light. Slowly. Crunch, crunch, right into a bush!',
        hello: 'She took half the bush home with her!',
        ending: 'Olive says the light went over the ice.',
      },
      quests: [
        { text: 'Clear leaves and thorns', icon: 'leaf', ids: [0, 1, 2, 3, 4] },
        { text: 'Get the sticky sap off', icon: 'goo', ids: [5, 6] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'shower'],
          ailments: [
            { type: 'leaf', part: 'head', dir: [0, 0.8, 0.6], tint: '#D9482E' }, // 0
            { type: 'leaf', part: 'leg_L', dir: [0.35, 0.4, 0.85], tint: '#D9482E' }, // 1
            { type: 'leaf', part: 'body', dir: [0.6, 0, 0.8], tint: '#D9482E' }, // 2
            { type: 'thorn', part: 'arm_L', dir: [0, 0.1, 1] }, // 3
            { type: 'thorn', part: 'arm_R', dir: [0, 0.1, 1] }, // 4
            { type: 'goo', part: 'body', dir: [0, 0.15, 1], tint: '#E8A21C' }, // 5
            { type: 'goo', part: 'body', dir: [0.3, 0.7, 0.65], tint: '#E8A21C' }, // 6
          ],
        },
      ],
    },
  },
  // 26. Olive, turtle: bước 2 tới 5
  {
    level: 26, before: 6,
    def: {
      pet: 'turtle', name: 'Olive', coat: 'moss', accessory: 'acc_leafhat', drain: 0.007,
      story: {
        chapter: 4,
        call: 'Olive ran after the light. Slowly. Crunch... crunch... SPLASH! Icy mud!',
        hello: 'Brrr! Is there a turtle under that mud?',
        ending: 'Olive says the light went over the ice.',
      },
      quests: [
        { text: 'Get the icy mud off', icon: 'mud', ids: [0, 1] },
        { text: 'Wash her shell', icon: 'rinse', ids: [2] },
        { text: 'Make her shell shine', icon: 'dull_shell', ids: [3] },
      ],
      visits: [
        {
          station: 'spa', tray: ['scrubber', 'shower', 'polish'],
          ailments: [
            { type: 'mud', part: 'body', dir: [0, 0.15, 1], tint: '#4A6282' }, // 0, cần đo
            { type: 'mud', part: 'head', dir: [0, 0.8, 0.6], tint: '#4A6282' }, // 1
            { type: 'rinse', part: 'body', dir: [0, 0, 1], tint: '#4A6282' }, // 2
            { type: 'dull_shell', part: 'body', dir: [0, 0, 1] }, // 3
          ],
        },
      ],
    },
  },
  // 27. Truffle, penguin: bước 1
  {
    level: 27, before: 2,
    def: {
      pet: 'penguin', name: 'Truffle', coat: 'cocoa', accessory: 'acc_collar', drain: 0.0066,
      story: {
        chapter: 4,
        call: 'Truffle took a short cut over the ice. Truffle has no ice skates.',
        hello: 'Slip, slide, thump! Poor Truffle.',
        ending: 'He saw a tiny lantern! It went past the snowman.',
      },
      quests: [
        { text: 'Help his hurt wing', icon: 'fracture', ids: [0] },
        { text: 'Care for the scrape', icon: 'cut', ids: [1] },
        { text: 'Cool the sore bump', icon: 'bump', ids: [2] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['xray', 'wrap', 'cotton', 'ointment', 'bandage', 'icepack'],
          ailments: [
            { type: 'fracture', part: 'arm_R', dir: [0, 0.1, 1] }, // 0
            { type: 'cut', part: 'body', dir: [0, -0.1, 0.99] }, // 1
            { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 2
          ],
        },
      ],
    },
  },
  // 27. Truffle, penguin: bước 2
  {
    level: 27, before: 3,
    def: {
      pet: 'penguin', name: 'Truffle', coat: 'cocoa', accessory: 'acc_collar', drain: 0.008,
      story: {
        chapter: 4,
        call: 'Truffle took a short cut over the ice. He stopped to look. Too long!',
        hello: 'Brrr! His feet are frozen in!',
        ending: 'He saw a tiny lantern! It went past the snowman.',
      },
      quests: [
        { text: 'Free his frozen feet', icon: 'ice', ids: [0] },
        { text: 'Bring down his fever', icon: 'fever', ids: [1] },
        { text: 'Cool the sore bump', icon: 'bump', ids: [2] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['dryer', 'thermometer', 'syrup', 'icepack'],
          ailments: [
            { type: 'ice', part: 'body', dir: [0, 0, 1] }, // 0
            { type: 'fever', part: 'head', dir: [0, 0.8, 0.6] }, // 1
            { type: 'bump', part: 'arm_L', dir: [0, 0.1, 1] }, // 2
          ],
        },
      ],
    },
  },
  // 28. Bamboo, panda: bước 1
  {
    level: 28, before: 2,
    def: {
      pet: 'panda', name: 'Bamboo', coat: 'cocoa', accessory: 'acc_partyhat', drain: 0.0067,
      story: {
        chapter: 4,
        call: 'Where did the snowman go? Bamboo ate it. Coal and all.',
        hello: 'A snowman in her tummy! And burrs outside!',
        ending: 'No more snowmen for Bamboo! Who holds that light?',
      },
      quests: [
        { text: 'Pull off the burrs', icon: 'burr', ids: [0, 1, 2] },
        { text: 'Smooth her messy fur', icon: 'tangle', ids: [3] },
        { text: 'Help her sore tummy', icon: 'tummy', ids: [4] },
        { text: 'Bring down her fever', icon: 'fever', ids: [5] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'brush'],
          ailments: [
            { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
            { type: 'burr', part: 'leg_R', dir: [0, 0.35, 0.93] }, // 1
            { type: 'burr', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 2
            { type: 'tangle', part: 'head', dir: [0, 0.8, 0.6] }, // 3
          ],
        },
        {
          station: 'clinic', tray: ['stethoscope', 'thermometer', 'syrup'],
          ailments: [
            { type: 'tummy', part: 'body', dir: [0.15, -0.1, 1] }, // 4
            { type: 'fever', part: 'head', dir: [0, 0.8, 0.6] }, // 5
          ],
        },
      ],
    },
  },
  // 29. Frost, fox: bước 1
  {
    level: 29, before: 2,
    def: {
      pet: 'fox', name: 'Frost', coat: 'arctic', accessory: 'acc_flower', drain: 0.0056,
      story: {
        chapter: 4,
        call: 'Frost saw who holds the light! But first, a giant snowball fight.',
        hello: 'Frost lost. She had so much fun!',
        twist: { at: 5, say: 'Her nose is cold, but her head is hot!' },
        ending: 'She says the light belongs to a small, happy dog!',
      },
      quests: [
        { text: 'Cool the sore bumps', icon: 'bump', ids: [0, 1, 2] },
        { text: 'Soothe her snowy eyes', icon: 'red_eye', ids: [3, 4] },
        { text: 'Bring down her fever', icon: 'fever', ids: [5] },
      ],
      visits: [
        {
          station: 'clinic', tray: ['icepack', 'eyedrops', 'wrap', 'thermometer', 'syrup'],
          ailments: [
            { type: 'bump', part: 'body', dir: [0, 0, 1] }, // 0
            { type: 'bump', part: 'arm_R', dir: [-0.39, -0.28, 0.88] }, // 1
            { type: 'bump', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
            { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 3
            { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 4
            { type: 'fever', part: 'head', dir: [0, 0.9, 0.44], appears: 0 }, // 5
          ],
        },
      ],
    },
  },
  // 30. Lucky, puppy: bước 1 tới 4
  {
    level: 30, before: 5,
    def: {
      pet: 'puppy', name: 'Lucky', coat: 'red', accessory: 'acc_crown', drain: 0.003,
      story: {
        chapter: 4,
        call: 'The light is here! L. is for Lucky! He walked all night to see Quack.',
        hello: 'Lucky! My oldest friend! Come in!',
        twist: { at: 5, say: 'You walked so far! Let me see your paws.' },
        ending: 'Lucky is home with Quack. Welcome to the garden, all!',
      },
      quests: [
        { text: 'Get him clean and warm', icon: 'bath', ids: [0, 1, 2, 4] },
        { text: 'Smooth his travel fur', icon: 'tangle', ids: [3] },
        { text: 'Care for his sore paws', icon: 'cut', ids: [5, 6] },
        { text: 'Bring down his fever', icon: 'fever', ids: [7] },
      ],
      visits: [
        {
          station: 'spa', tray: ['tweezers', 'scrubber', 'sponge', 'shower', 'dryer', 'brush'],
          ailments: [
            { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
            { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 1
            { type: 'grime', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
            { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 3
            { type: 'burr', part: 'ear_R', dir: [-0.1, -0.2, 0.97] }, // 4
          ],
        },
        {
          station: 'clinic', tray: ['cotton', 'ointment', 'bandage', 'thermometer', 'syrup'],
          ailments: [
            { type: 'cut', part: 'arm_L', dir: [0, -0.6, 0.8], appears: 0 }, // 5
            { type: 'scratch', part: 'arm_R', dir: [0, -0.6, 0.8], appears: 0 }, // 6
            { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 7
          ],
        },
      ],
    },
  },
];
```

### Ghép lại

`src/data/levels.ts` chỉ giữ `FINAL`, và `LEVELS = FINAL`. Sửa `FINAL` thì sửa ở đây rồi chạy `node tests/m10/copy.mjs`.

### Màu lông mới

```ts
/** Thêm vào COATS trong src/data/coats.ts, sau `fox`. */
export const NEW_COATS = {
  // Golden (bộ 2): second = tai, lưng, đuôi sẫm hơn; accent = ngực, mõm, tất sáng.
  golden: {
    honey:     { base: '#F0C98D', second: '#C98B4C', accent: '#FCEBD3', iris: '#9C602F' },
    cream:     { base: '#F6E6CB', second: '#DDBE92', accent: '#FFF8EC', iris: '#8A5730' },
    red:       { base: '#CF8A4A', second: '#9A5426', accent: '#EFC796', iris: '#7E4A22' },
  },
  // Mèo mướp (bộ 2): second = ngực, mõm, tất sáng; accent = sọc.
  tabby: {
    brown:     { base: '#B9A084', second: '#F6ECDD', accent: '#4A392E', iris: '#A8A64E' },
    silver:    { base: '#BFC0C2', second: '#F7F6F3', accent: '#4B4C52', iris: '#7FA860' },
    ginger:    { base: '#E9AE6C', second: '#FBEFDC', accent: '#B4642C', iris: '#B98A34' },
  },
  // Cừu con: second = mặt, tai, chân; accent = lòng tai, mõm.
  lamb: {
    cream:     { base: '#FBF5EA', second: '#E3BF9C', accent: '#F6DECB', iris: '#9A6630' },
    blackface: { base: '#F3EADB', second: '#4A3F3D', accent: '#8C6A66', iris: '#8A5A30' },
    cocoa:     { base: '#A98566', second: '#6E5140', accent: '#C99A8C', iris: '#7A5230', dust: '#C4B9A8' },
  },
  // Nhím con: base = lông nền dưới gai; second = mặt, bụng, chót gai (thân gai là second sẫm đi); accent = lòng tai, bàn tay, bàn chân.
  hedgehog: {
    brown:     { base: '#8C6A53', second: '#F8EAD4', accent: '#E7AE98', iris: '#4A2C1C' },
    snow:      { base: '#CDB7A2', second: '#FFF8EE', accent: '#F2BDB0', iris: '#7A3A32' },
    chestnut:  { base: '#7A4428', second: '#EBCB9E', accent: '#D8957A', iris: '#4A2C1C' },
  },
  // Rùa con: base = da; second = mai; accent = viền mai, yếm, mõm, vảy chân.
  turtle: {
    moss:      { base: '#8CC873', second: '#B56E38', accent: '#F8E2A4', iris: '#8A5426' },
    sea:       { base: '#8FC7B4', second: '#4F7F7A', accent: '#CFE0B4', iris: '#3F3A5A' },
    sand:      { base: '#D8C48E', second: '#A8743F', accent: '#F0DDA6', iris: '#5A3A22' },
  },
  // Cánh cụt con: base = lưng, cánh; second = mũ sẫm trên đầu; accent = bụng, mặt trắng.
  penguin: {
    gray:      { base: '#A3AABB', second: '#25232E', accent: '#FFFCF5', iris: '#7A5230' },
    slate:     { base: '#5E6A7C', second: '#2A2E38', accent: '#F4F4F2', iris: '#5A3A26' },
    cocoa:     { base: '#A88A70', second: '#5C4434', accent: '#F6EADA', iris: '#4A3020' },
  },
  // Chó lông dài: second = mảng vá và tai sẫm; accent = chót tai, viền mắt.
  shihtzu: {
    gold:      { base: '#FCF5EA', second: '#9E6539', accent: '#54362A', iris: '#7A4622' },
    gray:      { base: '#EDEAE6', second: '#77757C', accent: '#3C3A42', iris: '#3F2C22' },
    caramel:   { base: '#E3BC8C', second: '#8A5A36', accent: '#4A2E20', iris: '#4A3020' },
  },
} as const;
```
