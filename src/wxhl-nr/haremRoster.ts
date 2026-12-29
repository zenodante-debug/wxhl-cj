/** 元旦后宫开场白可选角色花名册（来源：13.1-融合优化版世界书角色性格档案） */

export interface HaremRosterEntry {
  name: string;
  title: string;
  tier: string;
  group: '人气主力' | '特勤与独狼' | '五阶宗师与天榜';
  /** 写入人际关系时的默认描述 */
  defaultRelation: string;
}

export const HAREM_AFFECTION = 79;

export const HAREM_DEFAULT_DATE = '2026年1月1日';
export const HAREM_DEFAULT_TIME = '清晨08:00';
export const HAREM_DEFAULT_LOCATION = '回廊个人空间·元旦清晨';

export const HAREM_LOCATIONS = [
  '回廊个人空间·元旦清晨',
  '现实世界·个人住所',
  '回廊住宅区·私人别墅',
] as const;

export const HAREM_ROSTER: HaremRosterEntry[] = [
  // 人气主力（一~三阶核心角色）
  {
    name: '凌绯',
    title: '黄榜第1 · 赤足凶虎',
    tier: '二阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（共历半年风雨的格斗搭档，好感临界79）',
  },
  {
    name: '林千尺',
    title: '人榜第1 · 无距之刃',
    tier: '一阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（嘴硬心软的空间刺客，好感临界79）',
  },
  {
    name: '灰雨',
    title: '纳米构装体 · 北美雨姐',
    tier: '一阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（最黏人的纳米大胃王，好感临界79）',
  },
  {
    name: '薇拉',
    title: '人榜第2 · 万法星冠',
    tier: '一阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（直球豪气的财阀魔女，好感临界79）',
  },
  {
    name: '江薇芷',
    title: '玄榜第1 · 绝剑道子',
    tier: '三阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（道宗绝剑大师姐，好感临界79）',
  },
  {
    name: '塞拉菲娜',
    title: '本名艾薇拉 · 洛瑟兰圣女',
    tier: '一阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（克制深情的白袍圣女，好感临界79）',
  },
  {
    name: '风魔萤',
    title: '泛东亚联合体 · 祸津写轮眼',
    tier: '二阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（危险又撩人的暗影忍者，好感临界79）',
  },
  {
    name: '蕾娜',
    title: '零号局 · 霜天之翼',
    tier: '二阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（外冷内热的冰系少女，好感临界79）',
  },
  {
    name: '白露露',
    title: '银色圣血治疗 · 柔弱祭司',
    tier: '一阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（黏着你又暗藏占有欲的小祭司，好感临界79）',
  },
  {
    name: '瓦伦汀',
    title: '终幕小丑 · 混沌导演',
    tier: '二阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（将你视作唯一主角的剧场导演，好感临界79）',
  },
  {
    name: '瑞雯',
    title: '逆语暗鸦 · 魔王之女',
    tier: '一阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（嘴硬心软的暗影小女巫，好感临界79）',
  },
  {
    name: '希尔薇',
    title: '翠风追猎者 · 精灵公主',
    tier: '一阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（世界树诞生的精灵神射手，好感临界79）',
  },
  {
    name: '伊芙',
    title: '方舟集团 · 零号共生体',
    tier: '二阶',
    group: '人气主力',
    defaultRelation: '情愫暗生·元旦通讯录（诺娅亲传的共生体少女，好感临界79）',
  },
  // 特勤与独狼
  {
    name: '克洛伊',
    title: '美国OETA · AT力场护盾',
    tier: '二阶',
    group: '特勤与独狼',
    defaultRelation: '情愫暗生·元旦通讯录（可靠温柔的护盾特工，好感临界79）',
  },
  {
    name: '伊芙琳',
    title: '自由独狼 · 大蛇之血',
    tier: '二阶',
    group: '特勤与独狼',
    defaultRelation: '情愫暗生·元旦通讯录（遇强则强的狂野近战独狼，好感临界79）',
  },
  {
    name: '白烬',
    title: '三阶重装主坦 · 灰心姐',
    tier: '三阶',
    group: '特勤与独狼',
    defaultRelation: '情愫暗生·元旦通讯录（重情重义的豪爽重装大姐头，好感临界79）',
  },
  {
    name: '缇娅',
    title: '瑞辰基金会 · 血族纯血幼女',
    tier: '二阶',
    group: '特勤与独狼',
    defaultRelation: '情愫暗生·元旦通讯录（精明毒舌的瑞辰大小姐，好感临界79）',
  },
  {
    name: '格蕾塔',
    title: '芬里尔战团 · 狼人少女',
    tier: '二阶',
    group: '特勤与独狼',
    defaultRelation: '情愫暗生·元旦通讯录（直率忠诚的芬里尔狼人，好感临界79）',
  },
  // 五阶宗师与天榜
  {
    name: '燕琉璃',
    title: '天榜第1 · 中国特管局',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（爱打游戏的特管局天榜第一，好感临界79）',
  },
  {
    name: '顾清婷',
    title: '隐世道宗宗主 · 半步超脱',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（端庄深不可测的道宗宗主，好感临界79）',
  },
  {
    name: '爱丽丝·皮尔斯',
    title: '天榜第2 · 零点能科技宗师',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（天才科学家天榜第二，好感临界79）',
  },
  {
    name: '洛希尔',
    title: '天榜第3 · 血族真祖',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（掌控瑞辰基金会的血族真祖，好感临界79）',
  },
  {
    name: '尤莉乌斯',
    title: '天榜第4 · 星冠魔女',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（EJSSA 魔导巅峰魔女，好感临界79）',
  },
  {
    name: '叶卡捷琳娜',
    title: '天榜第6 · 冰棺女皇',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（俄罗斯零号局冰棺女皇，好感临界79）',
  },
  {
    name: '神宫寺命',
    title: '泛东亚联合体 · 八岐祸津',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（掌控六道瞳术的东亚五阶，好感临界79）',
  },
  {
    name: '加百列',
    title: '天榜第7 · 圣裁之翼',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（神圣教会五阶炽天使，好感临界79）',
  },
  {
    name: '路西法',
    title: '天榜第8 · 堕落晨星',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（恶魔旅团傲慢之主，好感临界79）',
  },
  {
    name: '诺娅',
    title: '天榜第9 · 病毒君王',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（方舟集团生化巅峰，好感临界79）',
  },
  {
    name: '娜塔莎',
    title: '天榜第10 · 征服者',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（非盟特委会黄金泰坦，好感临界79）',
  },
  {
    name: '奥蕾莉亚',
    title: '森罗母神 · 精灵女王',
    tier: '五阶',
    group: '五阶宗师与天榜',
    defaultRelation: '情愫暗生·元旦通讯录（世界树森罗母神，好感临界79）',
  },
];

export const HAREM_GROUPS: Array<HaremRosterEntry['group']> = [
  '人气主力',
  '特勤与独狼',
  '五阶宗师与天榜',
];

export const HAREM_PRESETS: Array<{ id: string; label: string; names: string[] }> = [
  {
    id: 'classic10',
    label: '经典十人修罗场',
    names: ['凌绯', '林千尺', '灰雨', '薇拉', '江薇芷', '塞拉菲娜', '风魔萤', '蕾娜', '白露露', '瓦伦汀'],
  },
  {
    id: 'tier1',
    label: '一阶人气小队',
    names: ['林千尺', '灰雨', '薇拉', '塞拉菲娜', '白露露', '瑞雯', '希尔薇'],
  },
  {
    id: 'top5',
    label: '五阶大佬后宫',
    names: ['燕琉璃', '顾清婷', '爱丽丝·皮尔斯', '洛希尔', '尤莉乌斯', '叶卡捷琳娜'],
  },
];

export const HAREM_ROSTER_BY_NAME: Record<string, HaremRosterEntry> = Object.fromEntries(
  HAREM_ROSTER.map(entry => [entry.name, entry]),
);
