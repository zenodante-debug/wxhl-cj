import { describe, expect, it } from 'vitest';
import {
  applyPatchesToStatData,
  collectBackgroundPatches,
  extractSafePatchesFromSwipe,
  parseTolerantJsonPatch,
  summarizeInitialPatches,
} from '../backgroundVars';

describe('backgroundVars', () => {
  it('parseTolerantJsonPatch 容忍对象间漏逗号与尾逗号（如修罗场 swipe 17）', () => {
    const broken = `[
      {"op":"replace","path":"/契约者/当前时间/现实日期","value":"2025年6月7日"}
      {"op":"insert","path":"/契约者/人际关系/凌绯","value":{"关系":"青梅","好感度":79}},
    ]`;
    const ops = parseTolerantJsonPatch(broken);
    expect(ops).toHaveLength(2);
    expect(ops[0].path).toBe('/契约者/当前时间/现实日期');
    expect(ops[1].path).toBe('/契约者/人际关系/凌绯');
  });

  it('extractSafePatchesFromSwipe 仅保留人际关系/小队/合法时间，剔除属性/经济/职业/任务覆盖', () => {
    const raw = `故事正文
<UpdateVariable>
<JSONPatch>
[
  {"op":"replace","path":"/契约者/当前时间/地点","value":"回廊广场"},
  {"op":"replace","path":"/契约者/当前时间/阶段进度","value":"1%"},
  {"op":"replace","path":"/契约者/属性/力量","value":42},
  {"op":"delta","path":"/契约者/经济/UP","value":999999},
  {"op":"replace","path":"/契约者/小队/名称","value":"绯红双星"},
  {"op":"insert","path":"/契约者/小队/成员/凌绯","value":{"好感度":100}},
  {"op":"insert","path":"/契约者/人际关系/顾清婷","value":{"关系":"师尊","好感度":59}}
]
</JSONPatch>
</UpdateVariable>`;
    const ops = extractSafePatchesFromSwipe(raw);
    expect(ops.map(o => o.path)).toEqual([
      '/契约者/当前时间/地点',
      '/契约者/小队/名称',
      '/契约者/小队/成员/凌绯',
      '/契约者/人际关系/顾清婷',
    ]);
  });

  it('collectBackgroundPatches 支持 skipSquad 跳过小队与元旦后宫 79 好感生成', () => {
    const patches = collectBackgroundPatches(
      {
        initialPatches: [
          { op: 'replace', path: '/契约者/小队/名称', value: '绯红双星', category: 'squad' },
          { op: 'insert', path: '/契约者/小队/成员/凌绯', value: { 好感度: 100 }, category: 'squad' },
        ],
        haremConfig: {
          characters: [
            { name: '凌绯', title: '赤足凶虎', affection: 79 },
            { name: '林千尺', title: '无距之刃', affection: 79 },
          ],
          date: '2026年1月1日',
          time: '清晨08:00',
          location: '回廊个人空间·元旦清晨',
        },
      },
      { skipSquad: true },
    );
    expect(patches.some(p => p.category === 'squad')).toBe(false);
    const summary = summarizeInitialPatches(patches);
    expect(summary.timeParts.现实日期).toBe('2026年1月1日');
    expect(summary.timeParts.现实时间).toBe('清晨08:00');
    expect(summary.relations).toHaveLength(2);
    expect(summary.relations.every(r => r.affection === 79)).toBe(true);
  });

  it('applyPatchesToStatData 正确写入嵌套路径并深拷贝对象', () => {
    const statData: Record<string, any> = { 契约者: { 当前时间: { 地点: '未知' } } };
    const count = applyPatchesToStatData(statData, [
      { op: 'replace', path: '/契约者/当前时间/现实日期', value: '2026年1月1日', category: 'time' },
      {
        op: 'insert',
        path: '/契约者/人际关系/瑞雯',
        value: { 关系: '儿时玩伴', 好感度: 55 },
        category: 'relation',
      },
    ]);
    expect(count).toBe(2);
    expect(statData.契约者.当前时间.现实日期).toBe('2026年1月1日');
    expect(statData.契约者.人际关系.瑞雯).toEqual({ 关系: '儿时玩伴', 好感度: 55 });
  });
});
