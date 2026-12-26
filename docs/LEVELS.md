# LEVELS: Cozy Paws: Animal Spa

> **Từ bản 13 (M10), nội dung 30 level nằm ở [M10_LEVELS.md](M10_LEVELS.md)**: thú, vết, khay, câu chuyện, `drain`. Ở file này còn đúng: "Cách đọc dữ liệu", mục 1 (kiểu dữ liệu), mục 3 (bộ lông của sáu loài cũ), mục 4 và mục 6. Bảng tổng và mục 2 là 30 level của bản 12, giữ để tra lại; chỉ level 1 tới 6 còn chơi như thế (`drain` cũng đã đổi).

30 level, 5 chương, 6 loài thú. Chép thẳng: khối 1 và 2 vào `src/data/levels.ts`, khối 3 vào `src/data/coats.ts`. Luật chơi và ý nghĩa từng loại vết ở `docs/GDD.md`. Mạch chuyện ở GDD mục 2.

Kiểm tra sau mỗi lần sửa: `node tests/check_levels.mjs` (dữ liệu, chữ, vị trí trên model thật).

## Cách đọc dữ liệu

- Chỉ số mảng = `index` của `startLevel` (từ 0). Người chơi thấy "Level index+1".
- **Id của vết** chạy liên tục qua các lượt, theo đúng thứ tự viết. Lượt 1 có 4 vết thì vết đầu của lượt 2 là id 4. `appears`, `quests[].ids`, `twist.at` đều trỏ tới id này, và đó là `id` trong
  `window.__COZY__.state()`. Chú thích `// n` cuối dòng là id. Không sắp xếp lại khi chạy.
- `part` là tên node trong TECH_DESIGN mục 3 và 12. `_L` là +X, tức **bên phải màn hình**. `arm_*` là chân trước, `leg_*` là đùi và chân sau; riêng gấu trúc ngồi như người nên `arm_*` là tay.
- `dir` là hướng trong hệ trục của thú (X sang phải màn hình, Y lên, Z về phía camera), chưa chuẩn hoá. Cách tìm điểm, làm một lần ở **tư thế gốc** lúc dựng level (đã có trong `Pet.place()`):
  1. `c` = tâm hộp bao (AABB) của primitive `fur` của node đó. Không dùng gốc xoay.
  2. Bắn tia từ `c + normalize(dir) * 2` theo hướng `-normalize(dir)`, chỉ thử với mesh của node đó, lấy **điểm chạm đầu tiên**.
  3. Lưu điểm và pháp tuyến theo toạ độ cục bộ của node, để vết đi theo khi đầu hoặc chân cử động.
  4. Tia không trúng: lấy đỉnh gần tia nhất và `console.warn` kèm số level, id.
- Ba loại dùng `dir` theo nghĩa riêng:
  - `red_eye`: `part` là `eye_L` hoặc `eye_R`, bỏ qua `dir`, dùng tâm node mắt.
  - `fracture`: `dir` cho chỗ xương nứt. Trục chi là đoạn từ gốc xoay của node tới đỉnh lông xa gốc nhất (GDD mục 6).
  - `tummy`: `dir` là chỗ nghe thấy tiếng ùng ục, người chơi phải dò; không vẽ dấu ở đó.
- `bath`: phủ cả người, luôn là vết đầu tiên của lượt. `part` và `dir` chỉ để đủ kiểu dữ liệu, code không đọc.
- `scratch` và `tangle` cùng lượt với `bath` tự khoá ở `covered` tới khi `bath` `done`. Không còn trường `under`.
- `tint` là **màu chính** của `leaf`, `mud`, `grime`, `goo` khi câu chuyện nói tới một chất cụ thể; các loại khác không có. Ra đúng màu đã ghi, gân lá, vết nứt, chỗ bóng sáng hơn hoặc sẫm hơn quanh màu đó. Mảnh vụn, sợi kẹo dãn và bọt ngả màu ở đó dùng cùng màu. Bỏ trống là màu gốc. Danh sách ở mục "Màu theo lời kể".
- `appears: n`: **không tồn tại** với người chơi tới khi vết `n` `done`. Riêng khi `n` là `bath`, vết lộ dần từ lúc xối (GDD mục 5), nhưng chỉ là hình tới khi tắm xong. `n` có thể ở lượt trước. Mọi vết ẩn của một level chờ cùng một `n`, nên chúng hiện ra cùng lúc và `twist.say` được nói đúng một lần.
- Vết của lượt 2 không có `appears` thì vẽ ngay từ lượt 1 nhưng **ngủ**: không nằm trong tầm với, không bị tính sai (GDD mục 5).
- `tray` xếp theo **thứ tự cần làm, từ trái sang phải** (màn ngang: từ trên xuống): gỡ những thứ dính trên người, rồi chải bùn, rồi lần lượt từng nhiệm vụ, trong mỗi nhiệm vụ theo từng bước của vết; vết ẩn xếp sau. `quests` cũng viết theo thứ tự đó. Món thừa nằm lẫn cạnh món dễ nhầm với nó, không bao giờ đứng đầu, không đánh dấu. Đổi vết hay nhiệm vụ thì chạy `node tests/tray_order.mjs docs/LEVELS.md src/data/levels.ts` để xếp lại.
  Dụng cụ cho vết ẩn cùng lượt có sẵn trong khay từ đầu, thành một lời báo trước nho nhỏ. `treat` không nằm trong `tray`.
- `quests[].icon` là **loại vết**, không phải dụng cụ.
- `drain` là lượng Comfort mất mỗi giây trong phase `care`.

## Bảng tổng

7 level chỉ có spa, 13 level chỉ có phòng khám, 10 level hai lượt. 14 level có tắm cả người (1, 4, 7, 11, 12, 14, 16, 19, 21, 23, 24, 26, 28, 30), trong đó chỉ tắm mà không khám là level 1, 4, 14, 23. Lượt spa chỉ chải lông, gỡ vật, không tắm: level 6, 9, 18.
Mỗi lần tắm có một `bath` và một hoặc hai chỗ bẩn nặng: `mud` ở level 1, 4, 7, 12, 21, 23, 24, 30; `grime` ở level 14, 16, 19, 24, 26, 28, 30; `goo` ở level 11, 12, 23. 17 level có khúc ngoặt. Không quá 2 lượt liền nhau ở cùng một phòng, hai level liền nhau không cùng loài và không cùng bộ dụng cụ.

Level đầu tiên có từng loại vết: `bath` 1, `mud` 1, `grime` 14, `goo` 11, `leaf` 4, `thorn` 4, `burr` 18, `scratch` 7, `tangle` 6, `flea` 9, `cut` 2, `sting` 3, `bump` 15, `rash` 16, `fracture` 8, `fever` 5, `tummy` 12, `red_eye` 13, `splinter` 10. Mỗi lần chỉ dạy **một thao tác mới**; các vết đi kèm trong level đó đều dùng thao tác đã biết.

"Giây" là ước tính cho người chơi lần đầu, gồm cả đút bánh và chuyển phòng, theo công thức ở mục 5.

### Chương 1: Sunny Farm

| # | Bé | Lượt 1 | Lượt 2 | Thêm so với level trước | Khúc ngoặt lộ ra | Món thừa | Giây | drain |
|---|---|---|---|---|---|---|---|---|
| 1 | Biscuit (puppy) | spa: bath, mud | - | Dạy: chải đốm bùn đặc trước, rồi tắm cả người (xà phòng, xả, sấy) | - | - | 58 | 0 |
| 2 | Mango (kitten) | khám: cut 3 | - | Dạy: phòng khám, vết rách: thấm sạch -> bôi kem -> dán | - | - | 46 | 0 |
| 3 | Clover (bunny) | khám: sting 4 | - | Dạy: ong đốt: nhổ ngòi -> giữ yên túi đá | - | - | 44 | 0 |
| 4 | Bao (panda) | spa: bath, mud, leaf 2, thorn 2 | - | Mới: Comfort bắt đầu tụt theo thời gian, lá và gai, khúc ngoặt đầu tiên | thorn | - | 58 | 0.0028 |
| 5 | Dumpling (pug) | khám: fever, cut 2 | - | Dạy: sốt: đo nhiệt độ -> siro | cut | - | 48 | 0.0031 |
| 6 | Maple (fox) | spa: tangle 4, leaf 5 | - | Dạy: lược chải lông rối. Spa không tắm | - | - | 41 | 0.0033 |

### Chương 2: Bramble Wood

| # | Bé | Lượt 1 | Lượt 2 | Thêm so với level trước | Khúc ngoặt lộ ra | Món thừa | Giây | drain |
|---|---|---|---|---|---|---|---|---|
| 7 | Peanut (puppy) | spa: bath, mud 2 | khám: cut, scratch 2 | Mới: hai lượt, tắm xong chuyển sang phòng khám | cut, scratch | - | 72 | 0.0026 |
| 8 | Pepper (panda) | khám: fracture, thorn, leaf 2, scratch 2 | - | Dạy: gãy xương: soi X-quang -> quấn bột | - | - | 40 | 0.0036 |
| 9 | Domino (kitten) | spa: tangle 3, leaf 2, flea 2 | - | Dạy: bọ nhảy. Spa không tắm | flea | - | 40 | 0.0037 |
| 10 | Daisy (bunny) | khám: splinter 3, scratch 2 | - | Dạy: dằm: soi kính lúp -> nhổ | - | - | 40 | 0.0038 |
| 11 | Pudding (pug) | spa: bath, goo 2 | khám: sting 2 | Dạy: kẹo nhầy: xối mềm -> kéo dãn | sting | - | 77 | 0.0028 |
| 12 | Rusty (fox) | khám: tummy | spa: bath, mud, goo | Dạy: đau bụng: nghe bụng -> siro. Khám trước, tắm sau | - | - | 73 | 0.0031 |

### Chương 3: Pebble Beach

| # | Bé | Lượt 1 | Lượt 2 | Thêm so với level trước | Khúc ngoặt lộ ra | Món thừa | Giây | drain |
|---|---|---|---|---|---|---|---|---|
| 13 | Cocoa (bunny) | khám: red_eye 2, scratch 2, cut | - | Dạy: mắt đỏ: nhỏ thuốc lúc bé mở mắt | cut | - | 41 | 0.0042 |
| 14 | Smokey (kitten) | spa: bath, grime 2, leaf 2, scratch | - | Dạy: bẩn khô cứng, khác bùn: xà phòng trước rồi chải thật nhanh mới bong. Vết xước chờ tắm xong | - | - | 63 | 0.0037 |
| 15 | Brownie (puppy) | khám: bump 2, cut 2 | - | Mới: khay có một món thừa. Cục u: giữ yên túi đá | - | wrap | 41 | 0.0045 |
| 16 | Noodle (pug) | spa: bath, grime, leaf 2 | khám: rash 2, fever | Dạy: cháy nắng, phát ban: xoa kem phủ kín. Vết cháy nắng lộ dần khi tắm, sốt hiện ra lúc tắm xong | rash, fever | - | 80 | 0.0032 |
| 17 | Scout (fox) | khám: fracture, bump 2, splinter | - | Mới: gãy xương lộ thêm dằm | splinter | - | 43 | 0.0048 |
| 18 | Momo (panda) | spa: tangle 3, burr 3, flea 2 | - | Mới: quả ké phải kéo xa hơn. Spa không tắm, vòi sen là món thừa | - | shower | 44 | 0.0049 |

### Chương 4: Lantern Fair

| # | Bé | Lượt 1 | Lượt 2 | Thêm so với level trước | Khúc ngoặt lộ ra | Món thừa | Giây | drain |
|---|---|---|---|---|---|---|---|---|
| 19 | Luna (kitten) | khám: red_eye 2 | spa: bath, grime, tangle 2 | Mới: khám mắt trước rồi mới tắm, sơn khô phải chà | - | - | 74 | 0.0037 |
| 20 | Juniper (fox) | khám: splinter 3, bump, cut | - | Mới: bốn loại vết phòng khám trong một lượt | cut | - | 54 | 0.0052 |
| 21 | Bobo (panda) | spa: bath, mud 2, leaf | khám: fracture, fever | Mới: gãy xương thấy từ đầu, sốt lộ ra sau X-quang | fever | - | 83 | 0.0035 |
| 22 | Bean (pug) | khám: tummy, fever, rash 3 | - | Mới: ngày ốm, ba loại vết trong người | rash | bandage | 42 | 0.0055 |
| 23 | Mochi (bunny) | spa: bath, mud, goo, tangle 2 | - | Mới: sô-cô-la (bùn) và caramel (kẹo nhầy) cùng lúc, lần đầu cần cả sáu món trong khay spa | - | - | 67 | 0.0045 |
| 24 | Sunny (puppy) | spa: bath, mud, grime | khám: bump, cut 2 | Mới: dầu mỡ khô và bùn cùng lúc, cục u và vết rách lộ dần khi tắm | bump, cut | - | 84 | 0.0037 |

### Chương 5: Snowy Hill

| # | Bé | Lượt 1 | Lượt 2 | Thêm so với level trước | Khúc ngoặt lộ ra | Món thừa | Giây | drain |
|---|---|---|---|---|---|---|---|---|
| 25 | Snowball (bunny) | khám: bump 2, thorn 2, splinter 2 | - | Mới: gỡ, soi và chườm trong một lượt, miếng thấm là món thừa | splinter | cotton | 40 | 0.0059 |
| 26 | Olive (kitten) | spa: bath, grime, tangle 2 | khám: red_eye 2, fever | Mới: bùn đóng băng, lông rối chờ tắm xong, rồi ba vết ở phòng khám | red_eye, fever | - | 87 | 0.0037 |
| 27 | Truffle (pug) | khám: fracture, cut 2, bump | - | Mới: sáu dụng cụ phòng khám cùng lúc | - | - | 50 | 0.0062 |
| 28 | Bamboo (panda) | spa: bath, grime, burr | khám: tummy, fever | Mới: sốt và đau bụng cùng cần siro | tummy, fever | - | 78 | 0.0044 |
| 29 | Frost (fox) | khám: bump 3, red_eye 2, fever | - | Mới: ba cục u, băng bột là món thừa | fever | wrap | 47 | 0.0065 |
| 30 | Lucky (puppy) | spa: bath, mud, grime, tangle, burr | khám: cut, scratch, fever | Kết: ca lớn nhất, đủ sáu món trong khay spa | cut, scratch, fever | - | 96 | 0.0037 |

### Màu theo lời kể

Lệch màu đo bằng ΔE (CIE76) với lông quanh chỗ đặt vết, trên model đang dùng. Script bắt từ 30 trở lên, cả với bọt xà phòng trắng ở lượt có tắm.

| Level | Vết | Chất | `tint` |
|---|---|---|---|
| 6 Maple | `leaf` id 4, 5, 6, 7, 8 | lá vàng mùa thu | `#F2C12E` |
| 12 Rusty | `goo` id 3 | mứt dâu rừng | `#8C1CA9` |
| 14 Smokey | `grime` id 1, 2 | cát ướt đã khô cứng | `#B07A34` |
| 16 Noodle | `grime` id 1 | cát ướt đã khô cứng | `#B07A34` |
| 16 Noodle | `leaf` id 2, 3 | lá cây già ngả vàng | `#8FB52C` |
| 19 Luna | `grime` id 3 | sơn xanh | `#2F7BD9` |
| 21 Bobo | `leaf` id 3 | lá ao | `#3F9A4A` |
| 23 Mochi | `mud` id 1 | sô-cô-la | `#4B2417` |
| 23 Mochi | `goo` id 2 | caramel | `#D98A2B` |
| 24 Sunny | `grime` id 2 | dầu mỡ | `#2A2B33` |
| 26 Olive | `grime` id 1 | bùn đóng băng | `#4A6282` |
| 28 Bamboo | `grime` id 1 | bụi than | `#232227` |

Bỏ trống có chủ ý: bùn ở level 1, 4, 7, 12, 21, 24, 30 đúng là bùn; lá ở level 4, 8, 9, 14 đúng là lá xanh; kẹo ở level 11 đúng là kẹo hồng. Các chỗ đổi lời kể vì màu không cứu được hình: level 6 (cỏ khô thành lá vàng), level 14 và 16 (rong biển thành lá bụi cây và lá cây: đã xem trong game, đổi màu vẫn ra chiếc lá có gân), level 21 (bèo thành lá ao), level 23 (marshmallow thành caramel).
Marshmallow trắng không dùng được: đỉnh đầu Mochi trắng sẵn (ΔE 2) và bọt xà phòng cũng trắng (ΔE 8), nên kẹo sẽ biến mất đúng lúc người chơi cần thấy.

### Vị trí vết: chờ model bộ 2

`dir` được viết theo giải phẫu ở TECH_DESIGN mục 12. Script đã chạy với bộ 1 để chắc rằng nó đúng; **mọi level đều phải chạy lại khi có GLB bộ 2**, vì chưa vị trí nào được chỉnh theo model mới.

| Thú | Level | Trên model bộ 1 |
|---|---|---|
| `puppy` | 1, 7, 15, 24, 30 | đạt, chờ kiểm lại |
| `kitten` | 2, 9, 14, 19, 26 | đạt, chờ kiểm lại |
| `bunny` | 3, 10, 13, 23, 25 | đạt, chờ kiểm lại |
| `panda` | 4, 8, 18, 21, 28 | đạt, chờ kiểm lại |
| `pug` | 5, 11, 16, 22, 27 | **chưa có model** |
| `fox` | 6, 12, 17, 20, 29 | **chưa có model** |

```
node tests/check_levels.mjs --pets art/pets_v2/glb             kiểm tra
node tests/check_levels.mjs --pets art/pets_v2/glb --suggest   in dir thay thế cho vết hỏng
node tests/check_levels.mjs --pets art/pets_v2/glb --write     ghi luôn dir thay thế vào file này
```

## 1. Kiểu dữ liệu (`src/data/levels.ts`)

```ts
export type PetId = 'puppy' | 'pug' | 'kitten' | 'bunny' | 'panda' | 'fox';
export type PartId = 'head' | 'body' | 'arm_L' | 'arm_R' | 'leg_L' | 'leg_R' | 'ear_L' | 'ear_R' | 'eye_L' | 'eye_R';
/** Tên icon trong src/assets/icons; node 3D là 'tool_' + id. */
export type ToolId =
  | 'tweezers' | 'sponge' | 'scrubber' | 'shower' | 'dryer' | 'bandage' | 'brush' | 'treat'
  | 'cotton' | 'ointment' | 'icepack' | 'xray' | 'wrap' | 'thermometer' | 'syrup' | 'stethoscope' | 'eyedrops' | 'magnifier';
export type AilmentType =
  | 'bath' | 'mud' | 'grime' | 'goo' | 'leaf' | 'thorn' | 'burr' | 'scratch' | 'tangle' | 'flea'
  | 'cut' | 'sting' | 'bump' | 'rash' | 'fracture' | 'fever' | 'tummy' | 'red_eye' | 'splinter';
export type StationId = 'spa' | 'clinic';
/** Tên node trong props.glb. acc_collar gắn vào a_collar, còn lại gắn vào a_hat. */
export type AccessoryId = 'acc_bow' | 'acc_flower' | 'acc_crown' | 'acc_partyhat' | 'acc_leafhat' | 'acc_collar';
export type Dir = readonly [x: number, y: number, z: number];

/** `bath` là vết đầu tiên của lượt, phủ cả người: `part` là 'body', `dir` không dùng tới. */
export interface AilmentDef {
  type: AilmentType;
  part: PartId;
  dir: Dir;
  /** Id vết phải xong trước. Tới lúc đó vết này không tồn tại với người chơi: không vẽ, không có trong state(). */
  appears?: number;
  /** Màu chính của leaf, mud, grime, goo khi chuyện nói tới một chất cụ thể (cát, sơn, caramel), dạng '#rrggbb'. Bỏ trống là màu gốc. */
  tint?: string;
}

export interface VisitDef {
  station: StationId;
  tray: readonly ToolId[];
  ailments: readonly AilmentDef[];
}

/** Một dòng nhiệm vụ trên HUD. `icon` là loại vết, không phải dụng cụ. Xong khi mọi vết trong `ids` done. */
export interface QuestDef {
  text: string;
  icon: AilmentType;
  ids: readonly number[];
}

export interface StoryDef {
  chapter: 0 | 1 | 2 | 3 | 4;
  call: string;
  hello: string;
  twist?: { at: number; say: string };
  ending: string;
}

export interface LevelDef {
  pet: PetId;
  name: string;
  /** Khoá trong COATS[pet]. */
  coat: string;
  accessory: AccessoryId;
  /** Comfort mất mỗi giây trong phase 'care'. */
  drain: number;
  story: StoryDef;
  quests: readonly QuestDef[];
  /** Id của vết chạy liên tục qua các lượt: lượt 2 nối tiếp số của lượt 1. */
  visits: readonly VisitDef[];
}

export interface ChapterDef {
  title: string;
  /** Câu trên trang đoàn tụ sau level cuối chương. */
  reunion: string;
  /** Lá thư Quack đọc ngay sau trang đoàn tụ. Chương cuối không có thư. */
  letter?: string;
}

export const CHAPTERS: readonly ChapterDef[] = [
  { title: 'Sunny Farm', reunion: 'All six friends are home for breakfast!', letter: 'Dear Quack, I am on my way! Love, L.' },
  { title: 'Bramble Wood', reunion: 'Best game of hide and seek ever!', letter: 'Dear Quack, I love your woods! Love, L.' },
  { title: 'Pebble Beach', reunion: 'Six pieces, one map, a box of party hats!', letter: 'Dear Quack, save me a hat! Love, L.' },
  { title: 'Lantern Fair', reunion: 'The show was the best one yet!', letter: 'Dear Quack, look for my light! Love, L.' },
  { title: 'Snowy Hill', reunion: 'Lucky is here! Now everyone is home.' },
];

/** Bọ nhảy lần lượt qua các điểm này, luật ở GDD mục 5. Dùng chung cho mọi thú. */
export const FLEA_HOPS: readonly { part: PartId; dir: Dir }[] = [
  { part: 'head', dir: [0, 0.8, 0.6] },
  { part: 'arm_L', dir: [0, 0.1, 1] },
  { part: 'leg_R', dir: [-0.35, 0.4, 0.85] },
  { part: 'head', dir: [0.5, 0.72, 0.48] },
  { part: 'body', dir: [0, 0.35, 0.93] },
  { part: 'arm_R', dir: [0, 0.1, 1] },
  { part: 'leg_L', dir: [0.35, 0.4, 0.85] },
  { part: 'head', dir: [-0.5, 0.72, 0.48] },
];
```

## 2. 30 level (`src/data/levels.ts`)

```ts
export const LEVELS: readonly LevelDef[] = [
  // 1. Dạy: chải đốm bùn đặc trước, rồi tắm cả người (xà phòng, xả, sấy)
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
  // 2. Dạy: phòng khám, vết rách: thấm sạch -> bôi kem -> dán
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
  // 3. Dạy: ong đốt: nhổ ngòi -> giữ yên túi đá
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
  // 4. Mới: Comfort bắt đầu tụt theo thời gian, lá và gai, khúc ngoặt đầu tiên
  {
    pet: 'panda', name: 'Bao', coat: 'classic', accessory: 'acc_collar', drain: 0.0028,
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
  // 5. Dạy: sốt: đo nhiệt độ -> siro
  {
    pet: 'pug', name: 'Dumpling', coat: 'fawn', accessory: 'acc_bow', drain: 0.0031,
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
  // 6. Dạy: lược chải lông rối. Spa không tắm
  {
    pet: 'fox', name: 'Maple', coat: 'red', accessory: 'acc_flower', drain: 0.0033,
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
          { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 0
          { type: 'tangle', part: 'head', dir: [-0.45, 0.76, 0.48] }, // 1
          { type: 'tangle', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
          { type: 'tangle', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 3
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98], tint: '#F2C12E' }, // 4
          { type: 'leaf', part: 'ear_R', dir: [0, 0.2, 0.98], tint: '#F2C12E' }, // 5
          { type: 'leaf', part: 'head', dir: [0.45, 0.76, 0.48], tint: '#F2C12E' }, // 6
          { type: 'leaf', part: 'arm_L', dir: [0, 0.1, 1], tint: '#F2C12E' }, // 7
          { type: 'leaf', part: 'arm_R', dir: [0, 0.1, 1], tint: '#F2C12E' }, // 8
        ],
      },
    ],
  },
  // 7. Mới: hai lượt, tắm xong chuyển sang phòng khám
  {
    pet: 'puppy', name: 'Peanut', coat: 'honey', accessory: 'acc_leafhat', drain: 0.0026,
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
          { type: 'mud', part: 'body', dir: [0, 0.15, 1] }, // 1
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['cotton', 'ointment', 'bandage'],
        ailments: [
          { type: 'cut', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 3
          { type: 'scratch', part: 'arm_L', dir: [0, 0.1, 1], appears: 0 }, // 4
          { type: 'scratch', part: 'ear_R', dir: [0, -0.2, 0.98], appears: 0 }, // 5
        ],
      },
    ],
  },
  // 8. Dạy: gãy xương: soi X-quang -> quấn bột
  {
    pet: 'panda', name: 'Pepper', coat: 'snow', accessory: 'acc_partyhat', drain: 0.0036,
    story: {
      chapter: 1,
      call: 'Pepper hid at the top of a tall tree. Then the branch went CRACK!',
      hello: 'Easy now. Leaves first, then that arm!',
      ending: 'A heart sticker for a brave bear! Who is in the log?',
    },
    quests: [
      { text: 'Clear leaves and thorns', icon: 'leaf', ids: [1, 2, 3] },
      { text: 'Help his hurt arm', icon: 'fracture', ids: [0] },
      { text: 'Cover the scratches', icon: 'scratch', ids: [4, 5] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['tweezers', 'xray', 'wrap', 'bandage'],
        ailments: [
          { type: 'fracture', part: 'arm_R', dir: [0, 0.1, 1] }, // 0
          { type: 'thorn', part: 'head', dir: [0.88, -0.1, 0.45] }, // 1
          { type: 'leaf', part: 'head', dir: [0, 0.8, 0.6] }, // 2
          { type: 'leaf', part: 'leg_L', dir: [0, 0, 1] }, // 3
          { type: 'scratch', part: 'body', dir: [0, 0.15, 1] }, // 4
          { type: 'scratch', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 5
        ],
      },
    ],
  },
  // 9. Dạy: bọ nhảy. Spa không tắm
  {
    pet: 'kitten', name: 'Domino', coat: 'tuxedo', accessory: 'acc_collar', drain: 0.0037,
    story: {
      chapter: 1,
      call: 'Domino hid in a hollow log. The log was already full of fleas!',
      hello: 'Scratch, scratch! He has a visitor.',
      twist: { at: 6, say: 'Hop! Another flea was in there!' },
      ending: 'The fleas waved bye-bye. Now, who is under the fence?',
    },
    quests: [
      { text: 'Pick out the leaves', icon: 'leaf', ids: [3, 4] },
      { text: 'Help the flea go home', icon: 'flea', ids: [5] },
      { text: 'Smooth his messy fur', icon: 'tangle', ids: [0, 1, 2] },
      { text: 'One more flea!', icon: 'flea', ids: [6] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'brush'],
        ailments: [
          { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 0
          { type: 'tangle', part: 'head', dir: [0.05, 0.82, 0.56] }, // 1
          { type: 'tangle', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 2
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 3
          { type: 'leaf', part: 'arm_L', dir: [0, 0.1, 1] }, // 4
          { type: 'flea', part: 'head', dir: [-0.45, 0.76, 0.48] }, // 5
          { type: 'flea', part: 'arm_R', dir: [0, 0.1, 1], appears: 0 }, // 6
        ],
      },
    ],
  },
  // 10. Dạy: dằm: soi kính lúp -> nhổ
  {
    pet: 'bunny', name: 'Daisy', coat: 'sand', accessory: 'acc_bow', drain: 0.0038,
    story: {
      chapter: 1,
      call: 'Daisy squeezed under an old wooden fence. It was a very tight fit.',
      hello: 'Something tiny is poking Daisy.',
      ending: 'No more pokes! Look, the picnic basket is giggling.',
    },
    quests: [
      { text: 'Find what is poking her', icon: 'splinter', ids: [0, 1, 2] },
      { text: 'Cover the scratches', icon: 'scratch', ids: [3, 4] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['magnifier', 'tweezers', 'bandage'],
        ailments: [
          { type: 'splinter', part: 'body', dir: [0, 0.15, 1] }, // 0
          { type: 'splinter', part: 'arm_L', dir: [0, 0.1, 1] }, // 1
          { type: 'splinter', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 2
          { type: 'scratch', part: 'head', dir: [0, 0.8, 0.6] }, // 3
          { type: 'scratch', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 4
        ],
      },
    ],
  },
  // 11. Dạy: kẹo nhầy: xối mềm -> kéo dãn
  {
    pet: 'pug', name: 'Pudding', coat: 'apricot', accessory: 'acc_leafhat', drain: 0.0028,
    story: {
      chapter: 1,
      call: 'Pudding hid in the picnic basket. The pink candy had melted. Oops!',
      hello: 'Stuck like candy! Poor Pudding.',
      twist: { at: 3, say: 'See those stings? Bees love candy too!' },
      ending: 'All smooth again! Only Rusty is still hiding.',
    },
    quests: [
      { text: 'Wash Pudding all over', icon: 'bath', ids: [0] },
      { text: 'Get the sticky candy off', icon: 'goo', ids: [1, 2] },
      { text: 'Soothe his bee stings', icon: 'sting', ids: [3, 4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['sponge', 'shower', 'dryer', 'tweezers'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'goo', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'goo', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['tweezers', 'icepack'],
        ailments: [
          { type: 'sting', part: 'ear_R', dir: [0, 0.2, 0.98], appears: 0 }, // 3
          { type: 'sting', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 4
        ],
      },
    ],
  },
  // 12. Dạy: đau bụng: nghe bụng -> siro. Khám trước, tắm sau
  {
    pet: 'fox', name: 'Rusty', coat: 'amber', accessory: 'acc_crown', drain: 0.0031,
    story: {
      chapter: 1,
      call: 'Rusty hid in the berry patch. Then he ate the berry patch.',
      hello: 'His tummy makes funny sounds!',
      ending: 'Rusty wins hide and seek! And Quack gets a new letter.',
    },
    quests: [
      { text: 'Help his sore tummy', icon: 'tummy', ids: [0] },
      { text: 'Wash Rusty all over', icon: 'bath', ids: [1, 2] },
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
        station: 'spa', tray: ['scrubber', 'sponge', 'shower', 'dryer', 'tweezers'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 1
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 2
          { type: 'goo', part: 'arm_L', dir: [0, 0.1, 1], tint: '#8C1CA9' }, // 3
        ],
      },
    ],
  },
  // 13. Dạy: mắt đỏ: nhỏ thuốc lúc bé mở mắt
  {
    pet: 'bunny', name: 'Cocoa', coat: 'agouti', accessory: 'acc_flower', drain: 0.0042,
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
          { type: 'scratch', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 2
          { type: 'scratch', part: 'arm_R', dir: [0, 0.1, 1] }, // 3
          { type: 'cut', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 4
        ],
      },
    ],
  },
  // 14. Dạy: bẩn khô cứng, khác bùn: xà phòng trước rồi chải thật nhanh mới bong. Vết xước chờ tắm xong
  {
    pet: 'kitten', name: 'Smokey', coat: 'gray_tabby', accessory: 'acc_leafhat', drain: 0.0037,
    story: {
      chapter: 2,
      call: 'Smokey dug under every beach bush for map piece two. Dig, dig, dig!',
      hello: 'There is a cat under all that sand!',
      ending: 'He got piece two! But a crab ran off with piece three.',
    },
    quests: [
      { text: 'Pick off the bush leaves', icon: 'leaf', ids: [3, 4] },
      { text: 'Wash Smokey all over', icon: 'bath', ids: [0] },
      { text: 'Get the hard sand off', icon: 'grime', ids: [1, 2] },
      { text: 'Cover the scratch', icon: 'scratch', ids: [5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'sponge', 'scrubber', 'shower', 'dryer', 'bandage'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'grime', part: 'body', dir: [0, 0.15, 1], tint: '#B07A34' }, // 1
          { type: 'grime', part: 'leg_R', dir: [-0.35, 0.4, 0.85], tint: '#B07A34' }, // 2
          { type: 'leaf', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 3
          { type: 'leaf', part: 'arm_L', dir: [0, 0.1, 1] }, // 4
          { type: 'scratch', part: 'head', dir: [0, 0.8, 0.6] }, // 5
        ],
      },
    ],
  },
  // 15. Mới: khay có một món thừa. Cục u: giữ yên túi đá
  {
    pet: 'puppy', name: 'Brownie', coat: 'chocolate', accessory: 'acc_collar', drain: 0.0045,
    story: {
      chapter: 2,
      call: 'Brownie chased the crab over the rocks. The rocks were very slippery!',
      hello: 'Bonk! Those are two big bumps.',
      ending: 'The crab is a friend now. It gave back piece three!',
    },
    quests: [
      { text: 'Cool the sore bumps', icon: 'bump', ids: [0, 1] },
      { text: 'Care for the scrapes', icon: 'cut', ids: [2, 3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['icepack', 'cotton', 'ointment', 'wrap', 'bandage'],
        ailments: [
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 0
          { type: 'bump', part: 'arm_L', dir: [0, 0.1, 1] }, // 1
          { type: 'cut', part: 'body', dir: [0, 0.15, 1] }, // 2
          { type: 'cut', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 3
        ],
      },
    ],
  },
  // 16. Dạy: cháy nắng, phát ban: xoa kem phủ kín. Vết cháy nắng lộ dần khi tắm, sốt hiện ra lúc tắm xong
  {
    pet: 'pug', name: 'Noodle', coat: 'cream', accessory: 'acc_partyhat', drain: 0.0032,
    story: {
      chapter: 2,
      call: 'Noodle napped under a shady tree. The shade moved. Noodle did not.',
      hello: 'Is that a pug or a sand castle?',
      twist: { at: 4, say: 'He is all pink! Too much sun today.' },
      ending: 'Noodle was sleeping on piece four the whole time!',
    },
    quests: [
      { text: 'Pick off the tree leaves', icon: 'leaf', ids: [2, 3] },
      { text: 'Wash off the sand', icon: 'bath', ids: [0, 1] },
      { text: 'Calm his sunburn', icon: 'rash', ids: [4, 5] },
      { text: 'Bring down his fever', icon: 'fever', ids: [6] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'sponge', 'scrubber', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'grime', part: 'body', dir: [0, 0.15, 1], tint: '#B07A34' }, // 1
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98], tint: '#8FB52C' }, // 2
          { type: 'leaf', part: 'arm_R', dir: [0, 0.1, 1], tint: '#8FB52C' }, // 3
        ],
      },
      {
        station: 'clinic', tray: ['ointment', 'thermometer', 'syrup'],
        ailments: [
          { type: 'rash', part: 'leg_R', dir: [-0.35, 0.4, 0.85], appears: 0 }, // 4
          { type: 'rash', part: 'leg_L', dir: [0.35, 0.4, 0.85], appears: 0 }, // 5
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 6
        ],
      },
    ],
  },
  // 17. Mới: gãy xương lộ thêm dằm
  {
    pet: 'fox', name: 'Scout', coat: 'cross', accessory: 'acc_bow', drain: 0.0048,
    story: {
      chapter: 2,
      call: 'Scout saw piece five under the pier. He jumped. It was a long way down!',
      hello: 'Careful! He landed on his paw.',
      twist: { at: 3, say: 'Hm? The old wood left a splinter too!' },
      ending: 'Sticker on, tail up! Only one more piece to go.',
    },
    quests: [
      { text: 'Help his hurt paw', icon: 'fracture', ids: [0] },
      { text: 'Cool the sore bumps', icon: 'bump', ids: [1, 2] },
      { text: 'Find the tiny splinter', icon: 'splinter', ids: [3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['xray', 'wrap', 'icepack', 'magnifier', 'tweezers'],
        ailments: [
          { type: 'fracture', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'bump', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 2
          { type: 'splinter', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 3
        ],
      },
    ],
  },
  // 18. Mới: quả ké phải kéo xa hơn. Spa không tắm, vòi sen là món thừa
  {
    pet: 'panda', name: 'Momo', coat: 'cream', accessory: 'acc_flower', drain: 0.0049,
    story: {
      chapter: 2,
      call: 'Momo has the last map piece! She rolled in the beach grass with it.',
      hello: 'Sticky burrs and hopping fleas!',
      ending: 'The treasure is a box of party hats! What are they for?',
    },
    quests: [
      { text: 'Pull off the burrs', icon: 'burr', ids: [3, 4, 5] },
      { text: 'Help the fleas go home', icon: 'flea', ids: [6, 7] },
      { text: 'Smooth her messy fur', icon: 'tangle', ids: [0, 1, 2] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'shower', 'brush'],
        ailments: [
          { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 0
          { type: 'tangle', part: 'head', dir: [0.45, 0.76, 0.48] }, // 1
          { type: 'tangle', part: 'head', dir: [-0.88, -0.1, 0.45] }, // 2
          { type: 'burr', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 3
          { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] }, // 4
          { type: 'burr', part: 'leg_R', dir: [0, 0, 1] }, // 5
          { type: 'flea', part: 'arm_R', dir: [0, 0.1, 1] }, // 6
          { type: 'flea', part: 'leg_L', dir: [0, 0, 1] }, // 7
        ],
      },
    ],
  },
  // 19. Mới: khám mắt trước rồi mới tắm, sơn khô phải chà
  {
    pet: 'kitten', name: 'Luna', coat: 'calico', accessory: 'acc_partyhat', drain: 0.0037,
    story: {
      chapter: 3,
      call: 'Hats and painted faces for the fair! Luna painted hers. And her eyes.',
      hello: 'Oh, Luna! Paint makes eyes cry.',
      ending: 'Luna looks lovely. Now the stage needs some help!',
    },
    quests: [
      { text: 'Soothe her teary eyes', icon: 'red_eye', ids: [0, 1] },
      { text: 'Wash Luna all over', icon: 'bath', ids: [2] },
      { text: 'Get the dry paint off', icon: 'grime', ids: [3] },
      { text: 'Smooth her messy fur', icon: 'tangle', ids: [4, 5] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['eyedrops'],
        ailments: [
          { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 0
          { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 1
        ],
      },
      {
        station: 'spa', tray: ['sponge', 'scrubber', 'shower', 'dryer', 'brush'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 2
          { type: 'grime', part: 'head', dir: [0, 0.8, 0.6], tint: '#2F7BD9' }, // 3
          { type: 'tangle', part: 'body', dir: [0, 0.15, 1] }, // 4
          { type: 'tangle', part: 'arm_L', dir: [0, 0.1, 1] }, // 5
        ],
      },
    ],
  },
  // 20. Mới: bốn loại vết phòng khám trong một lượt
  {
    pet: 'fox', name: 'Juniper', coat: 'silver', accessory: 'acc_collar', drain: 0.0052,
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
          { type: 'splinter', part: 'body', dir: [0, 0.15, 1] }, // 2
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 3
          { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85], appears: 3 }, // 4
        ],
      },
    ],
  },
  // 21. Mới: gãy xương thấy từ đầu, sốt lộ ra sau X-quang
  {
    pet: 'panda', name: 'Bobo', coat: 'qinling', accessory: 'acc_crown', drain: 0.0035,
    story: {
      chapter: 3,
      call: 'Bobo drummed on the merry-go-round. Round, round, round, SPLASH!',
      hello: 'That duck pond was muddy!',
      twist: { at: 5, say: 'Hm... Bobo feels very warm too!' },
      ending: 'One arm can still go boom, boom, boom!',
    },
    quests: [
      { text: 'Pick off the pond leaf', icon: 'leaf', ids: [3] },
      { text: 'Wash Bobo all over', icon: 'bath', ids: [0, 1, 2] },
      { text: 'Help his hurt arm', icon: 'fracture', ids: [4] },
      { text: 'Bring down his fever', icon: 'fever', ids: [5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'scrubber', 'sponge', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'body', dir: [0.05, -0.1, 1] }, // 1
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 2
          { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98], tint: '#3F9A4A' }, // 3
        ],
      },
      {
        station: 'clinic', tray: ['xray', 'wrap', 'thermometer', 'syrup'],
        ailments: [
          { type: 'fracture', part: 'arm_L', dir: [0, 0.1, 1] }, // 4
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 4 }, // 5
        ],
      },
    ],
  },
  // 22. Mới: ngày ốm, ba loại vết trong người
  {
    pet: 'pug', name: 'Bean', coat: 'silver', accessory: 'acc_flower', drain: 0.0055,
    story: {
      chapter: 3,
      call: 'Bean guarded the cupcake table. Now there are no cupcakes.',
      hello: 'His tummy says: too many!',
      twist: { at: 2, say: 'Itchy spots! It was the berry cupcake.' },
      ending: 'Bean will sing tonight. Sing, not snack!',
    },
    quests: [
      { text: 'Help his sore tummy', icon: 'tummy', ids: [0] },
      { text: 'Bring down his fever', icon: 'fever', ids: [1] },
      { text: 'Calm the itchy spots', icon: 'rash', ids: [2, 3, 4] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['stethoscope', 'thermometer', 'syrup', 'bandage', 'ointment'],
        ailments: [
          { type: 'tummy', part: 'body', dir: [-0.15, -0.1, 1] }, // 0
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'rash', part: 'body', dir: [0.1, 0.6, 0.78], appears: 0 }, // 2
          { type: 'rash', part: 'leg_L', dir: [0.35, 0.4, 0.85], appears: 0 }, // 3
          { type: 'rash', part: 'ear_R', dir: [0, 0.2, 0.98], appears: 0 }, // 4
        ],
      },
    ],
  },
  // 23. Mới: sô-cô-la (bùn) và caramel (kẹo nhầy) cùng lúc, lần đầu cần cả sáu món trong khay spa
  {
    pet: 'bunny', name: 'Mochi', coat: 'dutch', accessory: 'acc_bow', drain: 0.0045,
    story: {
      chapter: 3,
      call: 'Mochi took one tiny sip from the chocolate fountain. Plop!',
      hello: 'That is one chocolate bunny!',
      ending: 'Mochi still smells yummy. The parade starts soon!',
    },
    quests: [
      { text: 'Get the chocolate off', icon: 'mud', ids: [1] },
      { text: 'Wash Mochi all over', icon: 'bath', ids: [0] },
      { text: 'Get the caramel off', icon: 'goo', ids: [2] },
      { text: 'Smooth her sticky fur', icon: 'tangle', ids: [3, 4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['scrubber', 'sponge', 'shower', 'dryer', 'tweezers', 'brush'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'body', dir: [0, 0.15, 1], tint: '#4B2417' }, // 1
          { type: 'goo', part: 'head', dir: [0, 0.8, 0.6], tint: '#D98A2B' }, // 2
          { type: 'tangle', part: 'arm_L', dir: [0, 0.1, 1] }, // 3
          { type: 'tangle', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, // 4
        ],
      },
    ],
  },
  // 24. Mới: dầu mỡ khô và bùn cùng lúc, cục u và vết rách lộ dần khi tắm
  {
    pet: 'puppy', name: 'Sunny', coat: 'cream', accessory: 'acc_crown', drain: 0.0037,
    story: {
      chapter: 3,
      call: 'Sunny pulled the parade cart. Downhill. Very, very fast!',
      hello: 'The cart is fine. Sunny is muddy.',
      twist: { at: 3, say: 'Fluffy again! Now for that big bump.' },
      ending: 'The parade glows! And L. writes: "Look for my light!"',
    },
    quests: [
      { text: 'Wash Sunny all over', icon: 'bath', ids: [0, 1] },
      { text: 'Get the wheel grease off', icon: 'grime', ids: [2] },
      { text: 'Cool the sore bump', icon: 'bump', ids: [3] },
      { text: 'Care for the scrapes', icon: 'cut', ids: [4, 5] },
    ],
    visits: [
      {
        station: 'spa', tray: ['scrubber', 'sponge', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'grime', part: 'body', dir: [0, 0.15, 1], tint: '#2A2B33' }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['icepack', 'cotton', 'ointment', 'bandage'],
        ailments: [
          { type: 'bump', part: 'head', dir: [0.1, 0.82, 0.56], appears: 0 }, // 3
          { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85], appears: 0 }, // 4
          { type: 'cut', part: 'arm_R', dir: [0, 0.1, 1], appears: 0 }, // 5
        ],
      },
    ],
  },
  // 25. Mới: gỡ, soi và chườm trong một lượt, miếng thấm là món thừa
  {
    pet: 'bunny', name: 'Snowball', coat: 'white', accessory: 'acc_partyhat', drain: 0.0059,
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
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 0
          { type: 'bump', part: 'arm_L', dir: [0, 0.1, 1] }, // 1
          { type: 'thorn', part: 'ear_R', dir: [0, 0.2, 0.98] }, // 2
          { type: 'thorn', part: 'arm_R', dir: [0, 0.1, 1] }, // 3
          { type: 'splinter', part: 'body', dir: [0, 0.15, 1], appears: 0 }, // 4
          { type: 'splinter', part: 'leg_L', dir: [0.35, 0.4, 0.85], appears: 0 }, // 5
        ],
      },
    ],
  },
  // 26. Mới: bùn đóng băng, lông rối chờ tắm xong, rồi ba vết ở phòng khám
  {
    pet: 'kitten', name: 'Olive', coat: 'brown_tabby', accessory: 'acc_leafhat', drain: 0.0037,
    story: {
      chapter: 4,
      call: 'Olive ran after the light. Crunch, crunch, crunch, SPLASH! Icy mud!',
      hello: 'Brrr! A warm bath will help.',
      twist: { at: 4, say: 'Achoo! The cold wind hurt her eyes.' },
      ending: 'Olive says the light went over the ice.',
    },
    quests: [
      { text: 'Wash off the icy mud', icon: 'bath', ids: [0, 1] },
      { text: 'Smooth her messy fur', icon: 'tangle', ids: [2, 3] },
      { text: 'Soothe her sore eyes', icon: 'red_eye', ids: [4, 5] },
      { text: 'Bring down her fever', icon: 'fever', ids: [6] },
    ],
    visits: [
      {
        station: 'spa', tray: ['sponge', 'scrubber', 'shower', 'dryer', 'brush'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'grime', part: 'body', dir: [0, 0.15, 1], tint: '#4A6282' }, // 1
          { type: 'tangle', part: 'head', dir: [0, 0.8, 0.6] }, // 2
          { type: 'tangle', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 3
        ],
      },
      {
        station: 'clinic', tray: ['eyedrops', 'thermometer', 'syrup'],
        ailments: [
          { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1], appears: 0 }, // 4
          { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1], appears: 0 }, // 5
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 6
        ],
      },
    ],
  },
  // 27. Mới: sáu dụng cụ phòng khám cùng lúc
  {
    pet: 'pug', name: 'Truffle', coat: 'black', accessory: 'acc_collar', drain: 0.0062,
    story: {
      chapter: 4,
      call: 'Truffle took a short cut over the ice. Truffle has no ice skates.',
      hello: 'Slip, slide, thump! Poor Truffle.',
      ending: 'He saw a tiny lantern! It went past the snowman.',
    },
    quests: [
      { text: 'Help his hurt paw', icon: 'fracture', ids: [0] },
      { text: 'Care for the scrapes', icon: 'cut', ids: [1, 2] },
      { text: 'Cool the sore bump', icon: 'bump', ids: [3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['xray', 'wrap', 'cotton', 'ointment', 'bandage', 'icepack'],
        ailments: [
          { type: 'fracture', part: 'arm_R', dir: [0, 0.1, 1] }, // 0
          { type: 'cut', part: 'body', dir: [0, 0.15, 1] }, // 1
          { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 3
        ],
      },
    ],
  },
  // 28. Mới: sốt và đau bụng cùng cần siro
  {
    pet: 'panda', name: 'Bamboo', coat: 'cocoa', accessory: 'acc_partyhat', drain: 0.0044,
    story: {
      chapter: 4,
      call: 'Where did the snowman go? Bamboo ate it. Coal and all.',
      hello: 'So much coal dust! And a prickly burr!',
      twist: { at: 3, say: 'Listen! Her tummy is full of snow!' },
      ending: 'No more snowmen for Bamboo! Who holds that light?',
    },
    quests: [
      { text: 'Pull off the burr', icon: 'burr', ids: [2] },
      { text: 'Wash off the coal dust', icon: 'bath', ids: [0, 1] },
      { text: 'Help her sore tummy', icon: 'tummy', ids: [3] },
      { text: 'Bring down her fever', icon: 'fever', ids: [4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'sponge', 'scrubber', 'shower', 'dryer'],
        ailments: [
          { type: 'bath', part: 'body', dir: [0, 0, 1] }, // 0
          { type: 'grime', part: 'head', dir: [0, 0.8, 0.6], tint: '#232227' }, // 1
          { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['stethoscope', 'thermometer', 'syrup'],
        ailments: [
          { type: 'tummy', part: 'body', dir: [0.15, -0.1, 1], appears: 0 }, // 3
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 4
        ],
      },
    ],
  },
  // 29. Mới: ba cục u, băng bột là món thừa
  {
    pet: 'fox', name: 'Frost', coat: 'arctic', accessory: 'acc_flower', drain: 0.0065,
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
          { type: 'bump', part: 'body', dir: [0, 0.15, 1] }, // 0
          { type: 'bump', part: 'arm_R', dir: [0, 0.1, 1] }, // 1
          { type: 'bump', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
          { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 3
          { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 4
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 5
        ],
      },
    ],
  },
  // 30. Kết: ca lớn nhất, đủ sáu món trong khay spa
  {
    pet: 'puppy', name: 'Lucky', coat: 'red', accessory: 'acc_crown', drain: 0.0037,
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
];
```

## 3. Bộ lông (`src/data/coats.ts`)

Mã màu sRGB, theo màu lông có thật. `base` là nền, `second` theo mặt nạ R, `accent` theo mặt nạ G, `iris` là mống mắt. Mỗi bộ lông dùng cho đúng một bé. Khi có model bộ 2, artist và dev xem lại `second` và `accent` vì vùng mặt nạ của từng loài có thể khác
mô tả ở đây.

```ts
import type { PetId } from './levels';

export interface Coat {
  base: string;
  second: string;
  accent: string;
  iris: string;
  /** Màu bụi khi bé bẩn, chỉ cho bộ lông mà bụi nâu thường bị chìm vào. */
  dust?: string;
}

export const COATS = {
  // Chó golden con: kem, mật, vàng, đỏ, và một bé nâu sô-cô-la. second = tai và lưng sẫm hơn, accent = ngực và mõm sáng.
  puppy: {
    cream:     { base: '#F2E4CC', second: '#DEC49C', accent: '#FBF4E8', iris: '#5B3A24' },
    honey:     { base: '#E9C996', second: '#CFA061', accent: '#F7E8CD', iris: '#6A4326' },
    gold:      { base: '#DDB072', second: '#BC8443', accent: '#F2DAB0', iris: '#5A3620' },
    red:       { base: '#C98A50', second: '#9C5C30', accent: '#E6BA8A', iris: '#4A2C1A', dust: '#A89B8B' },
    chocolate: { base: '#80563C', second: '#5C3A28', accent: '#A57A5A', iris: '#8A6A35' },
  },
  // Pug: vàng nâu nhiều tông, bạc, đen. second = mặt nạ và tai đen; accent = ngực sáng.
  pug: {
    fawn:      { base: '#E6C79A', second: '#3A2E2D', accent: '#FBEBD3', iris: '#3A2418' },
    apricot:   { base: '#DCA76C', second: '#3A2B27', accent: '#F3D6AE', iris: '#3A2418' },
    cream:     { base: '#EBDABF', second: '#43362F', accent: '#FBF3E6', iris: '#4A2E1C' },
    silver:    { base: '#CDC7BC', second: '#363130', accent: '#EFEBE4', iris: '#3F2A1C' },
    black:     { base: '#2F2B2D', second: '#1D1A1C', accent: '#4A4446', iris: '#4A2E1C' },
  },
  // Mèo mướp: second = ngực, mõm, tất sáng; accent = sọc sẫm.
  kitten: {
    orange:      { base: '#E8A35A', second: '#F8E8D0', accent: '#B8682A', iris: '#C98A2C' },
    tuxedo:      { base: '#2E2C31', second: '#F7F4EF', accent: '#1D1B20', iris: '#9DB53C' },
    gray_tabby:  { base: '#B3ADA3', second: '#E3DDD2', accent: '#55504A', iris: '#8FAF4A' },
    calico:      { base: '#F7F0E6', second: '#E0954A', accent: '#3A3330', iris: '#6FA046' },
    brown_tabby: { base: '#B4956C', second: '#E6D5B8', accent: '#4B3826', iris: '#7FA548' },
  },
  // Thỏ: second = bụng, viền mắt sáng (Hà Lan: mảng sẫm); accent = lòng tai.
  bunny: {
    gray:      { base: '#94949C', second: '#CDCDD2', accent: '#D9A9A6', iris: '#3F3A3C' },
    sand:      { base: '#D9BA90', second: '#F0E2CB', accent: '#EDBFAE', iris: '#5A3B26' },
    agouti:    { base: '#A58F74', second: '#DACDB8', accent: '#E3B4A6', iris: '#4A3222' },
    dutch:     { base: '#F7F3EC', second: '#4A4145', accent: '#E8B7AE', iris: '#4A3222' },
    white:     { base: '#F8F5F0', second: '#ECE5DC', accent: '#F2B9B4', iris: '#6E8FB5' },
  },
  // Gấu trúc thường (đen trắng, ba sắc trắng) và gấu trúc Tần Lĩnh (nâu, hai sắc). second = vùng sẫm.
  panda: {
    classic:   { base: '#F6F1E8', second: '#2A272C', accent: '#4A4248', iris: '#3F2A1E' },
    snow:      { base: '#FBF9F5', second: '#3B3A44', accent: '#5A5662', iris: '#3F2A1E' },
    cream:     { base: '#F3E8D2', second: '#3A3230', accent: '#5C4E48', iris: '#3B2417' },
    qinling:   { base: '#EDDFC8', second: '#7A5238', accent: '#5C3C28', iris: '#3B2417' },
    cocoa:     { base: '#F4E9D8', second: '#9A7350', accent: '#74543A', iris: '#4A2E1C' },
  },
  // Cáo đỏ (ba tông), cáo bạc, cáo tuyết. second = yếm, chót đuôi; accent = tất, viền tai.
  fox: {
    red:       { base: '#D8743A', second: '#FBF3E6', accent: '#2B2322', iris: '#C98E2E' },
    amber:     { base: '#E2954F', second: '#FBF3E4', accent: '#3A2A24', iris: '#C08A34' },
    cross:     { base: '#A8663E', second: '#E9D9C2', accent: '#2A2224', iris: '#B27E2E' },
    silver:    { base: '#5A5C63', second: '#C9CBD0', accent: '#1F1E22', iris: '#C79A3A' },
    arctic:    { base: '#F5F4F1', second: '#E4E8EE', accent: '#8C8F99', iris: '#6C8FB0' },
  },
} as const satisfies Record<PetId, Record<string, Coat>>;
```

## 4. Luật đặt vết (khi sửa hoặc thêm level)

Script kiểm tra hầu hết các luật này. Số đo tính ở tư thế buồn, đúng camera của game.

- `dir.z / |dir| > 0.2`, da quay về phía camera (tích vô hướng từ 0.25), không bộ phận nào che. Không đặt trên `tail`.
- Không đè lên mắt, mũi, miệng. `mud`, `grime`, `goo` cách thêm 16 px vì chúng to.
- Hai vết cùng lúc phải cách nhau từ 44 px ở màn dọc 360, từ 26·k px ở màn ngang. Vết ẩn được nằm đúng chỗ vết bẩn nặng cũ.
- Lượt có tắm: `bath` đứng đầu, thêm một hoặc hai vết trong `mud`, `grime`, `goo`, không vết nào trong số đó được `appears`. Lượt có `mud` hay `grime` thì khay phải có `scrubber`; lượt không tắm thì không có. Thứ dính trên người gỡ **trước** hết, rồi chải bùn, rồi mới tắm: nhiệm vụ và lời Quack không được nói ngược lại, và câu khúc ngoặt lộ ra sau khi tắm thì không nói "dưới lớp bùn".
- `leaf`, `mud`, `grime`, `goo` phải lệch màu với lông quanh điểm đó từ ΔE 30 trở lên, tính cả `tint`; lượt có tắm thì lệch cả với bọt trắng. Bé lông sẫm (Brownie, Domino, Truffle, Juniper) không có level tắm. Gấu trúc: vết bẩn ở đầu và bụng, không ở dải ngực sẫm.
- `tangle` không dùng cho pug: lông pug ngắn, không rối được.
- `fracture`: đặt trên `arm_*`. Phải thấy từ 65% chiều dài chi và ít nhất 50 px. `leg_*` chĩa về camera hoặc gập nên không thấy cả đoạn xương.
- Bụng chỉ thấy phần ngực giữa hai chân trước (trừ gấu trúc): mỗi lượt nhiều nhất hai vết trên `body`.
- Mỗi level thêm đúng một điều mới. Món thừa: từ level 15, nhiều nhất một món mỗi level, và là dụng cụ chữa (không phải dụng cụ khám, vì dụng cụ khám luôn vô hại).
- Chữ: `call` 90 ký tự, `hello` 45, `twist.say` 45, `ending` 70, dòng nhiệm vụ 24. Dòng nhiệm vụ nói vấn đề, không gọi tên dụng cụ; không trộn vết ẩn với vết thấy được trong một dòng.

## 5. Cách tính số giây và drain

```
giây chăm sóc = 1.25 * ( tổng(thời gian việc + 1.2 s mỗi bước) + 2.2 s * số dụng cụ cần của từng lượt ) + 3 s * số dụng cụ gặp lần đầu
tổng level    = giây chăm sóc + 4 s đút bánh + 2.2 s nếu có chuyển phòng
thời gian việc: bath 11.5 (4.4 + 3.5 + 3.6), mud 0.9, grime 1.6, goo 2.4, tangle 2.4, leaf 0.5, thorn 0.7, burr 1.0, flea 4.0, scratch 0.5, cut 3.0, sting 3.2, bump 2.6, rash 2.0,
                fracture 4.4, fever 3.4, tummy 3.7, red_eye 3.0, splinter 3.1
drain         = lượng Comfort muốn mất / max(50, giây chăm sóc)
```

`bath` 11.5 s là số **đã đo** ở QA lượt 3 (bản 07, level 1 màn dọc, 400 px/s, nhát ngang khắp người); màn ngang 10.9 s. Số cũ 19.3 s đo với bán kính và bộ điểm trước đó. Đừng nhầm với 19 s QA cần để thắng **cả** level 1.
**Cột Giây và drain ở Bảng tổng còn tính theo 19.3 s**, khớp với `levels.ts` và `tests/check_levels.mjs`. Tính lại thì 14 level có tắm ngắn đi khoảng 10 s và drain tăng 7-19%; phải đổi cả ba nơi cùng lúc. `mud` 0.9 s là 260 px chải ở tốc độ 300 px/s, khoảng 3 đến 4 nhát ngang qua đốm bùn.

Lượng muốn mất tăng đều từ 0.15 (level 4) lên 0.33 (level 30). Muốn cả game dễ hay khó hơn thì đổi `DRAIN_SCALE` trong `balance.ts`, không sửa từng level.

## 6. Ảnh bưu thiếp

Năm ảnh `src/assets/story/ch1.webp` đến `ch5.webp`, 640×480, mỗi ảnh tối đa 55 KB. Cảnh trống: **không có con thú nào, không có chữ, không có người**. Chừa một khoảng phẳng, sáng, ít chi tiết ở giữa dưới
(rộng khoảng 45%, cao khoảng 55% khung) vì game đặt ảnh chụp 3D của bé vào đó. Camera thấp ngang tầm mắt bé, cùng phong cách đồ chơi bo tròn và nắng mềm như phòng spa. Năm ảnh đặt cạnh nhau phải khác hẳn nhau về màu
và giờ trong ngày.

| File | Chương, nơi chốn | Giờ | Màu chủ đạo |
|---|---|---|---|
| `ch1.webp` | 1. Sunny Farm | sáng sớm sau mưa | vàng bơ `#FFD98A`, xanh cỏ `#9CCB6B`, đỏ chuồng trại `#D9634F` |
| `ch2.webp` | 2. Bramble Wood | giữa chiều, nắng lọt tán lá | xanh rêu `#5E8F56`, xanh lá non `#B7D77A`, nâu gỗ `#9A6B45` |
| `ch3.webp` | 3. Pebble Beach | giữa trưa, trời trong | xanh ngọc `#5CC7CF`, cát `#F6DFAE`, san hô `#FF9A7B` |
| `ch4.webp` | 4. Lantern Fair | chập tối | tím hoàng hôn `#6C5AA8`, vàng đèn lồng `#FFC35A`, hồng `#F58BB0` |
| `ch5.webp` | 5. Snowy Hill | rạng đông trên tuyết | xanh băng `#BFDDF2`, trắng tuyết, hồng rạng đông `#F9C2C8`, một đốm vàng ấm |

1. **Sunny Farm.** Cổng gỗ trắng của trang trại bật mở, lối đi đất còn mấy vũng nước mưa soi trời. Phía sau là chuồng trại đỏ có đống rơm vàng, bên trái là tường đá thấp phủ hoa, bên phải là ba tổ ong gỗ hình tháp tròn. Vật chính:
   **cánh cổng mở và vũng nước** ở tiền cảnh. Giữa dưới là lối đất phẳng.
2. **Bramble Wood.** Khoảng trống nhỏ trong rừng, thảm rêu mềm, tia nắng xiên qua tán lá. Bên trái là một khúc gỗ rỗng to, bên phải là hàng rào gỗ cũ xiêu và bụi mâm xôi trĩu quả, phía sau là cây cổ thụ có một cành gãy nghiêng xuống. Vật chính: **khúc gỗ
   rỗng**, chỗ trốn tìm lý tưởng. Cảnh vui và sáng, không âm u.
3. **Pebble Beach.** Bãi cát vàng có đá cuội tròn nhiều màu, biển ngọc lặng sóng. Bên trái là cầu tàu gỗ cũ, bên phải là đám cỏ biển và một cái hố mới đào có cái xẻng đồ chơi, vài mảnh rong và vỏ sò rải rác. Vật chính: **mảnh bản đồ kho báu rách**, cắm trên cát cạnh
   hố bằng một que kem, chỉ vẽ đường đứt nét và dấu X.
4. **Lantern Fair.** Hội chợ lúc chập tối: dây đèn lồng tròn vàng, hồng, trắng giăng ngang trời tím. Bên trái là vòng đu quay ngựa gỗ nhỏ, bên phải là quầy bánh cupcake mái sọc và đài phun sô-cô-la, phía sau là sân khấu gỗ mới dựng có rèm. Vật chính: **chùm đèn lồng**
   phát sáng ấm. Giữa dưới là nền đá phẳng loang ánh đèn.
5. **Snowy Hill.** Đồi tuyết tròn mịn như kem lúc rạng đông, vài cây thông phủ tuyết, hàng rào gỗ thấp, bên trái có người tuyết quàng khăn đỏ, bên phải có chiếc xe trượt gỗ. Một lối dấu chân nhỏ dẫn từ đỉnh đồi xuống tiền cảnh. Vật chính: **đốm sáng vàng của một chiếc đèn lồng nhỏ**
   trên đỉnh đồi, điểm ấm duy nhất trong khung lạnh. Ảnh này là bí ẩn của cả game nên đốm sáng phải thấy ngay cả khi ảnh thu nhỏ còn 320 px.
