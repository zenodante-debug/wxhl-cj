/** 此文件由 scripts/wxhl-nr/build-traits.mjs 自动生成，请勿手改；改 txt 后重跑该脚本 */

export interface TraitItem {
  id: string;
  num: number;
  name: string;
  short: string;
  kind: 'positive' | 'negative';
  group: string;
  /** 正面为负（耗点）、负面为正（赠点），直接入结算式 */
  points: number;
  priceLabel: string;
  effect: string;
  fit?: string;
  chainId?: string;
  /** 已展开的互斥 trait id */
  exclusive: string[];
  exclusiveRaw: string[];
  /** 「开局购买X专长」类软约束提示 */
  blocksFeatsRaw: string[];
}

export interface FeatItem {
  id: string;
  name: string;
  tier: 1 | 2;
  group: string;
  cost: number;
  advancesFrom: string[];
}

export interface TraitChain {
  id: string;
  kind: 'positive' | 'negative';
  root: string;
  memberNames: string[];
  members: string[];
}

export const BASE_POINTS = 5;
export const UP_PER_POINT = 100;
export const UP_CAP = 300;
export const FEAT_LIMIT = 2;
export const FEAT_T2_LIMIT = 1;

export const POSITIVE_TRAITS: TraitItem[] = [
  {
    "id": "p1",
    "num": 1,
    "name": "虬结肌群",
    "short": "虬结肌群",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -1,
    "priceLabel": "-1",
    "effect": "负重上限+25%，近战物理效果乘区增伤+10%，STR破拆与威吓检定值+12%",
    "exclusiveRaw": [
      "肌群萎缩链"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-虬结肌群",
    "exclusive": [
      "n1",
      "n2"
    ]
  },
  {
    "id": "p2",
    "num": 2,
    "name": "天生神力",
    "short": "天生神力",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "负重上限+50%，近战物理效果乘区增伤+20%，穿戴重武与重甲时主属性裸门槛要求降低10%（向下取整）",
    "exclusiveRaw": [
      "肌群萎缩链"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-虬结肌群",
    "exclusive": [
      "n1",
      "n2"
    ]
  },
  {
    "id": "p3",
    "num": 3,
    "name": "力拔山兮",
    "short": "力拔山兮",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -5,
    "priceLabel": "-5",
    "effect": "负重上限+100%，近战物理效果乘区增伤+35%，物理攻击穿甲率额外+15%，重装势能转化效率提升50%",
    "exclusiveRaw": [
      "肌群萎缩链",
      "重枪后坐力难控"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-虬结肌群",
    "exclusive": [
      "n1",
      "n2",
      "n94"
    ]
  },
  {
    "id": "p4",
    "num": 4,
    "name": "猎豹神经",
    "short": "猎豹神经",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -1,
    "priceLabel": "-1",
    "effect": "移动距离+15%，闪避值+8%，先攻检定值+10%",
    "exclusiveRaw": [
      "迟钝僵硬链",
      "肢体僵直",
      "反射弧超长",
      "嗜睡冬眠症"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-猎豹神经",
    "exclusive": [
      "n3",
      "n4",
      "n28",
      "n64"
    ]
  },
  {
    "id": "p5",
    "num": 5,
    "name": "疾风迅雷",
    "short": "疾风迅雷",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "移动距离+30%，闪避值+15%，先攻检定值+20%，多轮次Pass疲劳伤害衰减减轻10%（如Pass2由0.7变为0.8）",
    "exclusiveRaw": [
      "迟钝僵硬链",
      "肢体僵直",
      "反射弧超长",
      "嗜睡冬眠症"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-猎豹神经",
    "exclusive": [
      "n3",
      "n4",
      "n28",
      "n64"
    ]
  },
  {
    "id": "p6",
    "num": 6,
    "name": "神速残影",
    "short": "神速残影",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -5,
    "priceLabel": "-5",
    "effect": "移动距离+50%，闪避值+25%，先攻检定常驻优势，暴击率额外+10%，暴击倍率额外+0.3",
    "exclusiveRaw": [
      "迟钝僵硬链",
      "肢体僵直",
      "反射弧超长",
      "嗜睡冬眠症"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-猎豹神经",
    "exclusive": [
      "n3",
      "n4",
      "n28",
      "n64"
    ]
  },
  {
    "id": "p7",
    "num": 7,
    "name": "磐石体魄",
    "short": "磐石体魄",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -1,
    "priceLabel": "-1",
    "effect": "最大HP+12%，实际防御+10%，最大耐力+15%",
    "exclusiveRaw": [
      "脆弱琉璃链",
      "痛觉神经放大"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-磐石体魄",
    "exclusive": [
      "n5",
      "n6",
      "n13"
    ]
  },
  {
    "id": "p8",
    "num": 8,
    "name": "铜皮铁骨",
    "short": "铜皮铁骨",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "最大HP+25%，实际防御+20%，受到持续伤害DoT时每回合百分比扣血降低25%",
    "exclusiveRaw": [
      "脆弱琉璃链",
      "痛觉神经放大"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-磐石体魄",
    "exclusive": [
      "n5",
      "n6",
      "n13"
    ]
  },
  {
    "id": "p9",
    "num": 9,
    "name": "不灭蛮躯",
    "short": "不灭蛮躯",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -5,
    "priceLabel": "-5",
    "effect": "最大HP+45%，实际防御+30%，额外减伤率+12%，韧性额外+15%",
    "exclusiveRaw": [
      "脆弱琉璃链",
      "痛觉神经放大"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-磐石体魄",
    "exclusive": [
      "n5",
      "n6",
      "n13"
    ]
  },
  {
    "id": "p10",
    "num": 10,
    "name": "超感脑域",
    "short": "超感脑域",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -1,
    "priceLabel": "-1",
    "effect": "最大MP+15%，魔法命中与感知类PER检定值+10%",
    "exclusiveRaw": [
      "精神枯萎链"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-超感脑域",
    "exclusive": [
      "n26",
      "n27"
    ]
  },
  {
    "id": "p11",
    "num": 11,
    "name": "精神汪洋",
    "short": "精神汪洋",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "最大MP+30%，法术与精神技能效果乘区增伤+18%，脱战MP恢复速度+50%",
    "exclusiveRaw": [
      "精神枯萎链"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-超感脑域",
    "exclusive": [
      "n26",
      "n27"
    ]
  },
  {
    "id": "p12",
    "num": 12,
    "name": "全视灵枢",
    "short": "全视灵枢",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -5,
    "priceLabel": "-5",
    "effect": "最大MP+55%，法术与精神技能效果乘区增伤+32%，一切消耗MP的技能消耗降低18%",
    "exclusiveRaw": [
      "精神枯萎链",
      "法力枯竭综合征"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-超感脑域",
    "exclusive": [
      "n26",
      "n27",
      "n83"
    ]
  },
  {
    "id": "p13",
    "num": 13,
    "name": "重装突进者",
    "short": "重装突进者",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "穿戴重装或极重装防具时，免除防具自带的闪避负值惩罚，且冲锋近身首击效果乘区增伤+22%",
    "exclusiveRaw": [
      "脆皮游侠",
      "狂攻弃守",
      "重症肌无力"
    ],
    "blocksFeatsRaw": [],
    "fit": "STR_CON重装堡垒",
    "exclusive": [
      "n30",
      "n2"
    ]
  },
  {
    "id": "p14",
    "num": 14,
    "name": "魔武共鸣体",
    "short": "魔武共鸣体",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "近战武器攻击命中后，下一次法术或附魔技能消耗降低20%且增伤+18%；反之释放法术后下次近战增伤+18%",
    "exclusiveRaw": [
      "魔力绝缘",
      "兵刃生疏"
    ],
    "blocksFeatsRaw": [],
    "fit": "STR_PER魔能战技或PER_STR战地法师",
    "exclusive": [
      "n23"
    ]
  },
  {
    "id": "p15",
    "num": 15,
    "name": "源血熔炉",
    "short": "源血熔炉",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -4,
    "priceLabel": "-4",
    "effect": "最大HP+20%；消耗HP释放技能或处于受伤状态时，法术与血系技能效果乘区增伤+28%，施法期间获得15%额外减伤率",
    "exclusiveRaw": [
      "贫血体虚",
      "晕血手抖"
    ],
    "blocksFeatsRaw": [],
    "fit": "CON_PER生命转换或PER_CON源血法师",
    "exclusive": [
      "n18",
      "n42"
    ]
  },
  {
    "id": "p16",
    "num": 16,
    "name": "刀尖舞者",
    "short": "刀尖舞者",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "成功闪避敌方一次攻击后，自身下次攻击命中检定值+15%，并恢复最大耐力的5%（每大回合限触发2次）",
    "exclusiveRaw": [
      "迟钝僵硬链"
    ],
    "blocksFeatsRaw": [],
    "fit": "CON_AGI游走诱饵闪避坦",
    "exclusive": [
      "n3"
    ]
  },
  {
    "id": "p17",
    "num": 17,
    "name": "诡变附魔手",
    "short": "诡变附魔手",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用远程武器附加元素弹药、符文陷阱或魔弹技能时，施加异常或控制时无视目标20%韧性（或令目标本次控制豁免值-20%），效果乘区增伤+18%",
    "exclusiveRaw": [
      "瞄准困难链",
      "魔力绝缘"
    ],
    "blocksFeatsRaw": [],
    "fit": "AGI_PER诡变射手魔弹流",
    "exclusive": [
      "n21",
      "n22"
    ]
  },
  {
    "id": "p18",
    "num": 18,
    "name": "血肉再生腺",
    "short": "血肉再生腺",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -4,
    "priceLabel": "-4",
    "effect": "受到一切治疗技能与药剂恢复效果+25%，脱战状态下每10分钟自动恢复20%最大HP与耐力",
    "exclusiveRaw": [
      "坏血难愈",
      "慢性失血宿疾"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n12",
      "n117"
    ]
  },
  {
    "id": "p19",
    "num": 19,
    "name": "无底气海_永动机",
    "short": "无底气海",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "最大耐力+30%，物理系战技与闪避反应动作的耐力消耗降低20%",
    "exclusiveRaw": [
      "体虚气短链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n7",
      "n8"
    ]
  },
  {
    "id": "p20",
    "num": 20,
    "name": "反伤荆棘骨",
    "short": "反伤荆棘骨",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -3,
    "priceLabel": "-3",
    "effect": "承受近战物理伤害时，将实际承受伤害的18%反弹给攻击者，格挡反应动作防御检定值+15%",
    "exclusiveRaw": [
      "脆弱琉璃链"
    ],
    "blocksFeatsRaw": [],
    "fit": "CON_STR反制先锋",
    "exclusive": [
      "n5",
      "n6"
    ]
  },
  {
    "id": "p21",
    "num": 21,
    "name": "致命解剖学",
    "short": "致命解剖学",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -4,
    "priceLabel": "-4",
    "effect": "声明部位锁定攻击时，目标额外增加的闪避惩罚降低32%，部位锁定造成的最终伤害额外提升20%",
    "exclusiveRaw": [
      "粗枝大叶"
    ],
    "blocksFeatsRaw": [],
    "fit": "AGI_STR游击猎手",
    "exclusive": [
      "n29"
    ]
  },
  {
    "id": "p22",
    "num": 22,
    "name": "高维折叠胃袋",
    "short": "高维折叠胃袋",
    "kind": "positive",
    "group": "第一维度_肉体潜能与16构筑基底特化",
    "points": -2,
    "priceLabel": "-2",
    "effect": "突破每Turn限用1件战斗药剂限制（每Turn可用2件）；食物与增益药剂持续时间延长50%，连续饮用自制恢复药剂时首次衰减由减半改善为仅衰减20%（保留80%效果）且药毒累积减半",
    "exclusiveRaw": [
      "玻璃肠胃",
      "暴食饥饿魔"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n19",
      "n118"
    ]
  },
  {
    "id": "p23",
    "num": 23,
    "name": "打通任督",
    "short": "打通任督",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -2,
    "priceLabel": "-2",
    "effect": "最大耐力与最大MP双池同时+18%，内功、真气、武道类技能消耗降低12%",
    "exclusiveRaw": [
      "经脉淤塞链"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-打通任督",
    "exclusive": [
      "n9",
      "n10"
    ]
  },
  {
    "id": "p24",
    "num": 24,
    "name": "奇经八脉全通",
    "short": "奇经八脉全通",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -4,
    "priceLabel": "-4",
    "effect": "最大耐力与MP双池+35%，武道内家技能效果乘区增伤+24%，受到内伤、点穴、减速软控时韧性额外+15%",
    "exclusiveRaw": [
      "经脉淤塞链"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-打通任督",
    "exclusive": [
      "n9",
      "n10"
    ]
  },
  {
    "id": "p25",
    "num": 25,
    "name": "先天无漏武躯",
    "short": "先天无漏武躯",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -6,
    "priceLabel": "-6",
    "effect": "最大耐力与MP双池+50%，武道技能效果乘区增伤+38%，免疫常规毒雾与瘴气侵蚀，战斗中每大回合初恢复4%最大耐力与MP",
    "exclusiveRaw": [
      "经脉淤塞链",
      "瘾君子",
      "重度烟酒丹瘾"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-打通任督",
    "exclusive": [
      "n9",
      "n10",
      "n46"
    ]
  },
  {
    "id": "p26",
    "num": 26,
    "name": "凌波微步胚",
    "short": "凌波微步胚",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "轻功与位移技能移动距离提升35%，主动脱离近战交战时敌方无法对你发动反击或追击类反应，闪避值+14%",
    "exclusiveRaw": [
      "步履沉重",
      "恐高症",
      "肢体僵直"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n3",
      "n48",
      "n4"
    ]
  },
  {
    "id": "p27",
    "num": 27,
    "name": "百兵武痴",
    "short": "百兵武痴",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "刀枪剑戟斧钺钩叉十八般冷兵器切换自如，冷兵器命中检定值+15%，学习武学技艺卷轴时裸属性门槛要求降低10%",
    "exclusiveRaw": [
      "兵刃生疏"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n23"
    ]
  },
  {
    "id": "p28",
    "num": 28,
    "name": "听风辨器",
    "short": "听风辨器",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -2,
    "priceLabel": "-2",
    "effect": "面对暗器、飞刀、箭矢、子弹等远程投射物时，自身闪避值额外+20%，夜间或失明致盲状态下免除50%命中劣势惩罚",
    "exclusiveRaw": [
      "耳背重听"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n16"
    ]
  },
  {
    "id": "p29",
    "num": 29,
    "name": "漫天花雨手",
    "short": "漫天花雨手",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用飞刀、银针、毒镖、火器暗器时，命中检定值+18%，附带中毒或流血异常时持续回合延长1大回合（或伤害比例提升25%）",
    "exclusiveRaw": [
      "手抖帕金森",
      "瞄准困难链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n32",
      "n21",
      "n22"
    ]
  },
  {
    "id": "p30",
    "num": 30,
    "name": "霸刀狂意",
    "short": "霸刀狂意",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "装备刀类重刃时，效果乘区增伤+22%，穿甲率额外+12%，击杀敌方单位后下回合移动距离+30%",
    "exclusiveRaw": [
      "怯战逃兵"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n43"
    ]
  },
  {
    "id": "p31",
    "num": 31,
    "name": "孤峰剑意",
    "short": "孤峰剑意",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "装备长剑、软剑、重剑时，命中检定值+15%，暴击倍率额外+0.25，招架与居合反击伤害提升25%",
    "exclusiveRaw": [
      "兵刃生疏"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n23"
    ]
  },
  {
    "id": "p32",
    "num": 32,
    "name": "寸劲崩山",
    "short": "寸劲崩山",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "徒手、拳套、爪类、腿功攻击时，基础武器倍率提升26%，穿甲率额外+14%，对护盾造成额外26%破坏伤害",
    "exclusiveRaw": [
      "手无缚鸡之力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n24"
    ]
  },
  {
    "id": "p33",
    "num": 33,
    "name": "太极借力打力",
    "short": "太极借力打力",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -4,
    "priceLabel": "-4",
    "effect": "执行卸力或招架反应动作成功时，减伤比例提升至上限50%，并将本次抵消伤害量的32%化作柔劲在下回合首击附加返还",
    "exclusiveRaw": [
      "狂躁易怒",
      "狂攻弃守"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n45",
      "n30"
    ]
  },
  {
    "id": "p34",
    "num": 34,
    "name": "横练金钟胚",
    "short": "横练金钟胚",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "未穿戴重甲或处于赤膊/轻装状态时，实际防御额外+22%，常驻额外减伤率+10%",
    "exclusiveRaw": [
      "脆弱琉璃链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n5",
      "n6"
    ]
  },
  {
    "id": "p35",
    "num": 35,
    "name": "杀意止水_拔刀术",
    "short": "杀意止水",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -4,
    "priceLabel": "-4",
    "effect": "战斗首回合或脱离潜行发动的第一击，最终命中检定值+25%，暴击率额外+20%，效果乘区增伤+30%",
    "exclusiveRaw": [
      "显眼包体质",
      "反射弧超长"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n28"
    ]
  },
  {
    "id": "p36",
    "num": 36,
    "name": "醉里乾坤",
    "short": "醉里乾坤",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -2,
    "priceLabel": "-2",
    "effect": "饮酒后不陷入负面眩晕，反而在接下来1场战斗中闪避值+15%、拳脚刀剑效果乘区增伤+18%",
    "exclusiveRaw": [
      "滴酒不沾"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p37",
    "num": 37,
    "name": "透骨点穴手",
    "short": "透骨点穴手",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "近战攻击暴击或锁定四肢/躯干命中时，使目标下回合耐力与MP消耗增加25%，移动距离降低25%",
    "exclusiveRaw": [
      "粗枝大叶"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n29"
    ]
  },
  {
    "id": "p38",
    "num": 38,
    "name": "左右互搏心窍",
    "short": "左右互搏心窍",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -4,
    "priceLabel": "-4",
    "effect": "主副手同时装备单手武器或空手施展双武技时，每大回合可额外发动1次副手追击（不触发该次Pass疲劳，造成75%最终伤害），连击类技能每段命中检定值+12%",
    "exclusiveRaw": [
      "副手笨拙",
      "精神涣散"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n31",
      "n26"
    ]
  },
  {
    "id": "p39",
    "num": 39,
    "name": "侠骨仁心_燕赵悲歌",
    "short": "侠骨仁心",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -2,
    "priceLabel": "-2",
    "effect": "为保护陷入重伤或濒死的队友/无辜者出战时，自身韧性+12%，全伤害效果乘区+20%",
    "exclusiveRaw": [
      "残忍嗜杀",
      "欺软怕硬",
      "惜命贪生软骨头"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n60"
    ]
  },
  {
    "id": "p40",
    "num": 40,
    "name": "毒王药蛊体",
    "short": "毒王药蛊体",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -3,
    "priceLabel": "-3",
    "effect": "自身中毒伤害减免30%，施加的一切毒系、蛊术、腐尸毒持续伤害百分比提升26%",
    "exclusiveRaw": [
      "过敏体质",
      "圣洁之躯"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n17"
    ]
  },
  {
    "id": "p41",
    "num": 41,
    "name": "狮子吼禅音",
    "short": "狮子吼禅音",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -2,
    "priceLabel": "-2",
    "effect": "音波功、怒吼战技、佛门真言的范围扩大30%，对敌方施加眩晕或恐惧时无视目标20%韧性（或令目标本次控制豁免值-20%）",
    "exclusiveRaw": [
      "口吃哑疾",
      "声带受损哑巴"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n116"
    ]
  },
  {
    "id": "p42",
    "num": 42,
    "name": "一苇渡江",
    "short": "一苇渡江",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -2,
    "priceLabel": "-2",
    "effect": "可在水面、树梢、薄冰、泥沼表面借力疾行而不下沉，复杂地形移动力消耗降低50%",
    "exclusiveRaw": [
      "旱鸭子",
      "步履沉重"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n38",
      "n3"
    ]
  },
  {
    "id": "p43",
    "num": 43,
    "name": "敛息龟息功",
    "short": "敛息龟息功",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -2,
    "priceLabel": "-2",
    "effect": "潜行与假死闭气检定值+30%，收敛气息时低一阶或同阶感知未大成功者无法探知你的真实生命体征",
    "exclusiveRaw": [
      "气血外泄"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n20"
    ]
  },
  {
    "id": "p44",
    "num": 44,
    "name": "残血燃命劲",
    "short": "残血燃命劲",
    "kind": "positive",
    "group": "第二维度_中式武侠与国术百兵",
    "points": -4,
    "priceLabel": "-4",
    "effect": "当生命值≤35%时自动激发潜能，全攻击效果乘区增伤+32%，并覆盖免除HP≤30%重伤状态带来的STR/AGI劣势与移动减半惩罚",
    "exclusiveRaw": [
      "惜命贪生"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n60"
    ]
  },
  {
    "id": "p45",
    "num": 45,
    "name": "下品灵根",
    "short": "下品灵根",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -1,
    "priceLabel": "-1",
    "effect": "最大MP+15%，修真仙术、五行法诀学习属性门槛降低8%，法术效果乘区增伤+10%",
    "exclusiveRaw": [
      "凡浊绝灵体"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-下品灵根",
    "exclusive": [
      "n11"
    ]
  },
  {
    "id": "p46",
    "num": 46,
    "name": "天品单灵根",
    "short": "天品单灵根",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "最大MP+30%，修真仙术与灵力技能效果乘区增伤+22%，打坐吐纳恢复MP效率提升40%",
    "exclusiveRaw": [
      "凡浊绝灵体"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-下品灵根",
    "exclusive": [
      "n11"
    ]
  },
  {
    "id": "p47",
    "num": 47,
    "name": "先天混沌道胎",
    "short": "先天混沌道胎",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -6,
    "priceLabel": "-6",
    "effect": "最大MP+60%，一切仙术、神通、法宝驱动消耗降低22%，全法术效果乘区增伤+38%；发动规则系能力时自身法则承载值+20%，且晋升试炼支线战斗中全检定值+15%",
    "exclusiveRaw": [
      "凡浊绝灵体"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-下品灵根",
    "exclusive": [
      "n11"
    ]
  },
  {
    "id": "p48",
    "num": 48,
    "name": "天生剑骨_剑丸孕育",
    "short": "天生剑骨",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -4,
    "priceLabel": "-4",
    "effect": "御剑术、飞剑法宝、剑阵类技能射程提升40%，飞剑伤害效果乘区+28%，穿甲率额外+12%",
    "exclusiveRaw": [
      "兵刃生疏"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n23"
    ]
  },
  {
    "id": "p49",
    "num": 49,
    "name": "紫府泥丸神识",
    "short": "紫府泥丸神识",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -4,
    "priceLabel": "-4",
    "effect": "感知探测与反隐PER检定值+28%，可无视视觉遮挡锁定半径内敌人，抵抗精神控制与夺舍豁免值+25%",
    "exclusiveRaw": [
      "精神涣散",
      "神魂残缺"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n26",
      "n27"
    ]
  },
  {
    "id": "p50",
    "num": 50,
    "name": "雷灵道体",
    "short": "雷灵道体",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "雷系仙术、天雷咒法效果乘区增伤+22%，附带感电麻痹概率提升15%，受到雷电伤害减免30%",
    "exclusiveRaw": [
      "阴寒惧雷"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n36"
    ]
  },
  {
    "id": "p51",
    "num": 51,
    "name": "伴生丹火_异火苗裔",
    "short": "伴生丹火",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -4,
    "priceLabel": "-4",
    "effect": "炼丹与炼器检定值+25%，成丹品质精制概率大幅提升；火系术法效果乘区增伤+25%，灼烧叠加上限伤害提升20%",
    "exclusiveRaw": [
      "畏火寒躯",
      "笨手笨脚",
      "手抖帕金森"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n37",
      "n33",
      "n32"
    ]
  },
  {
    "id": "p52",
    "num": 52,
    "name": "天师符骨",
    "short": "天师符骨",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "绘制符箓速度翻倍且检定值+20%，激发灵符、咒印与奇门阵盘时无需消耗主要行动（每大回合限1张改为次要行动激发），符法伤害+20%",
    "exclusiveRaw": [
      "笨手笨脚"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n33"
    ]
  },
  {
    "id": "p53",
    "num": 53,
    "name": "九转古神蛮体",
    "short": "九转古神蛮体",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -4,
    "priceLabel": "-4",
    "effect": "最大HP+35%，徒手与肉身神通撞击伤害效果乘区+28%，承受法术元素伤害时获得15%额外减伤率",
    "exclusiveRaw": [
      "脆弱琉璃链",
      "手无缚鸡之力"
    ],
    "blocksFeatsRaw": [],
    "fit": "纯粹体修法体双修",
    "exclusive": [
      "n5",
      "n6",
      "n24"
    ]
  },
  {
    "id": "p54",
    "num": 54,
    "name": "阵道天机眼",
    "short": "阵道天机眼",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "阵法结界铺设范围扩大30%，维持消耗降低20%；破除敌方结界、幻阵与机关禁制检定值+26%",
    "exclusiveRaw": [
      "数学白痴",
      "路痴方向盲"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n76",
      "n58"
    ]
  },
  {
    "id": "p55",
    "num": 55,
    "name": "天劫淬魂者",
    "short": "天劫淬魂者",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "面对天威压制、BOSS领域光环或高阶威压时，免疫属性削弱类光环50%效果，韧性额外+14%",
    "exclusiveRaw": [
      "心魔深种"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n41"
    ]
  },
  {
    "id": "p56",
    "num": 56,
    "name": "太上忘情心",
    "short": "太上忘情心",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "绝对免疫魅惑与情绪煽动状态，MP高于70%时法术暴击率额外+12%、命中检定值+15%",
    "exclusiveRaw": [
      "痴情种",
      "狂躁易怒",
      "心魔深种"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n45",
      "n41"
    ]
  },
  {
    "id": "p57",
    "num": 57,
    "name": "魔胎吞灵体",
    "short": "魔胎吞灵体",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -4,
    "priceLabel": "-4",
    "effect": "每次在战斗中亲手击杀超凡生灵，立即恢复自身最大HP与最大MP各12%，魔功与血道技能增伤+24%",
    "exclusiveRaw": [
      "圣洁之躯",
      "正道君子",
      "不杀誓约_极端和平主义"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n44"
    ]
  },
  {
    "id": "p58",
    "num": 58,
    "name": "温养本命器胚",
    "short": "温养本命器胚",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "指定1件已绑定的主武器或饰品法宝温养，使其面板提供的装备防御/闪避或武器基础伤害骰等效结算结果提升18%",
    "exclusiveRaw": [
      "器灵厌弃"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n70"
    ]
  },
  {
    "id": "p59",
    "num": 59,
    "name": "缩地成寸步",
    "short": "缩地成寸步",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "遁术、瞬移、空间闪烁类技能射程提升35%，冷却时间若≥3回合则减少1回合（最低2回合）",
    "exclusiveRaw": [
      "空间眩晕症"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n39"
    ]
  },
  {
    "id": "p60",
    "num": 60,
    "name": "五灵仙海亲和",
    "short": "五灵仙海亲和",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "水、火、雷、风、土五灵法术交替释放时，不同属性法术衔接使下一发效果乘区增伤+26%",
    "exclusiveRaw": [
      "凡浊绝灵体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n11"
    ]
  },
  {
    "id": "p61",
    "num": 61,
    "name": "鬼道阴司命格",
    "short": "鬼道阴司命格",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "阴魂、尸傀、百鬼幡类驭鬼技能统御数量或面板强度提升22%，灵魂类攻击增伤+20%",
    "exclusiveRaw": [
      "阳火过盛",
      "惊弓之鸟"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p62",
    "num": 62,
    "name": "言出法随_儒门浩然气",
    "short": "言出法随",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "浩然正气、诗词战技、律令言灵对邪魔恶鬼妖物造成额外26%伤害，净化友方诅咒检定值+22%",
    "exclusiveRaw": [
      "口吃哑疾",
      "背信弃义",
      "招魂百鬼夜行体",
      "声带受损哑巴"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n73",
      "n116"
    ]
  },
  {
    "id": "p63",
    "num": 63,
    "name": "神农尝百草体",
    "short": "神农尝百草体",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -2,
    "priceLabel": "-2",
    "effect": "一眼辨识副本奇花异草与仙药年份，采集检定值+30%，直接生服天材地宝吸收效率提升25%且免除丹毒反噬",
    "exclusiveRaw": [
      "过敏体质"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n17"
    ]
  },
  {
    "id": "p64",
    "num": 64,
    "name": "重瞳宿慧",
    "short": "重瞳宿慧",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -5,
    "priceLabel": "-5",
    "effect": "天生双瞳叠影，瞳术类血统与技能消耗降低25%、瞳术效果乘区增伤+34%，识破敌方招式破绽检定值+25%",
    "exclusiveRaw": [
      "高度近视",
      "独眼龙"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n14",
      "n15"
    ]
  },
  {
    "id": "p65",
    "num": 65,
    "name": "三尸分念术",
    "short": "三尸分念术",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "可一心二用同时维持两个持续性法术/飞剑操控而不冲突，分身与幻影类技能继承本体属性的折算比例提升15%",
    "exclusiveRaw": [
      "精神涣散"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n26"
    ]
  },
  {
    "id": "p66",
    "num": 66,
    "name": "福缘深厚_洞天眷顾",
    "short": "福缘深厚",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -3,
    "priceLabel": "-3",
    "effect": "在仙侠奇幻副本探索古修洞府、秘境遗迹时，触发良性传承奇遇权重显著上升，禁制误触伤害降低30%",
    "exclusiveRaw": [
      "天煞孤星",
      "厄运缠身链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n66",
      "n65"
    ]
  },
  {
    "id": "p67",
    "num": 67,
    "name": "红尘炼心",
    "short": "红尘炼心",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -2,
    "priceLabel": "-2",
    "effect": "经历副本大起大落或任务受挫后道心愈坚，职业经验PEXP获取总量额外+20%",
    "exclusiveRaw": [
      "心魔深种",
      "榆木脑袋"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n41",
      "n40"
    ]
  },
  {
    "id": "p68",
    "num": 68,
    "name": "金蝉脱壳命",
    "short": "金蝉脱壳命",
    "kind": "positive",
    "group": "第三维度_东方修仙与修真大道",
    "points": -4,
    "priceLabel": "-4",
    "effect": "使用替死傀儡、假死秘术或强制脱战道具时成功率提升30%，脱战后3回合内移动距离+34%且隐匿检定值+30%",
    "exclusiveRaw": [
      "宿命薄命相"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n71"
    ]
  },
  {
    "id": "p69",
    "num": 69,
    "name": "太古龙脉复苏",
    "short": "太古龙脉复苏",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -4,
    "priceLabel": "-4",
    "effect": "最大HP+35%，实际防御+24%，火焰/冰霜/雷霆龙息与元素抗性额外减免24%，面对巨龙与亚龙生物威吓检定值+30%",
    "exclusiveRaw": [
      "屠龙诅咒",
      "脆弱琉璃链",
      "畏火寒躯",
      "巨物威压恐惧"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n5",
      "n6",
      "n37",
      "n49"
    ]
  },
  {
    "id": "p70",
    "num": 70,
    "name": "银月精灵优雅",
    "short": "银月精灵优雅",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "弓箭与轻剑命中检定值+16%，森林与自然环境潜行检定值+22%，魔法闪避反应补正+18%",
    "exclusiveRaw": [
      "笨重迟缓链",
      "瞄准困难"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n3",
      "n21"
    ]
  },
  {
    "id": "p71",
    "num": 71,
    "name": "矮人山丘炉心",
    "short": "矮人山丘炉心",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "锻造重锤与重甲检定值+22%，毒抗与火抗额外减免20%，负重上限+35%",
    "exclusiveRaw": [
      "笨手笨脚",
      "瘦弱无力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n33"
    ]
  },
  {
    "id": "p72",
    "num": 72,
    "name": "奥术几何矩阵",
    "short": "奥术几何矩阵",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "无属性纯奥术、魔弹、射线与空间魔法命中检定值+18%，射程扩大25%",
    "exclusiveRaw": [
      "数学白痴",
      "魔力绝缘"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n76"
    ]
  },
  {
    "id": "p73",
    "num": 73,
    "name": "超魔瞬发天禀",
    "short": "超魔瞬发天禀",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -5,
    "priceLabel": "-5",
    "effect": "每场战斗限1次，可将一个原本需要主要行动释放的一至三阶常规法术改为次要行动瞬发释放（MP消耗按规则增加35%）",
    "exclusiveRaw": [
      "施法迟滞",
      "沉重法典依赖",
      "施法吟唱冗长"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n25",
      "n88",
      "n91"
    ]
  },
  {
    "id": "p74",
    "num": 74,
    "name": "超魔极效增幅",
    "short": "超魔极效增幅",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -4,
    "priceLabel": "-4",
    "effect": "主动宣告超魔增幅时，使本发法术额外消耗25%MP，换取武器/技能基础伤害骰结算结果直接提升28%",
    "exclusiveRaw": [
      "魔力枯竭"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p75",
    "num": 75,
    "name": "圣光虔诚信徒",
    "short": "圣光虔诚信徒",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "神圣系伤害效果乘区+22%，释放的治疗术与圣光护盾数值提升22%，对不死族与恶魔造成额外15%压制增伤",
    "exclusiveRaw": [
      "深渊堕落者",
      "渎神者",
      "深渊恶魔低语",
      "死灵墓园主宰",
      "阴寒惧雷体",
      "招魂百鬼夜行体",
      "深渊恶魔标记",
      "圣光排斥诅咒",
      "阴气过重招邪"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p77",
      "p78",
      "n36",
      "n73",
      "n74",
      "n84",
      "n109"
    ]
  },
  {
    "id": "p76",
    "num": 76,
    "name": "骑士荣耀誓约",
    "short": "骑士荣耀誓约",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "正面一对一决斗或守护身后10米内队友时，实际防御+22%，近战神圣/物理伤害效果乘区+20%（背后偷袭无敌意者失效）",
    "exclusiveRaw": [
      "卑鄙偷袭者",
      "怯战逃兵"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n43"
    ]
  },
  {
    "id": "p77",
    "num": 77,
    "name": "深渊恶魔低语",
    "short": "深渊恶魔低语",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "暗影、混乱、地狱火与诅咒技能效果乘区增伤+22%；对人型目标施加精神侵蚀或精神控制时无视目标14%韧性，黑市或交易交涉型副本支线UP收益+15%",
    "exclusiveRaw": [
      "圣光虔诚信徒",
      "SAN值易崩"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p75",
      "n50"
    ]
  },
  {
    "id": "p78",
    "num": 78,
    "name": "死灵墓园主宰",
    "short": "死灵墓园主宰",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -4,
    "priceLabel": "-4",
    "effect": "亡灵召唤物最大HP、实际防御与攻击伤害全面提升25%，骸骨与尸爆类法术MP消耗降低20%",
    "exclusiveRaw": [
      "圣光虔诚信徒",
      "孤僻厌世",
      "召唤物叛逆体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p75",
      "n87"
    ]
  },
  {
    "id": "p79",
    "num": 79,
    "name": "德鲁伊自然共生",
    "short": "德鲁伊自然共生",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "动物变形形态下最大HP与近战伤害提升22%，植物缠绕与自然呼唤类法术施加束缚或控制时无视目标20%韧性（或令目标本次控制豁免值-20%）",
    "exclusiveRaw": [
      "机械飞升狂",
      "自然厌弃之子"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n85"
    ]
  },
  {
    "id": "p80",
    "num": 80,
    "name": "狂战士嗜血狂乱",
    "short": "狂战士嗜血狂乱",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -4,
    "priceLabel": "-4",
    "effect": "每损失10%最大HP，近战物理效果乘区自动+4%（最高叠至+36%），狂暴状态下免疫恐惧与魅惑",
    "exclusiveRaw": [
      "心如止水",
      "怯战逃兵",
      "痛觉神经放大"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n43",
      "n13"
    ]
  },
  {
    "id": "p81",
    "num": 81,
    "name": "猎魔人青草试炼躯",
    "short": "猎魔人青草试炼躯",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -4,
    "priceLabel": "-4",
    "effect": "突变魔药毒性承受上限翻倍，夜间视觉等同白昼，剑油涂抹与法印瞬发配合对魔物怪兽增伤+25%",
    "exclusiveRaw": [
      "过敏体质",
      "魔力绝缘"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n17"
    ]
  },
  {
    "id": "p82",
    "num": 82,
    "name": "鲜血贵族夜裔",
    "short": "鲜血贵族夜裔",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "一切吸血词条的实际回血比例额外提升25%（乘算，如10%吸血变为12.5%），夜间全检定值+10%",
    "exclusiveRaw": [
      "畏光症",
      "晕血手抖",
      "贫血眩晕症"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n42",
      "n18"
    ]
  },
  {
    "id": "p83",
    "num": 83,
    "name": "吟游诗人传奇魅力",
    "short": "吟游诗人传奇魅力",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -2,
    "priceLabel": "-2",
    "effect": "战歌光环、鼓舞类辅助技能覆盖范围扩大50%，给队友提供的增益数值效果提升16%",
    "exclusiveRaw": [
      "口吃哑疾",
      "嘴臭嘲讽脸",
      "声带受损哑巴"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n55",
      "n116"
    ]
  },
  {
    "id": "p84",
    "num": 84,
    "name": "秘术封印学派",
    "short": "秘术封印学派",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "沉默、禁锢、驱散敌方增益、封印术式类技能对抗目标抵抗时无视目标25%韧性（或令目标本次控制/规则豁免值-25%）",
    "exclusiveRaw": [
      "粗枝大叶"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n29"
    ]
  },
  {
    "id": "p85",
    "num": 85,
    "name": "魔剑士符文刻蚀",
    "short": "魔剑士符文刻蚀",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "为武器施加元素附魔或符文强化时，附魔持续时间翻倍，附魔附加伤害提升22%",
    "exclusiveRaw": [
      "魔力绝缘",
      "兵刃生疏"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n23"
    ]
  },
  {
    "id": "p86",
    "num": 86,
    "name": "魔女坩埚直觉",
    "short": "魔女坩埚直觉",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -2,
    "priceLabel": "-2",
    "effect": "熬制奇幻魔药、诅咒人偶、解毒剂时制作检定值+20%，使用诅咒系道具使目标减益延长1大回合",
    "exclusiveRaw": [
      "厨房杀手"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p87",
    "num": 87,
    "name": "星界旅者坐标",
    "short": "星界旅者坐标",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "异位面、迷宫、亚空间与幻境中永远知晓出口方位，空间锚定与反传送拦截检定值+22%",
    "exclusiveRaw": [
      "路痴方向盲",
      "空间眩晕症",
      "幽闭深海恐惧"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n58",
      "n39",
      "n47"
    ]
  },
  {
    "id": "p88",
    "num": 88,
    "name": "泰坦巨兵握力",
    "short": "泰坦巨兵握力",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -4,
    "priceLabel": "-4",
    "effect": "当裸STR达到当前阶位软上限80%时，允许单手挥舞常规双手巨剑/战斧（副手可持盾或法器），但该巨兵负重按120%计",
    "exclusiveRaw": [
      "肌群萎缩链",
      "副手笨拙"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n1",
      "n2",
      "n31"
    ]
  },
  {
    "id": "p89",
    "num": 89,
    "name": "魔女之瞳_真名看破",
    "short": "魔女之瞳",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "观察奇幻生物、英灵、恶魔与魔法造物时，更快洞悉其属性抗性弱点与核心命门，针对弱点属性攻击增伤+18%",
    "exclusiveRaw": [
      "文娱绝缘体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n68"
    ]
  },
  {
    "id": "p90",
    "num": 90,
    "name": "不屈十字军",
    "short": "不屈十字军",
    "kind": "positive",
    "group": "第四维度_西式史诗奇幻与神秘学",
    "points": -3,
    "priceLabel": "-3",
    "effect": "受到诅咒、腐化、即死与灵魂抽取规则攻击时，目标规则豁免检定值额外+18%",
    "exclusiveRaw": [
      "信仰动摇"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p91",
    "num": 91,
    "name": "枪械直觉",
    "short": "枪械直觉",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -1,
    "priceLabel": "-1",
    "effect": "热武器与能量枪械命中检定值+10%（科技枪械固定命中H同步+10%），战斗中装填特种弹药不消耗动作",
    "exclusiveRaw": [
      "瞄准困难链",
      "和平主义者",
      "独眼盲区"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-枪械直觉",
    "exclusive": [
      "n21",
      "n22",
      "n44",
      "n15"
    ]
  },
  {
    "id": "p92",
    "num": 92,
    "name": "弹道精算师",
    "short": "弹道精算师",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "枪械命中检定值+18%，有效射程提升30%，重型狙击枪装填免除次要行动消耗",
    "exclusiveRaw": [
      "瞄准困难链",
      "和平主义者",
      "独眼盲区"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-枪械直觉",
    "exclusive": [
      "n21",
      "n22",
      "n44",
      "n15"
    ]
  },
  {
    "id": "p93",
    "num": 93,
    "name": "枪神领域",
    "short": "枪神领域",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -5,
    "priceLabel": "-5",
    "effect": "枪械命中检定值+28%，枪械穿甲率额外+18%、暴击率额外+10%；5米内近距使用科技枪械时解除“不从四维获取暴击与穿甲”限制，并额外享15%穿甲与命中+15%",
    "exclusiveRaw": [
      "瞄准困难链",
      "和平主义者",
      "独眼盲区",
      "近战枪手盲区"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-枪械直觉",
    "exclusive": [
      "n21",
      "n22",
      "n44",
      "n15",
      "n101"
    ]
  },
  {
    "id": "p94",
    "num": 94,
    "name": "斯安威斯坦神经耐受",
    "short": "斯安威斯坦神经耐受",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -4,
    "priceLabel": "-4",
    "effect": "义体改造、纳米装甲与超频插件的能量/耐力消耗降低25%，过载副作用削减40%",
    "exclusiveRaw": [
      "义体排斥症",
      "赛博精神病前兆"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n35",
      "n95"
    ]
  },
  {
    "id": "p95",
    "num": 95,
    "name": "王牌NewType机师",
    "short": "王牌NewType机师",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -4,
    "priceLabel": "-4",
    "effect": "驾驶人形机甲、高达、动力装甲或星际战机时，机体闪避值+22%、机体武装命中检定值+20%，且每大回合可触发1次不占用唯一反应位的火控反击（专属绑定机体照常免收容费）",
    "exclusiveRaw": [
      "机械白痴",
      "晕车晕船",
      "神经延迟滞后"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n34",
      "n39",
      "n102"
    ]
  },
  {
    "id": "p96",
    "num": 96,
    "name": "特摄变身适格者",
    "short": "特摄变身适格者",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -4,
    "priceLabel": "-4",
    "effect": "装备假面骑士腰带、光影铠甲召唤器、神光棒等变身驱动器时，变身全属性/防御增幅效率额外提升15%，必杀技骑士踢/光线效果乘区增伤+25%",
    "exclusiveRaw": [
      "羞耻心过重"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n52"
    ]
  },
  {
    "id": "p97",
    "num": 97,
    "name": "重火力倾泻狂",
    "short": "重火力倾泻狂",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用机枪、霰弹枪、火箭筒、榴弹炮与浮游炮AOE轰炸时，范围伤害效果乘区+22%；装备槽穿戴重型科技武器与重甲的负重减免40%，使用特种弹药时有35%概率不消耗库存",
    "exclusiveRaw": [
      "弹药节省强迫症",
      "瘦弱无力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p99",
    "num": 99,
    "name": "量子黑客幽灵",
    "short": "量子黑客幽灵",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "科技与赛博副本中电子入侵、接管自动炮塔、瘫痪敌方义体视觉检定值+26%",
    "exclusiveRaw": [
      "电子盲",
      "反科技原始脑"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n34",
      "n104"
    ]
  },
  {
    "id": "p100",
    "num": 100,
    "name": "战地创伤圣手",
    "short": "战地创伤圣手",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "急救包、纳米医疗针与外科手术恢复量提升30%；对0HP濒死队友施救时额外恢复其20%最大HP且免耗当回合主动作（每战限1次），并令你照护的濒死队友稳定阈值由2成功降为1成功",
    "exclusiveRaw": [
      "晕血手抖"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n42"
    ]
  },
  {
    "id": "p101",
    "num": 101,
    "name": "光学迷彩行者",
    "short": "光学迷彩行者",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "科技隐身、潜行服与消音狙击配合时，潜行检定值+22%，破隐首击暴击倍率额外+0.25",
    "exclusiveRaw": [
      "显眼包体质",
      "气血外泄灯塔",
      "迂腐武德君子剑"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n20",
      "n51"
    ]
  },
  {
    "id": "p102",
    "num": 102,
    "name": "机械公敌统御",
    "short": "机械公敌统御",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "自制无人机、自动步哨炮塔、战斗机器人的最大HP与火力伤害提升22%，同时操控上限增加",
    "exclusiveRaw": [
      "机械白痴"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n34"
    ]
  },
  {
    "id": "p103",
    "num": 103,
    "name": "辐射生化免疫体",
    "short": "辐射生化免疫体",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "丧尸病毒、生化寄生虫、核辐射与化学毒气豁免检定值+26%，完美适配生化危机与废土副本",
    "exclusiveRaw": [
      "基因崩溃体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n69"
    ]
  },
  {
    "id": "p104",
    "num": 104,
    "name": "战术武装挂架",
    "short": "战术武装挂架",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -2,
    "priceLabel": "-2",
    "effect": "战斗中切换主副武器或使用战术投掷物/弹匣完全不消耗次要行动（每大回合限2次免费快切）",
    "exclusiveRaw": [
      "丢三落四"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n59"
    ]
  },
  {
    "id": "p105",
    "num": 105,
    "name": "电磁脉冲亲和",
    "short": "电磁脉冲亲和",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -2,
    "priceLabel": "-2",
    "effect": "电系、磁轨炮、超电磁炮攻击对机械体、护盾与重甲目标造成额外20%伤害",
    "exclusiveRaw": [
      "电子盲",
      "电磁干扰脆弱体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n34",
      "n97"
    ]
  },
  {
    "id": "p106",
    "num": 106,
    "name": "军工魔改巨匠",
    "short": "军工魔改巨匠",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "工程枪改与外骨骼组装检定值+22%，在强化室强化科技侧武器防具时费用降低15%",
    "exclusiveRaw": [
      "笨手笨脚",
      "高昂战备维护费",
      "反科技原始脑"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n33",
      "n98",
      "n104"
    ]
  },
  {
    "id": "p107",
    "num": 107,
    "name": "冷血狙击呼吸",
    "short": "冷血狙击呼吸",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "本回合未移动并执行远程瞄准射击时，本发攻击命中检定值+22%，效果乘区增伤+22%",
    "exclusiveRaw": [
      "哮喘气短",
      "狂躁易怒"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n45"
    ]
  },
  {
    "id": "p108",
    "num": 108,
    "name": "空天立体机动",
    "short": "空天立体机动",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -2,
    "priceLabel": "-2",
    "effect": "使用立体机动装置、喷气背包、飞爪钩索与飞行翼装时，空中机动检定值+20%，空中攻击增伤+15%",
    "exclusiveRaw": [
      "恐高症"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n48"
    ]
  },
  {
    "id": "p109",
    "num": 109,
    "name": "反器材破甲手",
    "short": "反器材破甲手",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -3,
    "priceLabel": "-3",
    "effect": "单次远程攻击未衰减伤害高于目标最大HP的20%时，额外击穿目标14%有效防御",
    "exclusiveRaw": [
      "瘦弱无力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p110",
    "num": 110,
    "name": "废土拾荒工程师",
    "short": "废土拾荒工程师",
    "kind": "positive",
    "group": "第五维度_现代军武、科幻赛博与特摄机甲",
    "points": -2,
    "priceLabel": "-2",
    "effect": "拆解废旧汽车与机械残骸产出高阶零件概率翻倍，野外简陋环境下工程制作检定惩罚减免40%",
    "exclusiveRaw": [
      "重度洁癖",
      "洁癖强迫症"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n63"
    ]
  },
  {
    "id": "p111",
    "num": 111,
    "name": "霸王色气魄雏形",
    "short": "霸王色气魄雏形",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "STR武力威吓检定值+28%；释放气势冲击时，等级低于自身30%以上的杂兵直接眩晕1回合，同阶精英全检定值-8%持续1回合",
    "exclusiveRaw": [
      "唯唯诺诺",
      "怯战逃兵"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n43"
    ]
  },
  {
    "id": "p112",
    "num": 112,
    "name": "黑闪节奏感",
    "short": "黑闪节奏感",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "近战攻击触发自然20大成功暴击时，进入超常专注状态，接下来2大回合内暴击倍率额外+0.35且能量恢复效率+25%",
    "exclusiveRaw": [
      "反射弧超长",
      "黑闪·天选律动"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n28",
      "p265"
    ]
  },
  {
    "id": "p113",
    "num": 113,
    "name": "替身精神具现力",
    "short": "替身精神具现力",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "替身使者、背后灵、守护灵、武魂具现体的攻击伤害提升25%，本体与具现体共享感官使闪避值+12%",
    "exclusiveRaw": [
      "精神枯萎链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n26",
      "n27"
    ]
  },
  {
    "id": "p114",
    "num": 114,
    "name": "全集中常中呼吸",
    "short": "全集中常中呼吸",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "呼吸法流派技能持续期间耐力消耗降低22%，对鬼物、吸血鬼、再生型怪物造成的伤口附带3回合40%重伤减疗",
    "exclusiveRaw": [
      "哮喘气短",
      "体虚气短",
      "肺痨喘症"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n7",
      "n8"
    ]
  },
  {
    "id": "p115",
    "num": 115,
    "name": "直死线灵视感",
    "short": "直死线灵视感",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -5,
    "priceLabel": "-5",
    "effect": "极擅捕捉死角缝隙，使用匕首短刀攻击时穿甲率额外+22%，触发即死/斩杀规则判定时自身法则压制DC提升15%",
    "exclusiveRaw": [
      "粗枝大叶",
      "高度近视",
      "直死之魔眼·根源直视"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n29",
      "n14",
      "p272"
    ]
  },
  {
    "id": "p116",
    "num": 116,
    "name": "美食细胞饕餮胃",
    "short": "美食细胞饕餮胃",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "烹饪并吞食高阶幻想魔兽食材后，本场副本临时最大HP与最大耐力提升25%，恢复效果翻倍",
    "exclusiveRaw": [
      "厌食挑食",
      "玻璃肠胃"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n19"
    ]
  },
  {
    "id": "p117",
    "num": 117,
    "name": "矢量心算大脑",
    "short": "矢量心算大脑",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "学园都市超能力、念动力、重力与电磁演算类技能效果乘区增伤+22%，识破弹道打断检定值+20%",
    "exclusiveRaw": [
      "数学白痴"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n76"
    ]
  },
  {
    "id": "p118",
    "num": 118,
    "name": "死气觉悟之炎",
    "short": "死气觉悟之炎",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "当任务倒计时不足20%或队友倒下时，全属性关联检定值+15%，火焰与能量爆发技增伤+24%",
    "exclusiveRaw": [
      "顺风浪逆风投"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n78"
    ]
  },
  {
    "id": "p119",
    "num": 119,
    "name": "万花筒精神负荷耐受",
    "short": "万花筒精神负荷耐受",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用高消耗瞳术、魔眼与透支视力的技能时，反噬扣血与MP额外负担降低30%",
    "exclusiveRaw": [
      "痛觉过敏",
      "独眼龙"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n13",
      "n15"
    ]
  },
  {
    "id": "p120",
    "num": 120,
    "name": "言灵龙威血统共鸣",
    "short": "言灵龙威血统共鸣",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "血统主动技能与言灵序列的冷却时间若≥4回合则缩短25%（向下取整，最少减1回合），威力提升18%",
    "exclusiveRaw": [
      "基因排斥体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n69"
    ]
  },
  {
    "id": "p121",
    "num": 121,
    "name": "炼金等价通晓",
    "short": "炼金等价通晓",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "炼金阵构筑与物质地形重塑技能消耗MP降低20%，制造的墙壁掩体HP提升30%",
    "exclusiveRaw": [
      "笨手笨脚"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n33"
    ]
  },
  {
    "id": "p122",
    "num": 122,
    "name": "念能力誓约觉悟",
    "short": "念能力誓约觉悟",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "使用带有条件限制、冷却限制或自损代价的技能时，其正面伤害或护盾效果额外放大25%",
    "exclusiveRaw": [
      "背信弃义",
      "散漫随意"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p123",
    "num": 123,
    "name": "通透世界植物态",
    "short": "通透世界植物态",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "战斗中完全抹消自身斗气与杀意，敌方对你的反应打断与预判检定值-20%，自身闪避值+15%",
    "exclusiveRaw": [
      "杀气外露",
      "狂躁易怒",
      "气血外泄灯塔"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n45",
      "n20"
    ]
  },
  {
    "id": "p124",
    "num": 124,
    "name": "尾兽狂暴查克拉炉",
    "short": "尾兽狂暴查克拉炉",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "最大MP与最大耐力各+35%，开启变身、尾兽衣、魔人化或二阶段姿态时，持续期间效果乘区增伤+30%",
    "exclusiveRaw": [
      "魔力绝缘",
      "心魔深种"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n41"
    ]
  },
  {
    "id": "p125",
    "num": 125,
    "name": "见稽古武学复刻眼",
    "short": "见稽古武学复刻眼",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "亲眼目睹敌方施展过的武技或术法后，本场战斗后续面对同名技能时自身闪避值与豁免检定值+25%",
    "exclusiveRaw": [
      "榆木脑袋"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n40"
    ]
  },
  {
    "id": "p126",
    "num": 126,
    "name": "绝对领域AT心壁",
    "short": "绝对领域AT心壁",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "自身生成的一切体表护盾总厚度提升22%，护盾存在期间韧性额外+14%",
    "exclusiveRaw": [
      "社交狂人"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p127",
    "num": 127,
    "name": "黄金精神不灭",
    "short": "黄金精神不灭",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -3,
    "priceLabel": "-3",
    "effect": "面对因果律、时间系与精神支配规则豁免时，目标豁免值额外提升18%；自身0HP濒死纯1d20判定DC由12降至10，稳定后立即恢复10%最大HP重返战斗（每战限1次）",
    "exclusiveRaw": [
      "怯战逃兵",
      "利己背刺狂"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n43"
    ]
  },
  {
    "id": "p128",
    "num": 128,
    "name": "暗影君王统帅力",
    "short": "暗影君王统帅力",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -4,
    "priceLabel": "-4",
    "effect": "所有召唤物、影兵、契约灵兽的行动先攻提升20%，合击集火同一目标时召唤物伤害额外+22%",
    "exclusiveRaw": [
      "独狼死硬派",
      "孤狼死硬派",
      "召唤物叛逆体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n61",
      "n87"
    ]
  },
  {
    "id": "p129",
    "num": 129,
    "name": "爆衣战损狂飙",
    "short": "爆衣战损狂飙",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -2,
    "priceLabel": "-2",
    "effect": "血战越残越狂——HP≤70%（受伤）时免除受伤劣势、移动距离+20%且近战增伤+15%；HP≤30%（重伤）时近战增伤升至+28%且本轮后续Pass疲劳衰减减轻一档",
    "exclusiveRaw": [
      "保守羞怯",
      "羞耻心爆棚"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n52"
    ]
  },
  {
    "id": "p130",
    "num": 130,
    "name": "吐槽役因果免疫",
    "short": "吐槽役因果免疫",
    "kind": "positive",
    "group": "第六维度_动漫异能、替身瞳术与概念奇技",
    "points": -2,
    "priceLabel": "-2",
    "effect": "面对搞笑角色、无厘头规则怪谈或幻觉精神污染时，豁免检定值+20%，极易看破荒诞表象下的机制真身",
    "exclusiveRaw": [
      "严肃死板",
      "SAN值玻璃心"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n50"
    ]
  },
  {
    "id": "p356",
    "num": 356,
    "name": "亲和善缘",
    "short": "亲和善缘",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -1,
    "priceLabel": "-1",
    "effect": "气质温和极具眼缘，对所有非天生敌对或阵营锁死的可互动角色，初始基础好感度直接设为15（跳过冷漠初见期），首次互动正向好感额外+2",
    "exclusiveRaw": [
      "生人勿近·面目可憎链",
      "情感绝缘·无爱之躯",
      "众叛亲离·万界公敌",
      "木讷直男癌"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-亲和善缘",
    "exclusive": [
      "n127",
      "n128",
      "n131",
      "n132",
      "n126"
    ]
  },
  {
    "id": "p357",
    "num": 357,
    "name": "赏心悦目",
    "short": "赏心悦目",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -2,
    "priceLabel": "-2",
    "effect": "容貌出众举止大方，对所有非天生敌对或阵营锁死的可互动角色，初始基础好感度直接设为30，且对常规心性角色的正向好感获取效率+10%（仍严守59/79/90卡点）",
    "exclusiveRaw": [
      "生人勿近·面目可憎链",
      "情感绝缘·无爱之躯",
      "众叛亲离·万界公敌",
      "木讷直男癌"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-亲和善缘",
    "exclusive": [
      "n127",
      "n128",
      "n131",
      "n132",
      "n126"
    ]
  },
  {
    "id": "p358",
    "num": 358,
    "name": "万人迷气场",
    "short": "万人迷气场",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -3,
    "priceLabel": "-3",
    "effect": "天然散发亲近与信赖气场，对所有非天生敌对或阵营锁死的可互动角色，初始基础好感度直接设为45（直接跨入「知己莫逆 40~59」档位，免除39→40破冰阶段，仍严守59/79/90卡点）",
    "exclusiveRaw": [
      "生人勿近·面目可憎链",
      "情感绝缘·无爱之躯",
      "众叛亲离·万界公敌",
      "木讷直男癌"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-亲和善缘",
    "exclusive": [
      "n127",
      "n128",
      "n131",
      "n132",
      "n126"
    ]
  },
  {
    "id": "p359",
    "num": 359,
    "name": "绝色倾城",
    "short": "绝色倾城",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -4,
    "priceLabel": "-4",
    "effect": "惊艳绝伦令众生侧目，对所有非天生敌对或阵营锁死的可互动角色，初始基础好感度直接设为60（直接踏入「情愫暗生 60~79」门槛，免除59突破前置，仍严守79/90卡点）",
    "exclusiveRaw": [
      "生人勿近·面目可憎链",
      "情感绝缘·无爱之躯",
      "众叛亲离·万界公敌",
      "木讷直男癌"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-亲和善缘",
    "exclusive": [
      "n127",
      "n128",
      "n131",
      "n132",
      "n126"
    ]
  },
  {
    "id": "p131",
    "num": 131,
    "name": "倾国神颜_万界魅骨",
    "short": "倾国神颜",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -5,
    "priceLabel": "-5",
    "effect": "骨相神韵绝世无双，对所有非天生敌对或阵营锁死的可互动角色，初始基础好感度直接设为70（跨入「情愫暗生 60~79」高段，距80仅差10点；仍严守79突破事件与90终选硬卡点，天然免除傲慢阶层的初始轻视）",
    "exclusiveRaw": [
      "生人勿近·面目可憎链",
      "情感绝缘·无爱之躯",
      "众叛亲离·万界公敌",
      "木讷直男癌"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-亲和善缘",
    "exclusive": [
      "n127",
      "n128",
      "n131",
      "n132",
      "n126"
    ]
  },
  {
    "id": "p360",
    "num": 360,
    "name": "投其所好·赠礼通幽",
    "short": "投其所好·赠礼通幽",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -1,
    "priceLabel": "-1",
    "effect": "向可互动角色赠送契合喜好的礼物或完成个人委托时，单次正向好感增量额外+25%（向上取整，保底+2），且日常交谈误触负向扣分减半",
    "exclusiveRaw": [
      "木讷直男癌"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n126"
    ]
  },
  {
    "id": "p361",
    "num": 361,
    "name": "春风化雨·破冰能手",
    "short": "春风化雨·破冰能手",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -2,
    "priceLabel": "-2",
    "effect": "所有人物好感度与势力好感度的全局正向获取效率+20%（乘算于角色难度倍率后）；面对好感<0的非死敌角色时，首次缓和交涉可直接令负向好感减半（上限拉回至0）",
    "exclusiveRaw": [
      "高冷绝缘·难破冰山",
      "情感绝缘·无爱之躯"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n129",
      "n131"
    ]
  },
  {
    "id": "p362",
    "num": 362,
    "name": "高冷克星·难度降档",
    "short": "高冷克星·难度降档",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -3,
    "priceLabel": "-3",
    "effect": "专破高冷心防——攻略人物好感度时，目标角色的攻略难度倍率强制上浮一档（如×0.25→×0.5、×0.5→×0.75、×0.75→×1.0、×1.0→×1.25），且59/79硬卡点突破事件触发条件大幅放宽",
    "exclusiveRaw": [
      "高冷绝缘·难破冰山",
      "天厌孤煞·万人嫌",
      "情感绝缘·无爱之躯"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n129",
      "n128",
      "n131"
    ]
  },
  {
    "id": "p363",
    "num": 363,
    "name": "共鸣同契·好感战力化",
    "short": "共鸣同契·好感战力化",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -4,
    "priceLabel": "-4",
    "effect": "将羁绊转化为实战加护——当50米内有与你人物好感度达「情愫暗生(≥60)/热恋伴侣(≥80)/挚爱同契(100)」的己方角色并肩作战时，双方同步获得全检定与效果乘区+10%/+16%/+24%（取最高1档，不叠加），且你为其挡刀或治疗时额外获得+20%减伤/治疗量",
    "exclusiveRaw": [
      "情劫反噬·玻璃羁绊",
      "情感绝缘·无爱之躯",
      "众叛亲离·万界公敌"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n130",
      "n131",
      "n132"
    ]
  },
  {
    "id": "p132",
    "num": 132,
    "name": "纵横家鬼谷辩才",
    "short": "纵横家鬼谷辩才",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -3,
    "priceLabel": "-3",
    "effect": "在阵营副本与各大现实势力高层谈判利益筹码时极具说服力，完成阵营与势力任务获取的势力好感度额外+25%",
    "exclusiveRaw": [
      "嘴臭嘲讽脸",
      "社恐自闭",
      "生人勿近·面目可憎",
      "天厌孤煞·万人嫌",
      "众叛亲离·万界公敌"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n55",
      "n56",
      "n127",
      "n128",
      "n132"
    ]
  },
  {
    "id": "p133",
    "num": 133,
    "name": "跨界商业巨鳄",
    "short": "跨界商业巨鳄",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -3,
    "priceLabel": "-3",
    "effect": "高级市场回收装备比例固定取上限60%，经营个人店铺订单收益+15%，与势力商店达到友好后采购再享额外5%折上折",
    "exclusiveRaw": [
      "散财冤大头"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n54"
    ]
  },
  {
    "id": "p134",
    "num": 134,
    "name": "铁血团长将星",
    "short": "铁血团长将星",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -4,
    "priceLabel": "-4",
    "effect": "组建固定小队后，同副本在场的所有正式队员（含自身）最大HP+12%、全攻击效果乘区+10%",
    "exclusiveRaw": [
      "孤狼死硬派",
      "孤狼猎杀本能",
      "重度社恐自闭"
    ],
    "blocksFeatsRaw": [],
    "fit": "团队型构筑核心",
    "exclusive": [
      "n61",
      "p135",
      "n56"
    ]
  },
  {
    "id": "p135",
    "num": 135,
    "name": "孤狼猎杀本能",
    "short": "孤狼猎杀本能",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -4,
    "priceLabel": "-4",
    "effect": "当没有固定小队队友在身边50米内独自作战时，全检定值+20%，闪避值+18%，效果乘区增伤+26%",
    "exclusiveRaw": [
      "铁血团长将星",
      "团队簇拥者"
    ],
    "blocksFeatsRaw": [],
    "fit": "独狼型构筑核心",
    "exclusive": [
      "p134",
      "n62"
    ]
  },
  {
    "id": "p136",
    "num": 136,
    "name": "情报暗网大亨",
    "short": "情报暗网大亨",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -2,
    "priceLabel": "-2",
    "effect": "信息收集PER检定值+25%且进本首次情报收集取优势；少校解锁世界调度室后，三选一调度、列表刷新、副本回归与指定调度费用全部减半",
    "exclusiveRaw": [
      "轻信他人"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p137",
    "num": 137,
    "name": "欺诈师千面伪装",
    "short": "欺诈师千面伪装",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -3,
    "priceLabel": "-3",
    "effect": "易容改扮、伪造信物与潜伏敌营的潜行(AGI)及反侦察检定恒定取优势；成功伪装或潜伏状态下的首击视为偷袭且必定触发暴击，隐蔽自身契约者底牌特征",
    "exclusiveRaw": [
      "情绪外露",
      "迂腐武德君子剑",
      "因果仇恨磁铁",
      "严苛骑士信条"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n51",
      "n72",
      "n86"
    ]
  },
  {
    "id": "p138",
    "num": 138,
    "name": "宿命红线牵引",
    "short": "宿命红线牵引",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -3,
    "priceLabel": "-3",
    "effect": "与副本主线关键角色或预设核心角色并肩死战时，单次正向好感获取效率+20%，建立灵魂契约的前置羁绊更容易水到渠成",
    "exclusiveRaw": [
      "情感绝缘体",
      "原著剧透说教狂",
      "天煞孤星非酋王",
      "天厌孤煞·万人嫌",
      "情劫反噬·玻璃羁绊",
      "情感绝缘·无爱之躯",
      "众叛亲离·万界公敌"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n57",
      "n66",
      "n128",
      "n130",
      "n131",
      "n132"
    ]
  },
  {
    "id": "p139",
    "num": 139,
    "name": "冷面处刑审讯官",
    "short": "冷面处刑审讯官",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -2,
    "priceLabel": "-2",
    "effect": "威吓(STR)检定值+25%且恒定取优势；对处于控制、虚弱或已屈服状态的目标最终伤害效果乘区+16%，俘虏审讯必定额外套出1条有效情报或藏宝线索",
    "exclusiveRaw": [
      "心慈手软"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p140",
    "num": 140,
    "name": "名门望族气度",
    "short": "名门望族气度",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -1,
    "priceLabel": "-1",
    "effect": "接触守序与中立阵营势力时，初始势力好感度+15（免除底层轻视刁难），在正统势力商店采购额外享5%折上折",
    "exclusiveRaw": [
      "粗鄙俚俗",
      "恶名远扬悬赏犯",
      "众叛亲离·万界公敌"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n77",
      "n132"
    ]
  },
  {
    "id": "p141",
    "num": 141,
    "name": "商业区金牌店主",
    "short": "商业区金牌店主",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -2,
    "priceLabel": "-2",
    "effect": "在回廊商业区开设自身店铺或商会据点出售物品时，成交收益额外提升20%",
    "exclusiveRaw": [
      "散财冤大头"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n54"
    ]
  },
  {
    "id": "p142",
    "num": 142,
    "name": "军功章收割者",
    "short": "军功章收割者",
    "kind": "positive",
    "group": "第七维度_心智博弈、势力经营与社交羁绊",
    "points": -4,
    "priceLabel": "-4",
    "effect": "达成副本S级评价或击杀隐藏BOSS结算RP时，若原本获取≥2RP则额外多获1RP（加速军衔晋升解锁密库与调度室）",
    "exclusiveRaw": [
      "摆烂混子",
      "军功绝缘混子"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n79"
    ]
  },
  {
    "id": "p143",
    "num": 143,
    "name": "诸天全知读者视角",
    "short": "诸天全知读者视角",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -4,
    "priceLabel": "-4",
    "effect": "熟稔万界作品时间线暗桩与隐藏机制：每次进入副本自动解锁1条该世界隐藏机制、关键弱点或隐藏支线坐标，且进本首次观察/信息收集(PER)检定直接视为自然20大成功",
    "exclusiveRaw": [
      "文娱绝缘体"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-原著考据狂",
    "exclusive": [
      "n68"
    ]
  },
  {
    "id": "p144",
    "num": 144,
    "name": "原著考据狂",
    "short": "原著考据狂",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -2,
    "priceLabel": "-2",
    "effect": "观察、陷阱感知与信息收集(PER)检定值+16%，进本可迅速锚定剧情节点规避陷阱；识破目标机制或弱点后的首次攻击效果乘区增伤+16%",
    "exclusiveRaw": [
      "文娱绝缘体"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-原著考据狂",
    "exclusive": [
      "n68"
    ]
  },
  {
    "id": "p145",
    "num": 145,
    "name": "欧皇天命眷属",
    "short": "欧皇天命眷属",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -5,
    "priceLabel": "-5",
    "effect": "每场副本限1次，可将任意一次不满意的D20检定作废并顺延取骰池下一格重算；开启钻石钥匙与血腥钥匙时气运极佳",
    "exclusiveRaw": [
      "厄运缠身链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n65",
      "n66"
    ]
  },
  {
    "id": "p146",
    "num": 146,
    "name": "钥匙暴富掠夺者",
    "short": "钥匙暴富掠夺者",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -3,
    "priceLabel": "-3",
    "effect": "捏碎任何PVE钥匙选择UP奖励时获得的UP数额提升26%；捏碎PVP血腥钥匙抽取敌方UP比例由50%提升至65%",
    "exclusiveRaw": [
      "清心寡欲",
      "不杀誓约_极端和平主义",
      "钥匙缩水诅咒"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n44",
      "n75"
    ]
  },
  {
    "id": "p147",
    "num": 147,
    "name": "回廊公证VIP",
    "short": "回廊公证VIP",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -3,
    "priceLabel": "-3",
    "effect": "带出副本非摸尸原著奇物支付回廊公证费时直接打75折（减免25%），强化室升级技能费用降低15%",
    "exclusiveRaw": [
      "回廊黑户",
      "高昂战备维护费"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n67",
      "n98"
    ]
  },
  {
    "id": "p148",
    "num": 148,
    "name": "向死而生破壁者",
    "short": "向死而生破壁者",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -4,
    "priceLabel": "-4",
    "effect": "触发阶位【晋升试炼】或挑战CR≥8.5副本时，最大HP+35%、全检定值+24%、效果乘区增伤+30%",
    "exclusiveRaw": [
      "宿命薄命相",
      "次元排异反应"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n71",
      "n80"
    ]
  },
  {
    "id": "p149",
    "num": 149,
    "name": "血脉完美容器",
    "short": "血脉完美容器",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -3,
    "priceLabel": "-3",
    "effect": "融合双血统时军衔商店调和剂消耗减半且100%无排斥，血统词条触发的常驻属性与增伤效率额外放大20%",
    "exclusiveRaw": [
      "基因排斥体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n69"
    ]
  },
  {
    "id": "p150",
    "num": 150,
    "name": "灰色胚胎共鸣者",
    "short": "灰色胚胎共鸣者",
    "kind": "positive",
    "group": "第八维度_回廊底层特权与因果异数",
    "points": -3,
    "priceLabel": "-3",
    "effect": "若未来有幸获得【灰色成长装备】，吞噬同部位装备时有概率保留双词条择优预览，且黑色畸变装备剥离费减半",
    "exclusiveRaw": [
      "器灵厌弃"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n70"
    ]
  },
  {
    "id": "p151",
    "num": 151,
    "name": "炙热燃炎亲和",
    "short": "炙热燃炎亲和",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "火系法术命中检定值+14%、效果乘区增伤+16%，火焰法术造成暴击时必附加“点燃”灼烧（每回合附加本次伤害15%的火伤，持续2回合）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "chainId": "c-p-炙热燃炎亲和",
    "exclusive": []
  },
  {
    "id": "p152",
    "num": 152,
    "name": "炎爆炽核脉络",
    "short": "炎爆炽核脉络",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -4,
    "priceLabel": "-4",
    "effect": "火系法术暴击率额外+14%、效果乘区增伤+28%；若单回合内火焰法术连续触发2次暴击，下1发一至三阶火系大招改为次要行动瞬发且MP消耗降低30%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽火法",
    "chainId": "c-p-炙热燃炎亲和",
    "exclusive": []
  },
  {
    "id": "p153",
    "num": 153,
    "name": "极寒冰霜亲和",
    "short": "极寒冰霜亲和",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "冰系法术命中检定值+14%、效果乘区增伤+16%，冰系法术施加减速与冻结控制时无视目标20%韧性（或令目标本次控制豁免值-20%）",
    "exclusiveRaw": [
      "寒冷僵直体"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-极寒冰霜亲和",
    "exclusive": [
      "n90"
    ]
  },
  {
    "id": "p154",
    "num": 154,
    "name": "绝对零度碎冰手",
    "short": "绝对零度碎冰手",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -4,
    "priceLabel": "-4",
    "effect": "冰系法术效果乘区增伤+25%；对处于减速、冰冻或定身状态的目标施放冰系法术时触发“碎冰”，暴击率额外+20%、暴击倍率额外+0.3",
    "exclusiveRaw": [
      "寒冷僵直体"
    ],
    "blocksFeatsRaw": [],
    "fit": "魔兽冰法",
    "chainId": "c-p-极寒冰霜亲和",
    "exclusive": [
      "n90"
    ]
  },
  {
    "id": "p155",
    "num": 155,
    "name": "狂雷风暴亲和",
    "short": "狂雷风暴亲和",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "雷系法术命中检定值+14%、效果乘区增伤+16%，闪电法术射程提升25%，对潮湿或金属重甲目标穿甲率额外+12%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "chainId": "c-p-狂雷风暴亲和",
    "exclusive": []
  },
  {
    "id": "p156",
    "num": 156,
    "name": "天罚连锁电弧",
    "short": "天罚连锁电弧",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -4,
    "priceLabel": "-4",
    "effect": "雷系法术效果乘区增伤+18%；释放雷系单体或链状法术时，有25%概率触发“元素过载”，立即免费追加一发威力为原法术60%的同源闪电弹射至目标或附近敌人",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽元素萨",
    "chainId": "c-p-狂雷风暴亲和",
    "exclusive": []
  },
  {
    "id": "p157",
    "num": 157,
    "name": "翠风疾流亲和",
    "short": "翠风疾流亲和",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "风系法术命中检定值+14%、效果乘区增伤+16%；释放任意风系法术后，本回合自身移动距离+25%、远程物理闪避值+15%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p158",
    "num": 158,
    "name": "大地磐岩亲和",
    "short": "大地磐岩亲和",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "土系法术效果乘区增伤+16%，制造的岩石护盾与地形障壁HP提升22%，施放土系法术期间自身实际防御临时+18%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p159",
    "num": 159,
    "name": "潮汐碧水亲和",
    "short": "潮汐碧水亲和",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "水系伤害与水系治疗法术最终效果提升16%，被你水系法术命中的目标陷入“潮湿”（受到冰、雷伤害额外+15%，持续2回合）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p160",
    "num": 160,
    "name": "元素交响师",
    "short": "元素交响师",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "同时驾驭多种元素游刃有余；学习多系元素专长及跨系元素技能时裸属性门槛降低10%；连续两回合释放不同属性元素法术时，第二发MP消耗降低18%且增伤+20%",
    "exclusiveRaw": [
      "单系元素偏科"
    ],
    "blocksFeatsRaw": [],
    "fit": "多系元素",
    "chainId": "c-p-元素交响师",
    "exclusive": [
      "n81"
    ]
  },
  {
    "id": "p161",
    "num": 161,
    "name": "祈求者_万象元素尊",
    "short": "祈求者",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -5,
    "priceLabel": "-5",
    "effect": "精通火、冰、雷、风、土、水多系融合，全元素法术效果乘区增伤+20%；对已附着一种元素异常的目标施放另一系克制元素法术时，引爆“元素共鸣”（额外附加32%效果乘区爆发伤害或触发强效扩散/融化/超载特效），全元素抗性额外+15%",
    "exclusiveRaw": [
      "单系元素偏科"
    ],
    "blocksFeatsRaw": [],
    "fit": "多系元素巅峰",
    "chainId": "c-p-元素交响师",
    "exclusive": [
      "n81"
    ]
  },
  {
    "id": "p162",
    "num": 162,
    "name": "奥术充能潮汐",
    "short": "奥术充能潮汐",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "连续释放奥术系技能时每发叠1层“奥术充能”（最高4层）：每层使奥术效果乘区增伤+6%、但MP消耗+5%；施法时有15%概率触发“节能施法”，使下发奥术法术免耗MP",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽奥法",
    "exclusive": []
  },
  {
    "id": "p163",
    "num": 163,
    "name": "塑能雕塑师",
    "short": "塑能雕塑师",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "释放范围AOE法术时可精准雕塑安全空隙使友军100%豁免伤害；塑能伤害法术所用全局d20系数m<1.0时保底按1.0结算",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D塑能学派",
    "exclusive": []
  },
  {
    "id": "p164",
    "num": 164,
    "name": "防护结界大师",
    "short": "防护结界大师",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "施放防护系法术或护盾时，自动为自身叠加一层吸收盾（厚度为最大MP的25%）；使用法术反制、解除魔法与结界维持检定值+26%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D防护学派",
    "exclusive": []
  },
  {
    "id": "p165",
    "num": 165,
    "name": "幻术千面戏法师",
    "short": "幻术千面戏法师",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "幻术、镜像分身与隐形法术持续时间延长50%，敌方识破你幻象的PER/意志豁免检定值-25%，镜像存在期间自身闪避值+15%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D幻术学派",
    "exclusive": []
  },
  {
    "id": "p166",
    "num": 166,
    "name": "惑控心灵低语",
    "short": "惑控心灵低语",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "魅惑、催眠、命令术、狂笑术与精神支配类法术施加控制时无视目标28%韧性（或令目标本次控制豁免值-28%），且目标脱控后持续1回合恍惚不立即察觉施法者",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D惑控学派",
    "exclusive": []
  },
  {
    "id": "p167",
    "num": 167,
    "name": "预言命运编织",
    "short": "预言命运编织",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -4,
    "priceLabel": "-4",
    "effect": "每日进本或每场大型战斗开始时预知命运脉络（每场副本限2次），可强制使自身或视野内一名目标的某次常规检定结果上浮或下调20%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D预言学派",
    "exclusive": []
  },
  {
    "id": "p168",
    "num": 168,
    "name": "变化炼形学者",
    "short": "变化炼形学者",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "加速术、变巨术、缓慢术、石化与变形术等变化系法术的增益数值+20%，施加控制时无视目标22%韧性；蓄力或读条类法术对抗敌方打断技时自身豁免基数+25%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D变化学派",
    "exclusive": []
  },
  {
    "id": "p169",
    "num": 169,
    "name": "咒法位面召唤",
    "short": "咒法位面召唤",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "召唤元素生物、异界魔宠或施放短距传送法术时MP消耗降低20%；通过咒法召唤出的单位落地首回合自动获得20%最大HP的位面护盾与先攻+20%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D咒法学派",
    "exclusive": []
  },
  {
    "id": "p170",
    "num": 170,
    "name": "仪式典籍学者",
    "short": "仪式典籍学者",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "脱战状态下施放侦测、鉴定、警报、通晓语言等非战斗辅助/侦查类法术免耗MP；在强化室学习或升级法术类技能时UP费用降低20%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D法师仪式",
    "exclusive": []
  },
  {
    "id": "p171",
    "num": 171,
    "name": "狂野魔法涌动",
    "short": "狂野魔法涌动",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "释放主动法术时可主动开启“混沌潮汐”：使本次法术命中检定获优势且效果乘区+20%，但有25%概率触发随机魔力异象（可能为额外免费护盾、随机闪现或周边元素爆裂）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D狂野术士",
    "exclusive": []
  },
  {
    "id": "p172",
    "num": 172,
    "name": "魔契宗主恩赐",
    "short": "魔契宗主恩赐",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "与高维存在订立魔契；短休（脱战30分钟）即可瞬间回复50%最大MP，核心魔能射线/契约魔刃类招牌技效果乘区增伤+22%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "D&D邪术师Warlock",
    "exclusive": []
  },
  {
    "id": "p173",
    "num": 173,
    "name": "痛苦诅咒编织者",
    "short": "痛苦诅咒编织者",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "施加的腐蚀、痛苦诅咒、瘟疫等法术持续伤害（DoT）每跳伤害提升22%；目标身上每多挂1种你的持续负面状态，你对其造成的全部法术伤害额外+6%（最高+24%）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽痛苦术",
    "exclusive": []
  },
  {
    "id": "p174",
    "num": 174,
    "name": "邪能恶魔狩猎魂",
    "short": "邪能恶魔狩猎魂",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -4,
    "priceLabel": "-4",
    "effect": "自带“幽灵视觉”可穿透墙体侦测恶魔、亡灵与潜行目标；空中滑翔与冲锋位移距离+30%；击杀目标或暴击时剥离灵魂残片，吸收回复10%最大HP与10%耐力",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽恶魔猎手DH",
    "exclusive": []
  },
  {
    "id": "p175",
    "num": 175,
    "name": "符文死骑霜血刃",
    "short": "符文死骑霜血刃",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -4,
    "priceLabel": "-4",
    "effect": "近战兵刃可刻蚀符文（附带冰霜减速或邪恶疫病）；受到敌方伤害后下1次近战反击可触发“灵界打击”，回复过去2回合所受伤害量的25%HP；对魔法攻击常驻15%额外减伤",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽死亡骑士DK",
    "exclusive": []
  },
  {
    "id": "p176",
    "num": 176,
    "name": "戒律救赎圣盾",
    "short": "戒律救赎圣盾",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "你为友军施加护盾或直接治疗时，目标获得3回合“救赎”印记；期间你对敌方造成的神圣与暗影伤害的35%，将平均转化为所有带印记友军的治疗量",
    "exclusiveRaw": [
      "圣光排斥诅咒"
    ],
    "blocksFeatsRaw": [],
    "fit": "魔兽戒律牧",
    "exclusive": [
      "n84"
    ]
  },
  {
    "id": "p177",
    "num": 177,
    "name": "虚空暗影狂乱",
    "short": "虚空暗影狂乱",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "暗影与心灵法术命中叠加“狂乱值”，满额后可主动进入3回合“虚空形态”：法术效果乘区+26%、读条时间减半，但期间自身实际防御降低15%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽暗牧",
    "exclusive": []
  },
  {
    "id": "p178",
    "num": 178,
    "name": "图腾萨满先祖魂",
    "short": "图腾萨满先祖魂",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "可在战场插下元素图腾（图腾最大HP提升30%、光环范围+30%）；近战武器附魔元素后攻击有20%概率触发“风怒”，立即追加1次伤害为75%的顺劈普攻",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽萨满",
    "exclusive": []
  },
  {
    "id": "p179",
    "num": 179,
    "name": "圣光道标与审判",
    "short": "圣光道标与审判",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "指定1名友军挂上“圣光道标”：当你治疗其他友军时，道标目标免费同步获得40%的等额治疗；释放审判类技能后使目标3回合内承受神圣与物理伤害+12%",
    "exclusiveRaw": [
      "圣光排斥诅咒"
    ],
    "blocksFeatsRaw": [],
    "fit": "魔兽圣骑士",
    "exclusive": [
      "n84"
    ]
  },
  {
    "id": "p180",
    "num": 180,
    "name": "驯兽狂野怒火",
    "short": "驯兽狂野怒火",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "契约战宠、魔兽坐骑继承你额外的14%暴击率与穿甲率；每场战斗可开启1次“狂野怒火”，使自身与战宠接下来2回合免疫恐惧控制且伤害+25%",
    "exclusiveRaw": [
      "自然厌弃之子"
    ],
    "blocksFeatsRaw": [],
    "fit": "魔兽兽王猎",
    "exclusive": [
      "n85"
    ]
  },
  {
    "id": "p181",
    "num": 181,
    "name": "暗影之舞伏击者",
    "short": "暗影之舞伏击者",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -3,
    "priceLabel": "-3",
    "effect": "战斗中每场限2次，可消耗次要行动强行进入1回合“暗影之舞”（视为潜行状态，可释放偷袭、伏击、锁喉等潜行限定技），破隐攻击暴击率额外+14%",
    "exclusiveRaw": [
      "严苛骑士信条"
    ],
    "blocksFeatsRaw": [],
    "fit": "魔兽敏锐贼",
    "exclusive": [
      "n86"
    ]
  },
  {
    "id": "p182",
    "num": 182,
    "name": "狂徒命运骨骰",
    "short": "狂徒命运骨骰",
    "kind": "positive",
    "group": "第九维度_西式奇幻、D&D学派与魔兽体系",
    "points": -2,
    "priceLabel": "-2",
    "effect": "单手剑/弯刀配合副手短枪作战极佳；每3大回合可消耗免费行动掷一次“命运骨骰”，随机获得持续2回合的+12%暴击、+12%吸血、+20%闪避或技能冷却缩减增益之一",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魔兽狂徒贼",
    "exclusive": []
  },
  {
    "id": "p183",
    "num": 183,
    "name": "狙击阵地构筑",
    "short": "狙击阵地构筑",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -2,
    "priceLabel": "-2",
    "effect": "利用脚架、掩体或伏地架设重型狙击枪/反器材步枪时，完全免除大口径后坐力命中惩罚，有效射程额外+40%，原地静止时潜行隐匿检定值+20%",
    "exclusiveRaw": [
      "重枪后坐力难控"
    ],
    "blocksFeatsRaw": [],
    "fit": "重狙基础",
    "exclusive": [
      "n94"
    ]
  },
  {
    "id": "p184",
    "num": 184,
    "name": "幽灵观测校准",
    "short": "幽灵观测校准",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "自带风偏与弹道实时解算；远程射击无视50%以上的超有效射程伤害衰减与暴风雪/沙尘/雨雾天气惩罚，超出常规有效射程1.5倍开火依然保持精准",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "超视距弹道",
    "exclusive": []
  },
  {
    "id": "p185",
    "num": 185,
    "name": "穿墙热成像锁定",
    "short": "穿墙热成像锁定",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -4,
    "priceLabel": "-4",
    "effect": "配合电子瞄具、义眼或扫描器可透视常规墙体与烟雾锁定热源；对躲在掩体后的目标开枪时，穿透常规木石/轻钢掩体不触发掩体闪避加值，穿墙伤害保留85%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "科幻重狙核心",
    "exclusive": []
  },
  {
    "id": "p186",
    "num": 186,
    "name": "贯通一箭双雕",
    "short": "贯通一箭双雕",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用大口径狙击枪、电磁炮或重箭单发击杀/重创目标时，弹头贯穿目标身体，对直线后方15米内下1名敌人造成原伤害65%的贯穿伤害，且击杀后下发装填免费",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "反器材贯通",
    "exclusive": []
  },
  {
    "id": "p187",
    "num": 187,
    "name": "特种弹药魔术师",
    "short": "特种弹药魔术师",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "擅长调配并快速切换穿甲燃烧弹、高爆破片弹、EMP破盾弹与强效镇静针；战斗中切换弹种视为免费行动，且特种弹药附加的破甲、灼烧或破盾特效强度提升22%",
    "exclusiveRaw": [
      "弹药焦虑症"
    ],
    "blocksFeatsRaw": [],
    "fit": "战术装填",
    "exclusive": [
      "n93"
    ]
  },
  {
    "id": "p188",
    "num": 188,
    "name": "死神点名_爆头绝杀",
    "short": "死神点名",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -4,
    "priceLabel": "-4",
    "effect": "使用狙击步枪声明“头部/核心弱点”部位锁定攻击时，目标获得的部位闪避惩罚降低40%；一旦命中头部弱点，暴击倍率额外+0.35，并有概率对非BOSS低血目标触发即死威慑",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "重狙终极爆发",
    "exclusive": []
  },
  {
    "id": "p190",
    "num": 190,
    "name": "荒野左轮速射魂",
    "short": "荒野左轮速射魂",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用手枪、左轮、双枪作战时先攻检定值+25%；单回合内倾泻弹匣连射时免除后坐力递减惩罚，暴击后自动快速装填一半弹匣",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p191",
    "num": 191,
    "name": "火力压制弹幕网",
    "short": "火力压制弹幕网",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用轻重机枪、转管加特林等连射科技武器持续扫射时，本轮Pass疲劳衰减减半；被扫射覆盖区域内的敌人陷入“火力压制”（移动距离-30%、本轮闪避与主动反击检定-15%）",
    "exclusiveRaw": [
      "武器卡壳磁铁",
      "模块过热症"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n96",
      "n124"
    ]
  },
  {
    "id": "p192",
    "num": 192,
    "name": "粒子光束聚焦",
    "short": "粒子光束聚焦",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "激光枪、脉冲光束武器享受光速弹道特性，敌方常规物理闪避值对抗你时削减20%；连续两回合照射同一目标叠加“热熔”，削减目标20%实际防御",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "激光/光束流",
    "exclusive": []
  },
  {
    "id": "p193",
    "num": 193,
    "name": "等离子磁约束专家",
    "short": "等离子磁约束专家",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "等离子步枪、电浆炮等高能武器效果乘区增伤+20%、穿甲率+15%、溅射范围+25%；每战限2次可主动开启“超载射击”（本次终伤再+25%，代价为自身承受10%最大HP反噬）",
    "exclusiveRaw": [
      "武器卡壳磁铁"
    ],
    "blocksFeatsRaw": [],
    "fit": "等离子/电浆流",
    "exclusive": [
      "n96"
    ]
  },
  {
    "id": "p194",
    "num": 194,
    "name": "高斯磁轨超导",
    "short": "高斯磁轨超导",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -4,
    "priceLabel": "-4",
    "effect": "电磁步枪、轨道炮的蓄力时间减半（或同蓄力时间伤害倍率提升25%）；动能弹丸对科幻力场护盾与重型装甲额外造成35%穿甲破盾伤害",
    "exclusiveRaw": [
      "能源饥渴症"
    ],
    "blocksFeatsRaw": [],
    "fit": "高斯/轨道炮流",
    "exclusive": [
      "n100"
    ]
  },
  {
    "id": "p195",
    "num": 195,
    "name": "反物质湮灭驾驭",
    "short": "反物质湮灭驾驭",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -5,
    "priceLabel": "-5",
    "effect": "操作反物质手雷、奇点炮、歼星微缩武装时能量安全系数大增，反物质武器效果乘区增伤+25%，反物质攻击无视目标30%常规防御并附加3回合50%重伤减疗（抑制血肉/机械再生）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "高维科幻武器",
    "exclusive": []
  },
  {
    "id": "p196",
    "num": 196,
    "name": "偏导能量护盾核心",
    "short": "偏导能量护盾核心",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "穿戴科技护盾发生器或自带微型力场时，护盾最大容量提升30%；连续2回合未受伤害后每回合自动回充20%护盾；护盾破碎瞬间释放微型冲击波震退近身敌人",
    "exclusiveRaw": [
      "电磁干扰脆弱体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n97"
    ]
  },
  {
    "id": "p197",
    "num": 197,
    "name": "基因原体改造躯",
    "short": "基因原体改造躯",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -5,
    "priceLabel": "-5",
    "effect": "接受过深层双心三肺基因改造：最大HP+30%、最大耐力+30%；穿戴重型动力装甲完全免除负重与闪避惩罚，免疫常规失血昏迷与生物毒素，近战冲撞威力+25%",
    "exclusiveRaw": [
      "重枪后坐力难控",
      "幽闭头盔窒息感",
      "慢性失血宿疾"
    ],
    "blocksFeatsRaw": [],
    "fit": "星际战士/斯巴达",
    "exclusive": [
      "n94",
      "n99",
      "n117"
    ]
  },
  {
    "id": "p198",
    "num": 198,
    "name": "纳米蜂群共生体",
    "short": "纳米蜂群共生体",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -4,
    "priceLabel": "-4",
    "effect": "体内或战衣寄生可编程纳米机械集群：可消耗MP/耐力瞬时变形出近战光刃、临时塔盾或滑翔翼；战斗中每大回合末自动回复自身5%最大HP或等量护盾，穿戴科技护甲/机甲时常驻常规防御+12%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "纳米战衣流",
    "exclusive": []
  },
  {
    "id": "p199",
    "num": 199,
    "name": "义体赛博超频师",
    "short": "义体赛博超频师",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "每安装1处战斗型机械义体，自身全进攻检定值与闪避值微幅叠加（最高叠至+18%）；抵抗“赛博精神病”与神经反噬豁免值+26%",
    "exclusiveRaw": [
      "赛博精神病前兆"
    ],
    "blocksFeatsRaw": [],
    "fit": "赛博义体流",
    "exclusive": [
      "n95"
    ]
  },
  {
    "id": "p200",
    "num": 200,
    "name": "义体黑客速骇专家",
    "short": "义体黑客速骇专家",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "在视距内无需实体接线即可对敌方义体、机甲、无人机、电子炮塔隔空释放“速骇病毒”（义体过热烧伤、光学义眼致盲、武器强制卡壳），黑客战斗技能伤害+22%、成功率+30%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "赛博战斗黑客",
    "exclusive": []
  },
  {
    "id": "p201",
    "num": 201,
    "name": "浮游炮与无人机蜂群",
    "short": "浮游炮与无人机蜂群",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -4,
    "priceLabel": "-4",
    "effect": "同时操控的浮游炮、武装无人机或自爆蜂群数量上限提升50%，无人机火力命中+24%，且可为本体构建360度预警网（免疫背后偷袭额外暴击）",
    "exclusiveRaw": [
      "神经延迟滞后"
    ],
    "blocksFeatsRaw": [],
    "fit": "高达浮游炮/无人机流",
    "exclusive": [
      "n102"
    ]
  },
  {
    "id": "p202",
    "num": 202,
    "name": "相位闪烁跃迁器",
    "short": "相位闪烁跃迁器",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用相位移动、短距空间折跃科技装备时，冷却缩短25%，跃迁过程穿过实体墙体、激光网与敌方包围圈完全免疫伤害，现身瞬间首击增伤+18%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "泰坦陨落/星际",
    "exclusive": []
  },
  {
    "id": "p203",
    "num": 203,
    "name": "重力井与立场操控",
    "short": "重力井与立场操控",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "重力枪、牵引光束、微型黑洞手雷的作用范围扩大35%，聚怪拉扯与减速抗性压制+22%，且可消耗反应动作以立场偏折敌方重型炮弹与导弹",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "科幻控制流",
    "exclusive": []
  },
  {
    "id": "p204",
    "num": 204,
    "name": "轨道空投战术信标",
    "short": "轨道空投战术信标",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -4,
    "priceLabel": "-4",
    "effect": "极擅协调战术支援：释放信标呼叫工程炮击、无人机空袭、补给空投舱或大型召唤轰炸类技能道具时，延迟等待回合-1（最低即时落地），轰炸范围与伤害+25%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "战略呼叫流",
    "exclusive": []
  },
  {
    "id": "p205",
    "num": 205,
    "name": "生化异形基因猎手",
    "short": "生化异形基因猎手",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "激活生化变异形态（利爪、骨鞭、几丁质甲壳、触手）时最大HP+20%、近战伤害+20%；吞噬敌方有机生物尸体可当场回复15%最大HP与耐力",
    "exclusiveRaw": [
      "生化变异不稳定"
    ],
    "blocksFeatsRaw": [],
    "fit": "生化/虐杀原形/虫群",
    "exclusive": [
      "n103"
    ]
  },
  {
    "id": "p206",
    "num": 206,
    "name": "太空灵能幽灵",
    "short": "太空灵能幽灵",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -4,
    "priceLabel": "-4",
    "effect": "完美融合尖端科技与高维灵能：灵能念力与能量枪械/光剑联动，灵能技能增伤+26%，可隔空以灵能微调子弹弹道或反弹敌方低阶激光光束",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "星际幽灵/原力/质量效应",
    "exclusive": []
  },
  {
    "id": "p207",
    "num": 207,
    "name": "战地机动工兵",
    "short": "战地机动工兵",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -2,
    "priceLabel": "-2",
    "effect": "战场部署掩体、自动步哨炮台与地雷的耗时减半，炮台与掩体最大HP+22%；战中耗1次动作可为己方单位/科技构装体/召唤物恢复25%最大HP或重建等量护盾（每战限2次）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p208",
    "num": 208,
    "name": "机械飞升核心",
    "short": "机械飞升核心",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -5,
    "priceLabel": "-5",
    "effect": "血肉苦弱，机械飞升：完全免疫流血、中毒、瘟疫、窒息与生理痛觉惩罚，承受物理穿刺与切割伤害减免18%（但无法享受常规生物治疗术，改为通过工程修理与纳米剂高速回血）",
    "exclusiveRaw": [
      "反科技原始脑"
    ],
    "blocksFeatsRaw": [],
    "fit": "纯机械改造",
    "exclusive": [
      "n104"
    ]
  },
  {
    "id": "p209",
    "num": 209,
    "name": "量子全息诱饵",
    "short": "量子全息诱饵",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -2,
    "priceLabel": "-2",
    "effect": "可投射以假乱真的全息分身吸引敌方火力与瞄准（分身拥有移动与开火假动作）；敌方击破诱饵瞬间被反标红框，接下来2回合全队对其命中检定值+15%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p210",
    "num": 210,
    "name": "战术数据链中枢",
    "short": "战术数据链中枢",
    "kind": "positive",
    "group": "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
    "points": -3,
    "priceLabel": "-3",
    "effect": "开启团队加密战术HUD数据链：小队全员共享视野与热成像弱点标记，全队（含自身）远程武器命中检定值+12%、先攻检定值+15%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "科幻指挥官",
    "exclusive": []
  },
  {
    "id": "p211",
    "num": 211,
    "name": "诡秘魔药消化者",
    "short": "诡秘魔药消化者",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "饮用序列魔药、吸收奇异血统或扮演特定职业人格时消化进度大幅加快，职业经验PEXP额外+15%，神秘学仪式祈祷与占卜成功率+25%",
    "exclusiveRaw": [
      "失控魔药残渣"
    ],
    "blocksFeatsRaw": [],
    "fit": "诡秘之主风格",
    "exclusive": [
      "n108"
    ]
  },
  {
    "id": "p212",
    "num": 212,
    "name": "不可名状亲和者",
    "short": "不可名状亲和者",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -4,
    "priceLabel": "-4",
    "effect": "承受精神伤害与「精神侵蚀」效果减免35%，对抗精神控制时韧性+20%（进入含SAN机制的克苏鲁副本时SAN损耗同步减免35%）；处于精神侵蚀或高压疯狂态时，神秘与精神系技能反而增伤+28%",
    "exclusiveRaw": [
      "不可名状低语"
    ],
    "blocksFeatsRaw": [],
    "fit": "克苏鲁/外神流",
    "exclusive": [
      "n105"
    ]
  },
  {
    "id": "p213",
    "num": 213,
    "name": "模因与规则抗性体",
    "short": "模因与规则抗性体",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -4,
    "priceLabel": "-4",
    "effect": "面对认知危害、模因污染、必死型规则怪谈（如回头死、对视死）时，规则豁免检定值额外+28%，且极易从文本细节中直觉察觉“生路漏洞”",
    "exclusiveRaw": [
      "不可名状低语",
      "规则怪谈吸引体"
    ],
    "blocksFeatsRaw": [],
    "fit": "SCP/规则怪谈神技",
    "exclusive": [
      "n105",
      "n106"
    ]
  },
  {
    "id": "p214",
    "num": 214,
    "name": "茅山请神上身",
    "short": "茅山请神上身",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "施展请神上身、东北出马仙附体或傩戏借法时，临时属性与战力增幅提升25%、脱身后的虚弱反噬减半，对僵尸、厉鬼、邪祟造成额外26%伤害",
    "exclusiveRaw": [
      "民俗忌讳缠身"
    ],
    "blocksFeatsRaw": [],
    "fit": "中式民俗",
    "exclusive": [
      "n107"
    ]
  },
  {
    "id": "p215",
    "num": 215,
    "name": "扎纸匠与傀儡戏",
    "short": "扎纸匠与傀儡戏",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "以纸人、草人、提线木偶为媒介作战：纸人阴兵数量与面板提升22%；每场副本限1次，可提前捏制替身纸人，在遭受致命一击时强行转移50%伤害给纸人代受",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "民俗召唤/替死",
    "exclusive": []
  },
  {
    "id": "p216",
    "num": 216,
    "name": "湘西赶尸阴行手",
    "short": "湘西赶尸阴行手",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "操控炼尸、铜甲尸、行尸护卫时，炼尸最大HP提升30%、实际防御提升22%、攻击必附带尸毒，且可用战场新鲜尸体快速修补受损炼尸",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "炼尸流",
    "exclusive": []
  },
  {
    "id": "p217",
    "num": 217,
    "name": "寻龙分金风水眼",
    "short": "寻龙分金风水眼",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -2,
    "priceLabel": "-2",
    "effect": "精通十六字阴阳风水秘术：在古墓、秘境、地下城中识别机关暗门、凶煞鬼打墙与主墓室方位的PER检定值+20%，开棺摸金触发起尸诅咒概率减半",
    "exclusiveRaw": [
      "民俗忌讳缠身"
    ],
    "blocksFeatsRaw": [],
    "fit": "盗墓/堪舆",
    "exclusive": [
      "n107"
    ]
  },
  {
    "id": "p218",
    "num": 218,
    "name": "占卜塔罗与星象",
    "short": "占卜塔罗与星象",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "进入新区域或战前可执行一次塔罗/六爻/星象占卜（每日限1次）：明确获知当前行动的吉凶走向；若占得吉兆，接下来1场遭遇战全检定值+12%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "预兆流",
    "exclusive": []
  },
  {
    "id": "p219",
    "num": 219,
    "name": "诡异道具收容师",
    "short": "诡异道具收容师",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "擅长驾驭异常封印物与诅咒奇物：常规诅咒/封印奇物随机负面触发概率-40%、反噬数值减半（克苏鲁本SAN代价同步减半）；佩戴黑色品质装备虽遵守不可抵消铁律，但主城医疗中心解咒剥离费减半且黑装主属性额外+10%",
    "exclusiveRaw": [
      "封印物反噬磁铁"
    ],
    "blocksFeatsRaw": [],
    "fit": "封印物驾驭",
    "exclusive": [
      "n115"
    ]
  },
  {
    "id": "p220",
    "num": 220,
    "name": "血肉畸变适应者",
    "short": "血肉畸变适应者",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "接纳异化肉体时毫无精神排异：畸变肢体与触手攻击范围+30%、效果乘区增伤+22%，受到部位断肢打击时可消耗耐力快速蠕动再生接续",
    "exclusiveRaw": [
      "生化变异不稳定"
    ],
    "blocksFeatsRaw": [],
    "fit": "血源/畸变流",
    "exclusive": [
      "n103"
    ]
  },
  {
    "id": "p221",
    "num": 221,
    "name": "灵界穿梭漫游者",
    "short": "灵界穿梭漫游者",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -4,
    "priceLabel": "-4",
    "effect": "可消耗MP与次要行动短暂遁入“里世界/灵界”1回合：免疫常规现实物理轰炸并穿墙移动，现身瞬间发动跨界突袭命中检定值+20%（对灵界生物无效）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "灵界潜行",
    "exclusive": []
  },
  {
    "id": "p222",
    "num": 222,
    "name": "禁忌誓约献祭师",
    "short": "禁忌誓约献祭师",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "擅长血祭与物品献祭仪式：战斗中主动献祭消耗品、低阶装备或自身20%当前HP时，使本回合释放的下一发神秘学/召唤/诅咒大招威力飙升+26%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "献祭流",
    "exclusive": []
  },
  {
    "id": "p223",
    "num": 223,
    "name": "镜面诡影折射",
    "short": "镜面诡影折射",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -3,
    "priceLabel": "-3",
    "effect": "借助镜子、玻璃、水面或刀面反光可进行短距离瞬间穿梭；每场战斗限1次，可用反应动作唤出镜面反弹敌方单体射线类或凝视石化类技能",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "镜中人/媒介流",
    "exclusive": []
  },
  {
    "id": "p224",
    "num": 224,
    "name": "镇魂守墓人",
    "short": "镇魂守墓人",
    "kind": "positive",
    "group": "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
    "points": -2,
    "priceLabel": "-2",
    "effect": "铃铛、提灯、镇魂曲与棺材钉类手段威力+20%；被你击杀的目标灵魂彻底封镇，严禁触发亡语爆炸、尸变诈尸或低阶复活机制",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "克制亡灵/复活",
    "exclusive": []
  },
  {
    "id": "p225",
    "num": 225,
    "name": "不动要塞嘲讽王",
    "short": "不动要塞嘲讽王",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "嘲讽软控覆盖范围扩大30%，且施加嘲讽时无视目标35%韧性（或令目标本次控制豁免值-35%）；主动替10米内队友阻挡或分担伤害时，该次分担伤害额外获得16%减伤率",
    "exclusiveRaw": [
      "极度脆皮奶妈命"
    ],
    "blocksFeatsRaw": [],
    "fit": "主坦核心",
    "exclusive": [
      "n111"
    ]
  },
  {
    "id": "p226",
    "num": 226,
    "name": "护盾叠层建筑师",
    "short": "护盾叠层建筑师",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "你为自己或队友施加的各类护盾厚度提升22%、持续时间+1回合且允许跨技能叠加；目标身上只要存在你赋予的护盾，便额外获得14%韧性防控制",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "盾奶/盾坦",
    "exclusive": []
  },
  {
    "id": "p227",
    "num": 227,
    "name": "妙手回春纯奶圣手",
    "short": "妙手回春纯奶圣手",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "一切主动治疗技能的治疗量提升28%、群疗MP消耗降低18%；对友军产生的“过量治疗”不再浪费，直接以60%比例转化为持续2回合的临时护盾",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "纯奶核心",
    "exclusive": []
  },
  {
    "id": "p228",
    "num": 228,
    "name": "战地光环交响手",
    "short": "战地光环交响手",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "光环、战歌、领域增益类技能覆盖半径扩大40%，同时开启2种光环不再产生额外精神/MP负担，光环内队友每回合额外恢复3%最大MP与耐力",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "纯辅助Buffer",
    "exclusive": []
  },
  {
    "id": "p229",
    "num": 229,
    "name": "瘟疫诅咒毒奶师",
    "short": "瘟疫诅咒毒奶师",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "施加的易伤、虚弱、破甲、重伤减疗与瘟疫效果强度提升20%；带有你减益状态的目标阵亡时，自动将所有减益传染扩散给周围8米内最多2名敌方单位",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "纯减益Debuffer",
    "exclusive": []
  },
  {
    "id": "p230",
    "num": 230,
    "name": "天罗地网陷阱宗师",
    "short": "天罗地网陷阱宗师",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "布置机械夹、魔法陷阱、起爆阵纹与毒雾地雷的行动消耗减半，敌方侦测陷阱的PER检定值-26%，陷阱触发伤害提升26%且定身控制时间+1回合",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "陷阱伏击流",
    "exclusive": []
  },
  {
    "id": "p231",
    "num": 231,
    "name": "领域展开构筑师",
    "short": "领域展开构筑师",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "展开专属结界、召唤极端天气或固有领域时，领域范围+35%、维持消耗降低35%，领域对抗拼点判定值+25%，身处己方领域时全攻防效果+15%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "场地/结界/天气流",
    "exclusive": []
  },
  {
    "id": "p232",
    "num": 232,
    "name": "绝境弹反处决手",
    "short": "绝境弹反处决手",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "使用招架、盾反或见切类反应动作时判定成功率+25%；一旦完美弹反敌方近战攻击，直接击破敌方防御架势，使你下1次反击处决必定暴击且暴击倍率+0.35",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魂系/只狼打铁流",
    "exclusive": []
  },
  {
    "id": "p233",
    "num": 233,
    "name": "薪王翻滚无敌帧",
    "short": "薪王翻滚无敌帧",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "穿戴轻装/中装执行闪避翻滚动作时耐力消耗降低30%，闪避大型范围横扫与砸地AOE时的躲避检定值额外+26%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "魂系翻滚流",
    "exclusive": []
  },
  {
    "id": "p234",
    "num": 234,
    "name": "华丽连段评分狂",
    "short": "华丽连段评分狂",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "战斗中若连续使用不同的技能或切换不同武器交替攻击（不重复上一招），每衔接1招叠加6%效果乘区增伤与3%闪避（最高叠至+30%增伤，受击或重复出招后重置）",
    "exclusiveRaw": [
      "强迫症连招癖"
    ],
    "blocksFeatsRaw": [],
    "fit": "鬼泣ACT风格",
    "exclusive": [
      "n114"
    ]
  },
  {
    "id": "p235",
    "num": 235,
    "name": "命运赌徒千术手",
    "short": "命运赌徒千术手",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "擅长飞牌、命运骰与高风险赌博类技能：所有随机波动类技能的上限效果提升35%；每场战斗限1次，可暗施千术将随机判定的最差档结果强行改写为中上档",
    "exclusiveRaw": [
      "嗜赌成性上头"
    ],
    "blocksFeatsRaw": [],
    "fit": "卡牌/骰子/赌徒流",
    "exclusive": [
      "n110"
    ]
  },
  {
    "id": "p236",
    "num": 236,
    "name": "万象御兽大师",
    "short": "万象御兽大师",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "对副本野生奇幻魔兽、灵兽的驯服收服成功率提升35%，同时携带出战的契约兽上限+1；契约兽随战斗共同获取经验成长，且可与本体触发+25%伤害的合体连携技",
    "exclusiveRaw": [
      "自然厌弃之子",
      "召唤物叛逆体"
    ],
    "blocksFeatsRaw": [],
    "fit": "宝可梦/数码/御兽流",
    "exclusive": [
      "n85",
      "n87"
    ]
  },
  {
    "id": "p237",
    "num": 237,
    "name": "蓄力一击破天荒",
    "short": "蓄力一击破天荒",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "主动执行1回合以上蓄力（放弃当回合出手）时，蓄力期间获得霸体免打断与15%减伤；蓄力释放的下一击伤害效果乘区额外+26%，且强制击碎目标常规护盾",
    "exclusiveRaw": [
      "蓄力僵直破绽"
    ],
    "blocksFeatsRaw": [],
    "fit": "怪猎大剑/重蓄力流",
    "exclusive": [
      "n112"
    ]
  },
  {
    "id": "p238",
    "num": 238,
    "name": "极速连击刮痧变质",
    "short": "极速连击刮痧变质",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用双匕、拳爪、冲锋枪等高频多段攻击时，每命中同一目标累计4次，立即引爆一次“破防印记”，附加目标当前HP 8%的无视防御真实伤害（对BOSS有合理上限）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "高攻速/特效流",
    "exclusive": []
  },
  {
    "id": "p239",
    "num": 239,
    "name": "战利品剥取大师",
    "short": "战利品剥取大师",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -2,
    "priceLabel": "-2",
    "effect": "遵守回廊禁扒尸铁律，专精副本生态采集与钥匙收益：副本采集/魔兽生产素材获取量+35%，开启PVE/PVP掉落钥匙额外保底多出1件同阶生产素材或消耗品，副本奇物公证费-20%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "怪猎/刷子采集流",
    "exclusive": []
  },
  {
    "id": "p240",
    "num": 240,
    "name": "兵器收藏家_王之财宝",
    "short": "兵器收藏家",
    "kind": "positive",
    "group": "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "战中从背包跨兵器切换7槽武器免费不耗动作（每轮限1次），>2m³大型兵器与载具免收容费；携带≥3件不同武器时全武器常驻增伤+14%，将绑定兵器齐射投射爆发时效果乘区+28%并自动回收",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "多武切换/宝具投射流",
    "exclusive": []
  },
  {
    "id": "p241",
    "num": 241,
    "name": "枪出如龙霸王意",
    "short": "枪出如龙霸王意",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用长枪、大戟、长棍时近战攻击范围延伸30%，敌方试图贴近突进时可免费触发一次拦截突刺（每大回合限1次），长兵突刺穿甲率+14%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "中式长枪/大戟",
    "exclusive": []
  },
  {
    "id": "p242",
    "num": 242,
    "name": "琴棋书画风雅杀",
    "short": "琴棋书画风雅杀",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用古琴、长笛、折扇、判官笔、棋子作兵器时，音律与文气远程技能命中检定值+18%，施加定身或迷魂控制时无视目标20%韧性（或令目标控制豁免值-20%）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "文人武侠/儒道",
    "exclusive": []
  },
  {
    "id": "p243",
    "num": 243,
    "name": "万蛊蚀天圣手",
    "short": "万蛊蚀天圣手",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -4,
    "priceLabel": "-4",
    "effect": "培育本命蛊虫与噬金虫群：虫群攻击自带持续吸血与破甲，蛊毒类伤害提升28%，还可驱使医疗灵蛊远程为队友吞噬剧毒与治疗内伤",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "苗疆蛊修/虫修",
    "exclusive": []
  },
  {
    "id": "p244",
    "num": 244,
    "name": "金刚伏魔佛门子",
    "short": "金刚伏魔佛门子",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -3,
    "priceLabel": "-3",
    "effect": "佛门掌法、禅杖与金刚护体神通威力+22%，韧性额外+14%；对魔修、邪祟、怨灵及高恶念目标造成额外25%镇压伤害，免疫心魔乱神",
    "exclusiveRaw": [
      "阴气过重招邪"
    ],
    "blocksFeatsRaw": [],
    "fit": "东方佛修/禅武",
    "exclusive": [
      "n109"
    ]
  },
  {
    "id": "p245",
    "num": 245,
    "name": "炼器铸兵真火魂",
    "short": "炼器铸兵真火魂",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -3,
    "priceLabel": "-3",
    "effect": "锻造与炼制东方飞剑法宝检定值+22%、耗材消耗-15%且精制倾向提升；同时御使多件本命法宝的MP/神识消耗降低25%，持握亲手锻造或改装的兵器时效果乘区增伤+12%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "东方器修",
    "exclusive": []
  },
  {
    "id": "p246",
    "num": 246,
    "name": "见闻色预知未来",
    "short": "见闻色预知未来",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -4,
    "priceLabel": "-4",
    "effect": "超宽广生命气息感知（无视墙壁与伪装），能预判敌方下一瞬的进攻轨迹：面对预判内的首轮攻击闪避值+25%，反击命中检定值+24%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "海贼霸气细分",
    "exclusive": []
  },
  {
    "id": "p247",
    "num": 247,
    "name": "武装色流樱缠绕",
    "short": "武装色流樱缠绕",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -4,
    "priceLabel": "-4",
    "effect": "以霸气/气血硬化体表与兵器：物理攻击可直接伤害自然系元素化、灵体与虚化敌人；击中重甲目标时透体产生“内部破坏”，无视22%实际防御",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "海贼霸气细分",
    "exclusive": []
  },
  {
    "id": "p248",
    "num": 248,
    "name": "斩魄刀魂共鸣体",
    "short": "斩魄刀魂共鸣体",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -4,
    "priceLabel": "-4",
    "effect": "与具名神兵、魔剑、斩魄刀的灵魂同步率极高：开启武器解放形态（始解/卍解/宝具真名解放）时，持续回合延长50%、能量消耗降低22%、解放技增伤+26%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "死神/器灵解放",
    "exclusive": []
  },
  {
    "id": "p249",
    "num": 249,
    "name": "时间流速微操者",
    "short": "时间流速微操者",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -5,
    "priceLabel": "-5",
    "effect": "天生对时间法则敏感：自身所有主动技能冷却时间若≥3回合则缩短20%（最少减1回合）；每场副本限1次，可触发极短“时滞”，强行插队抢占当回合最先攻并获得1次额外次要行动",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "时间系雏形",
    "exclusive": []
  },
  {
    "id": "p250",
    "num": 250,
    "name": "因果律反噬镜",
    "short": "因果律反噬镜",
    "kind": "positive",
    "group": "第十三维度_东方细分与热门综漫补漏",
    "points": -4,
    "priceLabel": "-4",
    "effect": "天生自带微弱因果偏转力场：每场副本限1次，当自身即将承受即死诅咒、致命硬控或单次超40%最大HP的毁灭打击时，消耗反应动作将50%的伤害或该诅咒强行转嫁反噬给施术者",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "概念反伤/转嫁",
    "exclusive": []
  },
  {
    "id": "p251",
    "num": 251,
    "name": "霰弹稳控手感",
    "short": "霰弹稳控手感",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -1,
    "priceLabel": "-1",
    "effect": "装备霰弹枪时命中检定值+10%、效果乘区增伤+10%，装填特种弹药更流畅，超出10米有效射程的远距衰减惩罚减轻10%",
    "exclusiveRaw": [
      "近战枪手盲区",
      "粗暴压枪困难"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-霰弹稳控手感",
    "exclusive": [
      "n101",
      "n122"
    ]
  },
  {
    "id": "p252",
    "num": 252,
    "name": "重霰破盾手",
    "short": "重霰破盾手",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -3,
    "priceLabel": "-3",
    "effect": "装备霰弹枪时命中检定值+16%、效果乘区增伤+20%；10米内射击对护盾与轻型掩体额外+25%破坏伤害并击退普通体型目标2米；超出10米有效射程的衰减惩罚减轻20%",
    "exclusiveRaw": [
      "近战枪手盲区",
      "粗暴压枪困难"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-霰弹稳控手感",
    "exclusive": [
      "n101",
      "n122"
    ]
  },
  {
    "id": "p253",
    "num": 253,
    "name": "钢珠风暴_霰弹霸主",
    "short": "钢珠风暴",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -5,
    "priceLabel": "-5",
    "effect": "装备霰弹枪时效果乘区增伤+32%、穿甲率额外+15%、暴击率额外+10%；8米内贴脸轰击附加“强力震撼”（使目标下回合命中与闪避-15%）；单次霰弹射击击杀或击破目标护盾时，立即免费装填2发弹药（不耗行动）。",
    "exclusiveRaw": [
      "近战枪手盲区",
      "粗暴压枪困难"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-霰弹稳控手感",
    "exclusive": [
      "n101",
      "n122"
    ]
  },
  {
    "id": "p254",
    "num": 254,
    "name": "近距快拔",
    "short": "近距快拔",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -1,
    "priceLabel": "-1",
    "effect": "遭遇战首轮第1 Pass自动抢占先手顺序，切换武器与装填特种弹药改为免费附带动作；5米内近距使用枪械时命中检定值+12%、暴击率+6%",
    "exclusiveRaw": [
      "近战枪手盲区"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-近距快拔",
    "exclusive": [
      "n101"
    ]
  },
  {
    "id": "p255",
    "num": 255,
    "name": "贴身枪战专家",
    "short": "贴身枪战专家",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -3,
    "priceLabel": "-3",
    "effect": "8米内使用枪械作战进入近距压制态：命中检定恒定取优势，枪械效果乘区增伤+22%（科技枪械固定火力D同步享+22%）、自身闪避值+12%；枪托格挡防御检定值+18%",
    "exclusiveRaw": [
      "近战枪手盲区"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-近距快拔",
    "exclusive": [
      "n101"
    ]
  },
  {
    "id": "p256",
    "num": 256,
    "name": "死斗枪舞_零距压制",
    "short": "死斗枪舞",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -5,
    "priceLabel": "-5",
    "effect": "在8米内使用枪械作战时效果乘区增伤+32%、闪避值+20%、枪械暴击倍率额外+0.25；每大回合限1次，当你成功闪避敌方近战攻击后，可消耗反应动作立即贴脸回射一发（造成常规80%伤害且无视目标一半闪避）。",
    "exclusiveRaw": [
      "近战枪手盲区"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-近距快拔",
    "exclusive": [
      "n101"
    ]
  },
  {
    "id": "p257",
    "num": 257,
    "name": "投弹抛物线手感",
    "short": "投弹抛物线手感",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -1,
    "priceLabel": "-1",
    "effect": "投掷手雷、炸弹、起爆符与发射榴弹的落点命中检定值+12%，爆炸类道具与技能效果乘区增伤+10%，投掷射程+15%。",
    "exclusiveRaw": [
      "火药畏爆症"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-投弹抛物线手感",
    "exclusive": [
      "n121"
    ]
  },
  {
    "id": "p98",
    "num": 98,
    "name": "爆破艺术专家",
    "short": "爆破艺术专家",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -3,
    "priceLabel": "-3",
    "effect": "手雷、C4、炼金炸弹、起爆符与榴弹的爆炸效果乘区增伤+22%、爆炸半径+20%；熟练掌握冲击波朝向，可精准控爆使范围内友军承受的误伤降低75%（大成功时完全免伤）",
    "exclusiveRaw": [
      "手抖帕金森",
      "火药畏爆症"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-投弹抛物线手感",
    "exclusive": [
      "n32",
      "n121"
    ]
  },
  {
    "id": "p258",
    "num": 258,
    "name": "爆炎破坏神",
    "short": "爆炎破坏神",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -5,
    "priceLabel": "-5",
    "effect": "一切爆炸物与爆破类技能效果乘区增伤+35%、爆炸半径+35%、对护盾与建筑掩体造成额外30%破坏穿透；处于爆炸中心区域的敌人须过韧性检定，失败则陷入1回合眩晕或倒地。",
    "exclusiveRaw": [
      "火药畏爆症"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-p-投弹抛物线手感",
    "exclusive": [
      "n121"
    ]
  },
  {
    "id": "p259",
    "num": 259,
    "name": "便携炸药包_手搓专家",
    "short": "便携炸药包",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -2,
    "priceLabel": "-2",
    "effect": "战中投掷手雷或爆炸消耗品的每Turn上限放宽至2次（不突破回复药限制），爆炸范围与伤害+15%；利用副本原料现场制作简易炸弹耗时减半、材料消耗降低25%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p260",
    "num": 260,
    "name": "防爆抗冲击体魄",
    "short": "防爆抗冲击体魄",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -2,
    "priceLabel": "-2",
    "effect": "长期与火药冲击波打交道：自身承受一切爆炸、破片与冲击波伤害减免20%，完全免疫己方或敌方爆炸造成的耳鸣、闪光致盲与震慑倒地。",
    "exclusiveRaw": [
      "火药畏爆症"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n121"
    ]
  },
  {
    "id": "p261",
    "num": 261,
    "name": "诡雷与延时引信手",
    "short": "诡雷与延时引信手",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -2,
    "priceLabel": "-2",
    "effect": "可为手雷、起爆符与炸弹加装绊线、声控、遥控或延时引信（敌方侦测预设爆炸物的PER检定值-20%），主动引爆预设诡雷时效果乘区增伤+16%。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p262",
    "num": 262,
    "name": "特种破片与附魔装药",
    "short": "特种破片与附魔装药",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -3,
    "priceLabel": "-3",
    "effect": "可在爆炸物中填装破片、白磷、毒雾、圣银或EMP芯：爆炸伤害+12%，必定附加对应“流血/灼烧/中毒/破盾”异常，且施加该异常时无视目标20%韧性",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p263",
    "num": 263,
    "name": "定向聚能破甲爆破",
    "short": "定向聚能破甲爆破",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -3,
    "priceLabel": "-3",
    "effect": "精通C4、塑胶炸药与聚能反装甲地雷：将爆炸物贴附于城门、重甲载具、机甲或大型BOSS弱点引爆时，主动缩小一半爆炸半径，换取穿甲率额外+16%、单体效果乘区增伤+26%。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p264",
    "num": 264,
    "name": "连锁殉爆艺术",
    "short": "连锁殉爆艺术",
    "kind": "positive",
    "group": "第十四维度_霰弹近战枪械与爆炸物生态",
    "points": -4,
    "priceLabel": "-4",
    "effect": "你的任意爆炸物或爆破技能引爆时，将瞬间引燃覆盖范围内所有其他己方/敌方未引爆的手雷、地雷、起爆符、炸药桶甚至敌方腰间挂载弹药；触发连环殉爆时，每次连锁使本次爆炸总效果乘区额外+10%（最高+30%），且每大回合首次投掷/布置基础爆炸物仅消耗免费行动（限1次）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p265",
    "num": 265,
    "name": "黑闪·天选律动",
    "short": "黑闪·天选律动",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "仅限对回廊承认的敌人且在正式战斗中生效。每次攻击均有1d10000=10000的几率触发黑闪；首次触发后永久提升为1d100=100（1%），此后每次成功触发永久提升1%（判定区间向下顺延1，如99~100、98~100……）。触发黑闪时，该次攻击的伤害倍率作2.5次方，为无视效果乘区边际递减与任何缩减的独立乘区。",
    "exclusiveRaw": [
      "黑闪节奏感",
      "反射弧超长"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p112",
      "n28"
    ]
  },
  {
    "id": "p266",
    "num": 266,
    "name": "自在极意·身胜手之极",
    "short": "自在极意·身胜手之极",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "【兆（常驻）】豁免偷袭、视觉/精神幻象误导与重伤AGI劣势；面对一切非范围常规攻击常驻激活规则级【必闪】；面对【必中】、自然20或AOE攻击时，不占本Turn反应名额自动以优势D20触发免冷却【卸力】，并打破50%减伤上限——检定胜出即完全无伤闪开。每次以此规避攻击，打破「反击每大回合限1次」铁律，免行动打出1次本能反击并打破【AGI伤害折半铁律】按全额AGI修正结算、无视50%常规防御。【极（银发登极）】单场战斗累计成功规避5次或跌入≤30%重伤时自动升华至战终：额外获得+1行动轮次(Pass)、彻底免除全部Pass疲劳衰减（均按×1.0全额结算），且自身攻击与回避的全局系数m下限锁死≥1.0。",
    "exclusiveRaw": [
      "反射弧超长",
      "肢体僵直"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n28",
      "n4"
    ]
  },
  {
    "id": "p267",
    "num": 267,
    "name": "镜花水月·完全催眠",
    "short": "镜花水月·完全催眠",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "只要敌人在战斗或对峙中目睹过1次你的起手解放媒介，即无声落入完全催眠（敌方规则豁免强制劣势，无大回合上限）：中招者对你的全部命中、部位锁定与打断检定永久强制劣势；每大回合可免费发动1次感官错位，将敌方单次攻击目标直接篡改为空气、幻影或其友军（规则级【必闪】+强制转火）。每场战斗限2次，当你已被命中甚至遭受致命打击时，可强行回溯宣告「方才斩中的只是幻影」——本次伤害、控制与即死完全无效，你现身于任意合法站位并免费打出1次免投必中背刺反击（仅在敌方直接触碰真身兵刃期间催眠暂停）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p268",
    "num": 268,
    "name": "全知全能·未来改写",
    "short": "全知全能·未来改写",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "洞悉无限分歧的未来：常驻免疫偷袭与未知陷阱，先攻检定免投直接取m=1.5满值；【知晓即失效】每场战斗可针对已目睹的敌方主动技能或规则词条宣告“知晓”（最多锁定2项），被知晓的能力无法对你造成伤害、控制或负面（除非敌方以更高位格规则压制）；【改写未来】每场战斗限2次，不占行动与反应名额直接改写当下结果——可令敌方已落地的杀招（含自然20）变为「在未来已被提前打断且武器护甲崩碎」，或跳过命中检定在敌方必经之路上降下1次不可闪避、不可防御反应的未来必中重击。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p269",
    "num": 269,
    "name": "六眼·无下限解析",
    "short": "六眼·无下限解析",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "【极致微操】一切主动技能、领域与维持能力的MP/咒力/灵力/耐力消耗压降至原值的5%（最低1点），豁免「精神枯竭」与顶层词条「消耗+30%~50%」重代价；【苍天之瞳】入战看穿敌方完整面板与破绽，打断类【识破】免除劣势改为优势，全部蓄力/读条技能压缩为瞬发且不可打断；【无下限过滤】常驻极微耗空间减速力场，使未携带空间切断/规则必中/高阶破壁词条的常规物理与投射物攻击自动减速归零（触发规则级【必闪】；即便被高阶规则攻破，剩余伤害仍享独立40%减免）。",
    "exclusiveRaw": [
      "凡浊绝灵体",
      "神魂残缺"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n11",
      "n27"
    ]
  },
  {
    "id": "p270",
    "num": 270,
    "name": "八握剑·万象适应轮",
    "short": "八握剑·万象适应轮",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "背后悬停虚影法轮持续解析一切现象：战斗中每承受或直面同一种伤害属性、技能体系、异常状态或规则词条，法轮转动叠加进度——第1次后对该现象获得独立40%减伤与+40%韧性/豁免，第2次80%，第3次起彻底完成适应进入绝对【无敌】态（跳过90%常规减伤封顶，完全免伤免控免负面）；完成适应后，你针对该目标与同源防御的攻击自动演化出克制法则，直接穿透护盾、无视常规防御与同类规则保护（持续至战终；对高出自身2大阶以上的超脱法则免伤上限封顶85%）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p271",
    "num": 271,
    "name": "赛亚人血脉·濒死狂飙",
    "short": "赛亚人血脉·濒死狂飙",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "仅限在回廊承认的正式生死战斗中生效（严禁自残、队友互打或非实战刷血）。实战跌入≤30%重伤阈值时豁免全部重伤惩罚并进入独立×1.5输出乘区；触及0HP濒死挣扎并稳住或获救时，当场激发血脉回复50%HP与耐力。每场副本只要在正式生死战中经历濒死（HP≤15%或0HP挣扎）并存活治愈，打破【自由属性点唯一死锁】与【本阶裸基础属性软上限】，永久触发血脉狂飙：裸基础四维全属性永久+3（或任选2项主属性各+5），并永久累加+5%无视边际递减的独立全伤害乘区（跨副本永久保留；常规副本限1次，晋升试炼/CR≥8.5高危本限2次）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p272",
    "num": 272,
    "name": "直死之魔眼·根源直视",
    "short": "直死之魔眼·根源直视",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "【死线斩断（常驻）】全部攻击直击存在本源——无视护盾（穿盾扣血）、无视常规防御与百分比减伤、跳过真实防御定额抵扣，且造成的损血附带根源封伤（本战无法被任何治疗、吸血或常规再生恢复）；【刺穿死点】每场战斗限1次，无需目标低于血线阈值强行宣告刺穿死点——对同阶及以下无视【锁血】与【免死】走优势规则系能力判定，胜出当场进入正式死亡；对高阶BOSS/隐藏BOSS强行削去当前HP的35%无视一切保护与限伤的本源削血，并永久剥夺其1条免死/再生机制。",
    "exclusiveRaw": [
      "直死线灵视感",
      "粗枝大叶"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p115",
      "n29"
    ]
  },
  {
    "id": "p273",
    "num": 273,
    "name": "黄金体验镇魂曲·归零",
    "short": "黄金体验镇魂曲·归零",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "独立于本体意识之外的因果级自动权柄：【一切归零】每场战斗限1次（每场副本上限2次；即使本体陷入眩晕、时停、即死或被篡改命运亦可自动触发），将敌方刚刚宣言并结算完的任意1次行动、杀招、控制、反伤或因果改写彻底退回“零”——伤害、负面与死亡从未抵达真实，而敌方冷却、MP/耐力与Turn/Pass照常扣除，目标下1大回合全检定强制劣势并失去反应名额；【生命反噬】每大回合限1次，以生命赋予创造物代承或反弹敌方1次常规单体攻击的100%伤害。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p274",
    "num": 274,
    "name": "世界·时间停滞",
    "short": "世界·时间停滞",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "直接打破回廊「分轮次交错（严禁单人连动）」铁律：每场战斗限1次，以免费行动冻结半径30米内一切时间流逝，凭空插入1整个仅属于你的独立大回合（含你全部Pass轮次）。时停期间敌方无法行动与反应、闪避归0、一切主动防御与必闪失效；你的全部攻击免投必中且免除Pass疲劳衰减，所有伤害与投射物积蓄至时停结束瞬间合并为单段毁灭结算（仅吃1次真实防御定额抵扣）。面对高阶时间抗性敌手时，改为强行掠夺其1轮Pass并剥夺其本大回合全部反应与70%闪避。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p275",
    "num": 275,
    "name": "限制器破除·一拳界限",
    "short": "限制器破除·一拳界限",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "永久无视各阶位裸基础属性软上限（25/40/55/70）；徒手与纯物理拳脚攻击无视Pass疲劳衰减、常规物理免疫与效果乘区超2倍边际递减；【认真一拳】每场战斗限1次，徒手挥出超越框架的一击——基础武器倍率强行升格为当前位阶修正系数的×3倍，打破70%穿甲上限直达100%穿甲，余波可直接震碎同阶及以下领域结界与护盾；【无止境成长】每完整通关1场回廊副本（仅凭自身肉体武艺、不靠法术/召唤逃课），徒手与纯物理伤害永久叠加+10%独立乘区，肉体常规防御与真实防御永久+10%（跨副本无限累计）。",
    "exclusiveRaw": [
      "重症肌无力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n2"
    ]
  },
  {
    "id": "p276",
    "num": 276,
    "name": "奇迹·神之心脏",
    "short": "奇迹·神之心脏",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "【愈伤愈神】战斗中每累计损失25%最大HP（或单次承伤超30%最大HP），伤势瞬间化为等额生命恢复与神躯膨胀，本场战斗内STR、CON、最大HP与独立全伤害乘区同步+30%（打破「单项属性增益≤基础值200%」上限，可无限叠加）；【绝境神迹】每场战斗自带2次奇迹复活（HP归零时化作更庞大的光之巨人满血再起并立刻叠2层奇迹）；处于以寡敌众或挑战高阶强敌时，所有检定常驻优势且全局系数m保底≥1.1。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p334",
    "num": 334,
    "name": "黑科技奇点·机械降神",
    "short": "黑科技奇点·机械降神",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -30,
    "priceLabel": "-30",
    "effect": "覆写科技装备改装底层上限——亲手打造的科技整机改装容量上限翻倍，整机改装火力/命中总上限额外突破+30%/+15%，且允许同机叠装2枚同功能不同阶位数值模块；每场副本限1次，可将1件自制紫品科技整机临时超频升格为准银/半法则态（本战最终D与H独立×1.6并附加1条原著概念级特效）",
    "exclusiveRaw": [
      "机械电子盲",
      "接口排异·老式架构"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n34",
      "n125"
    ]
  },
  {
    "id": "p277",
    "num": 277,
    "name": "超级赛亚人·黄金血统",
    "short": "超级赛亚人·黄金血统",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "战斗中可消耗次要行动（或暴怒/队友倒下时免费自动）点燃黄金气焰变身，每大回合消耗8%最大耐力维持：打破「单项属性增益≤基础值200%」铁律，变身期间你的实际STR、AGI、CON、PER全四维直接按乘算倍率暴涨（同步重算衍生面板与属性修正）——一/二阶超一（全实际属性×1.5）、三阶解锁超二（×1.8且额外+1Pass）、四阶超三/超红（×2.2且免除Pass2衰减）、五阶超蓝（×2.6且全伤害附带神之气独立×1.3）。期间免疫恐惧、威压与重伤劣势。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p278",
    "num": 278,
    "name": "小宇宙·第七感奇迹",
    "short": "小宇宙·第七感奇迹",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "【同样的招式对圣斗士不会起第二次作用】本战承受过敌方某项具名技能1次后，自第2次起对该技能常驻激活规则级【必闪】；若该技能携【必中】或为范围技，则你对其享有独立75%减伤（跳过90%常规封顶）且免疫其附带异常。【光速第七感】每场战斗可主动点燃或于≤30%重伤绝境自动爆发3大回合第七感：先攻升格为光速第一顺位，额外获得+1行动轮次(Pass)且免除Pass衰减；所有攻击直击原子层面无视常规防御与护盾吸收；附带1次「燃尽小宇宙」锁血免死（保1HP并打出1发独立+200%增伤的绝命奥义）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p279",
    "num": 279,
    "name": "万物贯通·X之权柄",
    "short": "万物贯通·X之权柄",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "【取消弹道与过程】全部远程射击、光束与直线穿透技能跳过飞行过程，扳机扣下瞬间贯通枪口与目标间一切掩体、护甲与单位——常驻规则级【必中】，不可被任何防御反应（招架/格挡/卸力/闪烁）或打断技拦截，且无视常规防御、百分比减伤与护盾直伤本源（仅受真实防御与锁血/无敌约束）；【完圣体虚化】每场战斗限1次（或濒死自动睁开双目），进入3大回合光之虚化态：对一切非空间/非高阶概念的实体与能量攻击常驻【无敌】，贯穿攻击化为范围光柱。",
    "exclusiveRaw": [
      "枪械弓弩白痴"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n22"
    ]
  },
  {
    "id": "p280",
    "num": 280,
    "name": "一气化三清·太上道身",
    "short": "一气化三清·太上道身",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "消耗20%最大MP化出2具实体太清/玉清道身，各拥有本体80%实际四维、独立Pass轮次与完整技能/法宝复刻库（冷却与本体独立，与本体合击时三才共振独立增伤+30%）；【移形替劫】道身碎裂仅反噬10%MP；本体遭遇致命伤或即死时无需反应名额即可与任意存活道身瞬移换位，由道身代承全部致命伤与诅咒（每具道身可替死1次）。",
    "exclusiveRaw": [
      "天生绝脉",
      "凡浊绝灵体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n10",
      "n11"
    ]
  },
  {
    "id": "p281",
    "num": 281,
    "name": "王之财宝·无限宝库",
    "short": "王之财宝·无限宝库",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "零实体消耗展开金色空间投射海量概念宝具，自动匹配克制目标种族与弱点的原典兵器（对神性、龙种、魔物、不死、重甲触发+40%独立特攻与额外40%穿甲）；【饱和覆盖】可消耗主要行动展开宝具暴雨——单次动作拆分为3段独立打击且免除Pass衰减，压制范围内敌方闪避-40%；每场战斗限1次抛出【天之锁】，对神性/高阶强敌发动优势法则束缚（封锁位移与闪避2大回合，韧性挣脱难度翻倍）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p282",
    "num": 282,
    "name": "无限剑制·心象固有结界",
    "short": "无限剑制·心象固有结界",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "战斗中目睹的非超脱级冷兵器、枪械或神兵皆可瞬时投影（复刻85%武器基础伤害与全部特效），并可引爆为「幻想崩坏」——造成该武器×2.5倍独立倍率的范围破甲爆破（跳过效果乘区边际递减）；【固有结界】每场战斗限1次，消耗35%最大MP展开3大回合剑丘结界：投影消耗归零，每次主动攻击免费附带1次剑雨追击（打破「追击每大回合限1次」铁律），全部防御判定反应转为优势。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p283",
    "num": 283,
    "name": "十二试炼·神躯不朽",
    "short": "十二试炼·神躯不朽",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "一切来源阶位低于自身1大阶的常规攻击、杂兵与低阶技能最终伤害强制归零；每场副本自带3次强制【免死】（触发时清空负面、恢复50%最大HP并获当回合剩余时间【无敌】）；每次因某类属性或同一技能触发免死后，本场副本对该属性/技能永久获得独立80%减伤（直穿常规90%封顶），对其施术者反击独立+35%。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p284",
    "num": 284,
    "name": "领域展开·必中必杀",
    "short": "领域展开·必中必杀",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "每场战斗限1次，消耗30%最大MP/能量构筑半径25米生得领域（持续3大回合，覆写地形与低阶结界）：领域内你的全部攻击与技能常驻规则级【必中】，打破效果乘区超2倍边际递减并赋予自身全输出独立×1.35；敌方在领域内每大回合初须过韧性/意志对抗，失败则该回合禁防御反应且回合末吃1次必中领域余波。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p285",
    "num": 285,
    "name": "神威·双瞳虚化空间",
    "short": "神威·双瞳虚化空间",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "每大回合免费激活1次（不占反应名额；再耗本Turn反应可发动第2次），将受击部位转入异空间——对一切非空间法则的物理、法术、AOE、真伤与必中锁定实现完全虚化【无敌】（代价是虚化瞬间无法同时发动实体反击）；另可消耗MP发动空间扭曲，强行吞噬敌方1发大型投射物/能量大招（后续可原样吐出反击）或造成无视护甲的空间撕裂真实伤害。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p286",
    "num": 286,
    "name": "手术果实·ROOM空间支配",
    "short": "手术果实·ROOM空间支配",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "无维持消耗展开半径30米球形手术空间：每大回合可消耗免费行动发动2次「屠宰场·坐标置换」（免检定互换空间内任意两单位/物体/飞行中的攻击，可直接把敌方大招弹给其友军或换位脱死）；空间内斩击化为覆满ROOM的空间断层（无视物理外甲与常规防御，对杂兵/精英直接触发无痛断肢失能），技能附带高频内脏穿刺真实伤害。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p287",
    "num": 287,
    "name": "绯红之王·墓志铭与时删",
    "short": "绯红之王·墓志铭与时删",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "【墓志铭】每大回合开始前直接预知敌方核心单位本大回合行动意图与关键检定趋势（防御/打断反应常驻优势）；【时间删除】每场战斗限2次，以免费行动削去1轮Pass内的敌方过程——敌方资源与冷却照扣，你化为不可干涉的虚影获得完全【无敌】与【不可选中】并绕至任意敌后，时删结束瞬间免费打出1次免投必中背刺部位暴击（视作锁定头/核心×2.0且无劣势）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p288",
    "num": 288,
    "name": "愚者秘偶·灵体嫁接",
    "short": "愚者秘偶·灵体嫁接",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "【概念嫁接】每场战斗限2次，不占反应名额，将正在落向你身上的致命伤害、即死诅咒、规则必中或硬控完整嫁接转移给场上另一名敌人、召唤物或环境物；【灵体之线与秘偶替死】每大回合持续侵蚀敌方灵体之线（每层降目标10%闪避与韧性，叠满3层可接管其1回合行动），且每场副本自带1次“秘偶互换”强制【免死】。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p289",
    "num": 289,
    "name": "霸王色缠绕·王者威压",
    "short": "霸王色缠绕·王者威压",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "近战物理攻击缠绕隔空霸王色黑雷：免触碰反伤、打破「穿甲率70%上限」额外无视50%常规防御（总穿甲可叠至90%），每次命中附带基础伤害15%的霸王色震荡真实伤害；入战免费释放1次王者威压（等级低25%以上杂兵直接晕厥，精英/强敌全检定-15%且首回合失反应），本体常驻【霸体】。",
    "exclusiveRaw": [
      "怯战逃兵"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n43"
    ]
  },
  {
    "id": "p290",
    "num": 290,
    "name": "暴食本源·无尽吞噬",
    "short": "暴食本源·无尽吞噬",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "仅限对回廊承认的敌人在正式战斗中生效：亲手击杀精英/BOSS/隐藏BOSS吞噬其残骸——打破【自由属性点唯一死锁】永久掠夺其1项核心裸基础属性的3%（向下取整保底+1，每场副本限2次），或永久拓印其1项非超格被动抗性/种族词条；同时每次击杀立即回复25%最大HP、MP与耐力。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p291",
    "num": 291,
    "name": "时序超频·双倍轮次",
    "short": "时序超频·双倍轮次",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "永久获得+1行动轮次(Pass)（无视裸AGI门槛），彻底取消自身全部Pass疲劳衰减（Pass2/3/4+均按×1.0全额结算），且打破「每Turn限1次反应」铁律获得每Turn 2次反应名额。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p292",
    "num": 292,
    "name": "魔网回响·双重咏唱",
    "short": "魔网回响·双重咏唱",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "你主动施放的每一个法术、神通或超凡技能结算后，自动免费对同目标/同区域复读释放1次75%威力的回响版本（零消耗、不占行动与Pass，独立结算武器段与技能段，独立触发命中、暴击、挂异常与DoT引爆）。",
    "exclusiveRaw": [
      "凡浊绝灵体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n11"
    ]
  },
  {
    "id": "p293",
    "num": 293,
    "name": "万军王座·君主权柄",
    "short": "万军王座·君主权柄",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "召唤物/亡灵/傀儡/影兵数量上限翻倍，召唤与维持消耗减半；全部召唤物100%共享你的暴击率、暴击倍率、穿甲率、异常附加与击杀特效（打破「击杀特效仅限本体直杀」）；本体承伤由存活召唤物分摊40%，遭遇致命伤时可献祭1只召唤物强制触发【免死】并保留满盾。",
    "exclusiveRaw": [
      "亡者之书·孤狼献祭"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p318"
    ]
  },
  {
    "id": "p294",
    "num": 294,
    "name": "命运骰主·因果篡改",
    "short": "命运骰主·因果篡改",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "直接干涉<公平骰池系统>：每场战斗限1次（每场副本上限3次），可在投骰落地前或落地瞬间，强行将自身或敌方任意1颗关键D20检定直接篡改为【自然20（m=1.5，越过必闪）】或【自然1（m=0.5，必失）】，无视优势/劣势与普通重骰覆盖。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p335",
    "num": 335,
    "name": "神匠造物主·万象神炉",
    "short": "神匠造物主·万象神炉",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "所有五门生活制造、同阶升品、逆向工程与重铸升阶检定恒定取优势且免疫自然1炸炉，大成功线放宽至18~20；亲手造出的非耗材装备自带1条额外工匠专属破限词条槽（不占原2条基础位）；主材消耗减半，无图纸亦可直接凭记忆制造蓝/金/紫装备且零DC惩罚",
    "exclusiveRaw": [
      "炸炉体质·粗劣工匠"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n123"
    ]
  },
  {
    "id": "p336",
    "num": 336,
    "name": "新人类火控·全领域浮游炮",
    "short": "新人类火控·全领域浮游炮",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -20,
    "priceLabel": "-20",
    "effect": "打破弹幕、多管与成组浮游炮共用一次行动及一份D的铁律——操控的浮游炮/无人机/外置挂载武装每大回合获得1次独立协同齐射（额外结算65%完整D，不占本体行动与Pass疲劳）；每大回合免费展开感应防壁拦截1次来袭远程攻击50%伤害；允许将自身PER修正的15%折算并入超凡科技武器最终D",
    "exclusiveRaw": [
      "接口排异·老式架构",
      "机械电子盲"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n125",
      "n34"
    ]
  },
  {
    "id": "p295",
    "num": 295,
    "name": "念能力·誓约与制约",
    "short": "念能力·誓约与制约",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "战前或放招前可向回廊现场立下严苛制约（如限定只对某类敌人、自残30%HP、封禁其他手段、本战此后禁用该技能等），依制约严苛度令该招获得独立×1.5~×2.5倍率（跳过效果乘区边际递减）并拔高1阶法则压制；违背誓约当场扣50%最大HP并封技2大回合。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p296",
    "num": 296,
    "name": "绝对命令·Geass篡志",
    "short": "绝对命令·Geass篡志",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "每场副本对每名有心智目标限1次，目光直视零消耗走优势精神规则对抗下达1条绝对命令（对常人/低阶必中；对同阶精英/BOSS可强制其1大回合自断招式、放弃反应、全力轰击友军1次或吐露全部弱点）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p297",
    "num": 297,
    "name": "飞雷神·瞬身印记",
    "short": "飞雷神·瞬身印记",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "攻击、投掷苦无或触碰即刻下不可常规净化的时空间印记；每大回合免费发动2次无视距离与禁锢/定身的瞬时空间跳跃（可带友军或转移1发来袭投射物），现身后首次攻击命中常驻优势且独立增伤+30%。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p298",
    "num": 298,
    "name": "真魔人觉醒·风格极意",
    "short": "真魔人觉醒·风格极意",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "战斗中累计4次命中/闪避/弹反或变招即满槽，免费开启3大回合【真魔人形态】：独立输出×1.4、额外+1移动与次要行动、常驻【霸体】、每大回合初无视减疗回复12%最大HP，开启瞬间震退周围敌军并重置本Turn反应名额。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p299",
    "num": 299,
    "name": "炼金真理·无阵等价重构",
    "short": "炼金真理·无阵等价重构",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "双手合十以次要行动瞬时重构半径15米非超脱级物质——直接分解敌方非绑定护甲/外骨骼（常规防御临时归零1大回合）、瞬造等同35%最大HP的掩体/尖刺囚笼，或零成本炼成属性克制弹药与临时兵器。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p300",
    "num": 300,
    "name": "薪王余火·不死人韧性",
    "short": "薪王余火·不死人韧性",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "每场战斗限1次，次要行动“捏碎余火”：最大HP临时+40%并瞬间满血，全部攻击附带25%薪火真实伤害；免疫恐惧、精神侵蚀（克苏鲁本同步免疫理智崩溃）与血线即死斩杀，与精英/BOSS交锋每大回合叠1层传火意志（每层5%独立减伤与+6%韧性，最高5层）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p301",
    "num": 301,
    "name": "解放极意·真名常驻",
    "short": "解放极意·真名常驻",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "核心神兵/法宝/具名武器的解放态（始解、卍解、宝具真名解放、机甲超频）持续回合翻倍、消耗降40%，解放技打破效果乘区超2倍边际递减且武器基础伤害骰直接取最大骰面。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p302",
    "num": 302,
    "name": "绝对必中·因果死锁",
    "short": "绝对必中·因果死锁",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "攻击与指向技能常驻规则级【必中】（无视常规闪避、掩体、视野、距离衰减与普通必闪），暴击范围额外拓宽+1格，部位锁定攻击不再触发命中劣势。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p303",
    "num": 303,
    "name": "全效暴击·万法暴虐",
    "short": "全效暴击·万法暴虐",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "打破「DoT/溅射/治疗默认不暴击」铁律——法术、召唤物、爆炸物、持续伤害（DoT每跳）及自身治疗/护盾全部按自身暴击率与暴击倍率暴击，且每大回合首次暴击回复10%最大MP与耐力。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p304",
    "num": 304,
    "name": "杀戮重置·永动连斩",
    "short": "杀戮重置·永动连斩",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "亲手击杀回廊承认敌人（或打空BOSS一阶段血条）时，全部主动技能冷却直接清零、返还60%消耗，并免费获得1次额外主要行动（每大回合最多以此触发2次）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p305",
    "num": 305,
    "name": "绝对反伤·痛楚回响",
    "short": "绝对反伤·痛楚回响",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "打破「反伤上限50%」铁律——承受的一切伤害（含真伤与护盾吸收）的60%无视距离与防御以真实伤害反弹来源；触发格挡/招架/护盾吸收时反弹比例飙升至100%。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p306",
    "num": 306,
    "name": "资源熔断·血蓝归一",
    "short": "资源熔断·血蓝归一",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "HP/MP/耐力三池可任意互相替代支付技能消耗（以HP支付时消耗减半且该招获得独立×1.3增伤），三池上限互按20%增幅，免疫「精神枯竭」与「疲惫」惩罚。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p337",
    "num": 337,
    "name": "战地纳米工坊·瞬时重构",
    "short": "战地纳米工坊·瞬时重构",
    "kind": "positive",
    "group": "第十五维度_神话异数与破格机制",
    "points": -10,
    "priceLabel": "-10",
    "effect": "随身内置亚空间纳米打印炉，任何环境均视作顶级工坊（基础修正+3）；战斗中耗1次次要行动即可现场完成科技装备改型、换核心或即时打印1枚同阶绿/蓝快拆模块装机生效；击杀科技/机械/重甲敌人的瞬间可远程纳米回收1份同阶精密零件或核心主材",
    "exclusiveRaw": [
      "炸炉体质·粗劣工匠"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "n123"
    ]
  },
  {
    "id": "p307",
    "num": 307,
    "name": "白骨之甲",
    "short": "白骨之甲",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -2,
    "priceLabel": "-2",
    "effect": "入战自动获得2层、每击杀1名敌人获得1层“白骨护甲”（上限5层，每层提供6%最大HP体表护盾+3%物理减伤）；任意护甲层被击破时向5米内溅射骨片造成穿刺反伤。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p308",
    "num": 308,
    "name": "骨矛贯灵",
    "short": "骨矛贯灵",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "骸骨系投射与法术（骨矛、骨魂、骨刺）获得直线穿透且不衰减，穿甲率额外+18%、骸骨法术效果乘区增伤+20%；骨矛穿透目标后在终点折返分裂出2枚次级骨片二次打击主目标。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p309",
    "num": 309,
    "name": "白骨牢笼与风暴",
    "short": "白骨牢笼与风暴",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "骨牢与骨墙最大HP+40%，被困目标每回合受白骨割裂流血且禁锢位移；周身环绕白骨风暴期间额外获得+14%暴击率与+15%减伤",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p310",
    "num": 310,
    "name": "尸爆连环艺术",
    "short": "尸爆连环艺术",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "引爆尸体或血肉残骸时爆炸范围+35%、效果乘区增伤+28%（附带目标最大HP比例的物理+火焰混合伤）；若本次尸爆击杀了新敌人，自动免费连锁引爆新产生的尸体（每大回合最多连锁2次）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p311",
    "num": 311,
    "name": "鲜血宝珠采集者",
    "short": "鲜血宝珠采集者",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "鲜血技能命中或暴击时在战场凝结“鲜血宝珠”；拾取/吸收宝珠立即回复10%最大HP并令下次攻击效果乘区增伤+20%；满血吸收时溢出治疗100%转化为强固护盾（上限为最大HP的35%）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p312",
    "num": 312,
    "name": "血雾化身",
    "short": "血雾化身",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "化血/血雾类保命技冷却-1回合；血雾期间免疫物理与常规控制，且每移动3米自动在地面凝结1具“凝血残骸”（视作完整战场尸体，可供尸爆或召唤亡灵）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p313",
    "num": 313,
    "name": "鲜血傀儡羁绊",
    "short": "鲜血傀儡羁绊",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "鲜血魔像/血傀儡为你分摊25%本体承伤；每当魔像攻击触发吸血时，你同步获得50%等额治疗。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p314",
    "num": 314,
    "name": "鲜血压制·沸血一击",
    "short": "鲜血压制·沸血一击",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "每累计消耗或回复等同于自身50%最大HP的血量（或每3大回合），下一次鲜血技能必定触发“鲜血压制”：额外附加「（当前HP+当前护盾值）×15%」的无视常规防御真实伤害爆发（遵循真伤先扣盾规则）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p315",
    "num": 315,
    "name": "血肉塑尸术",
    "short": "血肉塑尸术",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -2,
    "priceLabel": "-2",
    "effect": "专治单体BOSS战无尸可用：你对同一目标每累计命中4次（或消耗次要行动献祭8%当前HP），即可强行在其脚下剥离出1具“活性残骸”（视作完整尸体，可供召唤骷髅、引爆尸爆或吞噬回蓝）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p316",
    "num": 316,
    "name": "死灵精魂收割",
    "short": "死灵精魂收割",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "战场任意单位（含己方亡灵）阵亡或每消耗1具尸体时，立即回复12%最大MP/精魂并叠1层“死灵精魂”（每层+4%全法术与召唤物效果乘区增伤，上限6层，持续至本战结束）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p317",
    "num": 317,
    "name": "骷髅军团支配",
    "short": "骷髅军团支配",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "骷髅战士/骷髅法师/魔像统御上限+2，继承本体50%防御与抗性；每大回合可用1次免费行动召出骷髅牧师，为全部存活亡灵回复20%HP并赋予2回合+20%狂暴增伤。",
    "exclusiveRaw": [
      "亡者之书·孤狼献祭"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p318"
    ]
  },
  {
    "id": "p318",
    "num": 318,
    "name": "亡者之书·孤狼献祭",
    "short": "亡者之书·孤狼献祭",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "当你场上无任何亡灵召唤物时生效，将亡灵军团潜能全部献祭给本体：常驻获得最大HP+20%、暴击率+14%、暴击倍率+0.30、骸骨/鲜血/暗影法术效果乘区增伤+28%。",
    "exclusiveRaw": [
      "骷髅军团支配",
      "万军王座·君主权柄"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p317",
      "p293"
    ]
  },
  {
    "id": "p319",
    "num": 319,
    "name": "多重诅咒编织",
    "short": "多重诅咒编织",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -4,
    "priceLabel": "-4",
    "effect": "打破同名或同类诅咒互斥覆盖限制，允许同一目标同时生效最多3种不同诅咒；诅咒作用范围+50%，且每大回合首次释放诅咒改为次要行动（不占主输出回合）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p320",
    "num": 320,
    "name": "衰老与伤害加深",
    "short": "衰老与伤害加深",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "削弱类诅咒额外使目标最终伤害-18%、移动距离-30%；易伤类诅咒额外使目标承受物理与暗影伤害+20%，并强行撕开20%常规物理免疫或高额减伤。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p321",
    "num": 321,
    "name": "铁处女与衰老处决",
    "short": "铁处女与衰老处决",
    "kind": "positive",
    "group": "第十六维度_暗黑死灵与亡灵秘法",
    "points": -3,
    "priceLabel": "-3",
    "effect": "被你诅咒的敌人攻击你或你的召唤物时，反噬其自身攻击力35%的暗影真伤；当被诅咒的常规/精英敌人HP跌破15%（BOSS为8%）时，诅咒自动触发“衰老处决”直接斩杀（算你亲手击杀并产尸）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p322",
    "num": 322,
    "name": "病灶催化·命中即跳",
    "short": "病灶催化·命中即跳",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -5,
    "priceLabel": "-5",
    "effect": "打破「DoT仅大回合结算」铁律：你的任意攻击或主动技能命中带有你施加的持续伤害（流血、中毒、灼烧、瘟疫、腐蚀、痛苦诅咒等）的目标时，立即额外结算1次目标身上所有你的DoT的单回合伤害（不消耗剩余持续回合；同一目标每大回合最多触发3次）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p323",
    "num": 323,
    "name": "瘟疫温床·极速叠层",
    "short": "瘟疫温床·极速叠层",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "每次施加持续伤害或异常状态时层数直接+1（不可叠层类则额外附带1种不同基础异常），且无视目标20%常规异常抗性；每大回合你的首次普攻或基础攻击自动免费附带1种你已掌握的DoT。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p324",
    "num": 324,
    "name": "末日引爆·瞬时结算",
    "short": "末日引爆·瞬时结算",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "每大回合限1次，可消耗次要行动（或指定终结技）主动引爆目标身上全部由你施加的持续伤害：瞬间按剩余总回合数的120%一次性结算并清空；若该次引爆击杀目标，自动将引爆前的满层DoT传染给周围10米内所有敌人。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p325",
    "num": 325,
    "name": "蚀骨腐化·越跳越痛",
    "short": "蚀骨腐化·越跳越痛",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -3,
    "priceLabel": "-3",
    "effect": "你的DoT每完成1次伤害结算（含被「病灶催化」触发的额外结算），使目标常规防御与全抗性临时降低3%（可叠8层=24%）；且目标身上每存在1种不同DoT，所有DoT的结算伤害再额外互相增幅+10%。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p326",
    "num": 326,
    "name": "溢出转化·护盾转伤",
    "short": "溢出转化·护盾转伤",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "持有护盾期间，你当前护盾值的15%直接附加为下一次攻击的额外真实伤害；护盾被击破瞬间向周围6米爆发等同原护盾最大值40%的震荡反伤并击退敌人。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p327",
    "num": 327,
    "name": "完美弹反·架势崩解",
    "short": "完美弹反·架势崩解",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "格挡/招架反应检定成功且超出敌方命中≥5点（或自然20大成功）时，触发“完美弹反”：打破50%反应减伤上限使本次完全免伤，强制打断敌方连段并赋予1回合“失衡（承伤+35%）”，且立即免费反击1次必中暴击。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p328",
    "num": 328,
    "name": "溢杀传导·连锁收割",
    "short": "溢杀传导·连锁收割",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "单体攻击击杀目标时，溢出的过量伤害按80%化作无视掩体的冲击波自动弹射给12米内最近敌人；若再次击杀可继续传导（每大回合最多连续传导3次）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p329",
    "num": 329,
    "name": "召唤协同·指令联动",
    "short": "召唤协同·指令联动",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "每当你本体用主动攻击或技能命中目标时，场上所有射程内的召唤物/傀儡/无人机立即免费对该目标发动1次协同普攻（每大回合每只限触发1次），打通本体与召唤物联动。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p330",
    "num": 330,
    "name": "以战养战·连击不熄",
    "short": "以战养战·连击不熄",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "连续命中同一目标时，每累计2次命中使后续攻击资源消耗减半、穿甲率+8%（最多叠3层）；叠满3层时本回合立即免费追加1次基础攻击（每大回合限1次）。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p331",
    "num": 331,
    "name": "血怒缓死·死斗分期",
    "short": "血怒缓死·死斗分期",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "自身每损失10%最大HP获得+6%独立增伤与+3%吸血；每大回合限1次，受到足以致死的超额伤害时不会当场暴毙，而是将超额伤害转为3回合分期流血结算，留出反手吸血逆转的窗口。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p332",
    "num": 332,
    "name": "超载蓄力·读条压缩",
    "short": "超载蓄力·读条压缩",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "可消耗1次次要行动或放弃本回合移动进行“超载压缩”，将原本需要2回合吟唱的大招压缩为当回合瞬发；若对原本瞬发的技能使用，则基础威力与范围+35%且释放期间【霸体】不可打断。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p333",
    "num": 333,
    "name": "双相裂解·跨系连携",
    "short": "双相裂解·跨系连携",
    "kind": "positive",
    "group": "第十七维度_机制质变与体系核心",
    "points": -4,
    "priceLabel": "-4",
    "effect": "同一大回合内先后用两种不同体系或属性的攻击（如物理→法术、枪械→异能、诅咒→骸骨）命中同一目标时，立即引爆“双相裂解”：附加35%独立爆发伤害并返还后一招30%的能量消耗。",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "p338",
    "num": 338,
    "name": "战地快拆魔手",
    "short": "战地快拆魔手",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -2,
    "priceLabel": "-2",
    "effect": "将科技装备标准快拆件换装带入实战——战斗中每大回合可耗1次次要行动完成1件快拆模块或挂件的现场装卸并即时重算最终D/H（免检）；拆下非核心耗材或转接件时有50%概率回收再利用",
    "exclusiveRaw": [
      "接口排异·老式架构"
    ],
    "blocksFeatsRaw": [],
    "fit": "科技装备快拆改装",
    "exclusive": [
      "n125"
    ]
  },
  {
    "id": "p339",
    "num": 339,
    "name": "高密布线·容量微榨",
    "short": "高密布线·容量微榨",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "由你亲手改装或装配的科技整机，整机改装容量上限+2（蓝品及以上+3）；占用≥4的功能模块或跨体系核心在你手中容量占用-1（最低1，仍遵守整机火力/命中阶位总上限）",
    "exclusiveRaw": [
      "机械电子盲"
    ],
    "blocksFeatsRaw": [],
    "fit": "科技装备改装",
    "exclusive": [
      "n34"
    ]
  },
  {
    "id": "p340",
    "num": 340,
    "name": "极限调校·超频枪匠",
    "short": "极限调校·超频枪匠",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -4,
    "priceLabel": "-4",
    "effect": "撬动整机改装总上限——由你亲手调校并装备的科技整机，改装火力上限额外+8%、改装命中上限额外+5%（如五阶40%/20%提至48%/25%）；所装数值模块的火力/命中加成效率额外放大20%（保底+1%）",
    "exclusiveRaw": [
      "炸炉体质·粗劣工匠",
      "机械电子盲"
    ],
    "blocksFeatsRaw": [],
    "fit": "科技武器改装极限",
    "exclusive": [
      "n123",
      "n34"
    ]
  },
  {
    "id": "p341",
    "num": 341,
    "name": "跨系嫁接工程师",
    "short": "跨系嫁接工程师",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -4,
    "priceLabel": "-4",
    "effect": "对科技装备执行改接口、换核心、跨体系超凡驱动改造时，工程检定值+26%、跨体系主材损耗-25%；允许将自身MP/灵力/咒力无缝接入纯科技武装供能，跨体系核心模块容量占用-1、主动消耗-20%",
    "exclusiveRaw": [
      "接口排异·老式架构",
      "机械电子盲"
    ],
    "blocksFeatsRaw": [],
    "fit": "超凡科技跨系改造",
    "exclusive": [
      "n125",
      "n34"
    ]
  },
  {
    "id": "p342",
    "num": 342,
    "name": "逆向解析黑客脑",
    "short": "逆向解析黑客脑",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "对样机或副本科技执行逆向解析时检定值+24%、研究材料消耗-30%，失败额外保留50%研究耗材；执行拆解时主材返还上限由1/2提至2/3（精制以上高达80%，向下取整），且绝不损毁内部精密模块",
    "exclusiveRaw": [
      "机械电子盲"
    ],
    "blocksFeatsRaw": [],
    "fit": "逆向工程与拆解",
    "exclusive": [
      "n34"
    ]
  },
  {
    "id": "p343",
    "num": 343,
    "name": "人机共鸣·破甲弹道仪",
    "short": "人机共鸣·破甲弹道仪",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -4,
    "priceLabel": "-4",
    "effect": "专治科技枪械不从四维取得暴击与穿透——使用固定D/H科技武器射击时，可将自身裸STR穿甲率的50%与AGI暴击率的50%通过火控同步投影到武器上（受全局70%穿甲上限约束）；精确射手步枪静止瞄准改为免费行动（每大回合限1次），重狙复位降为仅耗1主要行动",
    "exclusiveRaw": [
      "瞄准困难链"
    ],
    "blocksFeatsRaw": [],
    "fit": "科技枪械暴击穿甲",
    "exclusive": [
      "n21",
      "n22"
    ]
  },
  {
    "id": "p344",
    "num": 344,
    "name": "多管齐射·火力分配官",
    "short": "多管齐射·火力分配官",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "使用共用一份D的弹幕、多管武器或成组浮游炮执行分击多目标时，待分配的整数D总额先按×1.25扩充再拆分；每大回合免费切换1次浮游炮或无人炮台集火指令（不占次要行动）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "多管武器与浮游炮分击",
    "exclusive": []
  },
  {
    "id": "p345",
    "num": 345,
    "name": "老练工坊学徒",
    "short": "老练工坊学徒",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -1,
    "priceLabel": "-1",
    "effect": "五大生活技能（锻造/裁缝/炼金/工程/烹饪）制作与改装检定值+12%；制作白/绿品与常规耗材时材料消耗-15%、制作耗时减半",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "五大生活技能入门",
    "exclusive": []
  },
  {
    "id": "p346",
    "num": 346,
    "name": "精工刻铭大师",
    "short": "精工刻铭大师",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -4,
    "priceLabel": "-4",
    "effect": "执行生活制造、科技同阶升品或改型检定时，精制门槛由1.1×DC放宽至1.03×DC，大成功线由自然20放宽至19~20（仍遵守不越级产出银/黑/红/灰铁律），精制附带微效词条概率大幅提升",
    "exclusiveRaw": [
      "炸炉体质·粗劣工匠"
    ],
    "blocksFeatsRaw": [],
    "fit": "精制与大成功造物",
    "exclusive": [
      "n123"
    ]
  },
  {
    "id": "p347",
    "num": 347,
    "name": "无图盲造·灵感工匠",
    "short": "无图盲造·灵感工匠",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "缺图纸强行制作或同阶升品蓝/金装备时不再强制降档，缺图纸基础修正惩罚由-5减半至-2；野外简陋环境制作上限由白品放宽至绿品及同阶基础科技模块（野外-3惩罚减半为-1）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "野外制造与缺图强造",
    "exclusive": []
  },
  {
    "id": "p348",
    "num": 348,
    "name": "止损护炉大师",
    "short": "止损护炉大师",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "生活制造、改装、升品、逆向或重铸升阶掷出自然1大失败时，免疫炸炉无视防御反噬伤并按普通失败结算；普通失败主材损耗由50%压降至20%（每场副本/休整期保底2次），重铸升阶失败返还40%升阶核心主材",
    "exclusiveRaw": [
      "炸炉体质·粗劣工匠"
    ],
    "blocksFeatsRaw": [],
    "fit": "制造容错与保底",
    "exclusive": [
      "n123"
    ]
  },
  {
    "id": "p349",
    "num": 349,
    "name": "旧坯重铸·圣手锻师",
    "short": "旧坯重铸·圣手锻师",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -4,
    "priceLabel": "-4",
    "effect": "执行满强装备重铸升阶或科技整机同阶升品（白→绿→蓝→金→紫）时，基础修正额外+3（乘玩家位阶系数降最终DC）、核心主材需求-25%；成功后免费附赠+2强化等级（不超新上限，遵循强化保留铁律）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "满强重铸升阶与同阶升品",
    "exclusive": []
  },
  {
    "id": "p350",
    "num": 350,
    "name": "百业通才·复合工坊主",
    "short": "百业通才·复合工坊主",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "在锻造/裁缝/炼金/工程/烹饪中任选2门互为跨体系专业支持（免外援费），且拥有任意1个生活职业即可在五门生活技能上通用满足蓝/金/紫的「生活职业准入前置」（技能等级、图纸与主材要求照旧）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "多系生产制造",
    "exclusive": []
  },
  {
    "id": "p351",
    "num": 351,
    "name": "高纯配药·无毒炼金术",
    "short": "高纯配药·无毒炼金术",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "自制恢复药剂的固定毒性降低60%，连续使用前两次衰减由减半改善为仅衰减20%（保留80%）；自制伤害道具的属性修正系数额外+25%，自制耗材每批次同份主材额外多产+1份",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "自制药剂与伤害道具",
    "exclusive": []
  },
  {
    "id": "p352",
    "num": 352,
    "name": "移动火炮架·重机稳固躯",
    "short": "移动火炮架·重机稳固躯",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "单兵手持支撑式机枪无需架设即保满额1.12命中系数且移动射击无劣势；重狙与重炮脚架减负上限由70%提至85%，装备槽穿戴重型科技武器与模块的总负重减免30%",
    "exclusiveRaw": [
      "肌群萎缩链"
    ],
    "blocksFeatsRaw": [],
    "fit": "支撑式机枪与重狙",
    "exclusive": [
      "n1",
      "n2"
    ]
  },
  {
    "id": "p353",
    "num": 353,
    "name": "高能充能核心·超凡稳压",
    "short": "高能充能核心·超凡稳压",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "能量枪械、外骨骼、浮游炮与超凡科技模块的MP/耐力驱动消耗与特种弹药消耗降低25%；带冷却或充能的科技装备冷却时间-1大回合（最低1回合）",
    "exclusiveRaw": [
      "能源饥渴症",
      "模块过热症"
    ],
    "blocksFeatsRaw": [],
    "fit": "能量武装与超凡科技续航",
    "exclusive": [
      "n100",
      "n124"
    ]
  },
  {
    "id": "p354",
    "num": 354,
    "name": "模块化战甲技师",
    "short": "模块化战甲技师",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -3,
    "priceLabel": "-3",
    "effect": "每件由你亲手制造或改装过的科技防具、动力甲或义体额外提供+12%装备防御或装备闪避（依主偏向）；战斗中可耗1次次要行动紧急超载护甲护盾发生器，获得15%最大HP应急护盾（每战限2次）",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "动力甲与科技防具",
    "exclusive": []
  },
  {
    "id": "p355",
    "num": 355,
    "name": "强化室白金工匠",
    "short": "强化室白金工匠",
    "kind": "positive",
    "group": "第十八维度_生产制造与科技改装",
    "points": -2,
    "priceLabel": "-2",
    "effect": "在主城强化室强化亲手制造、升品或重铸的装备时UP费用-20%（可与军工魔改巨匠叠加，总折扣封顶30%）；强化至满强前置时，下次重铸升阶基础修正额外+1",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "fit": "强化室与重铸养成",
    "exclusive": []
  },
  {
    "id": "p364",
    "num": 364,
    "name": "99%=0%，1%=100%",
    "short": "99%=0%，1%=100%",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -2,
    "priceLabel": "-2点",
    "effect": "你的命运被极端概率法则接管——所有D20检定中，自然大失败的骰面范围翻倍（自然1~2均直接判为大失败），但同时自然大成功与极端困难检定的大成范围也翻倍（自然19~20均直接判为大成功，面对极难/传奇级检定或极低胜率搏命时大成功判定区间同步×2）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p365",
    "num": 365,
    "name": "信仰之跃",
    "short": "信仰之跃",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -2,
    "priceLabel": "-2点",
    "effect": "只要下方并非岩浆、深渊虚空等必死绝境，当你从高处纵身跃下时，落点处总能“恰到好处”地出现干草车、遮阳棚、落叶堆或水洼等缓冲物（或借3米内已有缓冲物），强制无视100%坠落伤害并在落地后自动进入1大回合潜行隐蔽状态；若借高空坠落直接对下方敌人发起突袭首击，本次攻击最终命中+15%且效果乘区增伤+20%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p366",
    "num": 366,
    "name": "落地水",
    "short": "落地水",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -2,
    "priceLabel": "-2点",
    "effect": "开局获得绑定奇物「铁水桶」（不占槽位与负重）。高空坠落瞬间可以免费行动向脚下倒出水源，水流向四周蔓延3米形成临时水体，触水瞬间强制抵消100%坠落伤害；事后可消耗次要行动将水源重新舀回桶内反复使用（仅限防摔、灭火与地形交互，禁止无限刷水淹没副本）。",
    "exclusive": [
      "n133"
    ],
    "exclusiveRaw": [
      "User不溶于水"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "p367",
    "num": 367,
    "name": "一桶牛奶（同链一阶 · 与「腐肉配牛奶」单选）",
    "short": "一桶牛奶（同链一阶 · 与「腐肉配牛奶」单选）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -2,
    "priceLabel": "-2点",
    "effect": "开局获得绑定奇物「一桶牛奶」（不占槽位与负重，每场战斗限1次，脱战自动补满）。消耗次要行动仰头喝光整桶牛奶，立即强制清除自身所有常规异常与负面状态（流血、中毒、灼烧、致盲、减速、虚弱等统统洗净）；但严格遵循原版法则——你身上所有持续中的临时正面BUFF也会被这桶牛奶一并喝没。",
    "exclusive": [
      "p377"
    ],
    "exclusiveRaw": [
      "腐肉配牛奶（同链二阶 · 「一桶牛奶」进阶版，同链单选）"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "p368",
    "num": 368,
    "name": "不要在意女孩子裙底有什么",
    "short": "不要在意女孩子裙底有什么",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -2,
    "priceLabel": "-2点",
    "effect": "无视常规物品的体积与长度限制——只要未超出你的负重上限，无论多离谱的重型武器、火箭筒、长枪大剑还是大型奇物，都能违背物理法则地随身藏匿于裙摆下方（若未穿裙装则自动平替为衣摆/风衣内侧）。任何常规安检、搜身与探查均无法发现；战斗中切换或从裙底取用武器视为免费行动，且每场战斗首次从裙底突然掏出重型/长柄武器发起攻击时，该击最终命中+15%、暴击率额外+15%且效果乘区增伤+15%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p369",
    "num": 369,
    "name": "战术纸箱",
    "short": "战术纸箱",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -3,
    "priceLabel": "-3点",
    "effect": "开局获得绑定奇物「战术纸箱」（不占槽位与负重，可随时折叠收纳）。拥有两种用法：①潜行躲藏：在未被直视时钻入箱内保持静止，潜行与反侦察检定最终值+40%，可蒙蔽常规视觉与扫描；②纸箱诱敌：在敌方附近故意显露或轻晃纸箱，可吸引周围非首领敌人的注意力上前查看，趁其走近掀箱瞬间破箱发难，本场战斗直接锁定全场最高先攻权（纸箱遭火攻/爆破损毁后，脱战自动复原）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p370",
    "num": 370,
    "name": "潜（无）行（双）",
    "short": "潜（无）行（双）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -3,
    "priceLabel": "-3点",
    "effect": "当你处于潜行/隐匿状态却被敌人识破、触发警报或正面撞破时，心态瞬间切换为「目击者清零模式」：本次战斗全程获得临时全伤害增伤+20%（计入效果乘区）且先攻与威吓检定最终值+15%；若能在敌方成功传出警报前将场上所有目击者全数击倒，脱离战斗后仍可满足“无目击潜行”类任务或成就判定。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p371",
    "num": 371,
    "name": "犟人精神",
    "short": "犟人精神",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -3,
    "priceLabel": "-3点",
    "effect": "你拥有一根筋死磕到底的恐怖执念：①越挫越勇：对同一目标、同一机关或同一项行动（攻击、破拆、制造等）连续尝试失败时，每次失败都会使你下一次同类检定的最终值额外+15%（上限+45%），直至成功为止；②逆反护体：当你遭到敌人威吓/劝降，或被队友劝阻“别硬上/赶紧撤”时，反骨瞬间拉满——当回合免疫恐惧、魅惑与动摇，且接下来违背劝告执行的1次行动伤害或检定额外+15%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p372",
    "num": 372,
    "name": "社交的手腕·暗黑心理学·人性的秘密",
    "short": "社交的手腕·暗黑心理学·人性的秘密",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -3,
    "priceLabel": "-3点",
    "effect": "你熟读并背诵了全套《社交的手腕》《暗黑心理学》《人性的秘密》精装地摊秘籍：①大师微表情读心：与NPC或其他契约者交涉时，洞察动机与识破谎言的PER检定最终值+25%（更易摸清对方底牌诉求）；在契约者摊位、黑市与副本原住民商人处议价享8%买卖优惠（受经济系统上限约束），且日常互动获取正向人物好感度的效率额外+20%；②听懂掌声（翻车彩蛋）：当你察言观色掷出自然1大失败，或毫无筹码强行空手套白狼翻车时，嘴里会不受控制地飙出一堆味儿太冲的成功学鸡汤金句，对方会当场把你当成卖课骗子，直接冷场并小幅扣除好感度。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p373",
    "num": 373,
    "name": "胖虎的歌喉",
    "short": "胖虎的歌喉",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -4,
    "priceLabel": "-4点",
    "effect": "消耗次要行动放声高歌（冷却3大回合）：开唱瞬间强制打断半径15米内所有未佩戴特制耳塞单位正在进行的蓄力与读条动作（每场战斗限1次）；维持歌唱期间每大回合对范围内无差别造成 max(CON修正, PER修正) × 1.0 点音波精神伤害（不暴击，吃抗性），并使范围内敌方因脑仁嗡鸣导致命中与施法检定最终值-12%。你可在战前为固定小队成员分发简陋耳塞（使其免受打断且承受音波误伤-70%），但对野生盟友与中立NPC仍极易激怒对方并拉低好感度。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p374",
    "num": 374,
    "name": "无下限术士",
    "short": "无下限术士",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "你的战斗方式彻底抛弃了底线与体面。当你施展下三滥损招（如扬沙泼秽物、低俗咒言、恶意打断施法等），或声明部位锁定瞄准敌方下三滥要害部位时：①精准缺德：无视部位锁定带来的命中劣势与额外闪避惩罚，且该次行动的命中与成功率额外+15%；②道心破碎：每次下三滥招式或瞄准成功后，目标必须立刻进行一次PER豁免检定，豁免失败则叠加1层「战意下降」（每层使目标全检定与造成伤害-10%）；叠满3层时目标当场陷入「精神崩溃」（彻底破防、陷入1大回合硬控/失神或直接失去战意溃逃；对无理智机械/纯能量体不触发精神崩溃）。（同一目标每场战斗至多触发1次「精神崩溃」）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p375",
    "num": 375,
    "name": "野兽猎人",
    "short": "野兽猎人",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "①生态解剖：对非人型的野兽、魔物、虫族与龙类生物作战时，因熟知其生理构造，造成的伤害额外+15%（声明部位锁定时提升至+22%）；②剥取达人：你亲手击杀的非召唤单位尸体将完整保留不会立即气化，在正常钥匙掉落之外可额外进行「剥取摸尸」——常规单位1次、精英单位2次、BOSS级单位3次，额外产出原著特色锻造素材、珍稀食材、消耗品或少量UP。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p376",
    "num": 376,
    "name": "神秘乞丐",
    "short": "神秘乞丐",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -7,
    "priceLabel": "-7点",
    "effect": "“小弟，看你骨骼惊奇，是万中无一的练武奇才！”——在第1~3副本周期于回廊商业区闲逛时，必定触发1次神秘乞丐拦路兜售奇遇（终身限购1本）：仅需支付 100~300 UP 的零花钱，即可从3本契合你最高裸基础属性方向的【五阶银色绝学秘籍】（如《如来神掌》《独孤九剑》等）中任选1本购入。未达五阶前该技能自动处于随自身阶位逐阶解封数值的伴生封印态，且学习与装备该绝学时无视属性与前置专长门槛。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p377",
    "num": 377,
    "name": "腐肉配牛奶（同链二阶 · 「一桶牛奶」进阶版，同链单选）",
    "short": "腐肉配牛奶（同链二阶 · 「一桶牛奶」进阶版，同链单选）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "继承「一桶牛奶」的万能净化能力，升级为每场战斗可用2次且不再洗掉自身正面BUFF。此外获得极其离谱的铁胃代谢——随时可消耗次要行动生吞腐肉、怪兽生肉、带毒/过期消耗品甚至战场残渣，立即恢复25%最大HP与25%最大耐力（随后可顺手喝牛奶清掉食物自带的中毒/腐蚀反噬）；且每次通过牛奶清除自身负面状态时，每清掉1项额外使下回合伤害+10%（上限+30%）。",
    "exclusive": [
      "p367"
    ],
    "exclusiveRaw": [
      "一桶牛奶（同链一阶 · 与「腐肉配牛奶」单选）"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "p378",
    "num": 378,
    "name": "show me the money",
    "short": "show me the money",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -6,
    "priceLabel": "-6点",
    "effect": "创角进入无限回廊主城的瞬间，终端闪过一行绿色复古秘籍提示，你的个人账户直接凭空到账 10,000 UP；且此后每当你成功通过【晋升试炼】突破至新的大阶位（二至五阶）时，秘籍提示将再次跳动，额外为你注入 (2,500 × 新阶位经济系数[4/9/16/25]) UP 的合法启动资金（无任何债务与负面代价）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p379",
    "num": 379,
    "name": "摇手指",
    "short": "摇手指",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "获得专属特殊技能《摇手指》（不占用8个通用技能槽，主要行动，消耗20点MP或耐力，冷却2大回合）。战斗中抬起一根食指轻轻晃动刺激大脑，从多元宇宙技能库中完全随机抽取1个技能并无视属性与阶位门槛当场瞬发（按公平骰决定摇出结果的离谱程度）：高骰面可能摇出跨阶神话必杀、强力控制或全屏核爆；常规骰面摇出同阶随机实用技；一旦掷出低点大失败，则极易当场摇出一招毫无卵用的「水溅跃（什么也没有发生！）」甚至连自己一块炸飞的「大自爆」。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p380",
    "num": 380,
    "name": "左轮神医",
    "short": "左轮神医",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "你对友方施展常规医疗技能或道具的恢复量+15%。当友方单位当前HP低于10%时（每名队友每场战斗限1次），你可以连续以免费行动施展医学奇迹「物理重置」：先掏出左轮/远程武器一枪将残血队友击倒，紧接着瞬间将其一把拉起——使其立即脱离濒死并直接回复60%的最大HP、MP与耐力；若战场上无任何友方队友，你亦可在自身HP低于10%时（每场正式副本限1次）狠心朝自己非要害来上一枪完成单人重置，立即回复40%最大HP与耐力。",
    "exclusive": [
      "n136"
    ],
    "exclusiveRaw": [
      "左轮庸医"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "p381",
    "num": 381,
    "name": "野球拳",
    "short": "野球拳",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -6,
    "priceLabel": "-6点",
    "effect": "开局自带专属基础徒手技能《野球拳》（不占通用技能槽，消耗耐力，关联STR或AGI择高；Lv.1~4基础倍率仅0.2且禁止用UP升级，每在正式战斗中实际挥拳出招累计满8/16/25/35次依次自动升至Lv.2~5）。一旦苦练至Lv.5解锁【极意·十级野球拳】即彻底质变：该技能阶位此后随你自身位阶自动同步晋升（永不丢失极意），基础倍率跃升至当前阶位常规上限的1.5倍，施放时徒手武器段直接视同【当前阶位金色重武器伤害骰×1.2倍率】，并附带双倍破盾与50%无视常规防御！",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p382",
    "num": 382,
    "name": "ANY%",
    "short": "ANY%",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -6,
    "priceLabel": "-6点",
    "effect": "掌握速通玩家的滑铲与超级跳身法，常驻移动距离+15%。并获得专属技能《ANY%》（冷却1大回合，或脱战叙事时间3分钟）：消耗次要行动进行一次PER（洞察漏洞）或AGI（身法卡模）择高检定（最终检定值+15%），成功后可卡进周围5米内现实或副本世界的底层「BUG」（如门锁碰撞体积漏洞、空气墙缝隙、墙角穿模点、跳关捷径或敌方AI寻路死角），实现无视常规流程的邪道穿墙、跳关或无伤卡位。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p383",
    "num": 383,
    "name": "我雷铜泥玩",
    "short": "我雷铜泥玩",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -8,
    "priceLabel": "-8点",
    "effect": "当你进行装B时，获得1层「嘉豪气场」（上限3层，持续至本场战斗或当前场景结束；同一台词/动作不可机械复读刷层）。每层「嘉豪气场」使你的实际四维全属性临时+10%（向下取整，最低+2），且一切战斗与非战斗检定的最终检定值额外+12%（叠满3层即全实际属性+30%、全检定+36%）。若在装B当回合掷出自然1大失败（当众社死），已叠加的「嘉豪气场」当场清零。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p384",
    "num": 384,
    "name": "乾坤一掷",
    "short": "乾坤一掷",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -8,
    "priceLabel": "-8点",
    "effect": "每次发起攻击命中结算前可自选发动（每小回合限1次）：消耗 (40 × 经济阶位系数[1/4/9/16/25]) UP 掷出买命钱，使本次攻击额外附带 (2.0 × 自身最高属性修正 + 50 × 位阶系数[1/2/4/7/11]) 点附带类纯真实伤害（不吃暴击与增减伤，仅受真实防御与护盾约束）；亦可选择豪掷双倍UP（80 × 经济阶位系数），将附加纯真实伤害提升至 (3.0 × 自身最高属性修正 + 100 × 位阶系数) 点，并使本次攻击最终命中+20%、对护盾造成双倍破盾伤害。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p385",
    "num": 385,
    "name": "作弊码",
    "short": "作弊码",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -8,
    "priceLabel": "-8点",
    "effect": "每次正式副本周期开始时，个人终端自动刷出1条随机趣味操作指令（如特定整活动作或奇葩前置条件）；在副本实战中按要求完整触发后，当场解锁丰厚彩蛋奖励（高额UP、额外钥匙、高阶消耗品或临时强力增益）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p386",
    "num": 386,
    "name": "他出了一个名刀司命！",
    "short": "他出了一个名刀司命！",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -8,
    "priceLabel": "-8点",
    "effect": "开局获得绑定奇物「名刀·司命」（不占槽位与负重，每场战斗限触发1次）。当你承受足以使HP归零的致命伤害瞬间，强制触发被动「暗幕」：抵消该次致命伤害并将HP锁定为1点，同时获得持续至你自身下一个小回合（Turn）结束（至多持续1大回合）的短暂【无敌】与移动距离临时+20%（确保你必有一次反打吸血或喝药拉开的行动窗口）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p387",
    "num": 387,
    "name": "第四面墙的吐槽",
    "short": "第四面墙的吐槽",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -2,
    "priceLabel": "-2点",
    "effect": "你的听觉偶尔会穿透次元壁，接收到来自“旁白”“世界书”或“幕后作者”的神秘吐槽与彩蛋小道消息（例如某个NPC心里真实的社死想法、某个道具背后的制作人吐槽、或者某个场景埋着的冷门彩蛋）。每场正式副本限1次，你还可以顺着旁白的低语直接反向套出1条关于隐藏任务、暗门或强敌怪癖的有用线索。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p388",
    "num": 388,
    "name": "三色草药调和",
    "short": "三色草药调和",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -3,
    "priceLabel": "-3点",
    "effect": "你极其擅长将各阶常规恢复与解毒耗材（军衔绑定特供品除外）揉碎混配。脱战或消耗次要行动，可将背包内任意两份常规治疗/解毒消耗品调和为1份「混合草药粉」——使用后同时提供原两者之和的130%回复量、清除1项常规中毒/流血异常，并附带1大回合15%常规减伤；若再额外混入第3份状态/恢复耗材调成「三色特调草药」，使用后还将额外获得等同于15%最大HP的临时体表护盾（持续2大回合）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p389",
    "num": 389,
    "name": "V.A.T.S. 战术辅助",
    "short": "V.A.T.S. 战术辅助",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -4,
    "priceLabel": "-4点",
    "effect": "战斗中每2大回合可以免费行动消耗（10 × 位阶修正系数）点耐力启动一次「视觉定格扫描」，直接看穿单个目标全身各部位（头、胸、四肢、核心、武器）的弱点分布与实时命中率，并使你紧接着发起的1次「部位锁定」攻击免除命中劣势、无视目标因部位锁定增加的50%额外闪避/DC，且该击最终命中+15%、暴击率额外+10%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p390",
    "num": 390,
    "name": "1 MORE！换手总攻",
    "short": "1 MORE！换手总攻",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "当你精准命中敌方属性弱点、击破目标护盾或暴击击倒目标时，立即触发「1 MORE！」节奏（每大回合限1次）：你可以免费将一次强化顺位“换手”交给1名友方单位（使其下一次攻击最终伤害+20%并免除1次消耗）；若场上所有非首领敌人均处于破防/倒地/受控状态，则可号令全队发动一次不耗额外轮次的华丽「总攻击」合击。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p391",
    "num": 391,
    "name": "它拒绝了（决心）",
    "short": "它拒绝了（决心）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -6,
    "priceLabel": "-6点",
    "effect": "你的灵魂深处燃烧着红色的「决心」。每场正式副本限1次，当面临致命一击或绝望精神崩溃时，只要你仍未放弃守护的目标，眼前便会浮现「* 但它拒绝了」——强行抵消该次死亡、立即回复25%最大HP与25%最大MP/耐力，清除自身一切恐惧、控制与常规负面状态，并获得持续至本大回合结束的【决心锁血（HP最低保留1点）】以及下一大回合全伤害与豁免检定+20%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p392",
    "num": 392,
    "name": "林克时间",
    "short": "林克时间",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -6,
    "priceLabel": "-6点",
    "effect": "每场战斗限2次（每大回合限1次）：当你成功闪避敌方攻击（含通过机动/卸力反应规避）的瞬间，或借高处跃起滞空开弓瞄准时，周围时间流速骤然放缓——你立即获得1次不占行动且【豁免轮次疲劳衰减（按100%全额结算）】的免费追击/速射窗口（可使用普攻或常规主动攻击技，本次攻击最终命中+15%、暴击率额外+15%）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p393",
    "num": 393,
    "name": "双色传送门枪",
    "short": "双色传送门枪",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -6,
    "priceLabel": "-6点",
    "effect": "开局获得绑定奇物「蓝橙传送门枪」（不占槽位与负重）。可消耗次要行动在射程30米内任意两处平整、无高阶空间禁制的常规墙面或地面开启一对连通的蓝/橙传送门（维持3大回合），用于全队无视地形折跃或高空动能弹射；此外每场战斗限2次，可在敌方远程攻击射来时消耗【反应动作】在身前紧急开洞，将非规则级的常规物理/能量投射物原路拐回砸向对手（按攻方原命中与伤害重新对其结算）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p394",
    "num": 394,
    "name": "篝火的微光（Bonfire Lit）",
    "short": "篝火的微光（Bonfire Lit）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -8,
    "priceLabel": "-8点",
    "effect": "处于非战斗状态时，可在安全区域插剑点燃一处「篝火」坐下休整，立即恢复全部HP、MP、耐力并清除常规异常与疲劳状态（叙事时间每24小时限1次）。此外，你在本场副本中首次遭遇死亡时，不会进入正式死亡结算，而是化作余烬从最后一次点燃的篝火处满状态复活再战（每场正式副本限复活1次；适配回廊规则，已削减的BOSS生命值与战果保留，不会随你复活回满）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p395",
    "num": 395,
    "name": "人格面具·初觉（Persona!）（同链一阶）",
    "short": "人格面具·初觉（Persona!）（同链一阶）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -2,
    "priceLabel": "-2点",
    "effect": "你撕下了内心的伪装，唤醒了1副象征自我反叛意志的初始「人格面具」（可通过羁绊觉醒或天鹅绒房间合成替换进化）。进入战斗时可以免费行动召唤面具协同显形：选定1种常规元素获得常驻25%专项抗性（同时绑定1种对应元素弱点，受该属性伤害+15%），显形期间你的对应元素技能与面具协同攻击伤害额外+18%（经天鹅绒高阶合成进化后最高可成长至+25%）。",
    "exclusive": [
      "p396",
      "p397"
    ],
    "exclusiveRaw": [
      "不羁之力·愚者（Wild Card）（同链二阶）",
      "天鹅绒的叛逆者（最终人格面具）（同链三阶）"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "p396",
    "num": 396,
    "name": "不羁之力·愚者（Wild Card）（同链二阶）",
    "short": "不羁之力·愚者（Wild Card）（同链二阶）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "觉醒稀有的「愚者·不羁」资质，可通过战场交涉俘获、天鹅绒房间合成与羁绊觉醒同时持有并培育至多3副不同属性倾向的人格面具（物理/火/冰/雷/风/念动/祝福/咒怨任选）。战斗中每大回合可以免费行动无缝切换1次面具，实时切换自身35%元素抗性（弱点随面具同步切换），并使当前面具对应流派的伤害+20%、关联检定+12%。",
    "exclusive": [
      "p395",
      "p397"
    ],
    "exclusiveRaw": [
      "人格面具·初觉（Persona!）（同链一阶）",
      "天鹅绒的叛逆者（最终人格面具）（同链三阶）"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "p397",
    "num": 397,
    "name": "天鹅绒的叛逆者（最终人格面具）（同链三阶）",
    "short": "天鹅绒的叛逆者（最终人格面具）（同链三阶）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -10,
    "priceLabel": "-10点",
    "effect": "不羁之力抵达顶点，常驻最大MP+25%，可通过战场交涉、天鹅绒房间高阶合成与羁绊共鸣同时持有至多5副人格面具（每大回合免费切换1次，每副面具赋予对应属性50%专项抗性、伤害+28%且关联检定+15%）。每场战斗限1次，可以免费行动撕碎面具召唤象征终极反叛的「最终人格面具」降临2大回合：期间临时抹除面具元素弱点、免疫精神控制与弱点暴击，自身一切攻击转化为高贵的「万能属性」——无视目标一切元素抗性、无视25%有效防御，且完美联动「1 MORE！」触发总攻击。",
    "exclusive": [
      "p395",
      "p396"
    ],
    "exclusiveRaw": [
      "人格面具·初觉（Persona!）（同链一阶）",
      "不羁之力·愚者（Wild Card）（同链二阶）"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "p398",
    "num": 398,
    "name": "九龙拉棺",
    "short": "九龙拉棺",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -10,
    "priceLabel": "-10点",
    "effect": "每次完成正式副本结算时，自动获得1支随机配方的「狠活药剂」（灵魂绑定，仅本人可用，可自行决定是否注射）。注射后无视本阶属性软上限与自由属性点死锁，永久增加裸基础STR、CON、AGI（三项随机合计+4点，或每项各+2点），但代价是永久扣除裸基础PER -2点（最低扣至1，伴随明显的肌肉暴涨与头脑发昏副作用）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p399",
    "num": 399,
    "name": "寻剑",
    "short": "寻剑",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -12,
    "priceLabel": "-12点",
    "effect": "每场正式常规副本中，必定在1处高危隐秘地点或强敌身上刷出1把本轮尚未收集元素的「圣剑」（土/火/水/气，计入收藏进度，不占装备槽）。每收集1把永久获得+3点自选实际属性（计入自定义加成），且首轮四把圣剑分别点亮常驻祝福（土：实际防御+6%｜火：全伤害+10%｜水：每大回合初回复3%最大MP与耐力｜气：闪避与移速+8%，集齐首轮后永久保留不重复叠加）。首次集齐4把合成超越钻石级的【彩虹钥匙】×1（捏碎可五选一：①阶位+1保底不畸变的指定流派银装；②阶位+1银色技能书；③同阶灰色成长胚胎装备/技能1件；④专属血统/天赋无损升阶奇物；⑤15000×阶位系数K UP+8RP（每轮四把圣剑须在不同副本集齐）），此后每集齐一轮4把获得【钻石钥匙】×1。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p400",
    "num": 400,
    "name": "上上下下左右左右BABA",
    "short": "上上下下左右左右BABA",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -18,
    "priceLabel": "-18点",
    "effect": "你完全无视一切环境与地形伤害，但肉体受复古街机法则约束——任何穿透闪避、护盾与无敌的实际扣血都会让你当场损毁1条残机（一碰就死，无视血量上限与常规锁血）；作为补偿，每次正式副本开始前你固定获得30条残机复活机会。损毁时当场满状态复活、自动清除身上一切持续伤害（DoT）与控制负面，并获得持续至当前轮次（Pass）结束的【复活无敌帧】（直接无视同一次连击的后续段数）；30条残机耗尽前不计入正式死亡，亦不触发副本结算的“濒死/重大损失”评级惩罚。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p401",
    "num": 401,
    "name": "增殖的G",
    "short": "增殖的G",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -15,
    "priceLabel": "-15点",
    "effect": "开局获得绑定奇物「增殖的G」（不占槽位与负重，每场战斗限1次）。在任意敌方单位即将行动前，可以免费行动将其抛出：本大回合内，目标（或敌方主力）每执行1次【Pass行动轮次】或召唤动作，你在下一大回合便额外获得1次【额外行动轮次（Pass）】（单次上限至多额外+3轮，正常结算Pass衰减）；敌方若察觉异状可主动“停牌放弃后续行动”来止损。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p402",
    "num": 402,
    "name": "你看到的我",
    "short": "你看到的我",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -15,
    "priceLabel": "-15点",
    "effect": "一旦进入战斗状态，你的身体将不受控制地低头看地、进入反物理的360度高速陀螺旋转姿态（彻底无法潜行且极度拉仇恨；但同时拥有360度无死角视野免除背刺偷袭，敌方对你声明任何部位锁定时命中强制劣势且无法造成爆头/核心额外倍率）。在陀螺旋转期间，你发起的一切声明「部位锁定」的攻击均无视部位锁定的命中劣势与目标额外闪避，直接附带豁免裸属性门槛核验的【必中】特性（自然1除外；若高阶首领/契约者通过规则豁免抗住了必中，该击仍保底获得最终命中+35%与额外穿甲率+20%）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p403",
    "num": 403,
    "name": "查理诺克斯的一百个事实",
    "short": "查理诺克斯的一百个事实",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -20,
    "priceLabel": "-20点",
    "effect": "你的存在本身受荒诞硬汉宇宙法则偏爱：①硬汉常识：常驻近战、体术与枪械效果乘区增伤+25%，STR与威吓检定最终值+25%，韧性额外+25%且永久免疫恐惧；②毒蛇惨死：被施加任何持续伤害（中毒/流血/灼烧/腐蚀/撕裂）、诅咒或弱化状态时，有50%概率触发硬汉事实（“毒蛇咬了你一口，随后毒蛇自己毒发身亡”）完全免疫并原样反弹给施加者，未触发反弹时其持续回合亦强制减半；③荒诞事实宣言（每场战斗限1次）：面无表情地宣言一条荒诞硬汉事实，强行令接下来1次非超脱级攻击因“害怕”主动绕开你强制落空、或令你下一次攻击必定暴击（每场正式副本限2次，可改为将1次非规则级绝境检定直接覆写为自然20大成功）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p404",
    "num": 404,
    "name": "whosyourdaddy",
    "short": "whosyourdaddy",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -25,
    "priceLabel": "-25点",
    "effect": "控制台余威使你常驻全伤害+20%、额外减伤率+10%。并获得专属规则技能《whosyourdaddy》（不占通用槽，无法升级与获取极意，每场正式副本限1次）：以免费行动敲下秘籍发动，获得持续3大回合的【绝对免疫】（免疫一切非超脱级伤害、控制与负面效果），且持续期间自身效果乘区额外增伤+80%、攻击附带50%额外穿甲；代价是该技能生效的3大回合内所击杀的目标，无法用于达成五星与六星副本挑战成就（不影响常规主支线与一至四星成就结算）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p405",
    "num": 405,
    "name": "奇迹再现",
    "short": "奇迹再现",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -30,
    "priceLabel": "-30点",
    "effect": "开局获得灵魂绑定唯一奇物「神光棒」（不占槽位与负重，面板随持有者阶位同步成长）。每场战斗限1次，消耗次要行动高举神光棒唤起光之奇迹，变身为可自由切换等身/巨大化的「光之巨人形态」（严格持续3个大回合，致敬三分钟彩色计时器铁律）：①光之身躯与三形态切换：变身瞬间回满HP与耐力、清除常规负面，获得高额光之装甲、自由飞行能力与专属必杀「哉佩利敖光线」；每大回合可以免费行动自由切换形态——复合型（均衡强化全属性与光线威力）、空中型（极致AGI、移速与闪避）、强力型（极致STR/CON与近战破甲威力）；②希望之光·闪耀时刻：若在变身期间陷入必败绝境，且现场存在真心呼唤希望与信赖你的队友或无辜平民，每场副本限1次将光辉升华为「闪耀形态」持续1大回合——免疫非超脱级伤害与控制，光线必杀威力翻倍并附带破盾与净化邪恶特效；③三分钟铁律：第3大回合结束时彩色计时器熄灭自动解除变身，本场战斗不可再次变身。【高机动大体型豁免】：巨大化时自动享有高机动大体型豁免，免除超巨型自身闪避惩罚与对小目标单体命中惩罚。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p406",
    "num": 406,
    "name": "Hey, you. You're finally awake.（你终于醒了）",
    "short": "Hey, you. You're finally awake.（你终于醒了）",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -3,
    "priceLabel": "-3点",
    "effect": "每场正式副本限触发1次：当你陷入昏迷、深度睡眠、长时间眩晕或濒死黑屏时，眼前会突然浮现一片摇晃的雪山松林，耳边响起熟悉的呼唤「Hey, you. You're finally awake.」——再次睁眼时，你已莫名其妙坐在一辆颠簸的木头马车上，强制脱离刚才的致命围杀与硬控绝境，被安全转移至附近随机安全路段，立即清除所有控制状态并回复30%最大HP与耐力（代价是手腕上莫名多了一根一挣就断的草绳，且落地时往往一脸茫然不知道自己被拉到了哪）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p407",
    "num": 407,
    "name": "严苛的回廊几乎要了我的命",
    "short": "严苛的回廊几乎要了我的命",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -4,
    "priceLabel": "-4点",
    "effect": "你天生擅长在回廊的“毒打”中死里逃生并越挨打越硬。每场正式副本中，每当你遭遇高危陷阱、大失败危机或跌入重伤（HP≤30%）后成功存活下来，便叠加1层「回廊受难经历」（上限3层）：每层使你本场副本后续的韧性、异常抗性与常规减伤临时+5%；且只要本场至少触发过1次重伤或危机，副本通关结算时额外获得+15%的EXP与UP作为“精神损失费”补偿（顺风无伤通关反而领不到）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p408",
    "num": 408,
    "name": "夏威夷特工学院",
    "short": "夏威夷特工学院",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -5,
    "priceLabel": "-5点",
    "effect": "你的履历里藏着一段极其神秘的“夏威夷特训假期”。每场正式副本限2次：当你面对驾驶载具（飞机/游艇/机甲/赛车）、枪械射击、拆弹排雷、撬锁潜入、黑客破解或冷门生活机械等原本毫无前置专长的跨界检定时，只需一脸淡定地宣称“这个我在夏威夷学过”，即可彻底无视无专长惩罚，并使本次操作检定的最终值额外+30%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "p409",
    "num": 409,
    "name": "I can do this all day",
    "short": "I can do this all day",
    "kind": "positive",
    "group": "第十九维度_经典彩蛋与整活奇谈",
    "points": -6,
    "priceLabel": "-6点",
    "effect": "你的骨子里刻着永不屈服的死战韧性。战斗中一旦跌入受伤/重伤阈值（HP≤50%）或耐力见底时，只要重新摆起架势说出「I can do this all day」：①彻底豁免「重伤」与「疲惫（耐力归0）」带来的全部检定劣势与移速减半惩罚；②每大回合末自动回复自身15%最大耐力与8%最大HP，且面对高于自身等级或阶位的强敌时，自身韧性与精神意志豁免额外+30%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  }
];

export const NEGATIVE_TRAITS: TraitItem[] = [
  {
    "id": "n1",
    "num": 1,
    "name": "肌群萎缩",
    "short": "肌群萎缩",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "负重上限-30%，近战物理效果乘区-20%，STR检定值-20%",
    "exclusiveRaw": [
      "虬结肌群链",
      "泰坦巨兵握力",
      "移动火炮架·重机稳固躯"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-肌群萎缩",
    "exclusive": [
      "p1",
      "p2",
      "p3",
      "p88",
      "p352"
    ]
  },
  {
    "id": "n2",
    "num": 2,
    "name": "重症肌无力",
    "short": "重症肌无力",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 4,
    "priceLabel": "+4",
    "effect": "负重上限-55%，近战物理效果乘区-36%，穿戴一切STR主属性装备裸门槛要求提高20%（向上取整）",
    "exclusiveRaw": [
      "虬结肌群链",
      "重装突进者",
      "泰坦巨兵握力",
      "限制器破除·一拳界限",
      "移动火炮架·重机稳固躯"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-肌群萎缩",
    "exclusive": [
      "p1",
      "p2",
      "p3",
      "p13",
      "p88",
      "p275",
      "p352"
    ]
  },
  {
    "id": "n3",
    "num": 3,
    "name": "步履沉重",
    "short": "步履沉重",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "移动距离-25%（最低保底1米），闪避值-18%",
    "exclusiveRaw": [
      "猎豹神经链",
      "凌波微步胚",
      "刀尖舞者",
      "一苇渡江",
      "银月精灵优雅"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-步履沉重",
    "exclusive": [
      "p4",
      "p5",
      "p6",
      "p26",
      "p16",
      "p42",
      "p70"
    ]
  },
  {
    "id": "n4",
    "num": 4,
    "name": "肢体僵直",
    "short": "肢体僵直",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 4,
    "priceLabel": "+4",
    "effect": "移动距离-40%（最低保底1米），闪避值-32%，AGI潜行与反应卸力检定值-30%",
    "exclusiveRaw": [
      "猎豹神经链",
      "凌波微步胚",
      "自在极意·身胜手之极"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-步履沉重",
    "exclusive": [
      "p4",
      "p5",
      "p6",
      "p26",
      "p266"
    ]
  },
  {
    "id": "n5",
    "num": 5,
    "name": "脆弱琉璃骨",
    "short": "脆弱琉璃骨",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "最大HP-35%，实际防御-26%",
    "exclusiveRaw": [
      "磐石体魄链",
      "横练金钟胚",
      "九转古神蛮体",
      "反伤荆棘骨",
      "太古龙脉复苏"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-脆弱琉璃骨",
    "exclusive": [
      "p7",
      "p8",
      "p9",
      "p34",
      "p53",
      "p20",
      "p69"
    ]
  },
  {
    "id": "n6",
    "num": 6,
    "name": "一碰就碎纸人体质",
    "short": "一碰就碎纸人体质",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 5,
    "priceLabel": "+5",
    "effect": "最大HP-45%，实际防御-38%，遭受敌方暴击或部位锁定时承受伤害额外+35%",
    "exclusiveRaw": [
      "磐石体魄链",
      "横练金钟胚",
      "九转古神蛮体",
      "反伤荆棘骨",
      "太古龙脉复苏"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-脆弱琉璃骨",
    "exclusive": [
      "p7",
      "p8",
      "p9",
      "p34",
      "p53",
      "p20",
      "p69"
    ]
  },
  {
    "id": "n7",
    "num": 7,
    "name": "体虚气短",
    "short": "体虚气短",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "最大耐力-30%，物理技能耐力消耗+20%",
    "exclusiveRaw": [
      "无底气海",
      "全集中常中呼吸"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-体虚气短",
    "exclusive": [
      "p19",
      "p114"
    ]
  },
  {
    "id": "n8",
    "num": 8,
    "name": "肺痨喘症",
    "short": "肺痨喘症",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 4,
    "priceLabel": "+4",
    "effect": "最大耐力-50%，物理技能耐力消耗+35%，耐力低于35%时提前陷入减速与动作劣势",
    "exclusiveRaw": [
      "无底气海",
      "全集中常中呼吸"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-体虚气短",
    "exclusive": [
      "p19",
      "p114"
    ]
  },
  {
    "id": "n9",
    "num": 9,
    "name": "经脉淤塞",
    "short": "经脉淤塞",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "内功、真气、斗气与查克拉类技能消耗增加30%，脱战自然恢复速度降低55%",
    "exclusiveRaw": [
      "打通任督链"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-经脉淤塞",
    "exclusive": [
      "p23",
      "p24",
      "p25"
    ]
  },
  {
    "id": "n10",
    "num": 10,
    "name": "天生绝脉",
    "short": "天生绝脉",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 5,
    "priceLabel": "+5",
    "effect": "无法学习任何中式内功心法与修真吐纳功法（仅可练纯外家肉体、现代科技枪械或契约召唤），最大MP与耐力各-30%",
    "exclusiveRaw": [
      "打通任督链",
      "一气化三清·太上道身"
    ],
    "blocksFeatsRaw": [
      "开局购买武道内功或修真专长"
    ],
    "chainId": "c-n-经脉淤塞",
    "exclusive": [
      "p23",
      "p24",
      "p25",
      "p280"
    ]
  },
  {
    "id": "n11",
    "num": 11,
    "name": "凡浊绝灵体",
    "short": "凡浊绝灵体",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 4,
    "priceLabel": "+4",
    "effect": "最大MP减少55%，无法学习东方修仙法术与西式元素魔法（仍正常承受敌方法术伤害）",
    "exclusiveRaw": [
      "下品灵根链",
      "五灵仙海亲和",
      "魔力绝缘",
      "六眼·无下限解析",
      "一气化三清·太上道身",
      "魔网回响·双重咏唱"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p45",
      "p46",
      "p47",
      "p60",
      "p269",
      "p280",
      "p292"
    ]
  },
  {
    "id": "n12",
    "num": 12,
    "name": "坏血难愈_血友症",
    "short": "坏血难愈",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "受到流血、撕裂状态时每回合百分比扣血翻倍（如4%变8%），受到一切治疗药剂与治疗术恢复量降低35%",
    "exclusiveRaw": [
      "血肉再生腺"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p18"
    ]
  },
  {
    "id": "n13",
    "num": 13,
    "name": "痛觉神经放大",
    "short": "痛觉神经放大",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "生命值跌破85%即提前触发受伤剧烈动作劣势（正常为70%），受伤状态下全检定值-12%；被硬控时韧性挣脱率降低18%",
    "exclusiveRaw": [
      "磐石体魄链",
      "狂战士嗜血狂乱",
      "万花筒精神负荷耐受"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p7",
      "p8",
      "p9",
      "p80",
      "p119"
    ]
  },
  {
    "id": "n14",
    "num": 14,
    "name": "高度近视眼",
    "short": "高度近视眼",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "远程有效射程-20%；若战斗中头部受击导致眼镜损毁掉落，拾回前一切命中与观察PER检定值-25%",
    "exclusiveRaw": [
      "重瞳宿慧",
      "直死线灵视感"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p64",
      "p115"
    ]
  },
  {
    "id": "n15",
    "num": 15,
    "name": "独眼盲区",
    "short": "独眼盲区",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 4,
    "priceLabel": "+4",
    "effect": "失去立体视觉，远程命中检定值-35%，被多个敌人围攻时自身闪避值-32%",
    "exclusiveRaw": [
      "重瞳宿慧",
      "弹道精算师链",
      "万花筒精神负荷耐受"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p64",
      "p91",
      "p92",
      "p93",
      "p119"
    ]
  },
  {
    "id": "n16",
    "num": 16,
    "name": "耳背失聪",
    "short": "耳背失聪",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "听觉反隐与陷阱感知PER检定值-25%，遭遇背后潜行偷袭时无法执行反应动作",
    "exclusiveRaw": [
      "听风辨器"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p28"
    ]
  },
  {
    "id": "n17",
    "num": 17,
    "name": "过敏排药体",
    "short": "过敏排药体",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "饮用恢复药剂与仙丹积累的药毒翻倍，中毒异常持续伤害增加26%",
    "exclusiveRaw": [
      "毒王药蛊体",
      "神农尝百草体",
      "猎魔人青草试炼躯"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p40",
      "p63",
      "p81"
    ]
  },
  {
    "id": "n18",
    "num": 18,
    "name": "贫血眩晕症",
    "short": "贫血眩晕症",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "最大HP-25%，使用任何消耗自身HP的技能或装备时，实际HP流失代价额外增加26%",
    "exclusiveRaw": [
      "源血熔炉",
      "鲜血贵族夜裔"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p15",
      "p82"
    ]
  },
  {
    "id": "n19",
    "num": 19,
    "name": "玻璃肠胃",
    "short": "玻璃肠胃",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 1,
    "priceLabel": "+1",
    "effect": "非标准医疗或战斗药剂无法提供增益；战斗回复类药剂与丹药效果-20%，且承受「中毒」或「腐蚀」异常时每回合额外多流失2%最大HP",
    "exclusiveRaw": [
      "高维折叠胃袋",
      "美食细胞饕餮胃"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p22",
      "p116"
    ]
  },
  {
    "id": "n20",
    "num": 20,
    "name": "气血外泄灯塔",
    "short": "气血外泄灯塔",
    "kind": "negative",
    "group": "第一组_肉体与经脉缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "生命磁场如黑夜火炬般醒目，潜行检定值-25%，副本感知型怪物极远距离便会锁定你的位置",
    "exclusiveRaw": [
      "敛息龟息功",
      "光学迷彩行者",
      "通透世界植物态"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p43",
      "p101",
      "p123"
    ]
  },
  {
    "id": "n21",
    "num": 21,
    "name": "瞄准困难",
    "short": "瞄准困难",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "一切枪械、弓弩、投掷暗器的远程物理命中检定值-20%",
    "exclusiveRaw": [
      "枪械直觉链",
      "漫天花雨手",
      "银月精灵优雅",
      "诡变附魔手",
      "人机共鸣·破甲弹道仪"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-瞄准困难",
    "exclusive": [
      "p91",
      "p92",
      "p93",
      "p29",
      "p70",
      "p17",
      "p343"
    ]
  },
  {
    "id": "n22",
    "num": 22,
    "name": "枪械弓弩白痴",
    "short": "枪械弓弩白痴",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 4,
    "priceLabel": "+4",
    "effect": "锁死无法学习任何枪械与弓弩技能，强行远程射击命中强制劣势且伤害降低40%",
    "exclusiveRaw": [
      "枪械直觉链",
      "诡变附魔手",
      "漫天花雨手",
      "万物贯通·X之权柄",
      "人机共鸣·破甲弹道仪"
    ],
    "blocksFeatsRaw": [
      "开局购买远程枪弓专长"
    ],
    "chainId": "c-n-瞄准困难",
    "exclusive": [
      "p91",
      "p92",
      "p93",
      "p17",
      "p29",
      "p279",
      "p343"
    ]
  },
  {
    "id": "n23",
    "num": 23,
    "name": "兵刃生疏",
    "short": "兵刃生疏",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 3,
    "priceLabel": "+3",
    "effect": "使用一切冷兵器近战时命中检定值-25%，无法使用招架与居合架势",
    "exclusiveRaw": [
      "百兵武痴",
      "孤峰剑意",
      "天生剑骨",
      "魔武共鸣体",
      "魔剑士符文刻蚀"
    ],
    "blocksFeatsRaw": [
      "开局购买刀剑长兵专长"
    ],
    "exclusive": [
      "p27",
      "p31",
      "p48",
      "p14",
      "p85"
    ]
  },
  {
    "id": "n24",
    "num": 24,
    "name": "手无缚鸡之力",
    "short": "手无缚鸡之力",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "徒手与拳脚攻击最终伤害降低25%，被擒抱定身时挣脱检定强制劣势",
    "exclusiveRaw": [
      "寸劲崩山",
      "九转古神蛮体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p32",
      "p53"
    ]
  },
  {
    "id": "n25",
    "num": 25,
    "name": "施法迟滞",
    "short": "施法迟滞",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 3,
    "priceLabel": "+3",
    "effect": "一切消耗MP的主动法术与仙术MP消耗增加30%，读条蓄力期间被敌方打断对抗时自身基数-30%",
    "exclusiveRaw": [
      "超魔瞬发天禀"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p73"
    ]
  },
  {
    "id": "n26",
    "num": 26,
    "name": "精神枯萎",
    "short": "精神枯萎",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "最大MP-25%，魔法与精神系PER检定值-20%",
    "exclusiveRaw": [
      "超感脑域链",
      "紫府泥丸神识",
      "替身精神具现力",
      "左右互搏心窍",
      "三尸分念术"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-精神枯萎",
    "exclusive": [
      "p10",
      "p11",
      "p12",
      "p49",
      "p113",
      "p38",
      "p65"
    ]
  },
  {
    "id": "n27",
    "num": 27,
    "name": "神魂残缺",
    "short": "神魂残缺",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 4,
    "priceLabel": "+4",
    "effect": "最大MP-45%，承受精神、灵魂、幻术伤害及「精神侵蚀」时最终伤害与损耗增加35%（克苏鲁本SAN损耗同步+35%），规则精神豁免检定值-22%",
    "exclusiveRaw": [
      "超感脑域链",
      "紫府泥丸神识",
      "替身精神具现力",
      "六眼·无下限解析"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-精神枯萎",
    "exclusive": [
      "p10",
      "p11",
      "p12",
      "p49",
      "p113",
      "p269"
    ]
  },
  {
    "id": "n28",
    "num": 28,
    "name": "反射弧超长",
    "short": "反射弧超长",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 3,
    "priceLabel": "+3",
    "effect": "先攻检定值-28%，战斗第1大回合无法使用任何反应动作",
    "exclusiveRaw": [
      "猎豹神经链",
      "杀意止水",
      "黑闪节奏感",
      "黑闪·天选律动",
      "自在极意·身胜手之极"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p4",
      "p5",
      "p6",
      "p35",
      "p112",
      "p265",
      "p266"
    ]
  },
  {
    "id": "n29",
    "num": 29,
    "name": "粗枝大叶",
    "short": "粗枝大叶",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "暴击率最终值减半（向下取整），无法主动声明部位锁定攻击，拆陷阱检定值-25%",
    "exclusiveRaw": [
      "致命解剖学",
      "直死线灵视感",
      "秘术封印学派",
      "透骨点穴手",
      "直死之魔眼·根源直视"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p21",
      "p115",
      "p84",
      "p37",
      "p272"
    ]
  },
  {
    "id": "n30",
    "num": 30,
    "name": "狂攻弃守",
    "short": "狂攻弃守",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 3,
    "priceLabel": "+3",
    "effect": "无法装备盾牌，执行过攻击动作的大回合自身实际防御与闪避值双双降低25%",
    "exclusiveRaw": [
      "重装突进者",
      "太极借力打力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p13",
      "p33"
    ]
  },
  {
    "id": "n31",
    "num": 31,
    "name": "副手笨拙",
    "short": "副手笨拙",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 1,
    "priceLabel": "+1",
    "effect": "严禁双持武器；单手作战时伤害降低12%，单手断臂时单手伤害惩罚由-25%恶化至-45%",
    "exclusiveRaw": [
      "左右互搏心窍",
      "泰坦巨兵握力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p38",
      "p88"
    ]
  },
  {
    "id": "n32",
    "num": 32,
    "name": "手抖帕金森",
    "short": "手抖帕金森",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 3,
    "priceLabel": "+3",
    "effect": "炼丹、工程拆弹、外科手术与精密射击检定值-26%，投掷爆炸物大失败时直接炸在自己脚下",
    "exclusiveRaw": [
      "漫天花雨手",
      "爆破艺术专家",
      "伴生丹火"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p29",
      "p98",
      "p51"
    ]
  },
  {
    "id": "n33",
    "num": 33,
    "name": "笨手笨脚",
    "short": "笨手笨脚",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "所有锻造、裁缝、炼金、符箓生活制造检定值-30%，无制造天赋只能花钱找工坊代工",
    "exclusiveRaw": [
      "矮人山丘炉心",
      "天师符骨",
      "军工魔改巨匠",
      "炼金等价通晓",
      "伴生丹火_异火苗裔"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p71",
      "p52",
      "p106",
      "p121",
      "p51"
    ]
  },
  {
    "id": "n34",
    "num": 34,
    "name": "机械电子盲",
    "short": "机械电子盲",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "无法驾驶机甲战机与骇入电脑，使用高科技能量武器与工程道具时检定强制劣势",
    "exclusiveRaw": [
      "王牌NewType机师",
      "量子黑客幽灵",
      "机械公敌统御",
      "电磁脉冲亲和",
      "黑科技奇点·机械降神",
      "新人类火控·全领域浮游炮",
      "高密布线·容量微榨",
      "极限调校·超频枪匠",
      "跨系嫁接工程师",
      "逆向解析黑客脑"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p95",
      "p99",
      "p102",
      "p105",
      "p334",
      "p336",
      "p339",
      "p340",
      "p341",
      "p342"
    ]
  },
  {
    "id": "n35",
    "num": 35,
    "name": "义体排斥症",
    "short": "义体排斥症",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "无法接受任何机械义体改造，穿戴科技动力外骨骼时耐力消耗增加35%",
    "exclusiveRaw": [
      "斯安威斯坦神经耐受"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p94"
    ]
  },
  {
    "id": "n36",
    "num": 36,
    "name": "阴寒惧雷体",
    "short": "阴寒惧雷体",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "受到雷系与神圣阳炎伤害时最终承受伤害增加26%",
    "exclusiveRaw": [
      "雷灵道体",
      "圣光虔诚信徒"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p50",
      "p75"
    ]
  },
  {
    "id": "n37",
    "num": 37,
    "name": "畏火寒躯",
    "short": "畏火寒躯",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "受到火系伤害增加26%，灼烧异常每回合扣血比例提升40%",
    "exclusiveRaw": [
      "伴生丹火",
      "太古龙脉复苏"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p51",
      "p69"
    ]
  },
  {
    "id": "n38",
    "num": 38,
    "name": "旱鸭子溺水狂",
    "short": "旱鸭子溺水狂",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 1,
    "priceLabel": "+1",
    "effect": "落入深水或海战环境时移动锁死1米、全检定值-20%且憋气时间减半",
    "exclusiveRaw": [
      "一苇渡江"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p42"
    ]
  },
  {
    "id": "n39",
    "num": 39,
    "name": "晕车晕船空间吐",
    "short": "晕车晕船空间吐",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 2,
    "priceLabel": "+2",
    "effect": "跨界传送落地前2大回合或乘船乘车颠簸作战时，闪避值与命中检定值-24%",
    "exclusiveRaw": [
      "王牌NewType机师",
      "缩地成寸步",
      "星界旅者坐标"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p95",
      "p59",
      "p87"
    ]
  },
  {
    "id": "n40",
    "num": 40,
    "name": "榆木脑袋",
    "short": "榆木脑袋",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 3,
    "priceLabel": "+3",
    "effect": "职业经验PEXP获取总量降低30%，学习跨体系通用技能时裸属性门槛要求提高20%（向上取整）",
    "exclusiveRaw": [
      "见稽古武学复刻眼",
      "红尘炼心"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p125",
      "p67"
    ]
  },
  {
    "id": "n123",
    "num": 123,
    "name": "炸炉体质·粗劣工匠",
    "short": "炸炉体质·粗劣工匠",
    "kind": "negative",
    "group": "第二组_战斗、施法与技艺短板",
    "points": 3,
    "priceLabel": "+3",
    "effect": "生活制造、科技改装、同阶升品与重铸升阶大失败范围扩至自然1~2，普通失败主材损耗由50%提至75%，主城强化室强化费用额外+15%",
    "exclusiveRaw": [
      "精工刻铭大师",
      "止损护炉大师",
      "极限调校·超频枪匠",
      "神匠造物主·万象神炉",
      "战地纳米工坊·瞬时重构"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p346",
      "p348",
      "p340",
      "p335",
      "p337"
    ]
  },
  {
    "id": "n41",
    "num": 41,
    "name": "心魔深种",
    "short": "心魔深种",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "面对幻术、魅惑、混乱与精神控制时韧性抵抗率降低18%；发动规则系能力时承载DC提高15%，且晋升试炼支线战斗中全检定值-12%",
    "exclusiveRaw": [
      "天劫淬魂者",
      "红尘炼心",
      "太上忘情心",
      "尾兽狂暴查克拉炉"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p55",
      "p67",
      "p56",
      "p124"
    ]
  },
  {
    "id": "n42",
    "num": 42,
    "name": "晕血手抖症",
    "short": "晕血手抖症",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "自身或5米内目标陷入流血/断肢状态时，自身命中检定值-26%，无法执行包扎急救",
    "exclusiveRaw": [
      "源血熔炉",
      "战地创伤圣手",
      "鲜血贵族夜裔"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p15",
      "p100",
      "p82"
    ]
  },
  {
    "id": "n43",
    "num": 43,
    "name": "怯战逃兵",
    "short": "怯战逃兵",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 4,
    "priceLabel": "+4",
    "effect": "自身HP跌破35%或正式队友阵亡时，陷入2回合胆怯弱化（造成的一切最终伤害降低38%，只能向后拉扯）",
    "exclusiveRaw": [
      "霸刀狂意",
      "狂战士嗜血狂乱",
      "霸王色气魄雏形",
      "黄金精神不灭",
      "骑士荣耀誓约",
      "霸王色缠绕·王者威压"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p30",
      "p80",
      "p111",
      "p127",
      "p76",
      "p289"
    ]
  },
  {
    "id": "n44",
    "num": 44,
    "name": "不杀誓约_极端和平主义",
    "short": "不杀誓约",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 4,
    "priceLabel": "+4",
    "effect": "主动对人形智慧生灵与契约者下死手时最终伤害降低40%（仅对丧尸魔物恶魔正常输出，极难在血腥副本靠杀人爆钥匙发财）",
    "exclusiveRaw": [
      "枪械直觉链",
      "魔胎吞灵体",
      "钥匙暴富掠夺者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p91",
      "p92",
      "p93",
      "p57",
      "p146"
    ]
  },
  {
    "id": "n45",
    "num": 45,
    "name": "狂躁上头症",
    "short": "狂躁上头症",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "被敌方暴击或言语嘲讽后，下2回合强制优先进攻该目标且自身闪避值-24%，无法执行撤退脱战",
    "exclusiveRaw": [
      "太极借力打力",
      "太上忘情心",
      "通透世界植物态",
      "冷血狙击呼吸"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p33",
      "p56",
      "p123",
      "p107"
    ]
  },
  {
    "id": "n46",
    "num": 46,
    "name": "重度烟酒丹瘾",
    "short": "重度烟酒丹瘾",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "每场副本进场前须在基础商店强制消耗50×阶位系数UP采购慰藉耗材；若未备齐，本场副本内精神侵蚀抗性与韧性-20%，且每场战斗首大回合全检定取劣势",
    "exclusiveRaw": [
      "先天无漏武躯"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p25"
    ]
  },
  {
    "id": "n47",
    "num": 47,
    "name": "幽闭深海恐惧",
    "short": "幽闭深海恐惧",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "在地下墓穴、狭窄走廊、潜艇或深海副本室内作战时，闪避值-24%，耐力每回合流失5%",
    "exclusiveRaw": [
      "星界旅者坐标"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p87"
    ]
  },
  {
    "id": "n48",
    "num": 48,
    "name": "恐高眩晕症",
    "short": "恐高眩晕症",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "御剑升空、站在高楼悬崖边缘作战时，移动距离减半且AGI检定值-25%",
    "exclusiveRaw": [
      "凌波微步胚",
      "空天立体机动"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p26",
      "p108"
    ]
  },
  {
    "id": "n49",
    "num": 49,
    "name": "巨物威压恐惧",
    "short": "巨物威压恐惧",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "直面体型超10米的巨兽、高达、尾兽或魔神BOSS时，前2大回合先攻与命中检定值-24%",
    "exclusiveRaw": [
      "太古龙脉复苏"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p69"
    ]
  },
  {
    "id": "n50",
    "num": 50,
    "name": "SAN值玻璃心",
    "short": "SAN值玻璃心",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "韧性额外-18%，承受「精神侵蚀」、精神伤害与恐惧类控制时效果放大50%（进入含SAN机制的克苏鲁或恐怖怪谈副本时SAN损耗翻倍）",
    "exclusiveRaw": [
      "深渊恶魔低语",
      "吐槽役因果免疫"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p77",
      "p130"
    ]
  },
  {
    "id": "n51",
    "num": 51,
    "name": "迂腐武德君子剑",
    "short": "迂腐武德君子剑",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "绝不背后偷袭、下毒、埋地雷或围殴落单弱者；若违背武德阴人，接下来整场副本全检定值因道心蒙尘-28%",
    "exclusiveRaw": [
      "欺诈师千面伪装",
      "光学迷彩行者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p137",
      "p101"
    ]
  },
  {
    "id": "n52",
    "num": 52,
    "name": "羞耻心爆棚",
    "short": "羞耻心爆棚",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 1,
    "priceLabel": "+1",
    "effect": "大声喊出中二技能名、摆变身Pose或战损破衣时羞愤欲死，当回合命中与闪避值-15%",
    "exclusiveRaw": [
      "特摄变身适格者",
      "爆衣战损狂飙"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p96",
      "p129"
    ]
  },
  {
    "id": "n53",
    "num": 53,
    "name": "贪财宝箱狂",
    "short": "贪财宝箱狂",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "见到未鉴定奇物、野生宝箱或重宝遗迹必忍不住上前触碰，面对诱饵陷阱时感知检定值-32%",
    "exclusiveRaw": [
      "清心寡欲"
    ],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "n54",
    "num": 54,
    "name": "散财冤大头",
    "short": "散财冤大头",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "高级市场回收装备只拿保底40%，在自由市场与黑商交易采购总要多溢价25%",
    "exclusiveRaw": [
      "跨界商业巨鳄",
      "商业区金牌店主"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p133",
      "p141"
    ]
  },
  {
    "id": "n55",
    "num": 55,
    "name": "嘴臭拉仇恨体质",
    "short": "嘴臭拉仇恨体质",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "非天生敌对的可互动角色初始好感度-20、中立势力初始好感度-15；战斗中敌方未被嘲讽时优先集火你，且你承受嘲讽或威吓控制时韧性抵抗-15%",
    "exclusiveRaw": [
      "纵横家鬼谷辩才",
      "吟游诗人传奇魅力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p132",
      "p83"
    ]
  },
  {
    "id": "n56",
    "num": 56,
    "name": "重度社恐自闭",
    "short": "重度社恐自闭",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "正向社交好感度获取效率降低22%（乘算），无法主动在回廊广场摆摊吆喝或统帅大团队",
    "exclusiveRaw": [
      "纵横家鬼谷辩才",
      "铁血团长将星"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p132",
      "p134"
    ]
  },
  {
    "id": "n57",
    "num": 57,
    "name": "原著剧透说教狂",
    "short": "原著剧透说教狂",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "面对同人契约者与原著主角总爱摆上帝视角指点，阵营好感获取效率降低20%，极易踩中反剧透逆鳞引发敌视扣分",
    "exclusiveRaw": [
      "宿命红线牵引"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p138"
    ]
  },
  {
    "id": "n58",
    "num": 58,
    "name": "路痴迷途者",
    "short": "路痴迷途者",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "独自赶路支援战场或探索迷宫时必定绕远路，平均多耗费26%移动赶路时间，易错过限时支线窗口",
    "exclusiveRaw": [
      "阵道天机眼",
      "星界旅者坐标"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p54",
      "p87"
    ]
  },
  {
    "id": "n59",
    "num": 59,
    "name": "丢三落四马大哈",
    "short": "丢三落四马大哈",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "战斗中使用背包消耗品必须额外多耗费注意力（若当回合受击则50%概率手滑拿错或掉落），无法快切武器",
    "exclusiveRaw": [
      "战术武装挂架"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p104"
    ]
  },
  {
    "id": "n60",
    "num": 60,
    "name": "惜命贪生软骨头",
    "short": "惜命贪生软骨头",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "绝不替队友挡刀分担伤害，HP低于50%时一切近战主动技能伤害降低24%",
    "exclusiveRaw": [
      "残血燃命劲",
      "侠骨仁心"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p44",
      "p39"
    ]
  },
  {
    "id": "n61",
    "num": 61,
    "name": "孤狼死硬派",
    "short": "孤狼死硬派",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "极度排斥组队，身边20米内若有其他友方契约者协同作战时，自身因别扭分心导致全检定值-24%",
    "exclusiveRaw": [
      "铁血团长将星",
      "暗影君王统帅力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p134",
      "p128"
    ]
  },
  {
    "id": "n62",
    "num": 62,
    "name": "团队依赖巨婴",
    "short": "团队依赖巨婴",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 3,
    "priceLabel": "+3",
    "effect": "一旦与队友分散落单（如血腥副本随机分散降临初期），独自作战时闪避值与效果乘区双双-30%",
    "exclusiveRaw": [
      "孤狼猎杀本能"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p135"
    ]
  },
  {
    "id": "n63",
    "num": 63,
    "name": "洁癖强迫症",
    "short": "洁癖强迫症",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 1,
    "priceLabel": "+1",
    "effect": "在血浆、泥沼、下水道、虫巢环境作战时恶心不适，全检定值-15%",
    "exclusiveRaw": [
      "废土拾荒工程师"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p110"
    ]
  },
  {
    "id": "n64",
    "num": 64,
    "name": "嗜睡冬眠症",
    "short": "嗜睡冬眠症",
    "kind": "negative",
    "group": "第三组_心魔症候、武德枷锁与性格缺陷",
    "points": 2,
    "priceLabel": "+2",
    "effect": "所有遭遇战与夜间偷袭战首大回合必居最后行动位且首Pass禁用反应动作；日常警戒与观察(PER)检定恒定取劣势",
    "exclusiveRaw": [
      "猎豹神经链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p4",
      "p5",
      "p6"
    ]
  },
  {
    "id": "n65",
    "num": 65,
    "name": "厄运缠身",
    "short": "厄运缠身",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "探索未知区域撞见高阶巡逻怪概率翻倍，开启钥匙随机抽取奖励时偏向低档次结果",
    "exclusiveRaw": [
      "欧皇天命眷属",
      "福缘深厚"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-厄运缠身",
    "exclusive": [
      "p145",
      "p66"
    ]
  },
  {
    "id": "n66",
    "num": 66,
    "name": "天煞孤星非酋王",
    "short": "天煞孤星非酋王",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 5,
    "priceLabel": "+5",
    "effect": "纯机制自动触发：每场战斗你的首次暴击或关键规则豁免强制取劣势（双d20取低算m），且每场副本中你的首次自然20强制降格为普通19（不触发自动命中与大成功）",
    "exclusiveRaw": [
      "欧皇天命眷属",
      "福缘深厚",
      "宿命红线牵引"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-厄运缠身",
    "exclusive": [
      "p145",
      "p66",
      "p138"
    ]
  },
  {
    "id": "n67",
    "num": 67,
    "name": "回廊公证黑户",
    "short": "回廊公证黑户",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "带出非摸尸原著奇物的回廊公证费溢价35%，强化室升级技能与强化装备费用增加15%",
    "exclusiveRaw": [
      "回廊公证VIP"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p147"
    ]
  },
  {
    "id": "n68",
    "num": 68,
    "name": "文娱荒漠穿越者",
    "short": "文娱荒漠穿越者",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "对原著剧情一无所知，所有观察与信息收集(PER)检定恒定取劣势，非战斗解谜与探索型支线UP收益-20%",
    "exclusiveRaw": [
      "原著考据狂链",
      "魔女之瞳"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p144",
      "p143",
      "p89"
    ]
  },
  {
    "id": "n69",
    "num": 69,
    "name": "基因道基排斥体",
    "short": "基因道基排斥体",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "转换任何超凡血统时属性加成强制压至同品质最低档，严禁双血统融合（强融必崩溃致死）",
    "exclusiveRaw": [
      "血脉完美容器",
      "言灵龙威血统共鸣",
      "辐射生化免疫体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p149",
      "p120",
      "p103"
    ]
  },
  {
    "id": "n70",
    "num": 70,
    "name": "器灵诅咒厌弃",
    "short": "器灵诅咒厌弃",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 2,
    "priceLabel": "+2",
    "effect": "穿戴黑色畸变装备时负面惩罚幅度放大26%，主城剥离黑装医疗费翻倍",
    "exclusiveRaw": [
      "温养本命器胚",
      "灰色胚胎共鸣者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p58",
      "p150"
    ]
  },
  {
    "id": "n71",
    "num": 71,
    "name": "宿命薄命相",
    "short": "宿命薄命相",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 4,
    "priceLabel": "+4",
    "effect": "跌入0HP濒死状态后，生理挣扎检定DC提高至15，且累计2次失败即直接死亡撕卡（正常为3次失败）",
    "exclusiveRaw": [
      "金蝉脱壳命",
      "向死而生破壁者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p68",
      "p148"
    ]
  },
  {
    "id": "n72",
    "num": 72,
    "name": "因果仇恨磁铁",
    "short": "因果仇恨磁铁",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "每次降临副本分配的伪装身份必定背着黑锅（如正被官府通缉、刚得罪本地帮派头目、欠高利贷），开局即面临追捕压力",
    "exclusiveRaw": [
      "欺诈师千面伪装"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p137"
    ]
  },
  {
    "id": "n73",
    "num": 73,
    "name": "招魂百鬼夜行体",
    "short": "招魂百鬼夜行体",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "怨灵、咒灵、死神虚、诡异怪谈对你仇恨拉满，受到暗影与灵体伤害增加32%",
    "exclusiveRaw": [
      "圣光虔诚信徒",
      "言出法随"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p75",
      "p62"
    ]
  },
  {
    "id": "n74",
    "num": 74,
    "name": "深渊恶魔标记",
    "short": "深渊恶魔标记",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "灵魂散发深渊猎物气息：守序与圣光阵营初始势力好感度-30，承受神圣与光明类伤害+25%，接受正统圣光治疗效果-20%，副本中易被审判官或猎手优先锁定",
    "exclusiveRaw": [
      "圣光虔诚信徒"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p75"
    ]
  },
  {
    "id": "n75",
    "num": 75,
    "name": "钥匙缩水诅咒",
    "short": "钥匙缩水诅咒",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "捏碎PVE与PVP钥匙若选择UP现金奖励，最终到账UP强制缩水28%",
    "exclusiveRaw": [
      "钥匙暴富掠夺者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p146"
    ]
  },
  {
    "id": "n76",
    "num": 76,
    "name": "数学炼金白痴",
    "short": "数学炼金白痴",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 2,
    "priceLabel": "+2",
    "effect": "阵法破解、密码破译、弹道超远狙击与炼金配比检定值-22%",
    "exclusiveRaw": [
      "奥术几何矩阵",
      "矢量心算大脑",
      "阵道天机眼"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p72",
      "p117",
      "p54"
    ]
  },
  {
    "id": "n77",
    "num": 77,
    "name": "恶名远扬悬赏犯",
    "short": "恶名远扬悬赏犯",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "初始与各大现实官方守序势力（特管局/OETA/教会等）接触时好感度-10开局，更容易被挂上阵营猎杀悬赏",
    "exclusiveRaw": [
      "名门望族气度"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p140"
    ]
  },
  {
    "id": "n78",
    "num": 78,
    "name": "顺风浪逆风崩",
    "short": "顺风浪逆风崩",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "一旦单次受击损失超过最大HP的30%，心理防线动摇，接下来2大回合最终命中与效果乘区均降低30%",
    "exclusiveRaw": [
      "死气觉悟之炎"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p118"
    ]
  },
  {
    "id": "n79",
    "num": 79,
    "name": "军功绝缘混子",
    "short": "军功绝缘混子",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 3,
    "priceLabel": "+3",
    "effect": "副本结算评价考核标准抬高一档（晋升军衔所需军功门槛+30%），回廊悬赏板单次结算的UP与军功收益均减少25%",
    "exclusiveRaw": [
      "军功章收割者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p142"
    ]
  },
  {
    "id": "n80",
    "num": 80,
    "name": "次元排异反应",
    "short": "次元排异反应",
    "kind": "negative",
    "group": "第四组_无限流厄运、公证黑户与宿命诅咒",
    "points": 4,
    "priceLabel": "+4",
    "effect": "每次进入副本的前24小时（第1天），肉身尚未完全适应位面法则，全四维衍生面板（最大HP/MP/耐力/防/闪）临时降低35%，第2天午夜后恢复正常",
    "exclusiveRaw": [
      "向死而生破壁者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p148"
    ]
  },
  {
    "id": "n81",
    "num": 81,
    "name": "单系元素偏科",
    "short": "单系元素偏科",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 2,
    "priceLabel": "+2",
    "effect": "魔力回路极度偏执，仅允许专精1种元素系；强行释放其他系元素法术时MP消耗增加30%且伤害降低25%",
    "exclusiveRaw": [
      "元素交响师",
      "祈求者_万象元素尊"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p160",
      "p161"
    ]
  },
  {
    "id": "n82",
    "num": 82,
    "name": "狂野魔力失控",
    "short": "狂野魔力失控",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 3,
    "priceLabel": "+3",
    "effect": "体内魔力极不稳定，每当法术检定投出低值（自然1~3）时，触发魔力反噬炸伤自身10%最大HP或产生随机滑稽失控异象",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "n83",
    "num": 83,
    "name": "法力枯竭综合征",
    "short": "法力枯竭综合征",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 3,
    "priceLabel": "+3",
    "effect": "一旦自身MP低于25%，立即陷入严重的魔力戒断反应：全命中检定值、闪避值与实际防御均临时降低30%，直至MP回升至35%以上",
    "exclusiveRaw": [
      "全视灵枢"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p12"
    ]
  },
  {
    "id": "n84",
    "num": 84,
    "name": "圣光排斥诅咒",
    "short": "圣光排斥诅咒",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 2,
    "priceLabel": "+2",
    "effect": "灵魂沾染不洁气息，接受神圣系治疗术与圣盾效果降低30%，承受神圣伤害增加25%，极易被守序教会判定为异端",
    "exclusiveRaw": [
      "圣光虔诚信徒",
      "戒律救赎圣盾",
      "圣光道标与审判"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p75",
      "p176",
      "p179"
    ]
  },
  {
    "id": "n85",
    "num": 85,
    "name": "自然厌弃之子",
    "short": "自然厌弃之子",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 2,
    "priceLabel": "+2",
    "effect": "草木野兽对你天生反感，森林与荒野环境潜行检定值-26%，坐骑极易受惊失控，自然德鲁伊系治疗对你效果降低30%",
    "exclusiveRaw": [
      "德鲁伊自然共生",
      "驯兽狂野怒火",
      "万象御兽大师"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p79",
      "p180",
      "p236"
    ]
  },
  {
    "id": "n86",
    "num": 86,
    "name": "严苛骑士信条",
    "short": "严苛骑士信条",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 3,
    "priceLabel": "+3",
    "effect": "必须恪守严苛守序誓言（严禁背刺、下毒、弃队友逃跑、欺凌弱小）；若被迫违背誓言，接下来24小时核心超凡技能威力降低32%",
    "exclusiveRaw": [
      "欺诈师千面伪装",
      "暗影之舞伏击者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p137",
      "p181"
    ]
  },
  {
    "id": "n87",
    "num": 87,
    "name": "召唤物叛逆体",
    "short": "召唤物叛逆体",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 2,
    "priceLabel": "+2",
    "effect": "气场难以压制异界仆从，当自身HP跌破40%时，召唤出的恶魔/亡灵/元素生物有30%概率消极怠工甚至无差别攻击附近目标",
    "exclusiveRaw": [
      "死灵墓园主宰",
      "暗影君王统帅力",
      "万象御兽大师"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p78",
      "p128",
      "p236"
    ]
  },
  {
    "id": "n88",
    "num": 88,
    "name": "沉重法典依赖",
    "short": "沉重法典依赖",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 2,
    "priceLabel": "+2",
    "effect": "施放二阶及以上法术必须手持法杖、魔导书或圣徽；一旦施法媒介被打飞或损毁，全法术命中与威力强制降低26%",
    "exclusiveRaw": [
      "超魔瞬发天禀"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p73"
    ]
  },
  {
    "id": "n89",
    "num": 89,
    "name": "阳光灼烧过敏",
    "short": "阳光灼烧过敏",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 3,
    "priceLabel": "+3",
    "effect": "极度厌恶烈日，在白天无遮挡的强烈阳光下作战时，最大HP/耐力上限临时降低35%、脱战自然回复停止且全检定值-25%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "n90",
    "num": 90,
    "name": "寒冷僵直体",
    "short": "寒冷僵直体",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 2,
    "priceLabel": "+2",
    "effect": "承受冰霜伤害额外增加26%；处于雪地极寒环境或受冰系命中后，移动距离-25%、本轮后续Pass疲劳倍率额外再降一档，且AGI检定取劣势",
    "exclusiveRaw": [
      "极寒冰霜亲和",
      "绝对零度碎冰手"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p153",
      "p154"
    ]
  },
  {
    "id": "n91",
    "num": 91,
    "name": "施法吟唱冗长",
    "short": "施法吟唱冗长",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 3,
    "priceLabel": "+3",
    "effect": "任何消耗MP的法术必须大声念诵咒文且伴随强烈光效，严禁静默施法，潜行中无法施法、施法期间实际防御-25%，且极易成为敌方远程打断集火目标",
    "exclusiveRaw": [
      "超魔瞬发天禀"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p73"
    ]
  },
  {
    "id": "n92",
    "num": 92,
    "name": "魔力虹吸体质",
    "short": "魔力虹吸体质",
    "kind": "negative",
    "group": "第五组_奇幻魔力缺陷与信仰枷锁",
    "points": 2,
    "priceLabel": "+2",
    "effect": "最大MP-25%，遭受吸蓝、魔力燃烧与法术反制时损失翻倍，随身携带的充能魔导器/卷轴能量损耗加快30%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "n93",
    "num": 93,
    "name": "弹药焦虑症",
    "short": "弹药焦虑症",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "每次射击特种弹药额外多消耗1发库存；连续射击2次后必须消耗1次常规动作换弹，否则下次射击命中强制取劣势",
    "exclusiveRaw": [
      "特种弹药魔术师"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p187"
    ]
  },
  {
    "id": "n94",
    "num": 94,
    "name": "重枪后坐力难控",
    "short": "重枪后坐力难控",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "未架设脚架或未穿动力甲时，使用重型狙击枪、重机枪、大口径霰弹命中检定值-25%，且每开枪一次震伤手臂消耗额外耐力",
    "exclusiveRaw": [
      "力拔山兮",
      "狙击阵地构筑",
      "基因原体改造躯",
      "粗暴压枪困难"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p3",
      "p183",
      "p197",
      "n122"
    ]
  },
  {
    "id": "n95",
    "num": 95,
    "name": "赛博精神病前兆",
    "short": "赛博精神病前兆",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 4,
    "priceLabel": "+4",
    "effect": "神经对义体与超频负荷耐受极差；当连续开启科技超频或生命值跌破40%时，须过意志检定，失败则陷入2回合“赛博疯癫”（敌我不分疯狂攻击最近单位）",
    "exclusiveRaw": [
      "斯安威斯坦神经耐受",
      "义体赛博超频师"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p94",
      "p199"
    ]
  },
  {
    "id": "n96",
    "num": 96,
    "name": "武器卡壳磁铁",
    "short": "武器卡壳磁铁",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 3,
    "priceLabel": "+3",
    "effect": "天生手黑克机械：使用枪械或能量武器投出自然1~3必定发生严重卡壳、炸膛或过热锁死，必须耗费1次主要行动排障冷却",
    "exclusiveRaw": [
      "火力压制弹幕网",
      "等离子磁约束专家"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p191",
      "p193"
    ]
  },
  {
    "id": "n97",
    "num": 97,
    "name": "电磁干扰脆弱体",
    "short": "电磁干扰脆弱体",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 3,
    "priceLabel": "+3",
    "effect": "全身精密电路缺乏屏蔽，受到EMP电磁脉冲或雷电攻击时承伤增加34%，且身上的护盾、瞄具、义体与高科技武装强制瘫痪2回合",
    "exclusiveRaw": [
      "电磁脉冲亲和",
      "偏导能量护盾核心"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p105",
      "p196"
    ]
  },
  {
    "id": "n98",
    "num": 98,
    "name": "高昂战备维护费",
    "short": "高昂战备维护费",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 3,
    "priceLabel": "+3",
    "effect": "每次副本结算强制扣除本次收益UP的25%作为重装备整备与特种耗材损耗（最低扣除100×阶位系数UP），且基础商店与改装耗材采购价格溢价20%",
    "exclusiveRaw": [
      "军工魔改巨匠",
      "回廊公证VIP"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p106",
      "p147"
    ]
  },
  {
    "id": "n99",
    "num": 99,
    "name": "幽闭头盔窒息感",
    "short": "幽闭头盔窒息感",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "无法适应全封闭式宇航服、防毒面具或重型动力甲头盔，佩戴超过3大回合后呼吸急促，视野PER检定与闪避值-25%",
    "exclusiveRaw": [
      "基因原体改造躯"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p197"
    ]
  },
  {
    "id": "n100",
    "num": 100,
    "name": "能源饥渴症",
    "short": "能源饥渴症",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "使用科技武器、能量装备、浮游炮或释放超凡驱动技能时，MP与耐力消耗增加25%；带冷却或充能机制的科技装备冷却时间延长1大回合",
    "exclusiveRaw": [
      "高斯磁轨超导",
      "高能充能核心·超凡稳压"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p194",
      "p353"
    ]
  },
  {
    "id": "n101",
    "num": 101,
    "name": "近战枪手盲区",
    "short": "近战枪手盲区",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 3,
    "priceLabel": "+3",
    "effect": "极度依赖中远距离安全感，一旦被敌人突脸至5米内便方寸大乱，近战闪避值-30%、贴脸射击命中强制劣势",
    "exclusiveRaw": [
      "枪神领域",
      "近距快拔链",
      "霰弹稳控手感链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p93",
      "p254",
      "p255",
      "p256",
      "p251",
      "p252",
      "p253"
    ]
  },
  {
    "id": "n102",
    "num": 102,
    "name": "神经延迟滞后",
    "short": "神经延迟滞后",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "脑机同步率低下，驾驶机甲战机或远程操控无人机时响应慢半拍，载具与机械单位先攻及闪避值-22%",
    "exclusiveRaw": [
      "王牌NewType机师",
      "浮游炮与无人机蜂群"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p95",
      "p201"
    ]
  },
  {
    "id": "n103",
    "num": 103,
    "name": "生化变异不稳定",
    "short": "生化变异不稳定",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 3,
    "priceLabel": "+3",
    "effect": "生化血统或变异能力极难压制，情绪波动或受伤时极易发生丑陋畸变（吓退正常NPC导致社交崩盘），且变异期间每回合流失6%最大耐力",
    "exclusiveRaw": [
      "生化异形基因猎手",
      "血肉畸变适应者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p205",
      "p220"
    ]
  },
  {
    "id": "n104",
    "num": 104,
    "name": "反科技原始脑",
    "short": "反科技原始脑",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 3,
    "priceLabel": "+3",
    "effect": "彻底无法理解现代以上的高科技产物，严禁使用能量武器、电子黑客、机甲与高科技护盾（仅可走纯冷兵、古武、修仙或奇幻魔道）",
    "exclusiveRaw": [
      "量子黑客幽灵",
      "军工魔改巨匠",
      "机械飞升核心"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p99",
      "p106",
      "p208"
    ]
  },
  {
    "id": "n121",
    "num": 121,
    "name": "火药畏爆症",
    "short": "火药畏爆症",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "极度恐惧巨响与爆炸火光，自身承受爆炸伤害增加26%；5米内发生剧烈爆炸时下回合命中检定值-25%",
    "exclusiveRaw": [
      "防爆抗冲击体魄",
      "投弹抛物线手感链"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p260",
      "p257",
      "p98",
      "p258"
    ]
  },
  {
    "id": "n122",
    "num": 122,
    "name": "粗暴压枪困难",
    "short": "粗暴压枪困难",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "手腕发力不稳，使用霰弹枪与连射冲锋枪时散布极差，命中检定值-22%、连射后坐力惩罚加重",
    "exclusiveRaw": [
      "霰弹稳控手感链",
      "重枪后坐力难控"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p251",
      "p252",
      "p253",
      "n94"
    ]
  },
  {
    "id": "n124",
    "num": 124,
    "name": "模块过热症",
    "short": "模块过热症",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "加装了≥2枚改装模块的科技武器连续射击2大回合后触发强制过热，下大回合命中强制取劣势，或必须消耗1次次要行动强制散热方可恢复正常",
    "exclusiveRaw": [
      "火力压制弹幕网",
      "高能充能核心·超凡稳压"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p191",
      "p353"
    ]
  },
  {
    "id": "n125",
    "num": 125,
    "name": "接口排异·老式架构",
    "short": "接口排异·老式架构",
    "kind": "negative",
    "group": "第六组_科幻战备缺陷与义体排异",
    "points": 2,
    "priceLabel": "+2",
    "effect": "你的装备接口架构严重老化，无法兼容跨体系超凡科技核心与浮游炮/灵能驱动模块，且非战斗装卸快拆件耗时增至3倍、改装检定值-15%",
    "exclusiveRaw": [
      "跨系嫁接工程师",
      "战地快拆魔手",
      "黑科技奇点·机械降神",
      "新人类火控·全领域浮游炮"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p341",
      "p338",
      "p334",
      "p336"
    ]
  },
  {
    "id": "n105",
    "num": 105,
    "name": "不可名状低语",
    "short": "不可名状低语",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 4,
    "priceLabel": "+4",
    "effect": "常年受疯狂呓语侵扰：韧性降低22%，承受精神伤害与「精神侵蚀」效果额外+38%（进入含SAN机制的克苏鲁与恐怖副本时SAN损耗同步+38%）",
    "exclusiveRaw": [
      "不可名状亲和者",
      "模因与规则抗性体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p212",
      "p213"
    ]
  },
  {
    "id": "n106",
    "num": 106,
    "name": "规则怪谈吸引体",
    "short": "规则怪谈吸引体",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 3,
    "priceLabel": "+3",
    "effect": "在规则怪谈或恐怖灵异副本中极具“作死体质”，怪谈的致死机制与怨灵点名优先选中你，触发惩罚时豁免检定值-30%",
    "exclusiveRaw": [
      "模因与规则抗性体"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p213"
    ]
  },
  {
    "id": "n107",
    "num": 107,
    "name": "民俗忌讳缠身",
    "short": "民俗忌讳缠身",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "身负古老凶煞命格（忌夜行回头、忌直视残镜、忌踩门槛），若在副本场景中不小心触犯忌讳，接下来6小时全检定值-25%",
    "exclusiveRaw": [
      "茅山请神上身",
      "寻龙分金风水眼"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p214",
      "p217"
    ]
  },
  {
    "id": "n108",
    "num": 108,
    "name": "失控魔药残渣",
    "short": "失控魔药残渣",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 3,
    "priceLabel": "+3",
    "effect": "融合血统、强化或发动规则系能力时法则承载与失控豁免-26%，晋升试炼支线战斗中承受伤害额外+15%，服用自制或高阶药剂时毒性累积翻倍",
    "exclusiveRaw": [
      "诡秘魔药消化者"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p211"
    ]
  },
  {
    "id": "n109",
    "num": 109,
    "name": "阴气过重招邪",
    "short": "阴气过重招邪",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "浑身阴寒如冰窖，鬼魅僵尸极远距离便闻味寻来，承受阳炎、佛法、神圣与天雷伤害额外+26%",
    "exclusiveRaw": [
      "圣光虔诚信徒",
      "金刚伏魔佛门子"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p75",
      "p244"
    ]
  },
  {
    "id": "n110",
    "num": 110,
    "name": "嗜赌成性上头",
    "short": "嗜赌成性上头",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "酷爱搏命赌运气，面对盲盒、赌约与高危宝箱极难收手；战斗中一旦连续两次攻击未暴击便心态上头，下回合盲目强攻导致闪避值-25%",
    "exclusiveRaw": [
      "命运赌徒千术手"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p235"
    ]
  },
  {
    "id": "n111",
    "num": 111,
    "name": "极度脆皮奶妈命",
    "short": "极度脆皮奶妈命",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 3,
    "priceLabel": "+3",
    "effect": "天生自带集火体质：当你发动治疗、增益或护盾后，敌方未被嘲讽时优先锁定你为目标，且你受到偷袭与单体暴击时承受伤害额外+30%",
    "exclusiveRaw": [
      "不动要塞嘲讽王"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p225"
    ]
  },
  {
    "id": "n112",
    "num": 112,
    "name": "蓄力僵直破绽",
    "short": "蓄力僵直破绽",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "发动强力大招、狙击瞄准或读条法术前摇破绽极大，蓄力准备期间自身闪避值骤降26%，且更易被敌方识破打断",
    "exclusiveRaw": [
      "蓄力一击破天荒"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p237"
    ]
  },
  {
    "id": "n113",
    "num": 113,
    "name": "战宠溺爱软肋",
    "short": "战宠溺爱软肋",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "将契约兽、坐骑或核心召唤物视作命根子；一旦它们在战斗中倒下，自身陷入2回合悲痛失神，命中与防御双降25%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "n114",
    "num": 114,
    "name": "强迫症连招癖",
    "short": "强迫症连招癖",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "出招极度依赖固定套路，一旦预定技能被敌方打断、闪避或放空，当回合节奏彻底崩坏，下回合伤害效果乘区-25%",
    "exclusiveRaw": [
      "华丽连段评分狂"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p234"
    ]
  },
  {
    "id": "n115",
    "num": 115,
    "name": "封印物反噬磁铁",
    "short": "封印物反噬磁铁",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 3,
    "priceLabel": "+3",
    "effect": "任何自带负面词条的诡异封印物、诅咒神器或黑色装备在你手中都格外活跃，其负面代价放大32%且触发频率翻倍",
    "exclusiveRaw": [
      "诡异道具收容师"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p219"
    ]
  },
  {
    "id": "n116",
    "num": 116,
    "name": "声带受损哑巴",
    "short": "声带受损哑巴",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "天生失声或战伤毁嗓，严禁释放任何依赖开口咏唱、真言、狮子吼与战歌的技能，战场战术沟通极度受限（需依赖手语、数据链或心灵感应）",
    "exclusiveRaw": [
      "狮子吼禅音",
      "言出法随_儒门浩然气",
      "吟游诗人传奇魅力"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p41",
      "p62",
      "p83"
    ]
  },
  {
    "id": "n117",
    "num": 117,
    "name": "慢性失血宿疾",
    "short": "慢性失血宿疾",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 3,
    "priceLabel": "+3",
    "effect": "身怀难以根治的陈年暗伤，高强度战斗持续超过5大回合后，从第6回合起每回合自动流失5%最大HP与5%最大耐力直至脱战静养",
    "exclusiveRaw": [
      "血肉再生腺",
      "基因原体改造躯"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p18",
      "p197"
    ]
  },
  {
    "id": "n118",
    "num": 118,
    "name": "暴食饥饿魔",
    "short": "暴食饥饿魔",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "代谢速度异常恐怖，物理与能量行动的耐力消耗增加20%；每次脱战休整若不消耗1份补给或回复品，下场战斗起手即附加轻度虚弱（最终伤害-15%）持续2大回合",
    "exclusiveRaw": [
      "高维折叠胃袋"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p22"
    ]
  },
  {
    "id": "n119",
    "num": 119,
    "name": "傲慢轻敌病",
    "short": "傲慢轻敌病",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 2,
    "priceLabel": "+2",
    "effect": "骨子里看不起弱者与无名小卒，每场战斗第1大回合面对外观不起眼的敌人时大意轻敌，闪避值与反偷袭PER检定值-22%",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "n120",
    "num": 120,
    "name": "宿命强敌宿怨",
    "short": "宿命强敌宿怨",
    "kind": "negative",
    "group": "第七组_诡秘污染、民俗禁忌与怪癖制约",
    "points": 4,
    "priceLabel": "+4",
    "effect": "背负挥之不去的因果死结，每个大型副本都有极高概率刷出1名实力不弱于你的原著精英宿敌或恶魔旅团猎手，对你展开不死不休的跨图追杀",
    "exclusiveRaw": [],
    "blocksFeatsRaw": [],
    "exclusive": []
  },
  {
    "id": "n126",
    "num": 126,
    "name": "木讷直男癌",
    "short": "木讷直男癌",
    "kind": "negative",
    "group": "第八组_人际隔阂、好感诅咒与社交恶缘",
    "points": 1,
    "priceLabel": "+1",
    "effect": "极其不解风情且频频踩雷——所有人物正向好感度获取效率-20%（乘算于角色难度倍率后），日常交谈或赠礼失误触发负向扣分时额外多扣30%",
    "exclusiveRaw": [
      "亲和善缘链",
      "投其所好·赠礼通幽"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p356",
      "p357",
      "p358",
      "p359",
      "p131",
      "p360"
    ]
  },
  {
    "id": "n127",
    "num": 127,
    "name": "生人勿近·面目可憎",
    "short": "生人勿近·面目可憎",
    "kind": "negative",
    "group": "第八组_人际隔阂、好感诅咒与社交恶缘",
    "points": 2,
    "priceLabel": "+2",
    "effect": "气质阴郁或面相凶戾令人本能戒备——所有非天生亲近的可互动角色初始基础好感度-15，中立势力初始势力好感度-10，突破39/59节点时须额外完成1次自证诚意事件",
    "exclusiveRaw": [
      "亲和善缘链",
      "纵横家鬼谷辩才"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-生人勿近·面目可憎",
    "exclusive": [
      "p356",
      "p357",
      "p358",
      "p359",
      "p131",
      "p132"
    ]
  },
  {
    "id": "n128",
    "num": 128,
    "name": "天厌孤煞·万人嫌",
    "short": "天厌孤煞·万人嫌",
    "kind": "negative",
    "group": "第八组_人际隔阂、好感诅咒与社交恶缘",
    "points": 4,
    "priceLabel": "+4",
    "effect": "如同被世界排斥的孤煞命格——所有可互动角色初始基础好感度-35，中立与守序势力初始势力好感度-25；全角色攻略难度倍率强制下压一档（最低×0.25），势力商店永久无折扣且采购溢价15%",
    "exclusiveRaw": [
      "亲和善缘链",
      "纵横家鬼谷辩才",
      "高冷克星·难度降档",
      "宿命红线牵引"
    ],
    "blocksFeatsRaw": [],
    "chainId": "c-n-生人勿近·面目可憎",
    "exclusive": [
      "p356",
      "p357",
      "p358",
      "p359",
      "p131",
      "p132",
      "p362",
      "p138"
    ]
  },
  {
    "id": "n129",
    "num": 129,
    "name": "高冷绝缘·难破冰山",
    "short": "高冷绝缘·难破冰山",
    "kind": "negative",
    "group": "第八组_人际隔阂、好感诅咒与社交恶缘",
    "points": 2,
    "priceLabel": "+2",
    "effect": "所有可互动角色的好感攻略难度倍率强制下压一档（如×1.0→×0.75、×0.5→×0.25，最低×0.25）；达到59/79硬卡点后若1个副本内未完成突破事件，休整期好感度自动回落5点",
    "exclusiveRaw": [
      "高冷克星·难度降档",
      "春风化雨·破冰能手"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p362",
      "p361"
    ]
  },
  {
    "id": "n130",
    "num": 130,
    "name": "情劫反噬·玻璃羁绊",
    "short": "情劫反噬·玻璃羁绊",
    "kind": "negative",
    "group": "第八组_人际隔阂、好感诅咒与社交恶缘",
    "points": 3,
    "priceLabel": "+3",
    "effect": "关系极其脆弱——违背同伴原则、令其重伤倒地或立场失误时，好感度扣除量翻倍；当好感≥40的己方角色在战斗中陷入重伤（≤30%HP）或濒死时，你立即陷入2大回合「心神动摇」（全检定与效果乘区-20%）",
    "exclusiveRaw": [
      "共鸣同契·好感战力化",
      "宿命红线牵引"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p363",
      "p138"
    ]
  },
  {
    "id": "n131",
    "num": 131,
    "name": "情感绝缘·无爱之躯",
    "short": "情感绝缘·无爱之躯",
    "kind": "negative",
    "group": "第八组_人际隔阂、好感诅咒与社交恶缘",
    "points": 4,
    "priceLabel": "+4",
    "effect": "彻底断绝情爱羁绊——所有可互动角色的人物好感度永久锁死在59（知己莫逆上限），绝对无法跨入60+情愫暗生/热恋伴侣档位、无法触发灵魂契约或终选与好感联动增益；常规正向好感获取效率-30%",
    "exclusiveRaw": [
      "亲和善缘链",
      "宿命红线牵引",
      "共鸣同契·好感战力化",
      "高冷克星·难度降档",
      "春风化雨·破冰能手"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p356",
      "p357",
      "p358",
      "p359",
      "p131",
      "p138",
      "p363",
      "p362",
      "p361"
    ]
  },
  {
    "id": "n132",
    "num": 132,
    "name": "众叛亲离·万界公敌",
    "short": "众叛亲离·万界公敌",
    "kind": "negative",
    "group": "第八组_人际隔阂、好感诅咒与社交恶缘",
    "points": 5,
    "priceLabel": "+5",
    "effect": "灵魂自带招黑与背叛宿命——所有可互动角色初始基础好感度-50（直接落入厌恶/敌视区），全部非混乱邪恶势力初始势力好感度-40；正向好感获取效率-40%，副本中极易被敌视势力挂上追杀悬赏，交涉/悬赏类支线UP收益-25%",
    "exclusiveRaw": [
      "亲和善缘链",
      "纵横家鬼谷辩才",
      "名门望族气度",
      "宿命红线牵引",
      "共鸣同契·好感战力化"
    ],
    "blocksFeatsRaw": [],
    "exclusive": [
      "p356",
      "p357",
      "p358",
      "p359",
      "p131",
      "p132",
      "p140",
      "p138",
      "p363"
    ]
  },
  {
    "id": "n133",
    "num": 133,
    "name": "User不溶于水",
    "short": "User不溶于水",
    "kind": "negative",
    "group": "第十九维度_负面彩蛋",
    "points": 5,
    "priceLabel": "+5点",
    "effect": "一旦身体浸入没过胸口的深水或完全落水，立即丧失一切行动能力（免疫常规水下呼吸装备），若1大回合内未被友方捞出则当场判定溺亡。",
    "exclusive": [
      "p366"
    ],
    "exclusiveRaw": [
      "落地水"
    ],
    "blocksFeatsRaw": []
  },
  {
    "id": "n134",
    "num": 134,
    "name": "海岛奇兵",
    "short": "海岛奇兵",
    "kind": "negative",
    "group": "第十九维度_负面彩蛋",
    "points": 3,
    "priceLabel": "+3点",
    "effect": "你的指挥系统自带致命的“微操强迫症”：①越级微操：由你直接指挥的召唤物、机械单位或协同NPC常因指令过于琐碎互相冲突，其命中与行动检定最终值-15%；②精准空投：当你使用远程空投、投掷补给或召唤支援时，有25%概率因微操坐标失误精准偏落到敌人脚边；③优势在我：己方陷入劣势时极易误判战局，撤退路线规划与局势侦察检定最终值-15%。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "n135",
    "num": 135,
    "name": "鸡神传奇",
    "short": "鸡神传奇",
    "kind": "negative",
    "group": "第十九维度_负面彩蛋",
    "points": 2,
    "priceLabel": "+2点",
    "effect": "你在副本中只要误伤或击杀了任何无害的家禽或小动物，方圆一公里内的全部中立NPC、路人与当地守卫都会瞬间红名，不计代价地对你展开不死不休的追杀（直至脱离该区域或支付天价罚金/时间重置）。",
    "exclusive": [],
    "exclusiveRaw": [],
    "blocksFeatsRaw": []
  },
  {
    "id": "n136",
    "num": 136,
    "name": "左轮庸医",
    "short": "左轮庸医",
    "kind": "negative",
    "group": "第十九维度_负面彩蛋",
    "points": 2,
    "priceLabel": "+2点",
    "effect": "战斗中每当你试图对残血或倒地濒死的友方单位使用远程治疗技能、急救针或投掷医疗道具时，有15%概率手忙脚乱切错武器——把原本救命的激素针换成了你手头的远程主/副武器，对着队友兜头就是一发实弹普攻（照常结算伤害且极易当场将倒地队友“物理超度”）。",
    "exclusive": [
      "p380"
    ],
    "exclusiveRaw": [
      "左轮神医"
    ],
    "blocksFeatsRaw": []
  }
];

export const FEATS: FeatItem[] = [
  {
    "id": "f1",
    "name": "基础剑术精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f2",
    "name": "基础刀术精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f3",
    "name": "基础长兵精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f4",
    "name": "基础重兵精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f5",
    "name": "基础格斗精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f6",
    "name": "基础盾卫精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f7",
    "name": "基础暗器精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f8",
    "name": "基础横练入门",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f9",
    "name": "基础身法精通",
    "tier": 1,
    "group": "近战武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f10",
    "name": "基础枪械精通",
    "tier": 1,
    "group": "远程武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f11",
    "name": "基础弓弩精通",
    "tier": 1,
    "group": "远程武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f12",
    "name": "基础投掷精通",
    "tier": 1,
    "group": "远程武器",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f13",
    "name": "基础轻甲潜行",
    "tier": 1,
    "group": "防具与潜入",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f14",
    "name": "基础重甲防御",
    "tier": 1,
    "group": "防具与潜入",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f15",
    "name": "基础刺杀精通",
    "tier": 1,
    "group": "防具与潜入",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f16",
    "name": "火系元素亲和",
    "tier": 1,
    "group": "元素亲和",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f17",
    "name": "冰系元素亲和",
    "tier": 1,
    "group": "元素亲和",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f18",
    "name": "雷系元素亲和",
    "tier": 1,
    "group": "元素亲和",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f19",
    "name": "风系元素亲和",
    "tier": 1,
    "group": "元素亲和",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f20",
    "name": "土系元素亲和",
    "tier": 1,
    "group": "元素亲和",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f21",
    "name": "水系元素亲和",
    "tier": 1,
    "group": "元素亲和",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f22",
    "name": "神圣祈祷入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f23",
    "name": "暗影秘术入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f24",
    "name": "死灵召唤入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f25",
    "name": "自然感知入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f26",
    "name": "灵能念力入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f27",
    "name": "阴阳术式入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f28",
    "name": "忍法体术入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f29",
    "name": "基础御剑入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f30",
    "name": "基础吐纳入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f31",
    "name": "基础观想入门",
    "tier": 1,
    "group": "神术与秘术",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f32",
    "name": "基础炼金学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f33",
    "name": "基础锻造学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f34",
    "name": "基础工程学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f35",
    "name": "基础裁缝学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f36",
    "name": "基础符箓学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f37",
    "name": "基础炼丹学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f38",
    "name": "基础战地医疗",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f39",
    "name": "基础烹饪学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f40",
    "name": "基础骇入学",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f41",
    "name": "基础载具驾驶",
    "tier": 1,
    "group": "生活与制造",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f42",
    "name": "基础能量武器精通",
    "tier": 1,
    "group": "远程重火力与科幻枪械",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f43",
    "name": "基础重火力精通",
    "tier": 1,
    "group": "远程重火力与科幻枪械",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f44",
    "name": "基础爆破投弹精通",
    "tier": 1,
    "group": "远程重火力与科幻枪械",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f45",
    "name": "奥术几何入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f46",
    "name": "防护结界入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f47",
    "name": "幻术惑控入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f48",
    "name": "咒法召唤入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f49",
    "name": "变化炼形入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f50",
    "name": "预言占卜入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f51",
    "name": "邪能契约入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f52",
    "name": "图腾萨满入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f53",
    "name": "符文刻刃入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f54",
    "name": "战歌音律入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f55",
    "name": "圣光战技入门",
    "tier": 1,
    "group": "西式奇幻与魔兽体系",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f56",
    "name": "基础无人机操控",
    "tier": 1,
    "group": "科幻机甲与生化",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f57",
    "name": "基础外骨骼驾驭",
    "tier": 1,
    "group": "科幻机甲与生化",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f58",
    "name": "基础义体同步学",
    "tier": 1,
    "group": "科幻机甲与生化",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f59",
    "name": "基础生化异化入门",
    "tier": 1,
    "group": "科幻机甲与生化",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f60",
    "name": "基础民俗道术",
    "tier": 1,
    "group": "诡秘民俗与东方御兽",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f61",
    "name": "基础苗疆养蛊",
    "tier": 1,
    "group": "诡秘民俗与东方御兽",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f62",
    "name": "基础风水堪舆",
    "tier": 1,
    "group": "诡秘民俗与东方御兽",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f63",
    "name": "基础猎人陷阱",
    "tier": 1,
    "group": "诡秘民俗与东方御兽",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "f64",
    "name": "基础灵兽驯养",
    "tier": 1,
    "group": "诡秘民俗与东方御兽",
    "cost": 2,
    "advancesFrom": []
  },
  {
    "id": "x1",
    "name": "古流剑道真传",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "剑术"
    ]
  },
  {
    "id": "x2",
    "name": "居合拔刀奥义",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "刀术"
    ]
  },
  {
    "id": "x3",
    "name": "百兵归一枪意",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "长兵"
    ]
  },
  {
    "id": "x4",
    "name": "破军重兵奥义",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "重兵"
    ]
  },
  {
    "id": "x5",
    "name": "八极刚猛拳意",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "格斗"
    ]
  },
  {
    "id": "x6",
    "name": "金钟罩真传",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "横练"
    ]
  },
  {
    "id": "x7",
    "name": "铁壁盾反真传",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "盾卫"
    ]
  },
  {
    "id": "x8",
    "name": "唐门暴雨手法",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "暗器"
    ]
  },
  {
    "id": "x9",
    "name": "缩地成寸身法",
    "tier": 2,
    "group": "近战武器",
    "cost": 5,
    "advancesFrom": [
      "身法"
    ]
  },
  {
    "id": "x10",
    "name": "特种CQC枪斗术",
    "tier": 2,
    "group": "远程武器",
    "cost": 5,
    "advancesFrom": [
      "枪械"
    ]
  },
  {
    "id": "x11",
    "name": "鹰眼弓弩专精",
    "tier": 2,
    "group": "远程武器",
    "cost": 5,
    "advancesFrom": [
      "弓弩"
    ]
  },
  {
    "id": "x12",
    "name": "万法投掷真传",
    "tier": 2,
    "group": "远程武器",
    "cost": 5,
    "advancesFrom": [
      "投掷"
    ]
  },
  {
    "id": "x13",
    "name": "暗影步潜行大师",
    "tier": 2,
    "group": "防具与潜入",
    "cost": 5,
    "advancesFrom": [
      "轻甲潜行"
    ]
  },
  {
    "id": "x14",
    "name": "重装动力装甲驾驭",
    "tier": 2,
    "group": "防具与潜入",
    "cost": 5,
    "advancesFrom": [
      "重甲"
    ]
  },
  {
    "id": "x15",
    "name": "无声刺杀奥义",
    "tier": 2,
    "group": "防具与潜入",
    "cost": 5,
    "advancesFrom": [
      "刺杀"
    ]
  },
  {
    "id": "x16",
    "name": "烈焰塑能真传",
    "tier": 2,
    "group": "元素亲和",
    "cost": 5,
    "advancesFrom": [
      "火系"
    ]
  },
  {
    "id": "x17",
    "name": "霜狱塑能真传",
    "tier": 2,
    "group": "元素亲和",
    "cost": 5,
    "advancesFrom": [
      "冰系"
    ]
  },
  {
    "id": "x18",
    "name": "雷霆塑能真传",
    "tier": 2,
    "group": "元素亲和",
    "cost": 5,
    "advancesFrom": [
      "雷系"
    ]
  },
  {
    "id": "x19",
    "name": "风暴塑能真传",
    "tier": 2,
    "group": "元素亲和",
    "cost": 5,
    "advancesFrom": [
      "风系"
    ]
  },
  {
    "id": "x20",
    "name": "大地塑能真传",
    "tier": 2,
    "group": "元素亲和",
    "cost": 5,
    "advancesFrom": [
      "土系"
    ]
  },
  {
    "id": "x21",
    "name": "深渊塑能真传",
    "tier": 2,
    "group": "元素亲和",
    "cost": 5,
    "advancesFrom": [
      "水系"
    ]
  },
  {
    "id": "x22",
    "name": "高阶超魔演算",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "神圣",
      "法术"
    ]
  },
  {
    "id": "x23",
    "name": "死灵君临",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "死灵",
      "暗影"
    ]
  },
  {
    "id": "x24",
    "name": "猎魔人突变剑舞",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "近战炼金"
    ]
  },
  {
    "id": "x25",
    "name": "阴阳式神契约",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "阴阳术"
    ]
  },
  {
    "id": "x26",
    "name": "忍法奥义·影分身",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "忍法"
    ]
  },
  {
    "id": "x27",
    "name": "灵能觉醒",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "灵能"
    ]
  },
  {
    "id": "x28",
    "name": "蜀山御剑初窥",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "御剑"
    ]
  },
  {
    "id": "x29",
    "name": "上清雷法引气",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "雷法",
      "吐纳"
    ]
  },
  {
    "id": "x30",
    "name": "先天丹火控温",
    "tier": 2,
    "group": "神术与秘术",
    "cost": 5,
    "advancesFrom": [
      "炼丹"
    ]
  },
  {
    "id": "x31",
    "name": "皇家工坊大师",
    "tier": 2,
    "group": "生活与制造",
    "cost": 5,
    "advancesFrom": [
      "锻造",
      "工程"
    ]
  },
  {
    "id": "x32",
    "name": "魔药宗师",
    "tier": 2,
    "group": "生活与制造",
    "cost": 5,
    "advancesFrom": [
      "炼金"
    ]
  },
  {
    "id": "x33",
    "name": "符文裁缝大师",
    "tier": 2,
    "group": "生活与制造",
    "cost": 5,
    "advancesFrom": [
      "裁缝",
      "符箓"
    ]
  },
  {
    "id": "x34",
    "name": "战场医圣",
    "tier": 2,
    "group": "生活与制造",
    "cost": 5,
    "advancesFrom": [
      "战地医疗"
    ]
  },
  {
    "id": "x35",
    "name": "盛宴料理人",
    "tier": 2,
    "group": "生活与制造",
    "cost": 5,
    "advancesFrom": [
      "烹饪"
    ]
  },
  {
    "id": "x36",
    "name": "赛博神经漫游",
    "tier": 2,
    "group": "生活与制造",
    "cost": 5,
    "advancesFrom": [
      "骇入"
    ]
  },
  {
    "id": "x37",
    "name": "重型载具驾驭",
    "tier": 2,
    "group": "生活与制造",
    "cost": 5,
    "advancesFrom": [
      "载具"
    ]
  },
  {
    "id": "x38",
    "name": "战术霰弹进阶",
    "tier": 2,
    "group": "远程重火力与科幻枪械",
    "cost": 5,
    "advancesFrom": [
      "枪械"
    ]
  },
  {
    "id": "x39",
    "name": "近身快枪进阶",
    "tier": 2,
    "group": "远程重火力与科幻枪械",
    "cost": 5,
    "advancesFrom": [
      "枪械"
    ]
  },
  {
    "id": "x40",
    "name": "精准狙击进阶",
    "tier": 2,
    "group": "远程重火力与科幻枪械",
    "cost": 5,
    "advancesFrom": [
      "枪械"
    ]
  },
  {
    "id": "x41",
    "name": "火力压制进阶",
    "tier": 2,
    "group": "远程重火力与科幻枪械",
    "cost": 5,
    "advancesFrom": [
      "重火力"
    ]
  },
  {
    "id": "x42",
    "name": "聚能射线进阶",
    "tier": 2,
    "group": "远程重火力与科幻枪械",
    "cost": 5,
    "advancesFrom": [
      "能量武器"
    ]
  },
  {
    "id": "x43",
    "name": "战术爆破进阶",
    "tier": 2,
    "group": "远程重火力与科幻枪械",
    "cost": 5,
    "advancesFrom": [
      "爆破投弹"
    ]
  },
  {
    "id": "x44",
    "name": "元素交织进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "任意元素亲和"
    ]
  },
  {
    "id": "x45",
    "name": "奥术充能进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "奥术几何"
    ]
  },
  {
    "id": "x46",
    "name": "魔盾反制进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "防护结界"
    ]
  },
  {
    "id": "x47",
    "name": "镜像幻影进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "幻术惑控"
    ]
  },
  {
    "id": "x48",
    "name": "位面呼唤进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "咒法召唤"
    ]
  },
  {
    "id": "x49",
    "name": "野性化形进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "自然感知",
      "变化炼形"
    ]
  },
  {
    "id": "x50",
    "name": "微兆洞察进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "预言占卜"
    ]
  },
  {
    "id": "x51",
    "name": "痛苦诅咒进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "邪能契约"
    ]
  },
  {
    "id": "x52",
    "name": "先祖图腾进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "图腾萨满"
    ]
  },
  {
    "id": "x53",
    "name": "霜血符文进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "符文刻刃",
      "剑术"
    ]
  },
  {
    "id": "x54",
    "name": "战歌鼓舞进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "战歌音律"
    ]
  },
  {
    "id": "x55",
    "name": "圣印审判进阶",
    "tier": 2,
    "group": "西式奇幻与魔兽体系",
    "cost": 5,
    "advancesFrom": [
      "圣光战技",
      "神圣祈祷"
    ]
  },
  {
    "id": "x56",
    "name": "战术无人机群",
    "tier": 2,
    "group": "科幻机甲与生化",
    "cost": 5,
    "advancesFrom": [
      "无人机操控"
    ]
  },
  {
    "id": "x57",
    "name": "轻型机甲驾驭",
    "tier": 2,
    "group": "科幻机甲与生化",
    "cost": 5,
    "advancesFrom": [
      "外骨骼驾驭",
      "载具驾驶"
    ]
  },
  {
    "id": "x58",
    "name": "义体超频进阶",
    "tier": 2,
    "group": "科幻机甲与生化",
    "cost": 5,
    "advancesFrom": [
      "义体同步学"
    ]
  },
  {
    "id": "x59",
    "name": "活性基因异化",
    "tier": 2,
    "group": "科幻机甲与生化",
    "cost": 5,
    "advancesFrom": [
      "生化异化入门"
    ]
  },
  {
    "id": "x60",
    "name": "请神扎纸进阶",
    "tier": 2,
    "group": "诡秘民俗与东方御兽",
    "cost": 5,
    "advancesFrom": [
      "民俗道术",
      "符箓学"
    ]
  },
  {
    "id": "x61",
    "name": "本命育蛊进阶",
    "tier": 2,
    "group": "诡秘民俗与东方御兽",
    "cost": 5,
    "advancesFrom": [
      "苗疆养蛊"
    ]
  },
  {
    "id": "x62",
    "name": "五行小阵进阶",
    "tier": 2,
    "group": "诡秘民俗与东方御兽",
    "cost": 5,
    "advancesFrom": [
      "风水堪舆"
    ]
  },
  {
    "id": "x63",
    "name": "连环诡雷进阶",
    "tier": 2,
    "group": "诡秘民俗与东方御兽",
    "cost": 5,
    "advancesFrom": [
      "猎人陷阱"
    ]
  },
  {
    "id": "x64",
    "name": "人兽协同进阶",
    "tier": 2,
    "group": "诡秘民俗与东方御兽",
    "cost": 5,
    "advancesFrom": [
      "灵兽驯养"
    ]
  }
];

export const CHAINS: TraitChain[] = [
  {
    "id": "c-p-虬结肌群",
    "kind": "positive",
    "root": "虬结肌群",
    "memberNames": [
      "虬结肌群",
      "天生神力",
      "力拔山兮"
    ],
    "members": [
      "p1",
      "p2",
      "p3"
    ]
  },
  {
    "id": "c-p-猎豹神经",
    "kind": "positive",
    "root": "猎豹神经",
    "memberNames": [
      "猎豹神经",
      "疾风迅雷",
      "神速残影"
    ],
    "members": [
      "p4",
      "p5",
      "p6"
    ]
  },
  {
    "id": "c-p-磐石体魄",
    "kind": "positive",
    "root": "磐石体魄",
    "memberNames": [
      "磐石体魄",
      "铜皮铁骨",
      "不灭蛮躯"
    ],
    "members": [
      "p7",
      "p8",
      "p9"
    ]
  },
  {
    "id": "c-p-超感脑域",
    "kind": "positive",
    "root": "超感脑域",
    "memberNames": [
      "超感脑域",
      "精神汪洋",
      "全视灵枢"
    ],
    "members": [
      "p10",
      "p11",
      "p12"
    ]
  },
  {
    "id": "c-p-打通任督",
    "kind": "positive",
    "root": "打通任督",
    "memberNames": [
      "打通任督",
      "奇经八脉全通",
      "先天无漏武躯"
    ],
    "members": [
      "p23",
      "p24",
      "p25"
    ]
  },
  {
    "id": "c-p-下品灵根",
    "kind": "positive",
    "root": "下品灵根",
    "memberNames": [
      "下品灵根",
      "天品单灵根",
      "先天混沌道胎"
    ],
    "members": [
      "p45",
      "p46",
      "p47"
    ]
  },
  {
    "id": "c-p-枪械直觉",
    "kind": "positive",
    "root": "枪械直觉",
    "memberNames": [
      "枪械直觉",
      "弹道精算师",
      "枪神领域"
    ],
    "members": [
      "p91",
      "p92",
      "p93"
    ]
  },
  {
    "id": "c-p-亲和善缘",
    "kind": "positive",
    "root": "亲和善缘",
    "memberNames": [
      "亲和善缘",
      "赏心悦目",
      "万人迷气场",
      "绝色倾城",
      "倾国神颜_万界魅骨"
    ],
    "members": [
      "p356",
      "p357",
      "p358",
      "p359",
      "p131"
    ]
  },
  {
    "id": "c-p-原著考据狂",
    "kind": "positive",
    "root": "原著考据狂",
    "memberNames": [
      "原著考据狂",
      "诸天全知读者视角"
    ],
    "members": [
      "p144",
      "p143"
    ]
  },
  {
    "id": "c-p-炙热燃炎亲和",
    "kind": "positive",
    "root": "炙热燃炎亲和",
    "memberNames": [
      "炙热燃炎亲和",
      "炎爆炽核脉络"
    ],
    "members": [
      "p151",
      "p152"
    ]
  },
  {
    "id": "c-p-极寒冰霜亲和",
    "kind": "positive",
    "root": "极寒冰霜亲和",
    "memberNames": [
      "极寒冰霜亲和",
      "绝对零度碎冰手"
    ],
    "members": [
      "p153",
      "p154"
    ]
  },
  {
    "id": "c-p-狂雷风暴亲和",
    "kind": "positive",
    "root": "狂雷风暴亲和",
    "memberNames": [
      "狂雷风暴亲和",
      "天罚连锁电弧"
    ],
    "members": [
      "p155",
      "p156"
    ]
  },
  {
    "id": "c-p-元素交响师",
    "kind": "positive",
    "root": "元素交响师",
    "memberNames": [
      "元素交响师",
      "祈求者_万象元素尊"
    ],
    "members": [
      "p160",
      "p161"
    ]
  },
  {
    "id": "c-p-霰弹稳控手感",
    "kind": "positive",
    "root": "霰弹稳控手感",
    "memberNames": [
      "霰弹稳控手感",
      "重霰破盾手",
      "钢珠风暴_霰弹霸主"
    ],
    "members": [
      "p251",
      "p252",
      "p253"
    ]
  },
  {
    "id": "c-p-近距快拔",
    "kind": "positive",
    "root": "近距快拔",
    "memberNames": [
      "近距快拔",
      "贴身枪战专家",
      "死斗枪舞_零距压制"
    ],
    "members": [
      "p254",
      "p255",
      "p256"
    ]
  },
  {
    "id": "c-p-投弹抛物线手感",
    "kind": "positive",
    "root": "投弹抛物线手感",
    "memberNames": [
      "投弹抛物线手感",
      "爆破艺术专家",
      "爆炎破坏神"
    ],
    "members": [
      "p257",
      "p98",
      "p258"
    ]
  },
  {
    "id": "c-n-肌群萎缩",
    "kind": "negative",
    "root": "肌群萎缩",
    "memberNames": [
      "肌群萎缩",
      "重症肌无力"
    ],
    "members": [
      "n1",
      "n2"
    ]
  },
  {
    "id": "c-n-步履沉重",
    "kind": "negative",
    "root": "步履沉重",
    "memberNames": [
      "步履沉重",
      "肢体僵直"
    ],
    "members": [
      "n3",
      "n4"
    ]
  },
  {
    "id": "c-n-脆弱琉璃骨",
    "kind": "negative",
    "root": "脆弱琉璃骨",
    "memberNames": [
      "脆弱琉璃骨",
      "一碰就碎纸人体质"
    ],
    "members": [
      "n5",
      "n6"
    ]
  },
  {
    "id": "c-n-体虚气短",
    "kind": "negative",
    "root": "体虚气短",
    "memberNames": [
      "体虚气短",
      "肺痨喘症"
    ],
    "members": [
      "n7",
      "n8"
    ]
  },
  {
    "id": "c-n-经脉淤塞",
    "kind": "negative",
    "root": "经脉淤塞",
    "memberNames": [
      "经脉淤塞",
      "天生绝脉"
    ],
    "members": [
      "n9",
      "n10"
    ]
  },
  {
    "id": "c-n-瞄准困难",
    "kind": "negative",
    "root": "瞄准困难",
    "memberNames": [
      "瞄准困难",
      "枪械弓弩白痴"
    ],
    "members": [
      "n21",
      "n22"
    ]
  },
  {
    "id": "c-n-精神枯萎",
    "kind": "negative",
    "root": "精神枯萎",
    "memberNames": [
      "精神枯萎",
      "神魂残缺"
    ],
    "members": [
      "n26",
      "n27"
    ]
  },
  {
    "id": "c-n-厄运缠身",
    "kind": "negative",
    "root": "厄运缠身",
    "memberNames": [
      "厄运缠身",
      "天煞孤星非酋王"
    ],
    "members": [
      "n65",
      "n66"
    ]
  },
  {
    "id": "c-n-生人勿近·面目可憎",
    "kind": "negative",
    "root": "生人勿近·面目可憎",
    "memberNames": [
      "生人勿近·面目可憎",
      "天厌孤煞·万人嫌"
    ],
    "members": [
      "n127",
      "n128"
    ]
  }
];

export const TIER_NOTES: Record<number, string> = {
  "1": "占1个通用技能槽，对应体系武器/技能最终命中检定值+8%（元素亲和与神术秘术为对应法术命中检定值+8%；生活制造系为制作检定值+10%），解锁一阶同系通用技能准入",
  "2": "占1个通用技能槽，对应体系最终命中检定值+12%且效果乘区增伤+10%（生活系为制作检定值+18%且材料损耗率-15%），一阶期间提前解锁同系一阶高级技能准入，二阶直接解锁二阶同系准入"
};

export const POSITIVE_GROUPS: string[] = [
  "第一维度_肉体潜能与16构筑基底特化",
  "第二维度_中式武侠与国术百兵",
  "第三维度_东方修仙与修真大道",
  "第四维度_西式史诗奇幻与神秘学",
  "第五维度_现代军武、科幻赛博与特摄机甲",
  "第六维度_动漫异能、替身瞳术与概念奇技",
  "第七维度_心智博弈、势力经营与社交羁绊",
  "第八维度_回廊底层特权与因果异数",
  "第九维度_西式奇幻、D&D学派与魔兽体系",
  "第十维度_科幻军武、重狙生态、赛博与太空歌剧",
  "第十一维度_克苏鲁、诡秘民俗与规则怪谈",
  "第十二维度_团队主T、纯奶辅助、控场与特殊玩法",
  "第十三维度_东方细分与热门综漫补漏",
  "第十四维度_霰弹近战枪械与爆炸物生态",
  "第十五维度_神话异数与破格机制",
  "第十六维度_暗黑死灵与亡灵秘法",
  "第十七维度_机制质变与体系核心",
  "第十八维度_生产制造与科技改装",
  "第十九维度_经典彩蛋与整活奇谈"
];
export const NEGATIVE_GROUPS: string[] = [
  "第一组_肉体与经脉缺陷",
  "第二组_战斗、施法与技艺短板",
  "第三组_心魔症候、武德枷锁与性格缺陷",
  "第四组_无限流厄运、公证黑户与宿命诅咒",
  "第五组_奇幻魔力缺陷与信仰枷锁",
  "第六组_科幻战备缺陷与义体排异",
  "第七组_诡秘污染、民俗禁忌与怪癖制约",
  "第八组_人际隔阂、好感诅咒与社交恶缘",
  "第十九维度_负面彩蛋"
];
export const FEAT_GROUPS: string[] = [
  "近战武器",
  "远程武器",
  "防具与潜入",
  "元素亲和",
  "神术与秘术",
  "生活与制造",
  "远程重火力与科幻枪械",
  "西式奇幻与魔兽体系",
  "科幻机甲与生化",
  "诡秘民俗与东方御兽"
];

export const TRAIT_BY_ID: Record<string, TraitItem> = Object.fromEntries(
  [...POSITIVE_TRAITS, ...NEGATIVE_TRAITS].map(trait => [trait.id, trait]),
);
export const FEAT_BY_ID: Record<string, FeatItem> = Object.fromEntries(FEATS.map(feat => [feat.id, feat]));
