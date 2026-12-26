# TECH DESIGN: Cozy Paws: Animal Spa

Hợp đồng chung giữa thiết kế, model và code. Ai cần đổi tên hay số ở đây thì báo producer, không tự đổi một phía.

## 1. Game trong một đoạn

Xe cứu hộ đưa tới một bé thú lấm lem, đau, buồn. Bé ngồi trong bồn spa giữa phòng, nhìn thẳng người chơi. Người chơi chọn
dụng cụ ở khay dưới, kéo trên người bé để gỡ gai, chà bùn, xả bọt, sấy khô, dán vết xước, chải lông, rồi cho bé ăn bánh.
Bé chuyển từ buồn sang vui, được đeo phụ kiện và dọn về **Khu vườn** cùng các bé đã cứu. Thanh **Comfort** (bé thấy dễ
chịu tới đâu) tụt dần theo thời gian và khi dùng sai dụng cụ; cạn thì bé cần nghỉ, chơi lại.

Nền: Three.js 0.188, TypeScript, Vite, một file HTML, chạy offline trong WebView. UI là DOM + CSS phủ trên canvas. Font Fredoka.
Chữ trong game: tiếng Anh, thật ít.

## 2. Hệ toạ độ và tỉ lệ

- Trong game (glTF): Y lên, thú nhìn về **+Z** (về phía camera). Trong Blender nghĩa là thú nhìn về **-Y**, Z lên.
- `_L` là bên trái **của con thú**: +X trong game và trong Blender (người chơi thấy ở bên phải màn hình).
- 1 đơn vị xấp xỉ chiều cao thú ngồi. Gốc (0,0,0) là điểm thú ngồi, trên mặt đáy bồn.
- Thú ngồi như gấu bông: cao 1.10 đến 1.20 (không tính tai), đầu rộng khoảng 0.75, thân rộng khoảng 0.62, chân duỗi ra trước
  thấy gan bàn chân, hai tay buông hai bên bụng, không che bụng.

## 3. Asset thú: `src/assets/pets/<id>.glb`

`<id>`: `puppy`, `kitten`, `bunny`, `panda`. Mỗi file tối đa 14.000 tam giác, 450 KB, không texture.

```
pet_<id>                     (empty, gốc 0,0,0)
├─ body                      mesh lông, gốc ở đáy (0,0,0)
├─ leg_L  leg_R              mesh lông, gốc xoay ở hông
├─ arm_L  arm_R              mesh lông, gốc xoay ở vai
├─ tail                      mesh lông, gốc xoay ở chân đuôi
├─ a_collar                  empty ở cổ, scale.x = bán kính cổ
└─ head                      mesh lông, gốc xoay ở cổ
   ├─ ear_L  ear_R           mesh lông, gốc xoay ở chân tai
   ├─ nose
   ├─ eye_L  eye_R           mắt mở: nhãn cầu + mống + đồng tử + đốm sáng, gốc ở tâm mắt
   ├─ lid_L  lid_R           mí trên, gốc ở tâm mắt; tư thế xuất file là MỞ (ẩn phía trên);
   │                         xoay quanh trục X cục bộ +75° là khép hết (chỉ lúc chớp), khoảng +30° là mắt buồn
   ├─ eyeHappy_L  eyeHappy_R mắt cười hình ^ (cung cong), nổi trên mặt
   ├─ brow_L  brow_R         lông mày, gốc ở tâm mày
   ├─ mouth_smile            miệng cười ngậm
   ├─ mouth_open             miệng há cười, có lưỡi hồng
   ├─ mouth_sad              miệng mếu
   ├─ a_hat                  empty đỉnh đầu, +Y hướng lên khỏi đầu
   └─ a_mouth                empty trước miệng (điểm đút bánh)
```

Ba miệng cùng vị trí, code bật từng cái một. Mắt mở và mắt cười cũng vậy.

Tên material: `fur` (mọi mesh lông), còn lại tự do nhưng dùng Principled đơn giản: `eye_white`, `eye_iris`, `eye_pupil`,
`eye_glint`, `nose`, `mouth`, `tongue`, `pad` (đệm chân), `brow`, `lid`. Mesh lông được phép có thêm primitive không phải lông
(ví dụ đệm chân trong `leg_L`).

### Vertex color của mesh lông là MẶT NẠ, không phải màu

`COLOR_0` RGBA, tuyến tính, thuộc tính Blender tên `Col`, FLOAT_COLOR, domain POINT:

| Kênh | Nghĩa |
|---|---|
| R | trọng số màu phụ (mảng vá mèo tam thể, vùng đen của gấu trúc, tai cún) |
| G | trọng số màu nhấn (lòng tai, má, mõm) |
| B | AO, 1 = sáng, thấp nhất khoảng 0.45 ở kẽ |
| A | độ dài lông, 0 = trụi (quanh mắt, mũi, miệng, lòng tai, đệm chân), 1 = dài nhất |

Nhờ vậy một model ra nhiều bộ lông: code trộn `mix(mix(base, second, R), accent, G) * AO`. Biên mảng màu phải mượt (chuyển trong
khoảng 0.03 đơn vị) và lưới đủ dày ở đó. Kiểm tra file xuất ra thật sự là VEC4.

## 4. Asset phòng: `src/assets/room.glb`

Ánh sáng **nướng sẵn** bằng Cycles (nắng ấm từ cửa sổ phải, bóng mềm, phản sáng hồng) vào texture JPEG, theo `ref/1.png`.

| Node | Nội dung |
|---|---|
| `room` | tường gạch hồng, sàn gạch, cửa sổ, gương tròn, tủ, kệ chai lọ, cây, khăn treo, bóng nhựa, thảm chân thú |
| `tub` | bồn chân vàng, **thành thấp** để thấy trọn con thú, vòi vàng phía sau lệch phải |
| `sky` | mặt phẳng trời và cây sau cửa sổ |

- Material `baked_room` (2048) và `baked_tub` (1024), tối đa 1.1 MB cả file. Code dùng MeshBasicMaterial, không tone map: màu trong JPEG là
  màu cuối cùng trên màn hình.
- Đáy trong bồn ở y = 0. Miệng bồn cao y = 0.15 (bồn nông, để thấy gan bàn chân thú; mặt ngoài vẫn
  xuống tận gần sàn nên nhìn vẫn là bồn đầy đặn), rộng khoảng 1.9 theo X, 1.35 theo Z. Sàn nhà ở y = -0.32.
- Tường sau ở z = -2.3. Phòng rộng 8, cao tới y = 4.2, sàn kéo tới z = +3.5, không có tường trước. Tường phải ở x = +2.9 (có cửa sổ),
  tường trái ngoài khung hình.
- **Camera dọc** ở (0, 1.05, 4.6) nhìn (0, 0.55, 0): cột giữa rộng 2.3 của tường sau là phần người chơi điện thoại thấy, nên gương, một phần kệ
  và cây phải nằm trong đó. **Camera ngang** thấy rộng khoảng 5. Cả hai khung đều phải đẹp.
- Hai camera trên là điểm xuất phát. Code lùi hoặc nâng camera để khung **luôn chứa trọn con thú kể cả tai** (thỏ cao tới khoảng y = 1.7) và
  mép trước bồn, trong vùng không bị HUD và khay che (GDD mục 10). Phông phải còn đẹp khi camera lùi thêm 40%.
- Quanh đầu thú (x từ -0.6 đến 0.6, y từ 0.6 đến 1.6) phông phải êm và ít chi tiết để thú nổi lên.

## 5. Dụng cụ, vết bẩn, phụ kiện

`src/assets/tools.glb`: vật liệu PBR đơn giản, không texture, mỗi món tối đa 2.500 tam giác, cỡ khoảng 0.3 đến 0.4 đơn vị.
Gốc của mỗi món là **điểm chạm vào thú**; phần làm việc hướng về -Z (vào con thú), tay cầm hướng lên và về +Z.

| Node | Dụng cụ | Việc |
|---|---|---|
| `tool_tweezers` | nhíp hồng | gỡ gai, lá, quả ké |
| `tool_sponge` | bọt biển vàng | chà bùn thành bọt |
| `tool_shower` | vòi sen tím + tay hồng (`ref/3.jpg`) | xả bọt; lông thành ướt |
| `tool_dryer` | máy sấy mặt mèo (`ref/4.jpg`) | sấy khô lông |
| `tool_bandage` | miếng băng hồng có tim vàng | dán vết xước |
| `tool_brush` | lược tròn | chải lông rối |
| `tool_treat` | bánh quy hình xương | đút ăn, việc cuối cùng |

`src/assets/props.glb`, mỗi món tối đa 900 tam giác, gốc là điểm gắn vào lông, **+Y hướng ra khỏi da**:
`thorn`, `leaf`, `burr` (quả ké), `flea` (bọ tròn ngộ nghĩnh), `plaster` (băng đã dán, cong nhẹ), `scratch` (vết xước; bản đầu trông như cái nút có dấu cộng nên code dùng `cut_clean` của `props_clinic.glb` thay thế),
`duck`, `heart`, `star`, `towel`,
`acc_bow`, `acc_flower`, `acc_crown`, `acc_partyhat`, `acc_leafhat` (gắn vào `a_hat`, gốc ở đáy),
`acc_collar` (vòng cổ có chuông, vòng tròn bán kính 1 quanh trục Y, code nhân với scale của `a_collar`).

`src/assets/icons/<tên>.webp`: 256×256, nền trong, render 3D từ chính các model trên: 7 dụng cụ (`tweezers`, `sponge`, `shower`, `dryer`,
`bandage`, `brush`, `treat`) và `heart`, `star`, `home` (nhà vườn). Tối đa 14 KB mỗi cái.

## 6. Khu vườn: `src/assets/garden.glb`

Bãi cỏ tròn nổi, ánh sáng nướng sẵn (JPEG 1024, tối đa 550 KB): node `garden`, và 12 empty `slot_01` đến `slot_12` là chỗ thú ngồi, hướng về camera ở
(0, 4.5, 9) nhìn (0, 0.6, 0). Có nhà gỗ mái hồng, hàng rào trắng, cây tròn, hoa, ao nhỏ, đường đá. Tông ấm như phòng spa.

Trong vườn mỗi bé được gộp thành một hai mesh (đứng yên từng bộ phận, chỉ nhún cả con), không vỏ lông, để 12 bé vẫn dưới 120 draw call.

## 7. Bộ lông (shader)

- Lông vỏ (shell fur): mesh gốc + N lớp vỏ đẩy theo pháp tuyến, `alphaTest` bằng nhiễu ô 3D theo vị trí cục bộ (không cần UV). Độ dài tối đa 0.05 đơn vị nhân
  kênh A. Lớp ngoài sáng hơn lớp trong để có chiều sâu; thêm viền sáng nhẹ (fresnel) cho cảm giác bông.
- N theo chất lượng: `high` 14, `mid` 8, `low` 0 (chỉ mesh gốc + viền sáng). Vẽ bằng InstancedMesh để mỗi bộ phận là một draw call.
- Trạng thái nằm trong uniform, tính theo vị trí cục bộ của từng bộ phận, không vẽ decal:
  - bùn: tối đa 8 vết mỗi bộ phận `vec4(xyz, bán kính)` + lượng 0..1, mép nhiễu, màu nâu, lông bết ngắn lại;
  - ướt: 0..1 theo vết, lông sẫm và xẹp;
  - rối: 0..1 theo vết, lông xù lệch hướng.
- Màu một con thú: `{ base, second, accent, iris }`. Con thú có nhiều bộ lông (`coat`).

## 8. Kiến trúc `src/`

```
main.ts            chỉ gọi registerFalconGame(game)
game.ts            FalconGame + vòng đời level, nối các phần dưới
data/              levels.ts, coats.ts, balance.ts (mọi con số cân bằng)
core/              stage.ts (renderer, camera, khung dọc/ngang, chất lượng), assets.ts, tween.ts, input.ts, audio.ts, save.ts
pet/               pet.ts (rig, cảm xúc, chuyển động), fur.ts, ailments.ts (vết bẩn, đặt điểm bằng raycast)
tools/             mỗi dụng cụ một hành vi, chung một interface
fx/                bọt, nước, tim, lấp lánh, bong bóng (pool, InstancedMesh)
garden/            khu vườn
ui/                HUD, khay dụng cụ, popup, hướng dẫn bàn tay, style.css
```

- Tải GLB: Vite `?inline` hoặc `?url` để nhúng vào HTML, giải base64 thành ArrayBuffer rồi `GLTFLoader.parse`. Không `fetch` file ngoài.
- Âm thanh: tổng hợp bằng WebAudio, không file. Mở khoá ở lần chạm đầu.
- Save qua `SDK.userData` (xem skill `falcon-sdk-port`, `rule_USERDATA.md`): sao từng level, danh sách bé đã cứu, cài đặt âm thanh. Tiến độ level dùng khoá riêng của
  `registerFalconGame`.
- Mỗi khung hình đang chơi gọi `SDK.analytics.turn.tick(dt)`; dừng khi popup mở, tab ẩn.

## 9. Chất lượng

Chọn `high` / `mid` / `low` lúc mở theo thiết bị, sau đó đo 2 giây: dưới 40 fps thì hạ một bậc (vỏ lông, pixel ratio, bóng). Ép bằng `?q=high|mid|low`.

`?fps=1` mở bảng đo ở góc trái dưới (`src/ui/meter.ts`), để chụp màn hình trên điện thoại thật. Từ trên xuống: fps nửa giây vừa qua và thấp nhất trong 10 giây; khung chậm nhất; thời gian mã chạy mỗi khung (trung bình, lâu nhất); mức chất lượng (`high>mid` là đã tự hạ) và số lớp lông; tỉ lệ điểm ảnh đang dùng trên tỉ lệ của máy; cỡ khung vẽ; GPU; bộ nhớ máy và bộ nhớ JS nếu trình duyệt cho biết; level. Mã chạy ít mà fps thấp thì chỗ nghẽn là GPU. Đổi level thì đếm lại từ đầu. Không có tham số thì bảng không được tạo.
Ngân sách: dưới 120 draw call, cả game (một file `dist/index.html`) dưới 8 MB, vào level dưới 3 giây.

## 10. Cổng test (chỉ đọc, trừ `debug`)

`window.__COZY__`:

```ts
{
  state(): {
    level: number; phase: 'intro' | 'care' | 'treat' | 'won' | 'lost' | 'garden'; paused: boolean;
    comfort: number;            // 0..1
    tool: string | null;
    ailments: { id: number; type: string; stage: string; done: boolean;
                part: string; screen: [number, number] | null }[];   // 0..1 theo màn hình, null nếu bị khuất
    tools: { id: string; screen: [number, number] }[];                // tâm nút trên khay
    petMouth: [number, number]; fps: number; quality: string; drawCalls: number; triangles: number;
  };
  finger(at: [number, number][]): [number, number][];   // chạm vào đâu để dụng cụ đang cầm làm việc ở các điểm này (mục 20)
}
```

`stage` là một trong: `mud`, `foam`, `wet`, `stuck`, `covered`, `sore`, `tangled`, `loose`, `done` (nghĩa ở GDD mục 5).

`screen` dùng cùng hệ với `x`, `y` của playtest, để QA đọc vị trí rồi kéo thật bằng tay ảo.

Thêm từ M10, chỉ có khi hợp với vết đó (mọi vị trí 0..1 theo màn hình):

- `ailments[].finger`: chỗ đặt ngón khi dụng cụ cầm ở cán (mục 20). `todo`: những chỗ còn lại của việc tắm. `limb`: đường phải đi, từ đầu tới cuối: chi gãy, hoặc luống len kế tiếp của `fleece`.
- `ailments[].job` = `{ missing, do, path }` của các việc nhỏ trong `src/play/jobs/`: còn thiếu gì, làm động tác nào (`wiggle`, `tug`, `line`, `sweep`, `tip`, `hold`, `breathe`, `circle`), và đi qua đâu.
- `state().puzzle` = `{ kind, hard, started, solved, wrongs, options, next }`: mỗi lựa chọn có `id`, `ok`, `screen`, và `to` nếu phải kéo nó tới một chỗ. `null` khi lượt này không có câu đố.

`tests/qa/lib.mjs` chơi được mọi loại vết bằng các trường này (`job`, `chore`, `shear`, `untangle`, `hunt`, `mend`); `tests/qa/through.mjs` chơi cả 30 level theo nhịp người.

## 11. Phòng khám

Người dùng yêu cầu: nhiều loại vết thương, xử lý trên bàn khám, không phải màn nào cũng tắm. Mỗi vết ở đây phải là **một thao tác tay khác**, không phải
đổi hình của cùng một kiểu chà.

### Lượt khám (`visits`)

Mỗi level gồm 1 hoặc 2 **lượt**; mỗi lượt có phòng, khay và danh sách vết riêng:

```ts
type StationId = 'spa' | 'clinic';
interface VisitDef { station: StationId; tray: readonly ToolId[]; ailments: readonly AilmentDef[] }
// LevelDef: bỏ tray và ailments ở cấp level, thay bằng visits: readonly VisitDef[]
```

- Xong mọi vết của lượt 1 thì chuyển lượt: bé nhảy khỏi khung, màn bong bóng quét ngang khoảng 1 s, bé đáp xuống phòng kia với khay mới. Comfort giữ nguyên và không tụt
  trong lúc chuyển. Cả level vẫn chỉ có một `levelStart` và một `win` hoặc `lose`. Bánh quy chỉ có ở lượt cuối.
- `id` của vết chạy liên tục qua các lượt. `under` chỉ trỏ tới vết trong cùng lượt.
- `state()` thêm `station` và `visit` (0, 1); `phase` thêm `move` (đang chuyển phòng).

### Vết và dụng cụ mới

| `type` | Các `stage` (dụng cụ ở giữa) | Thao tác tay |
|---|---|---|
| `cut` | `grimy` -`cotton`-> `clean` -`ointment`-> `creamed` -`bandage`-> `done` | thấm nhẹ, bóp kem theo đường, chạm dán |
| `sting` | `stinger` -`tweezers`-> `swollen` -`icepack`-> `done` | nhổ ngòi ong, rồi **giữ yên** túi đá cho xẹp |
| `bump` | `swollen` -`icepack`-> `done` | giữ yên; rê đi rê lại thì chậm hơn |
| `rash` | `itchy` -`ointment`-> `done` | xoa cho kem phủ kín vùng đỏ |
| `fracture` | `hurt` -`xray`-> `cracked` -`wrap`-> `done` | rê khung X-quang chậm dọc tay hoặc chân tới khi thấy xương nứt; rồi vuốt qua lại để quấn bột |
| `fever` | `hot` -`thermometer`-> `checked` -`syrup`-> `done` | đặt lên trán, giữ tới khi "ting"; rồi đưa thìa siro tới miệng |
| `tummy` | `achy` -`stethoscope`-> `heard` -`syrup`-> `done` | dò trên bụng, tim đập to dần khi gần đúng chỗ; giữ ở đó; rồi siro |
| `red_eye` | `teary` -`eyedrops`-> `done` | chạm để nhỏ ba giọt, chỉ tính khi bé đang mở mắt |
| `splinter` | `hidden` -`magnifier`-> `found` -`tweezers`-> `done` | dằm nằm dưới lông, soi kính lúp mới thấy; rồi nhổ |

`part` của `red_eye` là `eye_L` hoặc `eye_R`; `fever` luôn ở trán, `tummy` luôn ở bụng. `fracture` chỉ trên `arm_*` (chân sau gập hoặc chĩa vào camera nên không thấy xương).
Bốn dụng cụ khám (`xray`, `thermometer`, `stethoscope`, `magnifier`) không bao giờ bị tính là dùng sai. Không có máu, không có kim tiêm.

### Asset

`src/assets/tools_clinic.glb`, cùng luật với mục 5 (gốc là điểm chạm, phần làm việc hướng -Z): `tool_cotton` (tăm bông to), `tool_ointment` (tuýp kem bạc hà), `tool_icepack`
(túi đá xanh có mặt cười), `tool_xray` (khung tròn cầm tay; mặt kính là node con `screen`, đĩa phẳng bán kính 0.17, hướng +Z về người chơi), `tool_wrap` (cuộn băng bột), `tool_thermometer`
(nhiệt kế tròn; thanh thuỷ ngân là node con `level`, gốc ở đáy, code kéo scale.y từ 0 tới 1), `tool_syrup` (thìa siro hồng), `tool_stethoscope` (chỉ phần đầu nghe và một đoạn dây), `tool_eyedrops` (lọ nhỏ mắt,
gốc ở đầu nhỏ, hướng xuống), `tool_magnifier` (kính lúp; mặt kính là node con `glass`, bán kính 0.15).

`src/assets/props_clinic.glb`, cùng luật với mục 5 (+Y ra khỏi da): `cut_grimy`, `cut_clean`, `cream` (kem xoáy), `stinger`, `bump` (cục u tròn hồng, đáy phẳng), `rash` (cụm chấm hồng trên một mảng cong nhẹ), `splinter`
(dằm gỗ), `bone_crack` và `bone_ok` (xương hoạt hình dài 0.34 theo trục Y, gốc ở giữa), `sticker` (miếng dán trái tim khen bé).

Icon `src/assets/icons/<tên>.webp` cho 10 dụng cụ mới, cùng cỡ và góc với icon cũ.

`src/assets/clinic.glb`: cùng cách nướng sáng, cùng hai camera, cùng gốc toạ độ và dung lượng như `room.glb`. Node `room`, `table`, `sky`. Tông **kem và xanh bạc hà** với điểm hồng (nền `ref/3.jpg`) để nhìn là biết
đang ở phòng khác, nhưng cùng một thế giới đồ chơi, cùng nắng ấm từ bên phải. Mặt đệm bàn khám ở y = 0, rộng khoảng 1.9 theo X và 1.3 theo Z, bo tròn, đệm hồng có dấu chân; thấy được mặt trước bàn và ngăn kéo. Sàn
ở y = -0.75. Đồ quanh phòng: tủ thuốc kính, cân thú, tranh dấu chân, bảng đo chiều cao, đèn khám tròn, hộp cứu thương, cây. **Không dùng chữ thập đỏ trên nền trắng** (biểu tượng được luật bảo hộ): dùng tim, dấu chân hoặc
chữ thập trắng trên nền hồng.

### Hiệu ứng trong shader và trên thú

- Bột quấn (`fracture` sau `wrap`): làm trong shader lông, không cần mesh vừa khít từng con. Đoạn chi giữa hai mặt phẳng dọc trục chi: lông về 0, đẩy da ra 0.018, màu băng trắng ngà có
  sọc xoắn; mức quấn 0..1 lan dần theo tay vuốt. Xong thì gắn `sticker`.
- X-quang: trong `screen`, vẽ nền xanh đậm và `bone_crack` đặt dọc trục chi, cắt theo hình tròn của màn (stencil hoặc clip trong shader), phần ngoài khung vẫn thấy thú bình thường. Quấn xong cho loé lại `bone_ok`.
- Sốt: uniform đỏ má và trán, khói nhỏ và giọt mồ hôi, giảm dần khi khỏi. Mắt đỏ: nhuộm `eye_white` hồng và chảy lệ.
- Kính lúp: vùng trong kính ép lông xẹp và làm hiện `splinter`; ngoài kính không thấy gì ngoài một nhịp lấp lánh rất nhẹ ở vùng gần đó.

## 12. Thú bộ 2: gần thực tế hơn, mỗi con một dáng

Người dùng yêu cầu ngày 25-12-2026: thú giống thực tế hơn một chút, bớt lặp. Bộ 1 (thú bông) cất ở `art/archive/pets_v1_plush/`, không xoá, không ghi đè; script `pet_*.py` của
bộ 1 cũng giữ nguyên. Bộ 2 viết ở `art/blender/pet2_*.py`, làm việc ở `art/pets_v2.blend`, xuất ra `art/pets_v2/glb/` và chỉ chép vào `src/assets/pets/` khi producer đã duyệt hình.

**Mức thực tế:** thú con ngoài đời được cách điệu nhẹ (như thú trong phim hoạt hình 3D chiếu rạp), không phải ảnh chụp và không còn là gấu bông. Giải phẫu đúng loài: xương hàm, mõm, vai, khuỷu, đùi sau, bàn
chân có ngón. Vẫn phải đáng yêu và đọc được cảm xúc ở màn điện thoại.

### Sáu con, sáu bóng dáng

| `<id>` | Con gì | Dáng ngồi | Nét riêng |
|---|---|---|---|
| `puppy` | cún golden con | ngồi kiểu chó: hai chân trước chống thẳng, đùi sau gập hai bên | mõm rộng, tai cụp ngang mắt, lông dài vàng, đuôi xoè một bên |
| `pug` | cún pug | ngồi bệt, ngực rộng, chân ngắn | mặt nạ đen, nếp nhăn trán, mõm tẹt, đuôi xoắn, lông ngắn sát |
| `kitten` | mèo mướp con | ngồi thẳng, hai chân trước khép, đuôi quấn quanh chân | sọc mướp, tai to nhọn, cằm nhỏ, ria dài, đồng tử bầu dục |
| `bunny` | thỏ con | thu mình thấp như ổ bánh, bàn chân sau dài | thân bầu dục, mắt ở hai bên đầu, một tai hơi rủ, đuôi bông |
| `panda` | gấu trúc con | ngồi như người, chân duỗi (dáng thật của gấu trúc) | thân thùng phi to nhất đội, mắt nhỏ trong quầng đen rủ xuống |
| `fox` | cáo đỏ con | ngồi thon, hơi nghiêng | mõm nhọn, tai to viền đen, yếm trắng, tất đen, đuôi to chót trắng ôm sang bên |

Đặt cả sáu bóng đen cạnh nhau phải gọi đúng tên từng con. Không con nào dùng lại thân, chân hay mắt của con khác.

### Khác gì so với mục 3

- Tên node, trục, gốc xoay, mặt nạ `COLOR_0` giữ nguyên. `arm_*` là chân trước, `leg_*` là chân sau. Chiều cao theo loài (thỏ khoảng 0.8 không kể tai, gấu trúc khoảng 1.2), bề ngang vẫn lọt
  trong bồn và bàn khám (không quá 1.3).
- Đầu hơn một phần ba chiều cao một chút (tỉ lệ thú con). Mắt khoảng 70% bộ 1, gần như chỉ thấy mống và đồng tử, có viền mi sẫm, một đốm sáng chính và một đốm phụ mờ. Bỏ má hồng.
- `brow_*` là một nét liền dựng nằm ngang, đầu trong dày hơn, nhô nhẹ, để code nghiêng được khi buồn. Mày nào dựng chúc đầu trong xuống thì mới cần `sad.level` ở `species.ts`; sáu con vẽ lại (golden, tabby, fox, shihtzu, lamb, hedgehog) thì không. `eyeHappy_*` là mắt nhắm cười có nếp mi, không phải nét ^ đậm.
- `mouth_*` theo đường miệng thật dưới mõm; `mouth_open` có hàm dưới, lưỡi và răng nhỏ. Mũi có lỗ mũi và hơi ướt.
- `accent` của mặt nạ tuỳ loài (cáo và pug: đen; mèo: sọc sẫm; thỏ: lòng tai).
- Thêm thuộc tính đỉnh `_GROOM` (VEC3, domain POINT, trên primitive `fur`): **hướng lông nằm**, vector đơn vị tiếp tuyến với da, đi từ mũi ra sau đầu, từ lưng xuống bụng, từ vai xuống bàn chân. Độ dài
  lông (kênh A) theo loài: pug ngắn sát khoảng 0.3, golden dài ở ngực, tai và đuôi. Shader ngả sợi lông theo `_GROOM` thay vì dựng đứng: đây là thứ làm lông trông thật.
- Mỗi file tối đa 15.000 tam giác, 450 KB.

### Việc cho dev khi đưa bộ 2 vào game

- `mergeFur` chép thêm `_GROOM` (GLTFLoader đổi tên thành `_groom`, trục đã là trục glTF) và shader xoay nó theo xương. Công thức đã dùng cho ảnh duyệt: `q = p + len * (n*0.62*t + groom*(0.30*t + 0.62*t*t) + swirl*0.16*t*t)`,
  thêm trọng lực `-0.10*len*t*t`. Ảnh dùng `uDensity` 12 và 16 lớp. GLB không có `_GROOM` (bộ 1) thì giữ cách cũ.
- Góc biểu cảm theo loài đặt ở `src/data/species.ts`: mí buồn 18-24° (bộ 1 là 28-40°), mày 20°, biên độ đuôi, tay giơ khi thắng.
- Chân mày gần màu lông, mí nhân `COLOR_0`. Màu `jaw` theo màu lông mõm khi đổi coat. Coat mèo mướp: base `#B9A084`, second `#F6ECDD`, accent `#4A392E`, iris `#A8A64E`. Mống cún `#9C602F`.
- Material mới: `eye_ball`, `eye_shine`, `jaw`, `mouth_in`, `tooth`, `lash`, `whisker`, `ear_skin`, `claw`.
- `lid_*` và `eyeHappy_*` của bộ 2 là primitive `fur` lông ngắn (đường mi là `lash` riêng). Vì vậy `FUR_BONES` lên 13, thêm bốn xương này ngay sau `ear_R`; sửa chỗ chặn `Math.min(..., 8)` trong `mergeFur`; xương đang ẩn thì ma trận 0;
  bỏ bốn xương này khỏi phép tính độ phủ xà phòng và nước.
- Góc buồn, bên trái (bên phải đổi dấu y và z), `rotation.order = 'YZX'`: mèo `lid` x 17° z -15°, `brow` z -32°, `ear` x 8° y 22° z -34°; cún `lid` x 20° z -6°, `brow` z -20°. Chớp mắt: `lid` x 76°. Nhắm hẳn thì `lid` chỉ xuống tới 62° (`LID_LOW` trong `src/pet/pet.ts`), rồi đường mi của `eyeHappy` bên kia được lật lại (`droop`), lông mí vẫn của bên này, và đường mi được kéo về phía camera 0,04 (`uShut`) cho khỏi chìm vào lông. Đường nào chưa cong hết cỡ thì chỉ ép dẹp đường mi (`uBones` của `details.ts`), không ép miếng lông (`uBones` của `fur.ts`). Mắt xếch như cáo: mí hạ thẳng xuống thì trông giận, nên từ nửa chừng nó nghiêng thêm ra ngoài `sad.shut` độ (`src/data/species.ts`). Đuôi vẫy tối đa: mèo 0,21 rad, cún 0,42 rad.

## 13. Mỗi level là một nhiệm vụ có chuyện (story quest)

Người dùng yêu cầu ngày 25-12-2026. 30 level chia **5 chương, mỗi chương 6 level**, mỗi chương một nơi và một mạch chuyện nhỏ nối các bé với nhau (anh em lạc nhau, bạn đi tìm bạn). Người dẫn chuyện là **Quack**, chú vịt cao su
của phòng spa (model `duck` đã có), đứng ở góc và nói bằng bong bóng thoại.

Một level đi qua bốn nhịp:

1. **Cuộc gọi cứu hộ** (trước level, từ nút `Next` hoặc `Play` trong vườn): tấm bưu thiếp có ảnh nơi tìm thấy bé, ảnh chụp 3D của chính bé đang lấm lem, một hai câu, nút `Help!`. Bấm nút mới gọi `startLevel`.
   `startLevel` gọi trực tiếp (mở game, IDE, chơi lại) thì **không có bưu thiếp**: vào thẳng gameplay, Quack nói một câu mở đầu trong bong bóng, không chặn thao tác.
2. **Nhiệm vụ**: 2 đến 4 dòng việc thay cho chấm vết trên HUD, mỗi dòng một icon và vài chữ, nói **vấn đề** chứ không nói dụng cụ ("Cool the sore bump"), xong thì đổi nền bạc hà và hiện dấu tích (không gạch ngang chữ). Màn dọc chật thì thu còn icon, chạm để mở chữ.
3. **Khúc ngoặt**: giữa chừng lộ ra chuyện mới. Vết có `appears: n` không tồn tại với người chơi tới khi vết `n` xong; lúc đó nó hiện ra, Quack thốt lên một câu, thêm một dòng nhiệm vụ. Khoảng một nửa số level có khúc ngoặt.
4. **Kết**: ảnh polaroid trước / sau chụp từ chính canvas, một câu kết chuyện, rồi sao. Level cuối chương có trang đoàn tụ: các bé trong chương đứng cùng nhau.

```ts
interface QuestDef { text: string; icon: string; ids: readonly number[] }   // xong khi mọi vết trong ids done
interface StoryDef {
  chapter: 0 | 1 | 2 | 3 | 4;
  call: string;                          // câu trên bưu thiếp, tối đa 90 ký tự
  hello: string;                         // Quack mở đầu trong level, tối đa 45 ký tự
  twist?: { at: number; say: string };   // nói khi vết `at` hiện ra
  ending: string;                        // tối đa 70 ký tự
}
// LevelDef: thay `story: string` bằng `story: StoryDef`, thêm `quests: readonly QuestDef[]`. AilmentDef: thêm `appears?: number`.
```

- Quack nói trước, kệ lên sau: kệ mảnh ghép hay lọ thuốc nào mọc lên đúng chỗ bong bóng thì đợi câu nói tắt (`Shelf.free`, hỏi `World.talks`), bàn tay chỉ dẫn cũng đợi theo. Chạm hai cái là Quack đi, kệ lên ngay. Đo bằng `tests/qa/talk.mjs`.
- `Care again`, `Restart`, `Try again` vào thẳng level, không bưu thiếp. Màn dọc khi có khúc ngoặt thì mở cả danh sách việc.
- Mọi câu bỏ qua được bằng một cú chạm, và không câu nào cần đọc mới chơi được: trẻ chưa biết chữ vẫn chơi trọn game. Không câu nào khoá thao tác trong `care`.
- `ailments` trong `state()` chỉ liệt kê vết đã hiện, mỗi vết có thêm `visit`; thêm `quests: { text: string; done: boolean }[]`.
- Kiểu dữ liệu đầy đủ (cả `CHAPTERS`, thư của L., `PartId` có `eye_L`/`eye_R`) ở `docs/LEVELS.md` mục 1; khi lệch với đoạn trên thì theo LEVELS.md. `QuestDef.icon` là loại vết.
- Icon loại vết cho dòng nhiệm vụ: `src/assets/icons/q_<type>.webp`, 128×128, nền trong, tối đa 7 KB, cho cả 16 loại: `mud`, `leaf`, `thorn`, `burr`, `scratch`, `tangle`, `flea`, `cut`, `sting`, `bump`, `rash`,
  `fracture`, `fever`, `tummy`, `red_eye`, `splinter`. Đọc được ở 28 px, vẽ **vấn đề**, không vẽ dụng cụ.
- Asset: `src/assets/story/ch1.webp` đến `ch5.webp`, 640×480, mỗi ảnh tối đa 55 KB, render từ Blender cùng phong cách với phòng: cảnh trống, chừa chỗ giữa dưới cho bé. Nơi chốn theo chương trong `docs/LEVELS.md`.

## 14. Tắm cả người

Người dùng yêu cầu ngày 25-12-2026: tắm thì xà phòng và nước phải phủ **cả người**, chỗ bẩn hơn thì xử lý khác. Thay cho luật cũ `mud` = ba bước tại chỗ.

### Vết `bath`: cả con thú là một việc ba bước

`dirty` -`sponge`-> `soapy` -`shower`-> `wet` -`dryer`-> `done`. Mỗi lượt spa có tắm có đúng một `bath` (`part: 'body'`, `dir` bỏ qua), tính 3 việc. Lượt spa chỉ chải lông, gỡ lá thì không có `bath`.

- Tiến độ là **độ phủ**: khoảng 300 điểm rải đều trên lông, chỉ tính điểm camera thấy được (raycast một lần lúc dựng, tư thế gốc). Dụng cụ quét tới đâu, bán kính khoảng 0.24 đơn vị, điểm ở đó đầy dần tới 1.
  Đủ 90% điểm thì phần còn lại (kể cả lưng) tự lan nốt trong 0.5 s kèm lấp lánh, không bắt người chơi mò từng góc.
- Nhịp mục tiêu cho cả người: xà phòng 8 đến 10 s, xả 5 đến 6 s, sấy 5 đến 6 s, khi vuốt đều tay.
- Vẽ bằng **trường theo đỉnh**, không bằng `uSpot`: thuộc tính động trên hình lông (bẩn, bọt, ướt), CPU cập nhật các đỉnh quanh điểm chạm mỗi khung hình. Bọt trong shader là lớp kem trắng hơi phồng, lấm tấm bong bóng; thêm bọt cầu
  (`fx/foam.ts`) thưa hơn ở trên cho có khối. Mắt, mũi, miệng không bị phủ (dùng kênh A của mặt nạ).
- Vào lượt có `bath`: bé nhảy tõm xuống bồn, nước bắn, lông ẩm sẵn và xỉn màu, bụi bẩn loang khắp người. Nước trong bồn dâng tới gần miệng, đục dần khi xà phòng, trong lại khi xả. Sấy xong nước rút.
- Bỏ sót chỗ nào quá 3 s thì chỗ đó sáng nhẹ theo nhịp.

### Chỗ bẩn hơn

| `type` | Các `stage` | Khác gì |
|---|---|---|
| `mud` | `mud` -`sponge`-> `done` | bùn đặc: phải chà tại chỗ lâu hơn hẳn chỗ khác (khoảng 1.4 s), bọt ở đó ngả nâu |
| `grime` | `caked` -`scrubber`-> `done` | bẩn khô cứng, bọt biển trượt qua không ăn thua. Chỉ chà được khi chỗ đó đã có xà phòng; chà mạnh tay thì mảng bẩn nứt và bong từng mảnh |
| `goo` | `sticky` -`shower`-> `soft` -`tweezers`-> `done` | kẹo nhầy hồng dính lông (`ref/4.jpg`): xối nước ấm cho mềm rồi kéo ra, nó dãn dài như phô mai rồi mới đứt |

- `bath` chỉ sang bước xả khi đã phủ đủ xà phòng **và** mọi `mud`, `grime` đã xong. Xả sớm khi còn vết bẩn nặng là dùng sai: bong bóng nghĩ hiện dụng cụ mà vết đó cần.
- Trong lượt có `bath`, `scratch` và `tangle` tự khoá (`covered`) tới khi `bath` xong. `leaf`, `thorn`, `burr`, `flea`, `goo` làm lúc nào cũng được.
- `state()`: vết `bath` có thêm `progress` (0..1) và `todo`: tối đa 12 điểm màn hình chưa phủ, gần nhau trước, để QA rê tay theo.

### Chốt sau khi dev bàn giao (25-12-2026)

- Cả lượt tắm khoảng 24 s là hơi dài khi lặp ở 14 level. Nhịp mới, vẫn trong mục tiêu trên: `SOAP_SEC` 0.22, `RINSE_SEC` 0.16, `DRY_SEC` 0.16, `RINSE_RADIUS` 0.32, `DRY_RADIUS` 0.34 (đo được 8.9 / 5.3 / 5.1 s).
- Bùn phải khác xà phòng thật. **Đã thay bằng mục 16**: bùn dùng bàn chải, bỏ `MUD_STAY_SEC`.
- Giữ số dev đã đổi vì ngón tay to: `CREAM_CUT_PX` 26, `CREAM_RASH_PX` 26, `XRAY_MIN_PX` 30. Thêm `TREAT_CALM_SEC` 0.9.
- `AilmentDef.tint?: string` (`'#rrggbb'`) nhân màu `goo`. `state()`: vết `fracture` có thêm `limb`, hai đầu đường soi trên màn hình.

### Asset thêm

`tools.glb`: `tool_scrubber` (bàn chải lưng xanh lá, lông xanh dương, tay cầm tròn, như `ref/3.jpg`; hai màu khác hẳn `tool_brush`). `props.glb`: `goo` (mảng kẹo nhầy hồng bóng có vài sợi chảy, rộng khoảng 0.2, đáy ôm mặt cong) và
`grime_chip` (mảnh bẩn vỡ nhỏ để bắn ra). Icon: `scrubber.webp`, `q_bath.webp`, `q_grime.webp`, `q_goo.webp`.

## 15. Sửa sau lượt QA 1 (25-12-2026)

Lỗi và ảnh: `docs/QA_REPORT.md`, `docs/qa/`. Hai dev làm song song, mỗi người giữ phần file của mình.

### Dev chăm sóc: `src/pet`, `src/tools`, `src/fx`, `src/play`, `src/level.ts`, `src/data`

- **V1, vết và băng ôm theo chi.** Mỗi đỉnh của `cut_*`, `scratch`, `rash`, `bandage` nằm sát mặt lông tại chính chỗ đó, kể cả khi quấn vòng quanh cẳng chân; không mép nào hở ra không khí. Trên tay chân thì thu nhỏ cho vừa bề ngang chi.
  Lông dưới vết rạp xuống để không đâm xuyên. Vết phải quay mặt về camera: nhìn thấy đường rách, không nhìn từ cạnh.
- **V2, lông rối phải thấy ngay.** Nhìn ở màn rộng 360 px, không có gợi ý, vẫn chỉ ra được mọi chỗ rối. Lông ở đó bết thành búi nhô lên, sẫm và xỉn màu hơn hẳn (lệch màu so với khi đã chải từ 30 trở lên trên thang QA dùng), có vài vòng xoắn như icon `q_tangle`.
  Chải tới đâu búi xẹp và sáng lại tới đó.
- **V3, xà phòng phủ kín.** Khi `bath` sang `soapy`, chỉ còn mắt, mũi, miệng và lòng tai là không có bọt. Lòng bàn chân (trừ đệm hồng) và chỗ rối đang khoá đều có bọt.
- **`tint` dùng được cho `leaf`, `mud`, `grime`, `goo`** để hình khớp lời kể (cỏ khô vàng, rong biển, cát, sơn, dầu mỡ, than). Giá trị ở `docs/LEVELS.md`. `tint` phải ra đúng màu đã ghi, không chỉ làm sẫm.
- **S3-4:** `syrup` đưa lên vết `tummy` là vô hại.

### Dev giao diện: `src/ui`, `src/story`, `src/game.ts`, `src/core`

- **Q1:** cú chạm bắt đầu ngoài khung của nút nhiệm vụ phải tới con thú, ở mọi cỡ màn. Trình duyệt cảm ứng hay tự dời cú chạm sang phần tử bấm được ở gần, nên hàng nhiệm vụ không được là phần tử nhận chạm; tự so toạ độ với khung thật của nó.
- **Dòng nhiệm vụ ở màn dọc: luôn đúng một hàng.** Bình thường là các icon. Nhiệm vụ đang nói tới thì icon của nó nở ngang thành viên thuốc có chữ, các icon khác giữ nguyên, rồi thu lại. Vào level: lần lượt từng nhiệm vụ. Có khúc ngoặt: chỉ nhiệm vụ mới.
  Chạm vào một icon thì icon đó nở ra. Màn ngang giữ danh sách như hiện nay.
- **S3-10:** bỏ nút về vườn trên HUD khi đang chơi; `Garden` nằm trong thẻ `Paused`.
- **S3-11:** khay không bao giờ rộng hơn màn hình trừ lề an toàn. **S3-3:** bong bóng của Quack không che vết đang mở.

## 16. Bùn dùng bàn chải (người dùng chơi thử level 1 và góp ý, 25-12-2026)

Người dùng báo: không còn thấy vết bẩn mà bước vẫn chưa xong, phải lau rất lâu; đề nghị dùng bàn chải cho vùng bẩn hơn. Nguyên nhân: hình bùn tắt ở khoảng 80% tiến độ, bọt phủ lên chỗ bùn, và `MUD_STAY_SEC` xoá công mỗi khi ngón rời chỗ bùn.
Thay cho phần `mud` ở mục 14.

**Luật dễ nhớ: bọt biển cho cả người, bàn chải cho chỗ bẩn nặng.**

- `mud`: `mud` -`scrubber`-> `done`. Chải được **bất cứ lúc nào** trong bước `dirty`, chưa có xà phòng cũng được. Mọi nhát chải đều tính theo quãng đường, cộng dồn, không cần dừng tại chỗ, không bao giờ tụt lại. Khoảng 3 đến 4 nhát là xong (`MUD_PATH_PX` 260, nhân `k`).
  Bùn nhão ra, chảy nâu, co dần.
- `grime`: như cũ, cần xà phòng trước, khoảng 480 px, nứt và bong từng mảnh. Hai loại vẫn khác nhau ở cảm giác và ở thứ tự.
- Bọt biển đi qua chỗ bùn: vẫn bôi xà phòng quanh đó, không trừ điểm, không làm bùn mất. Khi cả người đủ xà phòng mà còn bùn thì bàn chải trên khay nảy nhẹ và bàn tay gợi ý chỉ vào chỗ bùn.
- Bỏ `MUD_SEC`, `MUD_STAY_SEC` và vòng tròn "chà tại chỗ".
- Mọi lượt spa có `mud` phải có `scrubber` trong khay: thêm vào level 1, 4, 7, 12, 21.

**Nguyên tắc cho mọi vết: còn việc thì còn thấy, không thấy nữa là xong.**

- Bọt, nước, lông không bao giờ che vết đang chờ xử lý. Vết co lại theo tiến độ nhưng còn ít nhất khoảng 40% bề ngang cho tới nhát cuối, rồi biến mất hẳn đúng lúc `done`.
- Rà cả `grime`, `goo`, `tangle`, `scratch`, `cut`, `rash`, `bump`, `fever`, `red_eye` và ba bước của `bath`. Với `bath`: chỗ còn thiếu phải nhìn khác hẳn chỗ đã xong; đã phủ khoảng 90% thì tự hoàn tất.
- Test: ở mọi thời điểm `done` còn là `false`, ảnh chụp chỗ vết phải khác rõ ảnh lúc đã xong.

## 17. Thứ tự khay và thứ tự tắm (người dùng góp ý, 25-12-2026)

- **Khay xếp theo thứ tự cần làm**, trái sang phải (màn ngang: trên xuống), ở mọi level. Luật và công cụ xếp: `tests/tray_order.mjs`; `check_levels.mjs` báo lỗi khi khay hay nhiệm vụ sai thứ tự. Bàn tay gợi ý và nút sáng ở level 1 cũng đi theo thứ tự khay.
- **Gỡ → rửa → chữa → băng.** Thứ gì dính hay cắm trên người thì gỡ trước hết: `leaf`, `thorn`, `burr`, `flea`, `sting`, `splinter`. Hàng nhiệm vụ cũng theo thứ tự này. Ngoại lệ: `goo` phải xối nước cho mềm mới kéo ra được, và vết ẩn (`appears`) xếp cuối vì lúc đầu chưa thấy.
- **Bùn đi trước xà phòng:** `scrubber` -> `sponge` -> `shower` -> `dryer`. Nhiệm vụ bùn đứng trước nhiệm vụ tắm. Đây là thứ tự gợi ý, không phải khoá: bôi xà phòng trước rồi mới chải bùn vẫn được, không trừ điểm.
- **Bẩn khô (`grime`) thì ngược lại:** phải có xà phòng cho mềm rồi mới chải được, nên khay là `sponge` -> `scrubber` -> `shower` -> `dryer`. Lượt có cả hai thì `scrubber` đứng đầu.
- Món thừa (từ level 15) không bao giờ đứng đầu khay.

## 18. Sửa sau QA lượt 2 (25-12-2026)

Lỗi và ảnh: `docs/QA_REPORT.md`. Lỗi người dùng báo mới hết ở bùn và các vết; ba bước tắm vẫn có lúc nhìn đã xong mà chưa xong.

**Q2-1, ba bước tắm không bao giờ được kẹt.** Ba lớp bảo đảm, làm cả ba:
1. **Chỉ đếm chỗ người chơi thấy và chạm được:** bỏ các điểm ở rìa bóng dáng (mặt da gần vuông góc với hướng nhìn), điểm sát hoặc dưới mặt nước, điểm bị phần khác che ở dáng ngồi hiện tại.
2. **Ngưỡng theo mắt:** một điểm tính là xong khi nhìn đã xong, cho từng bước riêng (`REST`). Lông ướt phải sẫm và bết hơn hẳn lông khô, để chỗ chưa sấy nhìn ra ngay.
3. **Càng chà càng dễ:** `BATH_ENOUGH` 0.9 lúc đầu; sau 7 s chà thật (ngón đang ở trên thú, đúng dụng cụ) thì giảm dần, tới 0.65 ở giây 12. Từ giây 14, đã phủ từ `BATH_SURE_COVER` 0.35 trở lên thì tự hoàn tất. Phần còn lại lan nốt trong 0.5 s như cũ. **Từ bản 10, không đường nào xong được khi còn thiếu một trong sáu phần:** đỉnh đầu và trán (trên tầm mắt), đôi tai, từng chân sau (`BATH_PARTS`: tỉ lệ điểm đã được chính dụng cụ chạm tới, `BATH_TOUCHED`), từng chân trước (`BATH_ARM`: mỗi bước một mức riêng, vì nước và gió từ bụng tự lan sang). Cằm và má dưới không tính là đầu; tai hiện quá ít điểm thì không đòi (`BATH_EARS_FROM`). Thanh dừng ở 0.97 và chỉ phần thiếu sáng vàng. Bản 08 lấy trung bình cả đầu, gộp hai chân, nên mép vòi chạm cằm là đủ (Q4-1). Lý do: ở bản 07, chỉ chà bụng 14 s là bọt tự phủ kín cả người (Q3-1).
- Đích: với mọi kiểu vuốt không đọc `todo`, mỗi bước tối đa 14 s chà thật, và không quãng nào quá 2 s mà nhìn không còn việc.
- Ánh sáng nhắc chỗ sót: nhịp đều, không mờ dần, không chiếu lên bùn hay vết khác.

**Q2-3:** tiếng lặp của mọi dụng cụ phải tắt ngay khi bước hoàn tất hoặc ngón nhấc lên. Rà cả `sponge`, `shower`, `scrubber`, `brush`, `cotton`, không riêng máy sấy.

**Q2-4:** mọi ô của các hệ hạt dùng `InstancedMesh` phải ẩn từ lúc khởi tạo. Rà cả `drops`, `foam`, `chips`, `sprites`, `strands`.

**Q2-2, kem:** chạm thẳng vào một nốt chưa có kem (cách tâm nốt dưới 12·k px) thì nốt đó được kem ngay, không cần đi thêm quãng đường. Một cú chạm vẫn chỉ được một nốt.

**S3 làm cùng lượt:** lông đâm qua mép băng bột; icon nhiệm vụ `goo` theo `tint` như `leaf`; quấn băng bằng nhát ngắn không quá 14 nhát; siro chỉ tính sai khi đã dừng hẳn ở chỗ sai, không tính lúc đang trên đường tới miệng; bé không cười khi còn vết đau chưa chữa; sợi rối không vẽ xuyên lớp bọt.

## 19. Vết thương vẽ vào da và lông, không phải miếng úp lên

Người dùng hỏi "mấy vết này là gì", rồi nói "trông nó hơi giống miếng dán, không giống vết xước lắm". Nguyên nhân: `cut_*`, `scratch`, `rash` là một miếng 3D có nền trơn,
viền trắng nổi và hình bầu dục gọn. Đổi hình trên miếng vẫn ra miếng dán. Vì vậy **không còn miếng nền nào**: vết nằm trong shader lông, cùng cách với bùn và `grime` (mục 14, 16).

**Chung cho cả ba**
- Không viền, không nền trơn, không khối nổi, không bóng nhựa. Mép vết là lông thưa dần, lởm chởm theo búi lông, tan vào lông lành trong ít nhất 40% bán kính ngoài.
- Trong vết lông ngắn và rạp nhưng chưa trọc: thấy da hồng ở chân lông, vẫn còn vài sợi lông vắt qua.
- Da ửng là màu trầm, ấm, đậm nhất sát đường xước, nhạt dần ra ngoài. Không hồng kẹo.
- Không máu, không giọt, không thịt hở, không vảy. Người chơi là trẻ em: "ôi, đau", chứ không ghê.
- Đọc được trên mọi màu lông, kể cả đen (level 27), nâu đậm (15), trắng và kem; ở cỡ màn 390×844 nhìn một giây là biết bé bị trầy.
- Ôm theo chi như V1; còn việc thì còn thấy (mục 16) vẫn giữ nguyên.

**Từng loại**
| Loại | Hình | Theo tiến độ |
|---|---|---|
| `cut` | Vết trầy do quẹt: 3 vệt gần song song, thoáng, thon hai đầu, nằm dọc trục X của vết (đường bôi kem); vệt giữa dài và rõ, hai vệt bên ngắn và nhạt hơn. Màu hồng san hô, không đỏ máu. Quanh đó là mảng da hồng phấn rộng, mềm, đều màu. `grimy`: vài vệt lem nâu đất ấm, nhạt, cộng ít hạt nhỏ; không hạt đen, không hạt nằm lẫn trên vệt | Hạt gần đầu bông mất trước, tổng số còn lại theo `progress`, còn thấy tới nhát cuối. `clean`: hết bụi, da và vệt sáng hơn, vẫn đỏ. `creamed`: như cũ. **Từ bản 09:** vệt lem mất trước (hết ở `progress` 0.5), rồi hạt nhỏ, rồi hạt to; hai hạt to nhất ở lại tới lúc xong, nên còn việc thì còn thấy bẩn (Q4-2) |
| `scratch` | Vết cào: đúng 3 vệt cong song song, rõ hơn `cut`, da ửng hẹp sát vệt, không có bụi | Nguyên tới khi dán băng |
| `rash` | Đúng 7 nốt đỏ nhỏ to khác nhau, mỗi nốt là một chỗ bôi kem, không nốt nào khuất, mép mềm, hơi gồ, nằm rải trong lông trên nền da ửng loang. Không có mảng nền | Nốt đã có kem dịu màu dần, nốt chưa có vẫn đỏ |

`cut` và `scratch` phải khác nhau ngay khi nhìn: một bên có mảng da hồng rộng và lem bụi; một bên gọn, ba vệt cong rõ, gần như không có mảng da.

**Không đổi:** luật chơi, tiến độ, vị trí nút kem, `state()`, băng dán, `bump`, `stinger`. Bản cũ giữ trong `builds/07-bath-fix-30-level.html`; node cũ trong `props_clinic.glb` chưa xóa cho tới khi người dùng chọn.
**Chi phí:** phần tính vết chỉ chạy ở chỗ có vết (như `vPatch` của bùn); fps không giảm quá 5% so với bản 07 ở level có nhiều vết nhất.
**Icon:** `q_cut`, `q_scratch`, `q_rash` vẽ lại cho khớp hình mới, sau khi người dùng đồng ý hình trên thú.

## 20. Ngón không bao giờ che đầu dụng cụ

Người dùng: "cái kính này phải có độ offset so với điểm ấn, ko là ngón tay che vào vùng nhìn mất", rồi "1 số món như này ngón tay cũng che mất khi ấn" (ống nghe, thìa siro), rồi "cái vòi sen vs máy sấy thử điều chỉnh vị trí cầm là ở chỗ cán".

| Kiểu | Dụng cụ | Đầu dụng cụ nằm ở đâu |
|---|---|---|
| Cầm cán, cán xoay về phía ngón | `magnifier`, `xray`, `cotton`, `syrup` | chếch lên trên, bên trái ngón; ngón ở trên cán |
| Cầm cán, làm việc từ xa | `shower`, `dryer` | nước và gió trúng ở chếch lên trên, bên trái ngón, cách ngón cả thân dụng cụ và một đoạn tia; ngón ở giữa cán |
| Nổi trên ngón, không xoay | `stethoscope`, `thermometer`, `ointment`, `eyedrops`, `treat` | ngay phía trên ngón |
| Ngay dưới ngón, như cũ | `sponge`, `scrubber`, `brush`, `icepack`, `wrap` (to hơn ngón, chà cả vùng); `tweezers`, `bandage` (chạm thẳng vào vật) | điểm chạm |

- Mọi phép tính ở `src/tools/aim.ts`: `aimOf` đổi điểm chạm thành điểm làm việc, `fingerFor` đổi ngược lại. `Level.down/move` đổi ngay ở cửa vào. **`Touch.x, y` là chỗ dụng cụ làm việc, `Touch.fx, fy` là ngón.** Không chỗ nào khác được tự cộng thêm khoảng lệch.
- `t.path`, `t.speed` tính theo ngón, để lúc cán xoay không bị coi là lau quá nhanh.
- `eyedrops`, `ointment`: chạm **thẳng** vào mắt hay vào nốt cũng tính như đầu dụng cụ ở đó (`fingerPx`).
- Ngón xuống gần mép dưới màn hình thì chuyển dần sang bên phải dụng cụ, nên chỗ thấp nhất vẫn tới được.
- **`shower`, `dryer`** (`wide` trong `HELD`) lệch xa nên lo thêm mép phải: ngón càng gần mép phải thì càng vào ngay dưới chỗ nước, gió; ngón cách mép phải `HOLD_EDGE_PX` thì nước, gió đã ở đúng mép. Ở góc dưới bên phải hai điều kiện cùng đúng: khoảng cách từ ngón tới chỗ làm việc ngắn dần, chỉ còn `HOLD_EDGE_PX`. Đã đo: mọi điểm được tính của bước xối và sấy, sáu loài, 360×640 tới 768×1024, ngón đều trong màn hình (`tests/qa/grip.mjs`).
- Hình của hai món này (`face: 'spot'` trong `HOLD`): điểm `by` của model (giữa cán) luôn nằm đúng dưới ngón, ở z = `FRONT` 0,78, trước mọi con thú (chỗ nhô nhất là 0,51), nên không đâm vào thú và không cần dò da dưới ngón. Cả món xoay quanh ngón cho tới khi tia từ đầu vòi đi đúng vào chỗ làm việc. Model mới của hai món này: đo lại `by` và `dip` (tia chúi xuống bao nhiêu radian so với -z).
- Ngón trên thú mà chỗ làm việc đã ra ngoài mép (ngón ở tai trái, ở đỉnh đầu): nước, gió vẫn tuôn, không tắm được gì (`beside` trong `ToolAction`). Tắt hẳn thì trông như hỏng.
- Ngón **không rời người thú** thì nước, gió không bao giờ tới bàn chân và tai bên phải (Q8-1). Nên khi thanh đứng yên mà ngón vẫn vuốt (`BATH_UNDER_SEC`), `BathRun.help` tính thêm chỗ ngay dưới ngón, tới hết bước đó. Đo bằng `tests/qa/feel.mjs naive <cỡ màn> <level> 0`. `rinse` tính riêng (`pet/stain.ts`) nên có cách cứu riêng, `Rinse.help`: ngón ở đúng chỗ bẩn 1,2 giây mà không sạch thêm, vuốt hay ấn yên đều được, thì chỗ dưới ngón cũng được tính, không cần đã sạch 25% (đo ấn yên bằng `feel.mjs poke`). Làm lâu thì được bớt mức (`STAIN_ENOUGH_LEAST`), nhưng còn một mảng quá 10% mà cả nước lẫn ngón chưa chạm tới thì không bớt (`Stain.done`, `STAIN_MISSED`); đo bằng `tests/qa/missed.mjs`. Kẹo dính (`goo`) và đá (`ice`) cũng vậy: ngón ở ngay trên vết, vuốt hay ấn yên, thì sau 1,2 giây chỗ dưới ngón được tính (`Shower.help`, `Ice.help`); đo bằng `tests/qa/press.mjs`. Loài chưa có bước tắm trong 30 level: dựng `tests/trial_bath/` rồi chạy cùng script, thêm tên loài ở cuối lệnh.
- Số: bảng `HELD` trong `aim.ts` (đơn vị thế giới), `HOLD_FINGER_PX` 34, `HOLD_EDGE_PX` 40.
- `state()`: vết mà dụng cụ kế tiếp không nằm ngay dưới ngón có thêm `finger`, danh sách điểm cần **chạm** (một điểm, riêng `fracture` là hai đầu đường soi, `bath` lúc xối và sấy là một điểm cho mỗi `todo`); `mouthFinger` là chỗ đưa ngón tới khi đút siro hay bánh. Script test: `a.finger?.[0] ?? a.screen`, với tắm thì `a.finger ?? a.todo` (`touchAt`, `wayOf` trong `tests/qa/lib.mjs`).
- `__COZY__.finger([[x, y], …])`: với dụng cụ đang cầm, phải chạm vào đâu để nó làm việc ở các điểm này. Script test không tự tính lại khoảng lệch: `g.over`, `g.overAll` cho điểm, `g.wipe` cho một nhát vuốt.
- **Dụng cụ không bao giờ bị con vật che** (26-12-2026, người dùng báo que bông chìm vào chân mèo, tuýp thuốc nằm sau lưng). Mọi dụng cụ được vẽ ở chỗ gần mắt hơn `NEAR` 0,25 quãng đường tới camera và nhỏ đi đúng bấy nhiêu: trên màn hình y hệt, nhưng cả con vật và thành bồn nằm phía sau. Chỉ hình vẽ dời đi: `box.position`, `nozzle`, `lens` vẫn là chỗ thật trên lông. Kiểm bằng `tests/qa/sunk.mjs` (phần dụng cụ bị che, tính theo điểm ảnh; đạt khi không quá 12%).
- Dụng cụ mới thuộc các kiểu trên: thêm một dòng vào `HELD` (`aim.ts`) và `HELD_ICON` (`ui/hand.ts`); có cán xoay thì thêm `turn` trong `HOLD` (`toolbox.ts`).

## 21. Thú mới: mỗi con một dáng, mỗi con một kiểu lông (M10, 26-12-2026)

Người dùng chơi tới level 20: "các con vật na ná nhau. cần bổ sung nhiều động vật hơn, nhiều loại lông hơn, hiện tại nhìn cứ giống 1 kiểu vậy".
Hiện trạng: sáu loài nhưng chỉ có bốn model (`pug` mượn `puppy`, `fox` mượn `kitten`), cả bốn cùng dáng ngồi, cùng thân, cùng một kiểu lông.

### Danh sách

| `<id>` | Con gì | Kiểu lông (`hide`) | Dáng, nhìn từ camera | Đợt |
|---|---|---|---|---|
| `puppy`, `kitten`, `bunny`, `panda` | bộ 1, giữ nguyên | `plush` | ngồi như gấu bông | có sẵn |
| `golden` | cún golden, file `art/pets_v2/glb/puppy.glb` | `groomed` | ngồi chống hai chân trước | có sẵn |
| `tabby` | mèo mướp, file `art/pets_v2/glb/kitten.glb` | `groomed` | ngồi thẳng, đuôi quấn chân | có sẵn |
| `lamb` | cừu con | `curly`: len xoăn từng lọn, mặt và chân lông sát | nằm gập chân, thân như đám mây, bề ngang lớn hơn chiều cao | 1 |
| `hedgehog` | nhím con | `spines` ở lưng và trán, bụng và mặt `velvet` | ngồi, thân tròn như quả bóng, gai toả thành vành sau đầu | 1 |
| `turtle` | rùa con | `skin`: da trơn và mai bóng, không lông | bò bốn chân, hơi nghiêng 3/4, mai vòm cao hẳn sau đầu | 1 |
| `penguin` | cánh cụt con | `down`: lông tơ mịn, bụng trắng bóng | đứng, thân quả trứng, hai cánh, bàn chân màng | 2 |
| `shihtzu` | chó lông dài | `long`: lông thẳng rủ chạm đất, mái che mắt, túm tóc trên đầu | ngồi, lông phủ kín chân thành hình chuông | 2 |
| `pug` | cún pug, thay model mượn | `velvet`: lông ngắn sát, da nhăn | ngồi bệt, ngực rộng, mõm tẹt, đuôi xoắn | 2 |
| `fox` | cáo, thay model mượn | `groomed`, đuôi rất xù | ngồi thon, mõm nhọn, đuôi to ôm sang bên | 2 |

**Điều kiện đạt:** tô đen cả mười ba con, đặt cạnh nhau, vẫn gọi đúng tên từng con. Đổi hết về một màu xám, vẫn phân biệt được tám kiểu lông. Không con nào dùng lại thân, chân hay mắt của con khác.

### Quy ước model (mục 3 và 12 vẫn đúng, thêm các điều sau)

- Mức thực tế và cỡ mắt nằm giữa bộ 1 và bộ 2: giải phẫu đúng loài như bộ 2, mắt to và mặt dễ thương gần bộ 1, để đứng cạnh cả hai bộ vẫn hợp.
- Thân, đầu và mọi chỗ có thể bẩn, ướt, có bọt, có vết đều dùng material **`fur`**, kể cả da rùa và mai rùa. Độ dài lông nằm ở kênh A, da trơn là A = 0. Nhờ vậy bùn, bọt, nước và vết thương dùng chung một shader.
- Gai nhím: hình khối thật (nón 5 cạnh), primitive riêng, material `spine`, có `COLOR_0`; tối đa 420 gai. Da dưới gai vẫn là `fur` lông ngắn. Gai nằm trong `body` và `head`, không có node riêng.
- Mai rùa nằm trong `body`; vân mai ghi ở kênh R, viền mai ở kênh G. Chỗ cao nhất của mai phải thấy rõ từ camera, đủ một vùng rộng khoảng 0,45 cho trò ghép mảnh mai. Thêm empty `a_shell` ở giữa vùng đó, +Z hướng ra ngoài mai.
- Loài không có tai (`penguin`, `turtle`): `ear_L`, `ear_R` là empty không có mesh. `arm_*` là cánh hoặc chân trước. Mỏ dùng material `beak`, ba cái miệng vẫn là `mouth_smile`, `mouth_open`, `mouth_sad`.
- `_GROOM` bắt buộc với `groomed`, `long`, `curly`, `velvet`, `down`.
- Mỗi file tối đa 15.000 tam giác, **380 KB**. Bề ngang tối đa 1,3 để lọt trong bồn và trên bàn khám. Chiều cao theo loài, từ 0,7 đến 1,2.
- Script `art/blender/pet3_<id>.py`, xuất ra `art/pets_v3/glb/<id>.glb`, ảnh ở `art/pets_v3/renders/`. Chỉ producer chép vào `src/assets/pets/`. Không sửa, không ghi đè model và script của bộ 1 và bộ 2.

### Quy ước code

- `src/data/species.ts` thêm `hide` cho mỗi loài: `plush | groomed | curly | long | velvet | down | spines | skin`. Shader chọn kiểu lông theo `hide`, không theo tên loài.
- Bảy trạng thái đang có (bụi, bùn, bọt, ướt, khô dần, rối, vết thương vẽ trong da) phải đọc được trên **cả tám** kiểu.
- Phần tắm: bộ phận không có mesh thì không đòi. Tai, chân bị lông dài che thì tính theo chỗ nhìn thấy.
- GLB không có `_GROOM` thì giữ đúng cách vẽ cũ.

## 22. Nén model lúc build (M10, 26-12-2026)

Mười ba loài làm bản build phình lên 11,5 MB. Mọi `.glb` nay được nén khi vào `dist/index.html`: 8,66 MB thành 3,35 MB, cả game còn 6,4 MB.
File trong `src/assets/` giữ nguyên bản artist xuất ra. Không nén tay, không đổi bước xuất trong Blender.

### Cách chạy

- `npm run build` tự nén, không có bước nào phải nhớ. `npm run dev` đọc thẳng file `.glb` gốc.
- `build/pack.mjs` (plugin Vite `pack-models`) nén; `src/core/unpack.ts` mở ra lại đúng một file `.glb` trong bộ nhớ: cùng JSON, cùng bố cục, cùng kiểu số.
  Chỉ giá trị bị làm tròn, nên `GLTFLoader` và mọi chỗ đọc model không cần biết gì.
- Mỗi loại số được làm tròn vừa đủ, đổi thành hiệu với số đứng trước, tách byte thấp và byte cao, rồi deflate cả file một lần. Ảnh JPEG giữ nguyên từng byte.
- Mở nén bằng JavaScript thuần (`fflate` có sẵn trong three): WebView của app có thể không có WebAssembly hay `DecompressionStream`. Mỗi con mất vài mili giây trên máy bàn; chưa đo trên điện thoại.

### Chỗ sửa

| Muốn | Sửa |
|---|---|
| Làm tròn mịn hơn hay thô hơn | `GRID`, `NORMAL`, `GROOM`, `COLOR`, `LENGTH`, `UV` ở đầu `build/pack.mjs` |
| Thêm một loại thuộc tính cần làm tròn riêng | nhánh `if` theo tên trong `pack()`; bên kia `as` trong `unpack.ts` |
| Thêm file `.glb` mới | chỉ thêm tên vào `src/core/assets.ts`. Thuộc tính lạ kiểu số nguyên vẫn được nén, kiểu số thực thì đi kèm nguyên vẹn |

### Cách kiểm

- `node tests/pack.mjs`: nén rồi mở từng model, so với bản gốc, in sai số lớn nhất và số byte. Phải kết thúc bằng `all good`. Chạy lại mỗi khi có model mới hoặc sửa một trong hai file trên.
- Nhìn bằng mắt: `COATS_PACK=1 node tests/qa/coats.mjs shot <tên> "<query>"` chụp bảng lông bằng model đã nén, so với ảnh không có `COATS_PACK` (script này chạy bên trong `falcon-browser cdp --`).

### Bẫy

- **Độ dài lông (`COLOR_0.a`).** Code hỏi "lông ngắn hơn 0,1 không", "0,25 không". Làm tròn không được đẩy đỉnh nào qua mốc như vậy: `pack.mjs` giữ nguyên bên của mọi mốc 0,05. Đặt mốc mới không chia hết cho 0,05 thì thêm vào `STEPS`.
- **Khe giữa hai bộ phận.** Vị trí được làm tròn theo toạ độ cả con, không theo node, nên cổ và vai vẫn khít. Node có xoay hoặc phóng to thì không cộng được vị trí, mép của nó có thể hở: xuất model với xoay và tỉ lệ đã áp vào lưới.
- **Vector bằng 0** trong `_GROOM` và `NORMAL` có mã riêng, mở ra vẫn là 0. Đừng dùng vector 0 để đánh dấu điều gì khác.
- Số trong `.glb` đã mở không trùng từng bit với bản gốc. Đừng so đỉnh bằng `===`; hai đỉnh trùng nhau trong bản gốc thì vẫn trùng nhau sau khi mở.
- Thứ còn nặng nhất trong bản build là ảnh JPEG của phòng, nén model không làm nhỏ thêm. Hiện để nguyên.

## 23. Việc chăm sóc nhỏ: giao diện `Job` (M10, 26-12-2026)

Mười chín loại vết cũ dùng chung vài cử chỉ (chà, giữ, gắp), luật nằm trong `src/tools/*`, hình nằm trong `src/pet/looks.ts`. Việc nhỏ thì mỗi việc có **cử chỉ riêng, hình riêng, phản ứng riêng**, nên mỗi việc là một file trong `src/play/jobs/`, làm theo giao diện `Job` (`job.ts`). Luật chung (dụng cụ nào đúng, sai mất gì, khi nào xong level, bài học đầu tiên) vẫn ở `level.ts`; file việc nhỏ không tự trừ điểm và không tự đổi stage.

| Loại | File | Stage và dụng cụ (`care.ts`) | Cử chỉ (`do`) | Xong khi |
|---|---|---|---|---|
| `stuck` | `bucket.ts` | `jammed`, `wobbly`: `glove` | `wiggle`, rồi `tug` lên | đổi bên `WIGGLE_COUNT` lần thì xô lỏng, nhấc `BUCKET_LIFT_PX` |
| `sand_ear` | `sand.ts` | `sandy`: `glove` | `tip` | tai nghiêng đủ, giữ cộng dồn `EAR_POUR_SEC` |
| `quill` | `quill.ts` | `stuck`: `tweezers` | `tug` dọc theo gai | kéo `QUILL_PX`, lệch không quá `QUILL_OFF_DEG` |
| `shed` | `shed.ts` | `shedding`: `brush` | `line` từ trên xuống | `SHED_STROKES` nhát, mỗi nhát `SHED_PX` |
| `ice` | `ice.ts` | `frozen`: `dryer` | `hold` | mỗi mặt băng `MELT_SEC` |
| `rinse` | `rinse.ts` | `stained`: `shower`, `wet`: `dryer` (da trơn chỉ có bước đầu) | `sweep` | `STAIN_ENOUGH` phần nhìn thấy đã sạch, đã khô |
| `cough` | `cough.ts` | `wheezy`: `mist` | `breathe` | `BREATHS` nhịp áp mặt nạ đúng lúc hít vào |
| `dull_shell` | `polish.ts` | `dull`: `polish` | `circle` | mỗi ô mai `POLISH_TURNS` vòng |

Mọi con số nằm trong `balance.ts`, đoạn "Việc chăm sóc nhỏ".

### Mỗi việc phải có gì

`Job` là một `Look` (`redraw()` khi đổi stage hay tiến độ, `update(dt)` mỗi khung hình ở mọi phase) cộng thêm:

| Thành phần | Nghĩa |
|---|---|
| `at(out)` | Điểm phải chạm kế tiếp, tọa độ thế giới. `Ailment.world()` trả về điểm này, nên vòng sáng, bong bóng nghĩ, tia sáng và `state().screen` tự theo |
| `reach(c, t)` | Số px từ chỗ dụng cụ làm việc tới điểm đó, `null` khi ngoài tầm. Đây là bài kiểm tra tầm duy nhất: `play/reach.ts` hỏi thẳng nó |
| `work(c, t, dt)` | Đúng dụng cụ, đúng chỗ. Trả về `true` khi khung hình này có ích (không bị tính là làm sai). Tự ghi `a.progress`, `a.count`; đủ thì gọi `c.finish(a)` một lần |
| `holding?` | Ngón đã nắm vật: phần còn lại của cú chạm thuộc về việc này, dù ngón đi đâu |
| `help?(c, t, skin, dt)` | Chỉ cho dụng cụ cầm ở cán (`isHeld`): ngón vuốt đúng chỗ mà nước, gió rơi chỗ khác. `skin()` là điểm da ngay dưới ngón. Gọi sau `work`, từ `follow()` trong `level.ts` (mục 20) |
| `release?(c)` | Ngón nhấc lên hoặc đổi dụng cụ. Vật phải tự về chỗ cũ, tiến độ đã có thì giữ |
| `tick?(c, dt, inHand)` | Mỗi khung hình trong level, kể cả khi không ai chạm (thú run, ho, cát rỉ) và khi vết còn chờ lượt sau, nên tự xét `a.open`. `inHand`: người chơi đang cầm đúng dụng cụ, lúc này chỗ còn sót mới sáng viền (`Glow`) |
| `show(c, path)` | Đổ đường đi của dụng cụ vào `path` (x, y, x, y... tính bằng px CSS) và trả về một động tác trong `ACTS` (`src/data/gestures.ts`). Tay hướng dẫn diễn theo đúng đường này, script test cũng đi theo đúng đường này. Không cộng khoảng lệch của mục 20: nơi gọi tự đổi sang chỗ của ngón |
| `beat?()` | 0..1 trong một nhịp, cho cử chỉ phải theo nhịp của thú (`breathe`) |
| `missing()` | Còn thiếu gì, mỗi thứ một dòng ngắn: `['wiggle', 'wiggle', 'lift']`, `['plate 3 40%']`. Test dựa vào độ dài mảng để biết đã xong thêm một phần |
| `dispose?()` | Trả lại vật liệu tự tạo. Hình tự dựng thì gắn `userData.own` |

Quy ước trong việc nhỏ:
- Không cấp phát trong `work`, `tick`, `update`, `show`: dùng vector ở đầu file, `Pulse` và `Beat` (`tools/common.ts`) để rải hạt và tiếng theo nhịp.
- Phản ứng của thú đi qua `pet.hold`, `pet.do(...)`, `pet.glance(...)`. Thú không được trông đau.
- `a.flash` và `a.bump` do luật chung đặt (gợi ý, chạm nhầm). `update` phải cho thấy cả hai, nếu không thì gợi ý không trỏ vào đâu.
- Sáng viền chỗ còn sót: `Glow` (`glow.ts`), màu hổ phách như chỗ tắm còn sót. Đống cát: `makeHeap` (`heap.ts`).

### Móc vào đâu

- `makeJob(a, pet)` (`jobs/index.ts`) là chỗ duy nhất nối loại vết với file. `Ailment` gọi nó lúc tạo; có `Job` thì `Job` cũng là `look`, không có thì dùng `makeLook` như cũ.
- Dụng cụ chỉ có việc nhỏ để làm (`glove`, `polish`, `mist`): `new JobTool(play)` trong `level.ts`, `play` là trò vô hại khi chạm chỗ không có gì. Dụng cụ có sẵn việc khác: `brush`, `shower`, `dryer` gọi `doJobs(...)` trước rồi bỏ qua `a.job` trong vòng lặp của mình; `tweezers` chuyển thẳng trong `pick.ts`.
- Phần `Pet` mở ra cho việc nhỏ: `solids` (vật cứng đứng trước thú, tia chạm phải nó trước), `blind` (đầu bị che, giấu cả mặt), `lungs` (0..1, nhịp thở do việc quyết định; `null` là thú tự thở), `cold`, `bristle` (gai xù), `fixed` (tay hoặc chân đứng yên), `stain(...)`, `shine()`, `nap.pressAt(...)` (ép lông rạp quanh một chỗ).
- Phần `Toolbox` mở ra: `cling` (dụng cụ bám vào một điểm), `air` và `fog` (túi khí và hơi mờ của mặt nạ).

### Kênh thứ tư của `aBath` trên rùa

`aBath` có bốn kênh cho mỗi đỉnh: bụi, xà phòng, nước, độ xù. Da trơn (`hide: 'skin'`) không có lông để xù, nên kênh thứ tư của nó nói **ô mai này còn xỉn bao nhiêu** (1 xỉn, 0 bóng).

- `src/pet/shine.ts` chia mai thành năm ô theo rãnh tối giữa các ô, mỗi đỉnh nhớ mình thuộc ô nào, rồi ghi kênh này. Shader đọc ở `vFlow.x`.
- `uDull.x` = 1 thì shader mới coi kênh này là độ xỉn; `uDull.y` là mức các ô còn xỉn gọi người chơi (viền hổ phách).
- Ba nơi cùng ghi một `aBath`: `pet/bath.ts` (tắm), `pet/stain.ts` (`rinse`), `pet/shine.ts` (`dull_shell`). Vì vậy **mỗi bé chỉ một trong ba**: không `rinse` cùng `bath`, không hai `rinse`, không `dull_shell` cùng `bath`. `rinse` với `dull_shell` thì được: `stain.ts` chỉ đụng tới kênh thứ tư ở chỗ lông đang xù, mà da trơn không bao giờ xù. `tests/m10/check.mjs` bắt cả ba lỗi.

- Bụi là `uDust.rgb`: nâu như cũ (`DUST` trong `fur.ts`), trừ bộ lông có `dust` trong `data/coats.ts` (cún đỏ, cừu ca cao: xám sáng, để thấy rõ trước và sau tắm). `uDust.w` = 1 khi `rinse` có `grit`: shader vẽ hạt tròn trên ngọn lông và một lớp phấn mỏng thay cho mảng màu đặc, `stain.ts` cho mép rộng hơn. Phần phải rửa (mức 0.5) không đổi.

### `state().job` và `state().peek`

- `state().ailments[i].job` có khi vết là việc nhỏ và chưa xong: `{ missing, do, path }`. `missing` là `missing()`; `do` là `HandKind`; `path` là đường của **ngón** (đã tính mục 20), tọa độ 0..1 như mọi điểm khác trong `state()`. Script test không cần biết việc đó là gì: `chore(id)` trong `tests/qa/lib.mjs` đọc `do`, đi theo `path`, đọc lại sau mỗi đoạn.
- `state().peek` là danh sách vết nằm dưới lớp che, kèm `shown` 0..1: nhìn thấy rõ tới đâu, kể cả khi chưa được chạm. Vết dưới bùn đất của `bath` rõ dần theo bọt và nước. Vết dưới xô (`appears` trỏ vào `stuck`) có sẵn ở đó từ đầu với cỡ thật (`lit` = 1), nên nhấc xô lên là thấy, không nảy ra. `tests/qa/unveil.mjs` chụp cả lượt tắm và đo bước nhảy lớn nhất của `shown`.

### Thêm một việc mới

1. `docs/M10_DESIGN.md` có luật và số trước. Chọn cử chỉ có sẵn trong `HandKind`; chỉ thêm cử chỉ mới khi thật sự khác tay.
2. `levels.ts`: thêm vào `AilmentType` (dụng cụ mới thì cả `ToolId`). `care.ts`: `StageId`, `STEPS`, chỗ nào là vô hại (`HARMLESS`), có đau không (`HURTS`).
3. `jobs/<tên>.ts` viết lớp `implements Job`, thêm một dòng vào `makeJob`.
4. `ailments.ts`: `LIFT`, và `ROOM` nếu cần chỗ phẳng. Có `tint` thì thêm màu gốc vào `PLAIN` (`dye.ts`). `hints.ts`: thêm vào `OWN` để có bài hướng dẫn riêng. `balance.ts`: số. `audio.ts`: tiếng, đoạn "small jobs".
5. Dụng cụ mới: `HOLD` (`toolbox.ts`), node `tool_<id>` trong `tools_m10.glb`, icon khay; cầm lệch khỏi ngón thì `HELD` (`aim.ts`) và `HELD_ICON` (`hand.ts`). Vật có phần chuyển động riêng: thêm tên phần vào `NODE_PARTS` (`props.ts`).
6. Cử chỉ mới: `HandKind`, `ACT`, và `RING` nếu nó đứng yên một chỗ (`ui/hand.ts`); một nhánh trong `chore` (`tests/qa/lib.mjs`).
7. Icon nhiệm vụ `q_<loại>.webp`, 128 px.
8. `tests/trial_jobs/levels.ts`: ít nhất hai level thử, trên hai loài khác hẳn nhau. Các level này chỉ vào bản dựng thử, không bao giờ vào `dist/`.
9. `tests/m10/rules.mjs`: dụng cụ, số giây; `check.mjs`: luật xếp cặp nếu việc mới dùng chung tài nguyên với việc khác.

### Kiểm

```
npx vite build --config tests/trial_jobs/vite.config.mjs --outDir <chỗ tạm>
QA_FILE=<chỗ tạm>/index.html LEVELS=1,2      node "<skill>/tools/falcon-browser.mjs" cdp -- node tests/qa/jobs.mjs
QA_FILE=<chỗ tạm>/index.html LEVELS=2        node "<skill>/tools/falcon-browser.mjs" cdp -- node tests/qa/jobs_robust.mjs
node tests/m10/check.mjs
```

`jobs.mjs` chơi hết level thử ở 360×640 và 844×390, chụp đầu, giữa, xong; mỗi việc phải dưới 9 giây (`dull_shell` dưới 13). `jobs_robust.mjs` làm những điều không ai hướng dẫn: để yên, sai dụng cụ, buông giữa chừng, xoay máy.
