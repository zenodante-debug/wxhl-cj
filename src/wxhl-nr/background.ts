/** 现世羁绊（角色背景）：从消息 0 的 swipe 数组动态读取背景故事，支持自定义背景与元旦后宫开场白。
 *  swipe 0 = 主开场，1-2 = 系统进程（记忆覆写/陪玩选择），3 起才是背景故事。 */

import {
  extractSafePatchesFromSwipe,
  type InitialRelation,
  type SafePatchOp,
} from './backgroundVars';

export type BackgroundSource = 'preset' | 'custom' | 'harem';
export type ArrivalMode = 'death' | 'usurp' | 'custom';

export interface HaremConfig {
  characters: Array<{ name: string; title: string; affection: number }>;
  date: string;
  time: string;
  location: string;
  halfYearNote: string;
}

export interface Background {
  /** 消息 0 的 swipe 序号（自定义/后宫模式为 -1 / -2） */
  swipeId: number;
  /** 显示名（已知预设名或正文首句提取） */
  title: string;
  /** 剥掉 <content> 外壳与变量初始化块的正文全文（仅本地兜底，不再发送给 AI） */
  text: string;
  /** 实质有效背景摘要：身份 / 羁绊 / 进入回廊 / 执念（四段式） */
  summary: string;
  /** 进入回廊的方式：死亡（默认）、夺取契约者资格、或自定义 */
  arrival: ArrivalMode;
  /** 自定义进入回廊方式说明（仅 arrival === 'custom' 时有效） */
  arrivalText?: string;
  /** 预设副本（未设定则无此字段） */
  dungeon?: string;
  /** 来源类型：预设 swipe / 玩家自定义 / 元旦后宫开场白 */
  source?: BackgroundSource;
  /** 从原 swipe <UpdateVariable> 白名单提取的初始状态补丁（人际关系/小队/时间） */
  initialPatches?: SafePatchOp[];
  /** 静态补充或玩家自定义的初始人际关系 */
  initialRelations?: InitialRelation[];
  /** 元旦后宫开场白配置 */
  haremConfig?: HaremConfig;
}

/** 已知 swipeId 的预设名 */
const KNOWN_TITLES: Record<number, string> = {
  3: '古武传人',
  4: '专业杀手',
  5: '国际雇佣兵',
  6: '退伍兵王',
  7: '私家侦探',
  8: '科研工作者',
  9: 'coc神秘学法师/古神青睐者',
  10: '道士下山',
  11: '特管局预备役',
  12: '黑帮少爷',
  13: '燕琉璃相亲记/卑鄙的魂五',
  14: '凌绯同桌本帕克（笑）',
  15: '四"神"共选',
};

/** 预设副本分配（swipeId → 副本名；含「/」的为玩家多选一） */
const PRESET_DUNGEONS: Record<number, string> = {
  3: '笑傲江湖 / 天龙八部（二选一）',
  4: '疾速追杀',
  5: '死侍1 / 生化危机电影一（二选一）',
  7: '福尔摩斯电影',
  8: '漫威·钢铁侠一',
  9: '英斯茅斯的阴霾',
  10: '仙侠 / 僵尸 / 鬼怪恐怖片（三选一）',
  12: '黑帮线 / 商人线（二选一）',
  13: '艾尔登法环',
};

/** 预设背景的「实质有效背景」静态摘要（来源：无限回廊角色卡 alternate_greetings） */
const KNOWN_SUMMARIES: Record<number, string> = {
  3: `生前身份：纽约地下拳场的古武者，家族没落后靠杀人或打拳谋生。
关键羁绊：黑帮头目「屠夫」——逼他打假拳，随后翻脸追杀。
进入回廊：他当场拧断假拳对手，逃亡巷战中被冲锋枪围杀，杀十六人、断七把刀后力竭而死。
未竟执念：活下去，亲手杀屠夫，用拳头在纽约打出自己的天。`,
  4: `生前身份：纽约最贵的职业杀手，刚做完跨国财团污点证人的单子。
关键羁绊：出卖他的新接头人、想灭口的财团雇主、被买通的警察。
进入回廊：他放下枪走出安全屋，准备走法律程序脱身，却被警戒线后被买通的警察从背后打穿胸膛。
未竟执念：活着出去，把背叛他的人一个个清算。`,
  5: `生前身份：单枪匹马端掉军阀地下基地的国际雇佣兵。
关键羁绊：派装甲车来接他、却在座椅下装炸弹的雇主。
进入回廊：他在装甲车里被几百磅炸药炸成碎片，死前还惦记着吃了一半的墨西哥卷饼。
未竟执念：拿钱办事、活得痛快，然后找更有钱的人算账。`,
  6: `生前身份：退伍后做小区保安的兵王。
关键羁绊：被他救下的女大学生；本地最大黑帮及其警察保护伞。
进入回廊：他在烂尾楼用陷阱和夺来的警枪扛了七十二小时，最终被反恐特警的震撼弹与步枪弹雨打死。
未竟执念：用拳头和枪管，见证真正的规则。`,
  7: `生前身份：地狱厨房边缘的落魄私家侦探，只接抓小三、找宠物的小案子。
关键羁绊：失踪的七岁女孩、她凑不齐委托费的母亲、他早死的妹妹。
进入回廊：他查到市长竞选基金背后的人口贩卖网络，拿到证据当夜被门内清道夫用三发穿甲弹打穿心脏。
未竟执念：查清真相，也为自己的恻隐之心讨个说法。`,
  8: `生前身份：被跨国财阀资助的地下实验室首席研究员。
关键羁绊：空降的财阀关系户主管、幕后董事会。
进入回廊：他用六年做出的黑科技原型机被索要，拒绝后被锁死防爆门、灌入神经毒气灭口，伪造成化学品泄漏。
未竟执念：知识不被资本践踏，让幕后之人付出代价。`,
  9: `生前身份：沉迷神秘学的都市爱好者。
关键羁绊：潘家园旧书摊那本缺封皮的改命古书、虚空尽头的不可名状者。
进入回廊：他在出租屋按古书施法，召来一条触手，被一巴掌拍碎天灵盖。
未竟执念：证明超自然力量真实存在，继续追寻禁忌知识。`,
  10: `生前身份：隐世道宗二弟子，师尊顾清婷、师姐江薇芷。
关键羁绊：龙虎山道宗；被他劈死的百年老尸；怕事情败露的开发商。
进入回廊：他为化解将军墓阴煞耗尽真元，引五雷正法劈死老尸，随后被开发商雇的雇佣兵用自动步枪打断持符的右手、乱枪打死。
未竟执念：既然现实讲不通因果，就用绝对力量重塑规矩。`,
  11: `生前身份：追查超常世界十年、破解记忆封锁后加入特管局的普通人。
关键羁绊：十三年前替他挡下致命一击的契约者；特管局分局长。
进入回廊：他接受两年封闭训练，最后主动选择「十字路口车祸」死亡，只为以死人身份进入回廊。
未竟执念：成为特管局一员，保护别人，偿还当年那条命。`,
  12: `生前身份：那不勒斯贫民窟修了六年车的私生子，被卢切斯家族找回当教父唯一血脉。
关键羁绊：被杀的前任教父；白天亲吻他手背、夜里带人闯进主卧的西西里分部头目。
进入回廊：他半天内继承黑手党帝国，当夜被消音冲锋枪钉在床上、匕首搅碎心脏，资产文件被夺。
未竟执念：掌握筹码，给这个世界出价。`,
  13: `生前身份：被家里逼去相亲的普通游戏宅。
关键羁绊：相亲对象燕琉璃（特管局特工、骨灰级《艾尔登法环》玩家）；APJC 驻华调查员「黑狗」。
进入回廊：未死亡——他被黑狗绑架逼供，磨断扎带、拉下钢柱砸断对方下半身，再夺匕首割喉反杀；黑狗掉落的「血腥钥匙」让他直接获得契约者资格。
未竟执念：活下去，顺便把这场荒唐经历玩成游戏。`,
  14: `生前身份：普通高三学生。
关键羁绊：同桌凌绯——隐瞒身份的二阶巅峰契约者、地下拳场「赤足凶虎」。
进入回廊：他在拳场后巷等凌绯收工，被三个抢劫赌场的一阶契约者迎面用霰弹枪轰穿胸口；凡人身体无法被回廊药剂修复，死在凌绯怀里。凌绯暴走撕碎劫匪，背着尸体冲进回廊传送光。
未竟执念：护住凌绯，哪怕自己只是个不会打架的书呆子。`,
  15: `生前身份：自封教主，靠红蓝绿紫四位「神明」赐予超能力、身边有四位美女教徒。
关键羁绊：脑内四神；特管局中央特勤队队长江薇芷。
进入回廊：江薇芷破墙而入，以违反特管局 999 条超自然能力规定宣判死刑，一剑斩首。
未竟执念：证明四神真实，继续当他的教主。`,
};

/** 静态补充的初始人际关系（用于原文缺 <UpdateVariable> 或老版本角色卡兜底） */
const STATIC_SWIPE_RELATIONS: Record<number, InitialRelation[]> = {
  10: [
    { name: '顾清婷', relation: '师尊 (五阶巅峰)', affection: 59 },
    { name: '江薇芷', relation: '师姐 (三阶巅峰)', affection: 59 },
  ],
  13: [{ name: '燕琉璃', relation: '相亲对象（特管局特工、共打《艾尔登法环》）', affection: 35 }],
  15: [{ name: '江薇芷', relation: '执法斩首你的特管局中央特勤队队长', affection: 0 }],
};

const XIULUOCHANG_RELATIONS: InitialRelation[] = [
  { name: '凌绯', relation: '情愫暗生（自称青梅竹马）', affection: 79 },
  { name: '林千尺', relation: '情愫暗生（自称正牌女友）', affection: 79 },
  { name: '灰雨', relation: '情愫暗生（自称专属纳米电子宠物）', affection: 79 },
  { name: '薇拉', relation: '情愫暗生（自称西欧财阀包养金主）', affection: 79 },
  { name: '江薇芷', relation: '情愫暗生（自称道宗定亲未婚妻）', affection: 79 },
  { name: '塞拉菲娜', relation: '情愫暗生（自称洛瑟兰初恋）', affection: 79 },
  { name: '风魔萤', relation: '情愫暗生（自称见不得光的地下情人）', affection: 79 },
  { name: '蕾娜', relation: '情愫暗生（自称藕断丝连的前女友）', affection: 79 },
  { name: '白露露', relation: '情愫暗生（自称孤儿院相依为命亲妹妹）', affection: 79 },
  { name: '瓦伦汀', relation: '情愫暗生（自称古神公证合法妻子）', affection: 79 },
];

/** 非死亡进入回廊的预设：燕琉璃相亲记——反杀契约者，夺取血腥钥匙 */
const USURPED_SWIPES = new Set<number>([13]);

interface FingerprintBackground {
  title: string;
  summary: string;
  arrival: ArrivalMode;
  relations?: InitialRelation[];
  match: (text: string) => boolean;
}

/** 新开局的正文指纹：不依赖 swipe 序号，玩家把新开场白插在卡里任何位置都能认出来 */
const FINGERPRINT_BACKGROUNDS: FingerprintBackground[] = [
  {
    title: '林千尺168亿债主',
    summary: `生前身份：普通地球人（Lv.0、无防具），林千尺 168 亿债务的唯一债权人。
关键羁绊：林千尺——一阶人榜第一「无距之刃」，为还债签《家政抵债补充协议》，穿女仆装端泡面；她随身带着五阶空间宝石「阿巴阿巴之眼」与虚空裂缝。
进入回廊：林千尺弯腰掏酱包时，胸前的空间宝石磕碎茶几，引爆虚空裂缝里的反装甲高爆地雷；玩家被五阶空间乱流撕成粒子，濒死因果锁定后被回廊第 21 赛季强制征召。
未竟执念：活着把钱要回来，顺便看住这个欠债的榜首刺客。`,
    arrival: 'death',
    relations: [
      {
        name: '林千尺',
        relation: '欠你168亿的榜首刺客（签有家政抵债协议、穿女仆装炸死你的罪魁祸首）',
        affection: 35,
      },
    ],
    match: text => text.includes('林千尺') && /168\s*亿|一百六十八亿/.test(text),
  },
  {
    title: '修罗场开局',
    summary: `生前身份：在回廊私人别墅主卧中醒来的失忆契约者，记忆一片空白（构筑仍以本次捏人契约为准，不套用原开局的 Lv.40 / 999999 UP）。
关键羁绊：十位好感度全达 79 的少女（凌绯、林千尺、灰雨、薇拉、江薇芷、塞拉菲娜、风魔萤、蕾娜、白露露、瓦伦汀）踹开房门，各自举着真假难辨的“铁证”争夺你最先想起的人。
进入回廊：已在回廊苏醒，陷入十人修罗场开局。
未竟执念：弄清真相、稳住修罗场，在回廊中按自己的构筑重新闯出一片天。`,
    arrival: 'custom',
    relations: XIULUOCHANG_RELATIONS,
    match: text =>
      text.includes('修罗场开局') ||
      (text.includes('凌绯') && text.includes('瓦伦汀') && text.includes('白露露') && text.includes('林千尺')),
  },
  {
    title: '我的儿时玩伴怎么可能是魔王之女',
    summary: `生前身份：深夜拎着便利店泡面抄近路回家的普通人。
关键羁绊：瑞雯（逆语暗鸦）——七年前在孤儿院失踪的儿时玩伴，如今额嵌血色宝石（内宿撒旦意识）、拎着不锈钢垃圾桶盖揍翻恶魔旅团成员的一阶巅峰魔王之女。
进入回廊：未死亡——你以为她被黑帮欺负，冲上去替她补踹两脚，阴差阳错直接把濒死的 Lv.5 恶魔旅团契约者踹成白光，触发资格剥夺与强制继承，掉落一阶血腥钥匙并当场激活契约者身份。
未竟执念：搞清楚七年来瑞雯经历了什么，顺便罩着这个嘴硬心软的儿时玩伴。`,
    arrival: 'usurp',
    relations: [{ name: '瑞雯', relation: '失散七年的儿时玩伴（魔王之女、逆语暗鸦）', affection: 55 }],
    match: text => text.includes('瑞雯') && /魔王之女|垃圾桶盖|恶魔旅团/.test(text),
  },
];

/** 按正文指纹识别新开局；未命中返回 null（继续走 swipe 静态表 / 节选兜底） */
export function detectBackground(
  text: string,
): { title: string; summary: string; arrival: ArrivalMode; relations?: InitialRelation[] } | null {
  for (const bg of FINGERPRINT_BACKGROUNDS) {
    if (bg.match(text)) {
      return {
        title: bg.title,
        summary: bg.summary,
        arrival: bg.arrival,
        ...(bg.relations ? { relations: bg.relations } : {}),
      };
    }
  }
  return null;
}

/** 引导段的起始标记；未收录摘要的兜底节选会从这里截断 */
const GUIDE_MARKERS = ['欢迎，第21期的新人', '欢迎来到无限回廊', '这里是“无限回廊”', "这里是'无限回廊'"];

function stripGuide(text: string): string {
  let cut = -1;
  for (const marker of GUIDE_MARKERS) {
    const index = text.indexOf(marker);
    if (index >= 0 && (cut < 0 || index < cut)) cut = index;
  }
  return cut > 0 ? text.slice(0, cut).trim() : text.trim();
}

/** 未收录背景的兜底摘要：截取死亡前叙事的首尾，绝不发送全文 */
export function fallbackSummary(text: string): string {
  const story = stripGuide(cleanSwipeText(text)).replace(/\s+/g, ' ').trim();
  const excerpt = story.length > 360 ? `${story.slice(0, 220)}……${story.slice(-120)}` : story;
  return `（未收录背景摘要，以下为原文节选；默认按死亡进入回廊）\n生前身份与经历：${excerpt || '（原文为空）'}`;
}

/** swipe → 实质有效背景摘要；正文指纹优先，未知 swipe 回退为节选并默认死亡 */
export function summaryFor(swipeId: number, text: string): { summary: string; arrival: ArrivalMode } {
  const detected = detectBackground(text);
  if (detected) return { summary: detected.summary, arrival: detected.arrival };
  const known = KNOWN_SUMMARIES[swipeId];
  if (known) return { summary: known, arrival: USURPED_SWIPES.has(swipeId) ? 'usurp' : 'death' };
  return { summary: fallbackSummary(text), arrival: 'death' };
}

export function cleanSwipeText(raw: string): string {
  let text = raw.trim();
  const match = text.match(/^<content>\s*([\s\S]*?)\s*<\/content>([\s\S]*)$/);
  if (match) text = (match[1] + match[2]).trim();
  text = text
    .replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>/g, '')
    .replace(/<StatusPlaceHolderImpl\s*\/>/g, '')
    .trim();
  return text;
}

/** 未知 swipe 的标题：取正文首句（首个句读截断），超过 14 字截断加省略号 */
export function deriveTitle(text: string, fallback: string): string {
  const cleaned = cleanSwipeText(text);
  if (!cleaned) return fallback;
  const firstLine = cleaned.split('\n').find(line => line.trim()) ?? '';
  const sentence = firstLine.split(/[。，！？；,.!?]/)[0].trim();
  if (!sentence) return fallback;
  return sentence.length > 14 ? `${sentence.slice(0, 14)}…` : sentence;
}

/** swipes → 背景列表（跳过 swipe 0-2），同步白名单抽取初始人际关系/小队/时间 */
export function toBackgrounds(swipes: string[]): Background[] {
  return swipes
    .map((raw, index) => ({ raw, index }))
    .filter(({ index }) => index >= 3)
    .map(({ raw, index }) => {
      const text = cleanSwipeText(raw);
      const detected = detectBackground(text);
      const { summary, arrival } = detected ?? summaryFor(index, text);
      const initialPatches = extractSafePatchesFromSwipe(raw);
      const initialRelations = detected?.relations ?? STATIC_SWIPE_RELATIONS[index];
      const bg: Background = {
        swipeId: index,
        title: detected?.title ?? KNOWN_TITLES[index] ?? deriveTitle(raw, `背景 ${index}`),
        text,
        summary,
        arrival,
        source: 'preset',
      };
      if (PRESET_DUNGEONS[index]) bg.dungeon = PRESET_DUNGEONS[index];
      if (initialPatches.length > 0) bg.initialPatches = initialPatches;
      if (initialRelations?.length) bg.initialRelations = initialRelations;
      return bg;
    });
}

/** 构造玩家自定义背景对象 */
export function createCustomBackground(params: {
  title: string;
  summary: string;
  arrival: ArrivalMode;
  arrivalText?: string;
  dungeon?: string;
  relations?: InitialRelation[];
}): Background {
  const cleanRelations = (params.relations ?? []).filter(r => r.name.trim().length > 0);
  return {
    swipeId: -1,
    title: params.title.trim() || '自撰身世',
    text: '',
    summary: params.summary.trim(),
    arrival: params.arrival,
    ...(params.arrival === 'custom' && params.arrivalText?.trim() ? { arrivalText: params.arrivalText.trim() } : {}),
    ...(params.dungeon?.trim() ? { dungeon: params.dungeon.trim() } : {}),
    source: 'custom',
    ...(cleanRelations.length > 0 ? { initialRelations: cleanRelations } : {}),
  };
}

/** 构造「元旦后宫开场白」背景对象（1月1日元旦早晨，所选角色全员好感度 79） */
export function createHaremBackground(config: HaremConfig): Background {
  const names = config.characters.map(c => c.name).join('、');
  const summaryLines = [
    `时间地点：${config.date} ${config.time} · ${config.location}`,
    `核心羁绊（好感度均已达 79）：${names || '（未选择角色）'}`,
    `半年历程：${config.halfYearNote.trim() || '过去半年里，你在回廊的一个个副本与现实间隙中与她们并肩作战、互相托付后背，关系一路升温至临门一脚的 79 好感。'}`,
    `元旦开场：清晨醒来，通讯终端被铺天盖地的新年问候刷屏，你看着此起彼伏的未读消息，决定先回复谁。`,
  ];
  return {
    swipeId: -2,
    title: `元旦后宫 · ${config.characters.length}人通讯录`,
    text: '',
    summary: summaryLines.join('\n'),
    arrival: 'custom',
    arrivalText: '已历经半年回廊征战，于2026年1月1日元旦早晨在通讯终端问候中醒来',
    source: 'harem',
    haremConfig: {
      characters: config.characters.map(c => ({ ...c })),
      date: config.date,
      time: config.time,
      location: config.location,
      halfYearNote: config.halfYearNote,
    },
  };
}

/** 双路径读消息 0 的 swipes（裸桥接 → 宿主 TavernHelper） */
export async function loadBackgrounds(): Promise<Background[]> {
  const parent = window.parent as unknown as {
    TavernHelper?: { getChatMessages?: typeof getChatMessages };
  };
  const read = typeof getChatMessages === 'function' ? getChatMessages : parent.TavernHelper?.getChatMessages;
  if (!read) throw new Error('酒馆助手接口不可用：无法读取消息楼层的 swipe');
  const [message] = await read(0, { include_swipes: true });
  return toBackgrounds(message?.swipes ?? []);
}
