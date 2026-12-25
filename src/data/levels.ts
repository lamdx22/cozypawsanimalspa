// Copied from docs/LEVELS.md (blocks 1 and 2). Change the numbers there first.
import type { PuzzleDef } from './puzzles';

export type PetId = 'puppy' | 'pug' | 'kitten' | 'bunny' | 'panda' | 'fox' | 'golden' | 'tabby' | 'lamb' | 'hedgehog' | 'turtle' | 'penguin' | 'shihtzu';
export type PartId = 'head' | 'body' | 'arm_L' | 'arm_R' | 'leg_L' | 'leg_R' | 'ear_L' | 'ear_R' | 'eye_L' | 'eye_R';
/** Tên icon trong src/assets/icons; node 3D là 'tool_' + id. */
export type ToolId =
  | 'tweezers' | 'sponge' | 'scrubber' | 'shower' | 'dryer' | 'bandage' | 'brush' | 'treat'
  | 'cotton' | 'ointment' | 'icepack' | 'xray' | 'wrap' | 'thermometer' | 'syrup' | 'stethoscope' | 'eyedrops' | 'magnifier'
  | 'clipper' | 'glove';
export type AilmentType =
  | 'bath' | 'mud' | 'grime' | 'goo' | 'leaf' | 'thorn' | 'burr' | 'scratch' | 'tangle' | 'flea'
  | 'cut' | 'sting' | 'bump' | 'rash' | 'fracture' | 'fever' | 'tummy' | 'red_eye' | 'splinter'
  | 'vines' | 'fleece' | 'shell' | 'locket';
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
  /** Câu đố: `vines` luôn có; `germ` là một bước thêm vào fever, tummy hoặc rash. */
  puzzle?: PuzzleDef;
  /** splinter: đã lộ sẵn, không phải soi. */
  found?: boolean;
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

export const LEVELS: readonly LevelDef[] = [
  // 1. Dạy: tắm cả người (xà phòng, xả, sấy). Bọt biển cho cả người, bàn chải cho đốm bùn đặc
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
