export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export type FontLoopFilter = 'all' | 'looped' | 'loopless';

export interface FontPickerFilters {
  loop: FontLoopFilter;
  category: string;
  variableOnly: boolean;
}

export interface PlaygroundFontItem {
  slug: string;
  title: string;
  titleThai: string;
  namespace: string;
  type: 'sans-serif' | 'serif' | 'monospace' | 'cursive';
  loop: 'looped' | 'loopless';
  category: string[];
  weights: number[];
  defaultWeight: number;
  variable?: {
    weight?: { min: number; max: number };
    width?: { min: number; max: number };
    only?: boolean;
  };
  external?: boolean;
  previewUrls: string[];
  files: string[];
  staticCssUrl: string;
  variableCssUrl: string;
  popularityScore: number;
}

export interface PlaygroundBlock {
  id: string;
  text: string;
  fontNamespace: string;
  fontSize: number;
  fontWeight: number;
  fontWidth: number;
  italic: boolean;
  textAlign: TextAlign;
  letterSpacing: number;
  lineHeight: number;
  textColor: string;
  bgColor: string;
}

export type StylePresetKind =
  'heading' | 'subheading' | 'paragraph' | 'callout';
export type AddBlockChoice =
  | 'blank'
  | 'thShort'
  | 'thLong'
  | 'enShort'
  | 'enLong'
  | 'banner'
  | 'article'
  | 'articleEn'
  | 'compare';

export interface ColorSwatch {
  value: string;
  label: string;
  labelTh: string;
}

const SHARED_COLOR_SWATCHES: ColorSwatch[] = [
  { value: '#000000', label: 'Black', labelTh: 'ดำ' },
  { value: '#ffffff', label: 'White', labelTh: 'ขาว' },
  { value: '#8b5cf6', label: 'Purple', labelTh: 'ม่วง' },
  { value: '#0ea5e9', label: 'Sky Blue', labelTh: 'ฟ้า' },
  { value: '#2563eb', label: 'Blue', labelTh: 'น้ำเงิน' },
  { value: '#22c55e', label: 'Green', labelTh: 'เขียว' },
  { value: '#facc15', label: 'Yellow', labelTh: 'เหลือง' },
  { value: '#f97316', label: 'Orange', labelTh: 'ส้ม' },
  { value: '#ef4444', label: 'Red', labelTh: 'แดง' },
];

export const TEXT_COLOR_SWATCHES: ColorSwatch[] = [
  { value: '', label: 'Default', labelTh: 'ค่าเริ่มต้น' },
  ...SHARED_COLOR_SWATCHES,
];

export const BG_COLOR_SWATCHES: ColorSwatch[] = [
  { value: '', label: 'Default', labelTh: 'ค่าเริ่มต้น' },
  ...SHARED_COLOR_SWATCHES,
];

export type BlockSampleKind = 'thShort' | 'thLong' | 'enShort' | 'enLong';

export const BLOCK_TEXT_SAMPLES: Record<BlockSampleKind, string[]> = {
  thShort: [
    'หมอกจาง ๆ ในยามเช้าเหนือหุบเขา',
    'สายลมเย็นพัดผ่านทุ่งหญ้าสีเขียว',
    'เสียงคลื่นกระทบฝั่งในวันฟ้าใส',
    'กลิ่นกาแฟคั่วสดลอยอบอวลยามบ่าย',
    'แสงแดดอุ่นส่องลอดผ่านม่านหน้าต่าง',
  ],
  thLong: [
    'ขบวนรถไฟสายเหนือค่อย ๆ เคลื่อนตัวออกจากชานชาลาในยามเช้ามืด แสงสีส้มอ่อนของรุ่งอรุณเริ่มทาบขอบฟ้า ทะเลหมอกบาง ๆ ลอยอ้อยอิ่งอยู่เหนือทุ่งนาและทิวเขาไกลสุดสายตา เสียงล้อเหล็กกระทบกับรางดังเป็นทำนองคุ้นเคย ชวนให้ผู้โดยสารที่ยังงัวเงียค่อย ๆ ปรับจังหวะการหายใจให้ช้าลง',
    'ช่วงบ่ายแก่ ๆ ของฤดูฝน เมฆสีเทาเข้มค่อย ๆ เคลื่อนเข้ามาปกคลุมเมือง ไม่นานสายฝนก็โปรยปรายลงมากระทบหลังคาและใบไม้ เสียงน้ำไหลตามรางระบายผสานกับกลิ่นดินชุ่มน้ำ ทำให้หลายคนเลือกหยุดพักจิบเครื่องดื่มอุ่น ๆ ริมหน้าต่างและมองผู้คนกางร่มเดินผ่านไปอย่างไม่เร่งรีบ',
    'ตลาดนัดยามเย็นริมแม่น้ำเริ่มคึกคักทันทีที่ดวงอาทิตย์ลับขอบฟ้า แสงไฟสีเหลืองนวลส่องสว่างตลอดทางเดิน กลิ่นอาหารปรุงสดใหม่หอมกรุ่นลอยไปทั่วบริเวณ ผู้คนหลากวัยต่างพากันแวะชิมของอร่อย พูดคุยแลกเปลี่ยนเรื่องราวในวันธรรมดา ก่อนจะหิ้วถุงขนมกลับบ้านด้วยรอยยิ้ม',
    'เช้าวันเสาร์ที่สวนสาธารณะเต็มไปด้วยความสดชื่น นักวิ่งออกกำลังกายตามเส้นทางรอบสระน้ำ กลุ่มผู้สูงอายุรำไทเก๊กอยู่ใต้ร่มไม้ใหญ่ ส่วนเด็ก ๆ หัวเราะอย่างสนุกสนานในสนามเด็กเล่น นกกระจอกกระโดดไปมาบนสนามหญ้าเพื่อหาอาหารท่ามกลางอากาศเย็นสบายที่ช่วยเติมพลังให้ตลอดทั้งสัปดาห์',
    'การเดินทางไกลไม่ได้หมายถึงการไปให้ถึงจุดหมายเร็วที่สุดเสมอไป บางครั้งความทรงจำที่ดีที่สุดกลับเกิดขึ้นระหว่างทาง เช่น การแวะพักที่ร้านเล็ก ๆ ริมถนน การได้พูดคุยกับคนท้องถิ่น หรือการนั่งชมพระอาทิตย์ตกจากมุมที่ไม่เคยเห็นมาก่อน เรื่องราวเหล่านี้ทำให้ทุกการเดินทางมีความหมายเสมอ',
  ],
  enShort: [
    'The quick brown fox jumps over the lazy dog.',
    'Morning mist drifted softly across the quiet lake.',
    'Warm sunlight streamed through the open window.',
    'Fresh bread cooled gently on the wooden table.',
    'Golden leaves scattered along the winding path.',
  ],
  enLong: [
    'The early train pulled slowly away from the platform as pale orange light began to spread across the horizon. Thin layers of mist hovered over the open fields and distant hills, while the steady rhythm of the wheels against the rails invited sleepy passengers to take a deep breath and watch the day begin.',
    'Late in the afternoon, dark clouds rolled quietly over the town and a gentle rain began to tap against the windowpanes. The scent of wet earth drifted through the air, turning a busy street into a calmer place where people slowed their steps and paused beneath shop awnings to wait out the shower.',
    'By sunset, the riverside market had come alive with warm lanterns and the cheerful hum of evening conversation. Stalls lined the narrow walkway with fresh fruit, sizzling snacks, and handmade treats, drawing neighbors together to share simple meals and catch up on the stories of the week.',
    'Saturday morning at the park felt bright and unhurried. Runners traced the curved path around the pond, friends shared hot coffee on wooden benches, and children chased bubbles across the grass. Even a brief hour outdoors under the shade of tall trees seemed enough to recharge everyone for the days ahead.',
    'A memorable journey is rarely defined by how quickly you reach the destination. More often it is shaped by small detours along the way, like stopping at a quiet roadside bakery, listening to a local story, or watching the sky shift colors from a hillside you had never planned to visit.',
  ],
};

export function pickBlockSample(kind: BlockSampleKind): string {
  const list = BLOCK_TEXT_SAMPLES[kind];
  return list[Math.floor(Math.random() * list.length)] ?? '';
}

export function getPlaygroundFontFamily(namespace: string): string {
  return `'TWF-Play-${namespace}', sans-serif`;
}

export function createBlockId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function clampWeightForFont(
  weight: number,
  font: PlaygroundFontItem,
): number {
  if (font.variable?.weight) {
    const { min, max } = font.variable.weight;
    return Math.min(max, Math.max(min, Math.round(weight)));
  }
  if (font.weights.length === 0) return font.defaultWeight;
  let closest = font.weights[0];
  let bestDiff = Math.abs(weight - closest);
  for (const w of font.weights) {
    const diff = Math.abs(weight - w);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = w;
    }
  }
  return closest;
}

export function getMaxWeightForFont(font: PlaygroundFontItem): number {
  if (font.variable?.weight) {
    return clampWeightForFont(font.variable.weight.max, font);
  }
  if (font.weights.length > 0) {
    return Math.max(...font.weights);
  }
  return font.defaultWeight;
}

export function clampWidthForFont(
  width: number,
  font: PlaygroundFontItem,
): number {
  if (!font.variable?.width) return 100;
  const { min, max } = font.variable.width;
  return Math.min(max, Math.max(min, width));
}

function pickFont(
  fonts: PlaygroundFontItem[],
  preferred: string[],
): PlaygroundFontItem {
  for (const ns of preferred) {
    const found = fonts.find((f) => f.namespace === ns);
    if (found) return found;
  }
  return fonts[0];
}

export function getDefaultFont(
  fonts: PlaygroundFontItem[],
): PlaygroundFontItem {
  return pickFont(fonts, ['NotoSansThai', 'IBMPlexSansThai', 'Sarabun']);
}

export function createNewBlock(
  fonts: PlaygroundFontItem[],
  baseFontNamespace?: string,
): PlaygroundBlock {
  const existingFont = baseFontNamespace
    ? fonts.find((f) => f.namespace === baseFontNamespace)
    : undefined;
  const font = existingFont ?? getDefaultFont(fonts);

  return {
    id: createBlockId(),
    text: '',
    fontNamespace: font.namespace,
    fontSize: 18,
    fontWeight: clampWeightForFont(font.defaultWeight, font),
    fontWidth: clampWidthForFont(100, font),
    italic: false,
    textAlign: 'left',
    letterSpacing: 0,
    lineHeight: 1.6,
    textColor: '',
    bgColor: '',
  };
}

function pickRandomHighlightColors(fallbackBg = '#2563eb'): {
  bgColor: string;
  textColor: string;
} {
  const bgSwatches = BG_COLOR_SWATCHES.filter(
    (s) => s.value !== '' && s.value !== '#ffffff',
  );
  const bgColor =
    bgSwatches[Math.floor(Math.random() * bgSwatches.length)]?.value ??
    fallbackBg;
  const textColor = bgColor === '#facc15' ? '#000000' : '#ffffff';
  return { bgColor, textColor };
}

/**
 * Quick style preset patch — adjusts only size, weight, and colors (keeps fontNamespace).
 */
export function getStylePresetPatch(
  kind: StylePresetKind,
  font: PlaygroundFontItem,
): Partial<PlaygroundBlock> {
  if (kind === 'heading') {
    return {
      fontSize: 42,
      fontWeight: clampWeightForFont(700, font),
      textColor: '',
      bgColor: '',
    };
  }

  if (kind === 'subheading') {
    return {
      fontSize: 22,
      fontWeight: clampWeightForFont(500, font),
      textColor: '',
      bgColor: '',
    };
  }

  if (kind === 'callout') {
    const { bgColor, textColor } = pickRandomHighlightColors('#facc15');
    return {
      fontSize: 18,
      fontWeight: clampWeightForFont(400, font),
      textColor,
      bgColor,
    };
  }

  // paragraph
  return {
    fontSize: 18,
    fontWeight: clampWeightForFont(400, font),
    textColor: '',
    bgColor: '',
  };
}

const COMPARE_SAMPLE_TEXT =
  'เป็นมนุษย์สุดประเสริฐเลิศคุณค่า The quick brown fox 0123456789';

export function createBlocksFromChoice(
  choice: AddBlockChoice,
  fonts: PlaygroundFontItem[],
  baseFontNamespace?: string,
): PlaygroundBlock[] {
  const existingFont = baseFontNamespace
    ? fonts.find((f) => f.namespace === baseFontNamespace)
    : undefined;
  const font = existingFont ?? getDefaultFont(fonts);

  if (choice === 'banner') {
    const { bgColor, textColor } = pickRandomHighlightColors('#2563eb');

    return [
      {
        ...createNewBlock(fonts, font.namespace),
        text: 'สวัสดี',
        fontSize: 64,
        fontWeight: getMaxWeightForFont(font),
        textAlign: 'center',
        textColor,
        bgColor,
      },
    ];
  }

  if (choice === 'article') {
    const longSamples = BLOCK_TEXT_SAMPLES.thLong;
    const headingBlock: PlaygroundBlock = {
      ...createNewBlock(fonts, font.namespace),
      text: pickBlockSample('thShort'),
      ...getStylePresetPatch('heading', font),
    };
    const paragraphBlock1: PlaygroundBlock = {
      ...createNewBlock(fonts, font.namespace),
      text: longSamples[0] ?? pickBlockSample('thLong'),
      ...getStylePresetPatch('paragraph', font),
    };
    const paragraphBlock2: PlaygroundBlock = {
      ...createNewBlock(fonts, font.namespace),
      text: longSamples[1] ?? pickBlockSample('thLong'),
      ...getStylePresetPatch('paragraph', font),
    };
    return [headingBlock, paragraphBlock1, paragraphBlock2];
  }

  if (choice === 'articleEn') {
    const longSamples = BLOCK_TEXT_SAMPLES.enLong;
    const headingBlock: PlaygroundBlock = {
      ...createNewBlock(fonts, font.namespace),
      text: pickBlockSample('enShort'),
      ...getStylePresetPatch('heading', font),
    };
    const paragraphBlock1: PlaygroundBlock = {
      ...createNewBlock(fonts, font.namespace),
      text: longSamples[0] ?? pickBlockSample('enLong'),
      ...getStylePresetPatch('paragraph', font),
    };
    const paragraphBlock2: PlaygroundBlock = {
      ...createNewBlock(fonts, font.namespace),
      text: longSamples[1] ?? pickBlockSample('enLong'),
      ...getStylePresetPatch('paragraph', font),
    };
    return [headingBlock, paragraphBlock1, paragraphBlock2];
  }

  if (choice === 'compare') {
    return Array.from({ length: 3 }, () => ({
      ...createNewBlock(fonts, font.namespace),
      text: COMPARE_SAMPLE_TEXT,
      fontSize: 24,
    }));
  }

  const block = createNewBlock(fonts, font.namespace);
  if (choice === 'blank') {
    return [block];
  }
  return [{ ...block, text: pickBlockSample(choice) }];
}
