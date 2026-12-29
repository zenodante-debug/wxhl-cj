import { describe, expect, test } from 'vitest';
import {
  cleanSwipeText,
  createCustomBackground,
  createHaremBackground,
  deriveTitle,
  detectBackground,
  fallbackSummary,
  summaryFor,
  toBackgrounds,
} from '../background';
const RAW_GUSHI = `<content>
纽约的雨很冷。打在脸上，像铁锈，也像血。

那是别人的血，也是你自己的血。
</content>`;

const RAW_UNKNOWN = `<content>
夕阳把高三教室的后排课桌染成暖橘色，一张被揉成咸菜团的数学摸底卷啪嗒一声砸在你的笔记本上。
</content>`;

describe('cleanSwipeText', () => {
  test('剥掉 <content> 外壳并 trim', () => {
    const cleaned = cleanSwipeText(RAW_GUSHI);
    expect(cleaned.startsWith('纽约的雨很冷')).toBe(true);
    expect(cleaned).not.toContain('<content>');
  });

  test('无外壳的文本原样 trim', () => {
    expect(cleanSwipeText('  无标签文本  ')).toBe('无标签文本');
  });

  test('剥离 UpdateVariable/StatusPlaceHolderImpl 等非叙事块', () => {
    const raw = `<content>
纽约的雨很冷。
</content>
<UpdateVariable>
<Analysis>分析</Analysis>
<JSONPatch>[{"op":"add"}]</JSONPatch>
</UpdateVariable>
<StatusPlaceHolderImpl/>`;
    const cleaned = cleanSwipeText(raw);
    expect(cleaned).toBe('纽约的雨很冷。');
  });

  test('无 <content> 外壳时也能剥离尾部变量块', () => {
    const raw = `夕阳把教室染成暖橘色。

<UpdateVariable>
<JSONPatch>[{"op":"add"}]</JSONPatch>
</UpdateVariable>
<StatusPlaceHolderImpl/>`;
    expect(cleanSwipeText(raw)).toBe('夕阳把教室染成暖橘色。');
  });
});

describe('预设名与预设副本', () => {
  const swipes = [
    '主开场',
    '记忆覆写',
    '陪玩选择',
    ...Array.from({ length: 12 }, (_, i) => `<content>\n故事${i + 3}。</content>`),
    `<content>\n四神故事。</content>`,
  ];
  const bgs = toBackgrounds(swipes);

  test('改名与新增标题', () => {
    expect(bgs.find(b => b.swipeId === 9)?.title).toBe('coc神秘学法师/古神青睐者');
    expect(bgs.find(b => b.swipeId === 13)?.title).toBe('燕琉璃相亲记/卑鄙的魂五');
    expect(bgs.find(b => b.swipeId === 14)?.title).toBe('凌绯同桌本帕克（笑）');
    expect(bgs.find(b => b.swipeId === 15)?.title).toBe('四"神"共选');
  });

  test('预设副本分配', () => {
    const d = (id: number) => bgs.find(b => b.swipeId === id)?.dungeon;
    expect(d(9)).toBe('英斯茅斯的阴霾');
    expect(d(8)).toBe('漫威·钢铁侠一');
    expect(d(3)).toBe('笑傲江湖 / 天龙八部（二选一）');
    expect(d(4)).toBe('疾速追杀');
    expect(d(5)).toBe('死侍1 / 生化危机电影一（二选一）');
    expect(d(7)).toBe('福尔摩斯电影');
    expect(d(10)).toBe('仙侠 / 僵尸 / 鬼怪恐怖片（三选一）');
    expect(d(12)).toBe('黑帮线 / 商人线（二选一）');
    expect(d(13)).toBe('艾尔登法环');
    expect(d(14)).toBeUndefined();
    expect(d(6)).toBeUndefined();
  });
});

describe('deriveTitle', () => {
  test('取正文首句，截断到 14 字', () => {
    const title = deriveTitle(RAW_UNKNOWN, '背景 99');
    expect(title).toBe('夕阳把高三教室的后排课桌染成…');
  });

  test('正文为空时回退 fallback', () => {
    expect(deriveTitle('', '背景 13')).toBe('背景 13');
  });
});

describe('toBackgrounds', () => {
  const swipes = [
    '主开场（swipe 0，跳过）',
    '记忆覆写（swipe 1，系统，跳过）',
    '陪玩选择（swipe 2，系统，跳过）',
    RAW_GUSHI,
    ...Array.from({ length: 13 }, (_, i) => `<content>\n故事${i + 4}。</content>`),
    RAW_UNKNOWN,
  ];

  test('swipe 0-2 跳过，swipe 3 起为背景', () => {
    const bgs = toBackgrounds(swipes);
    expect(bgs.length).toBe(swipes.length - 3);
    expect(bgs[0].swipeId).toBe(3);
  });

  test('已知 swipeId 沿用预设名', () => {
    const bgs = toBackgrounds(swipes);
    expect(bgs[0].title).toBe('古武传人');
    expect(bgs.find(b => b.swipeId === 12)?.title).toBe('黑帮少爷');
  });

  test('未知 swipeId（16+）从正文首句提标题', () => {
    const bgs = toBackgrounds(swipes);
    const last = bgs[bgs.length - 1];
    expect(last.swipeId).toBe(17);
    expect(last.title).toBe('夕阳把高三教室的后排课桌染成…');
  });

  test('空/缺 swipes → 空数组', () => {
    expect(toBackgrounds([])).toEqual([]);
  });
});

describe('静态背景摘要', () => {
  test('swipe 3 古武传人：四段式摘要，默认死亡', () => {
    const { summary, arrival } = summaryFor(3, '');
    expect(arrival).toBe('death');
    for (const label of ['生前身份', '关键羁绊', '进入回廊', '未竟执念']) {
      expect(summary).toContain(label);
    }
    expect(summary).toContain('屠夫');
  });

  test('swipe 13 燕琉璃：夺取资格，不得写成死亡', () => {
    const { summary, arrival } = summaryFor(13, '');
    expect(arrival).toBe('usurp');
    expect(summary).toContain('未死亡');
    expect(summary).toContain('血腥钥匙');
  });

  test('swipe 12 黑帮少爷：摘要含身份、死亡经过与执念', () => {
    const { summary, arrival } = summaryFor(12, '');
    expect(arrival).toBe('death');
    expect(summary).toContain('卢切斯');
    expect(summary).toContain('心脏');
  });

  test('未知 swipe：回退为节选摘要并默认死亡，节选不含引导段', () => {
    const raw = `<content>
你死于一场车祸。
</content>
欢迎，第21期的新人。`;
    const { summary, arrival } = summaryFor(99, raw);
    expect(arrival).toBe('death');
    expect(summary).toContain('未收录背景摘要');
    expect(summary).toContain('你死于一场车祸');
    expect(summary).not.toContain('欢迎，第21期的新人');
  });

  test('fallbackSummary 对超长原文取首尾节选', () => {
    const long = `${'甲'.repeat(300)}乙${'丙'.repeat(300)}`;
    const summary = fallbackSummary(long);
    expect(summary).toContain('甲');
    expect(summary).toContain('丙');
    expect(summary.length).toBeLessThan(long.length);
  });
});

describe('toBackgrounds 摘要字段', () => {
  test('背景对象带 summary 与 arrival', () => {
    const bgs = toBackgrounds(['', '', '', '<content>古武故事</content>']);
    expect(bgs[0].summary).toContain('古武');
    expect(bgs[0].arrival).toBe('death');
  });

  test('swipe 13 的 arrival 为 usurp', () => {
    const swipes = ['', '', '', '', '', '', '', '', '', '', '', '', '', '<content>相亲故事</content>'];
    const bgs = toBackgrounds(swipes);
    expect(bgs.find(b => b.swipeId === 13)?.arrival).toBe('usurp');
  });
});

describe('新开局指纹识别', () => {
  const 林千尺 = `<content>
2025年5月9日，深夜23点58分。
你捏着一张本息合计【¥16,804,200,000.00（一百六十八亿零四百二十万）】的催收账单。
林千尺是一阶人榜第一「无距之刃」，此刻正穿着女仆装端来泡面。
</content>`;

  test('按正文指纹识别林千尺新开局（默认死亡进入回廊）', () => {
    const detected = detectBackground(林千尺);
    expect(detected?.title).toBe('林千尺168亿债主');
    expect(detected?.arrival).toBe('death');
    expect(detected?.summary).toContain('无距之刃');
    expect(detected?.summary).toContain('168');
  });

  test('toBackgrounds 不依赖 swipe 序号：新开局在 16 也能识别标题与摘要', () => {
    const swipes = ['', '', '', ...Array.from({ length: 13 }, () => ''), 林千尺];
    const bgs = toBackgrounds(swipes);
    const bg = bgs.find(b => b.swipeId === 16);
    expect(bg?.title).toBe('林千尺168亿债主');
    expect(bg?.summary).toContain('无距之刃');
    expect(bg?.arrival).toBe('death');
  });

  test('summaryFor 同样走指纹识别', () => {
    const result = summaryFor(99, 林千尺);
    expect(result.summary).toContain('无距之刃');
    expect(result.arrival).toBe('death');
  });

  test('识别修罗场开局与魔王之女瑞雯指纹，并附带初始关系', () => {
    const xiul = '<content>修罗场开局：凌绯、林千尺、白露露与瓦伦汀同时推门而入。</content>';
    const ruiwen = '<content>瑞雯拎着不锈钢垃圾桶盖揍翻了恶魔旅团成员，魔王之女名不虚传。</content>';
    const d1 = detectBackground(xiul);
    expect(d1?.title).toBe('修罗场开局');
    expect(d1?.arrival).toBe('custom');
    expect(d1?.relations).toHaveLength(10);

    const d2 = detectBackground(ruiwen);
    expect(d2?.title).toBe('我的儿时玩伴怎么可能是魔王之女');
    expect(d2?.arrival).toBe('usurp');
    expect(d2?.relations?.[0]).toMatchObject({ name: '瑞雯', affection: 55 });
  });

  test('toBackgrounds 白名单提取原 swipe <UpdateVariable> 并剥离构筑覆写', () => {
    const swipe10 = `<content>道士下山。</content>
<UpdateVariable>
<JSONPatch>[
  {"op":"replace","path":"/契约者/基础属性/力量","value":99},
  {"op":"insert","path":"/契约者/人际关系/顾清婷","value":{"关系":"师尊","好感度":59}},
  {"op":"replace","path":"/契约者/当前时间/地点","value":"回廊广场"}
]</JSONPatch>
</UpdateVariable>`;
    const swipes = Array.from({ length: 11 }, (_, i) => (i === 10 ? swipe10 : ''));
    const bg = toBackgrounds(swipes).find(b => b.swipeId === 10);
    expect(bg?.initialPatches?.map(p => p.path)).toEqual([
      '/契约者/人际关系/顾清婷',
      '/契约者/当前时间/地点',
    ]);
    expect(bg?.initialRelations?.map(r => r.name)).toEqual(['顾清婷', '江薇芷']);
  });

  test('createCustomBackground 与 createHaremBackground 构造正确结构', () => {
    const custom = createCustomBackground({
      title: '雪夜孤客',
      summary: '生前身份：守夜人。',
      arrival: 'custom',
      arrivalText: '推开迷雾之门直入回廊',
      dungeon: '血源诅咒',
      relations: [{ name: '白露露', relation: '旧识', affection: 40 }],
    });
    expect(custom.swipeId).toBe(-1);
    expect(custom.source).toBe('custom');
    expect(custom.arrivalText).toBe('推开迷雾之门直入回廊');
    expect(custom.initialRelations).toHaveLength(1);

    const harem = createHaremBackground({
      characters: [
        { name: '凌绯', title: '赤足凶虎', affection: 79 },
        { name: '江薇芷', title: '道宗师姐', affection: 79 },
      ],
      date: '2026年1月1日',
      time: '清晨08:00',
      location: '回廊个人空间·元旦清晨',
      halfYearNote: '一起刷过三个联动本',
    });
    expect(harem.swipeId).toBe(-2);
    expect(harem.source).toBe('harem');
    expect(harem.title).toContain('2人通讯录');
    expect(harem.summary).toContain('凌绯、江薇芷');
    expect(harem.summary).toContain('一起刷过三个联动本');
  });
});
