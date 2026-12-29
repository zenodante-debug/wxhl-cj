import { describe, expect, test } from 'vitest';
import type { ResourceEntry } from '../../wxhl-zyk/resource';
import { buildContract, pickedEntriesOf, triggerLine, type ContractInput } from '../contract';
import { emptySlot, type SlotSelection } from '../picker';
import { emptyTraits } from '../traitsRules';

function makeEntry(name: string, category: string, content: string, keys: string[] = [`查看${name}`]): ResourceEntry {
  return {
    id: `测试书::资源·${category}｜${name}`,
    name,
    category,
    quality: '',
    tiers: '',
    acquire: '',
    summary: '',
    tags: ['通用'],
    branches: null,
    keys,
    content,
  };
}

const 鬼剑士 = makeEntry(
  '鬼剑士（含四分支）',
  '血统',
  `## 元数据
  载体: 血统
  品质序列: 白 → 蓝 → 金
  阶位序列: 一阶 → 三阶`,
  ['查看鬼剑士'],
);
const 电磁步枪 = makeEntry(
  '电磁步枪',
  '物品',
  `## 元数据
  载体: 装备（主武器，步枪）
  品质: 蓝
  阶位: 一阶`,
  ['查看电磁步枪', '电磁步枪'],
);
const 八卦掌 = makeEntry(
  '八卦掌',
  '流派',
  `## 元数据
  载体: 副本职业 / 道途`,
  ['查看八卦掌'],
);

const ENTRIES = [鬼剑士, 电磁步枪, 八卦掌];

function baseInput(): ContractInput {
  return {
    name: '',
    attrs: { str: 5, agi: 5, con: 5, per: 5 },
    question: '',
    bloodline: emptySlot(),
    talent: emptySlot(),
    gear: emptySlot(),
    profession: emptySlot(),
  };
}

function pick(entry: ResourceEntry): SlotSelection {
  return { mode: 'pick', freeText: '', pickedId: entry.id, pickedName: entry.name };
}

describe('buildContract 默认（全自由/全空）', () => {
  const contract = buildContract(baseInput(), ENTRIES);

  test('段落标题齐全且顺序为 天赋→血统→职业→装备→刺探→属性', () => {
    const sections = [
      '壹 · 初始天赋',
      '贰 · 血统溯源',
      '叁 · 职业取向',
      '肆 · 初始具现装备',
      '伍 · 虚空刺探',
      '陆 · 四维基因分配',
    ];
    let cursor = -1;
    for (const section of sections) {
      const index = contract.indexOf(section);
      expect(index, `缺段落：${section}`).toBeGreaterThan(cursor);
      cursor = index;
    }
  });

  test('不再有灵魂特质段与特质凝结机制', () => {
    expect(contract).not.toContain('灵魂特质');
    expect(contract).not.toContain('凝结');
  });

  test('留空默认值：无用之人 / 普通人类 / 无职业 / 赤手空拳', () => {
    expect(contract).toContain('落款真名：无名者');
    expect(contract).toContain('无用之人（困难开局：无属性加成；唯一效果——你是个没有天赋的原石）');
    expect(contract).toContain('普通人类');
    expect(contract).toContain('无职业');
    expect(contract).toContain('赤手空拳');
    expect(contract).toContain('无言步入深渊');
    expect(contract).toContain('[ STR:5 | AGI:5 | CON:5 | PER:5 ]');
  });

  test('无库选条目时不出现档案调阅', () => {
    expect(contract).not.toContain('档案调阅');
  });

  test('指令交叉引用同步改号：问询→伍、职业→叁', () => {
    expect(contract).toContain('若玩家在伍提出了问询');
    expect(contract).toContain('依据「叁 · 职业取向」');
  });

  test('无职业时跳过职业书发放', () => {
    expect(contract).toContain('无职业');
    expect(contract).toMatch(/若为「无职业」则跳过/);
  });

  test('指令要求黑色幽默轻小说文风开场白', () => {
    expect(contract).toContain('黑色幽默的轻小说文风');
  });

  test('指令要求严格发放玩家选取的构筑', () => {
    expect(contract).toContain('严格按玩家选取的构筑发放');
    expect(contract).toContain('不得替换、改写或拔高');
  });

  test('指令介绍回廊升级强化方式与「进入副本」传送规则', () => {
    expect(contract).toContain('成长与强化途径');
    expect(contract).toContain('个人终端输入「进入副本」');
  });

  test('无背景时默认按死亡进入回廊', () => {
    expect(contract).toContain('默认玩家已在现实中死亡');
  });
});

describe('buildContract 库选条目', () => {
  const input = baseInput();
  input.name = '测试者';
  input.bloodline = pick(鬼剑士);
  input.gear = pick(电磁步枪);
  input.profession = pick(八卦掌);
  const contract = buildContract(input, ENTRIES);

  test('初始形态标注写入对应段', () => {
    expect(contract).toContain('鬼剑士（含四分支）（白·一阶，回廊初始形态）');
    expect(contract).toContain('电磁步枪（蓝·一阶，回廊初始形态）');
    expect(contract).toContain('八卦掌（0 转，回廊初始形态）');
  });

  test('档案调阅行出现且含全部触发词，登记提示指向壹/贰/叁/肆', () => {
    expect(contract).toContain('【档案调阅】');
    expect(contract).toContain('查看鬼剑士');
    expect(contract).toContain('查看电磁步枪');
    expect(contract).toContain('查看八卦掌');
    expect(contract).toContain('对于壹/贰/叁/肆中标注了「回廊初始形态」的资源');
  });

  test('天赋留空为无用之人', () => {
    expect(contract).toContain('无用之人');
  });
});

describe('buildContract 天赋自由填写＝特质凝结', () => {
  test('自由填写特质：契约写特质描述 + 恢复凝结指令', () => {
    const input = baseInput();
    input.talent = {
      mode: 'free',
      freeText: '一个极度冷静的法医，习惯在危机中剖析逻辑',
      pickedId: null,
      pickedName: '',
    };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('特质：一个极度冷静的法医，习惯在危机中剖析逻辑（由回廊凝结白色天赋）');
    expect(contract).toContain('依据该特质为其构建一项合理的【初始天赋】（严格限定为白色品质，参照天赋生成条目）');
  });

  test('天赋留空：无用之人且无凝结指令', () => {
    const contract = buildContract(baseInput(), ENTRIES);
    expect(contract).toContain('无用之人');
    expect(contract).not.toContain('依据该特质为其构建');
  });

  test('天赋库选：条目登记且无凝结指令', () => {
    const input = baseInput();
    input.talent = pick(鬼剑士);
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('鬼剑士（含四分支）（白·一阶，回廊初始形态）');
    expect(contract).not.toContain('依据该特质为其构建');
  });
});

describe('buildContract 现世羁绊', () => {
  const bg = {
    title: '古武传人',
    summary:
      '生前身份：纽约地下拳场的古武者。\n关键羁绊：黑帮头目「屠夫」。\n进入回廊：巷战中被冲锋枪围杀。\n未竟执念：复仇屠夫。',
    text: '纽约的雨很冷。打在脸上，像铁锈，也像血。',
  };
  const bgDungeon = { ...bg, dungeon: '笑傲江湖 / 天龙八部（二选一）' };

  test('无背景：不出现柒段', () => {
    const contract = buildContract(baseInput(), ENTRIES);
    expect(contract).not.toContain('现世羁绊');
  });

  test('有背景：只发送摘要，不发送全文', () => {
    const input = baseInput();
    input.background = bg;
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('柒 · 现世羁绊（背景摘要）');
    expect(contract).toContain('《古武传人》');
    expect(contract).toContain('生前身份：纽约地下拳场的古武者');
    expect(contract).not.toContain('纽约的雨很冷');
  });

  test('背景摘要缺失时回退为节选，绝不发送全文', () => {
    const input = baseInput();
    input.background = { title: '未知背景', text: '一段很长的原始背景。' };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('未收录背景摘要');
    expect(contract).toContain('一段很长的原始背景');
  });

  test('默认按死亡演绎；柒的进入回廊方式未注明时明确默认死亡', () => {
    const input = baseInput();
    input.background = bg;
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('默认玩家已在现实中死亡');
    expect(contract).not.toContain('严禁写成死亡');
  });

  test('夺取资格的背景：明确要求不得写成死亡', () => {
    const input = baseInput();
    input.background = { ...bg, title: '燕琉璃相亲记', arrival: 'usurp' };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('严禁写成死亡');
  });

  test('柒段在陆（属性分配）之后、档案调阅之前', () => {
    const input = baseInput();
    input.background = bg;
    input.gear = pick(电磁步枪);
    const contract = buildContract(input, ENTRIES);
    const order = ['陆 · 四维基因分配', '柒 · 现世羁绊', '【档案调阅】', '【系统契约接入指令】'];
    let cursor = -1;
    for (const section of order) {
      const index = contract.indexOf(section);
      expect(index, `缺/乱序：${section}`).toBeGreaterThan(cursor);
      cursor = index;
    }
  });

  test('有预设副本：柒段标注副本，指令引导前往对应传送门并输入「进入副本」', () => {
    const input = baseInput();
    input.background = bgDungeon;
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('预设副本：笑傲江湖 / 天龙八部（二选一）');
    expect(contract).toContain('引导玩家前往预设副本「笑傲江湖 / 天龙八部（二选一）」的传送门');
    expect(contract).toContain('由玩家在个人终端输入「进入副本」开启');
  });

  test('无预设副本：不标注，指令要求接引者依背景自行适配', () => {
    const input = baseInput();
    input.background = bg;
    const contract = buildContract(input, ENTRIES);
    expect(contract).not.toContain('预设副本：');
    expect(contract).toContain('由接引者依背景自行适配初始副本');
  });
});

describe('buildContract 特质与专长配点', () => {
  test('无特质时不出配点块', () => {
    const contract = buildContract(baseInput(), ENTRIES);
    expect(contract).not.toContain('【特质与专长配点】');
    expect(emptyTraits()).toEqual({ positive: [], negative: [], feats: [] });
  });

  test('有特质时插入非编号块，含正/负/专长与结算行', () => {
    const input: ContractInput = { ...baseInput(), traits: { positive: ['p1'], negative: ['n5'], feats: ['f1'] } };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('【特质与专长配点】');
    expect(contract).toContain('正面 · 虬结肌群：负重上限+25%');
    expect(contract).toContain('负面 · 脆弱琉璃骨：最大HP-35%');
    expect(contract).toContain('专长 · 基础剑术精通（一阶基础）');
    expect(contract).toContain('配点结算：初始 5 ＋ 负面 +3 － 正面 1 － 专长 2 ＝ 剩余 5 点 → 折算初始 UP 300');
    expect(contract).toContain('特质与专长以【特质与专长配点】为准发放');
  });

  test('配点块位于陆之后、柒之前，不占用壹..柒编号', () => {
    const input: ContractInput = {
      ...baseInput(),
      background: { title: '古武传人', summary: '生前身份：拳手。' },
      traits: { positive: ['p1'], negative: [], feats: [] },
    };
    const contract = buildContract(input, ENTRIES);
    const order = ['陆 · 四维基因分配', '【特质与专长配点】', '柒 · 现世羁绊', '【系统契约接入指令】'];
    let cursor = -1;
    for (const section of order) {
      const index = contract.indexOf(section);
      expect(index, `缺/乱序：${section}`).toBeGreaterThan(cursor);
      cursor = index;
    }
  });
});

describe('buildContract 身份序列（入侵者/红灵）', () => {
  test('默认/守约者：不注入入侵者段落', () => {
    const contract = buildContract(baseInput(), ENTRIES);
    expect(contract).not.toContain('【身份序列 · 红灵入侵者】');
    expect(contract).not.toContain('入侵者_扮演_独狼覆写宪法');
    const contractee = buildContract({ ...baseInput(), identity: 'contractee' }, ENTRIES);
    expect(contractee).toBe(contract);
  });

  test('入侵者：注入红灵身份、称号、猎杀指令、掠夺与结算规则', () => {
    const input: ContractInput = { ...baseInput(), identity: 'invader' };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('【身份序列 · 红灵入侵者】');
    expect(contract).toContain('不再是常规契约者');
    expect(contract).toContain('永久锁死六阶进化称号【入侵者】');
    expect(contract).toContain('猩红猎犬');
    expect(contract).toContain('猩红君王');
    expect(contract).toContain('绝对独狼');
    expect(contract).toContain('【血腥】猎场');
    expect(contract).toContain('无资格分');
    expect(contract).toContain('【猩红猎杀指令】');
    expect(contract).toContain('猩红掠夺二选一');
    expect(contract).toContain('完整夺取');
    expect(contract).toContain('本源吞噬');
    expect(contract).toContain('猩红渴血');
    expect(contract).toContain('+1.0%');
    expect(contract).toContain('猩红晋升狩猎');
    expect(contract).toContain('入侵者_扮演_独狼覆写宪法');
    expect(contract).toContain('入侵者_扮演_副本生成');
    expect(contract).toContain('入侵者_扮演_副本结算');
    expect(contract).toContain('EJS/主线事件控制器（纯机制版）');
    expect(contract).toContain('最高优先级全局覆写');
  });

  test('入侵者：段落位于柒/配点之后、【系统契约接入指令】之前', () => {
    const input: ContractInput = {
      ...baseInput(),
      identity: 'invader',
      background: { title: '古武传人', summary: '生前身份：拳手。' },
      traits: { positive: ['p1'], negative: [], feats: [] },
    };
    const contract = buildContract(input, ENTRIES);
    const order = [
      '陆 · 四维基因分配',
      '【特质与专长配点】',
      '柒 · 现世羁绊',
      '【身份序列 · 红灵入侵者】',
      '【系统契约接入指令】',
    ];
    let cursor = -1;
    for (const section of order) {
      const index = contract.indexOf(section);
      expect(index, `缺/乱序：${section}`).toBeGreaterThan(cursor);
      cursor = index;
    }
  });

  test('入侵者：接入指令宣布成为【入侵者（红灵）】并介绍红灵收益途径', () => {
    const input: ContractInput = { ...baseInput(), identity: 'invader' };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('正式宣布玩家成为【入侵者（红灵）】');
    expect(contract).not.toContain('正式宣布玩家成为契约者');
    expect(contract).toContain('原著主线/支线/世界事件/副本成就对其一律无效');
    expect(contract).toContain('红灵投放规则');
    expect(contract).toContain('黑色幽默的轻小说文风');
  });

  test('守约者：指令仍为常规契约者线', () => {
    const contract = buildContract({ ...baseInput(), identity: 'contractee' }, ENTRIES);
    expect(contract).toContain('正式宣布玩家成为契约者');
    expect(contract).toContain('向玩家介绍回廊的成长与强化途径');
    expect(contract).not.toContain('正式宣布玩家成为【入侵者（红灵）】');
  });
});

describe('pickedEntriesOf', () => {
  test('返回四槽中库选且仍在库的条目', () => {
    const input = baseInput();
    input.bloodline = pick(鬼剑士);
    input.gear = pick(电磁步枪);
    input.profession = { mode: 'pick', freeText: '', pickedId: '不存在的id', pickedName: '旧条目' };
    expect(pickedEntriesOf(input, ENTRIES)).toEqual([鬼剑士, 电磁步枪]);
  });

  test('全自由/全空 → 空数组', () => {
    expect(pickedEntriesOf(baseInput(), ENTRIES)).toEqual([]);
  });
});

describe('triggerLine', () => {
  test('拼接全部 keys 去重，顿号连接', () => {
    expect(triggerLine([鬼剑士, 电磁步枪, 鬼剑士])).toBe('查看鬼剑士、查看电磁步枪、电磁步枪');
  });

  test('无 keys 时返回空串', () => {
    expect(triggerLine([makeEntry('无名', '物品', '## 元数据\n  原名: 无', [])])).toBe('');
  });
});

describe('buildContract 新增功能（初始关系同步 / 文风与节奏 / 元旦后宫开场白）', () => {
  test('带初始人际关系与小队补丁时注入同步段，skipSquadSync 可跳过小队', () => {
    const input = baseInput();
    input.background = {
      title: '凌绯同桌本帕克（笑）',
      summary: '生前身份：普通高三学生。',
      initialPatches: [
        { op: 'replace', path: '/契约者/小队/名称', value: '绯红双星', category: 'squad' },
        { op: 'insert', path: '/契约者/小队/成员/凌绯', value: { 关系: '同桌', 好感度: 100 }, category: 'squad' },
      ],
      initialRelations: [{ name: '顾清婷', relation: '师尊', affection: 59 }],
    };
    const full = buildContract(input, ENTRIES);
    expect(full).toContain('初始状态与人际关系同步');
    expect(full).toContain('绯红双星');
    expect(full).toContain('顾清婷：师尊（好感度：59）');
    expect(full).toContain('严禁当成陌生人或将好感度清零');

    const skipped = buildContract({ ...input, skipSquadSync: true }, ENTRIES);
    expect(skipped).not.toContain('绯红双星');
    expect(skipped).toContain('顾清婷：师尊（好感度：59）');
  });

  test('自定义进入方式、硬核正剧文风与精简直奔传送门生效', () => {
    const input: ContractInput = {
      ...baseInput(),
      openingStyle: 'serious',
      guidePacing: 'concise',
      background: {
        title: '自撰身世',
        summary: '生前身份：守夜人。',
        arrival: 'custom',
        arrivalText: '推开回廊之门直接降临',
        source: 'custom',
      },
    };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('冷峻克制的硬核正剧文风');
    expect(contract).toContain('推开回廊之门直接降临');
    expect(contract).toContain('直奔副本传送门');
  });

  test('元旦后宫开场白使用专属接入指令、带过半年经历并锁 79 好感通讯录', () => {
    const input: ContractInput = {
      ...baseInput(),
      name: '零',
      openingStyle: 'slice',
      background: {
        title: '元旦后宫 · 2人通讯录',
        summary: '时间地点：2026年1月1日 清晨08:00',
        arrival: 'custom',
        source: 'harem',
        haremConfig: {
          characters: [
            { name: '凌绯', title: '赤足凶虎', affection: 79 },
            { name: '林千尺', title: '无距之刃', affection: 79 },
          ],
          date: '2026年1月1日',
          time: '清晨08:00',
          location: '回廊个人空间·元旦清晨',
          halfYearNote: '半年间并肩通关五个副本',
        },
      },
    };
    const contract = buildContract(input, ENTRIES);
    expect(contract).toContain('柒 · 元旦后宫开场白（2026年1月1日 · 清晨08:00）');
    expect(contract).toContain('【系统契约接入指令 · 元旦后宫开场白】');
    expect(contract).toContain('半年经历回顾');
    expect(contract).toContain('凌绯、林千尺');
    expect(contract).toContain('好感度：79');
    expect(contract).toContain('先回复谁的消息');
    expect(contract).toContain('轻松明快的日常轻喜剧文风');
    expect(contract).not.toContain('温柔的新人引导者');
  });
});
