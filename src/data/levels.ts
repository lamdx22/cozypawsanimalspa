// FINAL and EARLIER are copied from docs/M10_LEVELS.md: change them there, then run `node tests/m10/copy.mjs`.
// An ailment or a tool can stand here before it has code, as long as WAITING at the end names it: `node tests/check_levels.mjs` sees to that.
import type { PuzzleDef, PuzzleKind } from './puzzles';

export type PetId = 'puppy' | 'pug' | 'kitten' | 'bunny' | 'panda' | 'fox' | 'golden' | 'tabby' | 'lamb' | 'hedgehog' | 'turtle' | 'penguin' | 'shihtzu';
export type PartId = 'head' | 'body' | 'arm_L' | 'arm_R' | 'leg_L' | 'leg_R' | 'ear_L' | 'ear_R' | 'eye_L' | 'eye_R';
/** Tên icon trong src/assets/icons; node 3D là 'tool_' + id. */
export type ToolId =
  | 'tweezers' | 'sponge' | 'scrubber' | 'shower' | 'dryer' | 'bandage' | 'brush' | 'treat'
  | 'cotton' | 'ointment' | 'icepack' | 'xray' | 'wrap' | 'thermometer' | 'syrup' | 'stethoscope' | 'eyedrops' | 'magnifier'
  | 'glove' | 'clipper' | 'polish' | 'mist' | 'ribbon';
export type AilmentType =
  | 'bath' | 'mud' | 'grime' | 'goo' | 'leaf' | 'thorn' | 'burr' | 'scratch' | 'tangle' | 'flea'
  | 'cut' | 'sting' | 'bump' | 'rash' | 'fracture' | 'fever' | 'tummy' | 'red_eye' | 'splinter'
  | 'rinse' | 'stuck' | 'sand_ear' | 'quill' | 'shed' | 'ice' | 'cough' | 'dull_shell'
  | 'vines' | 'fleece' | 'shell' | 'locket' | 'film' | 'gash';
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
  /** Màu chính của leaf, mud, grime, goo, rinse, film khi chuyện nói tới một chất cụ thể (cát, sơn, caramel), dạng '#rrggbb'. Bỏ trống là màu gốc. */
  tint?: string;
  /** Câu đố. `vines`, `shell`, `locket` luôn có; `germ`, `bones`, `mix` là một bước thêm vào vết có sẵn. */
  puzzle?: PuzzleDef;
  /** splinter: đã lộ sẵn, không phải soi. */
  found?: true;
  /** quill: vật cắm trên gai. */
  look?: 'apple' | 'leaf' | 'paper';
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

/** Nội dung tạm của một level (đếm từ 1), từ trước khi xong bước `before` (docs/M10_LEVELS.md mục 1). */
export interface EarlierDef { level: number; before: number; def: LevelDef }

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
  { part: 'body', dir: [0, -0.2, 0.98] },
  { part: 'arm_R', dir: [0, 0.1, 1] },
  { part: 'leg_L', dir: [0.35, 0.4, 0.85] },
  { part: 'head', dir: [-0.5, 0.72, 0.48] },
];

/** Khi xong đợt 1 của M10. */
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
    pet: 'panda', name: 'Bao', coat: 'classic', accessory: 'acc_collar', drain: 0.0059,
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
    pet: 'pug', name: 'Dumpling', coat: 'fawn', accessory: 'acc_bow', drain: 0.006,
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
    pet: 'fox', name: 'Maple', coat: 'red', accessory: 'acc_flower', drain: 0.007,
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
    pet: 'golden', name: 'Peanut', coat: 'honey', accessory: 'acc_leafhat', drain: 0.0052,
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
    pet: 'tabby', name: 'Pepper', coat: 'silver', accessory: 'acc_partyhat', drain: 0.008,
    story: {
      chapter: 1,
      call: 'Pepper hid at the top of a tall tree. Then the branch went CRACK!',
      hello: 'Easy now. Leaves first, then that paw!',
      ending: 'A heart sticker for a brave cat! Who is in the log?',
    },
    quests: [
      { text: 'Clear leaves and thorns', icon: 'leaf', ids: [0, 1, 2] },
      { text: 'Help his hurt paw', icon: 'fracture', ids: [3] },
      { text: 'Cover the scratches', icon: 'scratch', ids: [4, 5] },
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
        station: 'clinic', tray: ['xray', 'wrap', 'bandage'],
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
    pet: 'hedgehog', name: 'Domino', coat: 'brown', accessory: 'acc_crown', drain: 0.0121,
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
    pet: 'lamb', name: 'Daisy', coat: 'blackface', accessory: 'acc_bow', drain: 0.0092,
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
          { type: 'splinter', part: 'body', dir: [-0.57, -0.21, 0.79], found: true, appears: 0 }, // 1, cần đo
          { type: 'splinter', part: 'body', dir: [0.4, -0.21, 0.89], found: true, appears: 0 }, // 2, cần đo
          { type: 'splinter', part: 'body', dir: [0.79, -0.41, 0.46], found: true, appears: 0 }, // 3, cần đo
          { type: 'scratch', part: 'body', dir: [-0.19, -0.41, 0.89], appears: 0 }, // 4, cần đo
        ],
      },
    ],
  },
  // 11. Dạy: kẹo nhầy: xối mềm -> kéo dãn. Spa không tắm
  {
    pet: 'pug', name: 'Pudding', coat: 'apricot', accessory: 'acc_leafhat', drain: 0.0067,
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
    pet: 'fox', name: 'Rusty', coat: 'amber', accessory: 'acc_crown', drain: 0.0068,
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
    pet: 'bunny', name: 'Cocoa', coat: 'agouti', accessory: 'acc_flower', drain: 0.0078,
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
    pet: 'kitten', name: 'Smokey', coat: 'gray_tabby', accessory: 'acc_leafhat', drain: 0.0089,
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
          { type: 'rinse', part: 'head', dir: [0, 0.8, 0.6], tint: '#B07A34', appears: 2 }, // 3
        ],
      },
    ],
  },
  // 15. Dạy: Ghép mảnh mức 1 trên mai, rồi cục u: giữ yên túi đá. Từ bước 5
  {
    pet: 'turtle', name: 'Brownie', coat: 'sea', accessory: 'acc_bow', drain: 0.0108,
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
    pet: 'lamb', name: 'Noodle', coat: 'cocoa', accessory: 'acc_partyhat', drain: 0.0056,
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
    pet: 'golden', name: 'Scout', coat: 'red', accessory: 'acc_bow', drain: 0.006,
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
    pet: 'shihtzu', name: 'Momo', coat: 'gold', accessory: 'acc_flower', drain: 0.0121,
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
          { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] }, // 2, cần đo
          { type: 'burr', part: 'leg_R', dir: [0, 0, 1] }, // 3, cần đo
          { type: 'tangle', part: 'ear_L', dir: [0, 0.2, 0.98] }, // 4
          { type: 'tangle', part: 'body', dir: [0, 0, 1] }, // 5
        ],
      },
    ],
  },
  // 19. Mới: bóc lớp sơn khô, mỗi miếng một màu, rồi nhỏ mắt. Từ bước 6
  {
    pet: 'tabby', name: 'Luna', coat: 'ginger', accessory: 'acc_partyhat', drain: 0.0091,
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
          { type: 'film', part: 'head', dir: [0, 0.8, 0.6], tint: '#2F7BD9' }, // 0, cần đo
          { type: 'film', part: 'body', dir: [0, 0, 1], tint: '#8A4FD0' }, // 1, cần đo
          { type: 'film', part: 'arm_L', dir: [0.25, -0.41, 0.88], tint: '#17A398' }, // 2, cần đo
          { type: 'film', part: 'leg_R', dir: [-0.35, 0.4, 0.85], tint: '#E0408F' }, // 3, cần đo
          { type: 'red_eye', part: 'eye_L', dir: [0, 0, 1] }, // 4
          { type: 'red_eye', part: 'eye_R', dir: [0, 0, 1] }, // 5
        ],
      },
    ],
  },
  // 20. Mới: đồ cắm trên gai, kéo xuôi chiều gai. Từ bước 2
  {
    pet: 'hedgehog', name: 'Juniper', coat: 'chestnut', accessory: 'acc_crown', drain: 0.0086,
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
          { type: 'quill', part: 'head', dir: [-0.75, 0.6, 0.3], look: 'apple' }, // 0, cần đo
          { type: 'quill', part: 'head', dir: [0, 0.95, 0.3], look: 'paper' }, // 1, cần đo
          { type: 'quill', part: 'head', dir: [0.75, 0.6, 0.3], look: 'leaf' }, // 2, cần đo
          { type: 'quill', part: 'body', dir: [-0.95, 0.1, 0.3], look: 'leaf' }, // 3, cần đo
          { type: 'quill', part: 'body', dir: [0.95, 0.1, 0.3], look: 'apple' }, // 4, cần đo
          { type: 'splinter', part: 'body', dir: [0, 0.15, 1], appears: 4 }, // 5
          { type: 'bump', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 6
        ],
      },
    ],
  },
  // 21. Ghép xương mức 2, sau khi soi X-quang. Từ bước 5
  {
    pet: 'penguin', name: 'Bobo', coat: 'gray', accessory: 'acc_leafhat', drain: 0.0083,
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
    pet: 'pug', name: 'Bean', coat: 'silver', accessory: 'acc_flower', drain: 0.0105,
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
    pet: 'bunny', name: 'Mochi', coat: 'dutch', accessory: 'acc_bow', drain: 0.0069,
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
  // 24. Gỡ dây mức 3: dây đèn. Từ bước 3
  {
    pet: 'puppy', name: 'Sunny', coat: 'cream', accessory: 'acc_crown', drain: 0.0108,
    story: {
      chapter: 3,
      call: 'Sunny pulled the parade cart. Downhill. Very, very fast!',
      hello: 'Is that Sunny or a string of lights?',
      ending: 'The parade glows! And L. writes: "Look for my light!"',
    },
    quests: [
      { text: 'Untangle the lights', icon: 'vines', ids: [0] },
      { text: 'Cool the sore bump', icon: 'bump', ids: [1] },
      { text: 'Care for the scrape', icon: 'cut', ids: [2] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['tweezers', 'icepack', 'cotton', 'ointment', 'bandage'],
        ailments: [
          { type: 'vines', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'vines', hard: 3 } }, // 0
          { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] }, // 1
          { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
        ],
      },
    ],
  },
  // 25. Mới: khép vết rách bằng ruy băng. Vết nằm dưới lớp len. Từ bước 6
  {
    pet: 'lamb', name: 'Snowball', coat: 'cream', accessory: 'acc_partyhat', drain: 0.0068,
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
          { type: 'gash', part: 'body', dir: [0.76, -0.3, 0.55], appears: 2 }, // 3
          { type: 'scratch', part: 'body', dir: [-0.4, -0.3, 0.86], appears: 2 }, // 4
        ],
      },
    ],
  },
  // 26. Mới: đánh bóng mai. Bùn, xối mai, bóc vảy cũ, rồi mới bóng được. Từ bước 6
  {
    pet: 'turtle', name: 'Olive', coat: 'moss', accessory: 'acc_leafhat', drain: 0.0072,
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
          { type: 'mud', part: 'body', dir: [0, 0.15, 1], tint: '#4A6282' }, // 0, cần đo
          { type: 'mud', part: 'head', dir: [0, 0.8, 0.6], tint: '#4A6282' }, // 1
          { type: 'rinse', part: 'body', dir: [0, 0, 1], tint: '#4A6282' }, // 2
          { type: 'film', part: 'body', dir: [0.48, 0.59, 0.65], tint: '#E9DDC0' }, // 3, cần đo
          { type: 'film', part: 'body', dir: [-0.39, 0.62, 0.68], tint: '#E9DDC0' }, // 4, cần đo
          { type: 'dull_shell', part: 'body', dir: [0, 0, 1] }, // 5
        ],
      },
    ],
  },
  // 27. Mới: sấy tan tảng băng quanh chân. Tìm bệnh mức 2. Từ bước 3
  {
    pet: 'penguin', name: 'Truffle', coat: 'cocoa', accessory: 'acc_collar', drain: 0.0112,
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
  // 28. Rửa bụi than trên mặt, rồi mới biết trong bụng toàn tuyết. Từ bước 2
  {
    pet: 'panda', name: 'Bamboo', coat: 'cocoa', accessory: 'acc_partyhat', drain: 0.0065,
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
      { text: 'Bring down her fever', icon: 'fever', ids: [4] },
    ],
    visits: [
      {
        station: 'spa', tray: ['tweezers', 'shower', 'dryer'],
        ailments: [
          { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] }, // 0
          { type: 'burr', part: 'leg_R', dir: [0, 0, 1] }, // 1
          { type: 'rinse', part: 'head', dir: [0, 0.8, 0.6], tint: '#232227' }, // 2
        ],
      },
      {
        station: 'clinic', tray: ['stethoscope', 'thermometer', 'syrup'],
        ailments: [
          { type: 'tummy', part: 'body', dir: [0.15, -0.1, 1], appears: 2 }, // 3
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 2 }, // 4
        ],
      },
    ],
  },
  // 29. Mới: ho: giữ mặt nạ hơi ấm theo nhịp thở. Băng bột là món thừa. Từ bước 2
  {
    pet: 'fox', name: 'Frost', coat: 'arctic', accessory: 'acc_flower', drain: 0.0068,
    story: {
      chapter: 4,
      call: 'Frost saw who holds the light! But first, a giant snowball fight.',
      hello: 'Cough, cough! Frost played too long.',
      twist: { at: 3, say: 'Her nose is cold, but her head is hot!' },
      ending: 'She says the light belongs to a small, happy dog!',
    },
    quests: [
      { text: 'Help her breathe easy', icon: 'cough', ids: [0] },
      { text: 'Cool the sore bumps', icon: 'bump', ids: [1, 2] },
      { text: 'Bring down her fever', icon: 'fever', ids: [3] },
    ],
    visits: [
      {
        station: 'clinic', tray: ['mist', 'icepack', 'wrap', 'thermometer', 'syrup'],
        ailments: [
          { type: 'cough', part: 'head', dir: [0, 0, 1] }, // 0
          { type: 'bump', part: 'arm_R', dir: [0, 0.1, 1] }, // 1
          { type: 'bump', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, // 2
          { type: 'fever', part: 'head', dir: [0, 0.8, 0.6], appears: 0 }, // 3
        ],
      },
    ],
  },
  // 30. Kết: ca lớn nhất, và Ghép mặt dây trái tim mức 3. Từ bước 5
  {
    pet: 'puppy', name: 'Lucky', coat: 'red', accessory: 'acc_crown', drain: 0.004,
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

/** Nội dung tạm, chờ vết và câu đố của các bước sau. `find` lấy mục đầu tiên hợp: đừng đổi thứ tự. */
export const EARLIER: readonly EarlierDef[] = [
  // 9. Domino, hedgehog: bước 1 tới 2
  {
    level: 9, before: 3,
    def: {
      pet: 'hedgehog', name: 'Domino', coat: 'brown', accessory: 'acc_crown', drain: 0.0105,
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
      pet: 'lamb', name: 'Daisy', coat: 'blackface', accessory: 'acc_bow', drain: 0.0094,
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
  // 12. Rusty, fox: bước 1
  {
    level: 12, before: 2,
    def: {
      pet: 'fox', name: 'Rusty', coat: 'amber', accessory: 'acc_crown', drain: 0.0091,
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
  // 12. Rusty, fox: bước 2
  {
    level: 12, before: 3,
    def: {
      pet: 'fox', name: 'Rusty', coat: 'amber', accessory: 'acc_crown', drain: 0.0079,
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
          station: 'clinic', tray: ['stethoscope', 'syrup'],
          ailments: [
            { type: 'tummy', part: 'body', dir: [0.15, -0.1, 1] }, // 0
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
  },
  // 13. Cocoa, bunny: bước 1
  {
    level: 13, before: 2,
    def: {
      pet: 'bunny', name: 'Cocoa', coat: 'agouti', accessory: 'acc_flower', drain: 0.0078,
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
      pet: 'kitten', name: 'Smokey', coat: 'gray_tabby', accessory: 'acc_leafhat', drain: 0.01,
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
      pet: 'turtle', name: 'Brownie', coat: 'sea', accessory: 'acc_bow', drain: 0.0101,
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
      pet: 'golden', name: 'Scout', coat: 'red', accessory: 'acc_bow', drain: 0.0063,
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
      pet: 'shihtzu', name: 'Momo', coat: 'gold', accessory: 'acc_flower', drain: 0.0081,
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
      pet: 'tabby', name: 'Luna', coat: 'ginger', accessory: 'acc_partyhat', drain: 0.0092,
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
      pet: 'hedgehog', name: 'Juniper', coat: 'chestnut', accessory: 'acc_crown', drain: 0.0058,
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
      pet: 'penguin', name: 'Bobo', coat: 'gray', accessory: 'acc_leafhat', drain: 0.0071,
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
      pet: 'penguin', name: 'Bobo', coat: 'gray', accessory: 'acc_leafhat', drain: 0.009,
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
      pet: 'pug', name: 'Bean', coat: 'silver', accessory: 'acc_flower', drain: 0.0105,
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
      pet: 'puppy', name: 'Sunny', coat: 'cream', accessory: 'acc_crown', drain: 0.0073,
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
      pet: 'lamb', name: 'Snowball', coat: 'cream', accessory: 'acc_partyhat', drain: 0.008,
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
      pet: 'lamb', name: 'Snowball', coat: 'cream', accessory: 'acc_partyhat', drain: 0.0069,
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
      pet: 'turtle', name: 'Olive', coat: 'moss', accessory: 'acc_leafhat', drain: 0.0101,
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
      pet: 'turtle', name: 'Olive', coat: 'moss', accessory: 'acc_leafhat', drain: 0.0098,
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
      pet: 'penguin', name: 'Truffle', coat: 'cocoa', accessory: 'acc_collar', drain: 0.0076,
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
      pet: 'penguin', name: 'Truffle', coat: 'cocoa', accessory: 'acc_collar', drain: 0.0094,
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
      pet: 'panda', name: 'Bamboo', coat: 'cocoa', accessory: 'acc_partyhat', drain: 0.007,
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
      pet: 'fox', name: 'Frost', coat: 'arctic', accessory: 'acc_flower', drain: 0.0067,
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
      pet: 'puppy', name: 'Lucky', coat: 'red', accessory: 'acc_crown', drain: 0.0036,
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

/** Việc chưa có trong game. Level nào cần tới một việc ở đây thì chơi nội dung tạm mới nhất không cần tới nó; làm xong việc nào thì xoá tên việc đó. */
export const WAITING: readonly (AilmentType | PuzzleKind)[] = ['dull_shell', 'shell', 'bones', 'locket', 'mix'];
const canPlay = (def: LevelDef): boolean => !def.visits.some((v) => v.ailments.some((a) => WAITING.some((w) => w === a.type || w === a.puzzle?.kind)));
export const LEVELS: readonly LevelDef[] = FINAL.map((def, i) => [def, ...EARLIER.filter((e) => e.level === i + 1).map((e) => e.def).reverse()].find(canPlay) ?? def);
