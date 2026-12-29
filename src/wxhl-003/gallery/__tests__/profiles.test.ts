import { expect, it } from 'vitest';
import { profiles, buildEntries, profileOf } from '../profiles';
const group = (name: string, id = name + '-1') => ({
  name,
  images: [{ id, title: id, full: id, thumb: id, viewer: id }],
});
it('离线可查全部固定简介', () => {
  const entries = buildEntries([]);
  expect(entries).toHaveLength(30);
  for (const p of profiles) {
    expect(profileOf(p.name)).toBe(p);
    expect(p.bio.length).toBeGreaterThan(40);
  }
});
it('图床现有分组与角色逐一对应，近似前缀不串图', () => {
  const names =
    '伊芙琳 克洛伊 凌绯 加百列 叶卡捷琳娜 塞拉菲娜 娜塔莎 尤莉乌斯 林千尺 江薇芷 洛希尔 灰雨 燕琉璃 爱丽丝 瑞雯 瓦伦汀 白烬 白露露 神宫寺命 蕾娜 薇拉 诺亚 路西法 顾清婷 风魔萤'.split(
      ' ',
    );
  expect(new Set(names.map(n => profileOf(n)?.id)).size).toBe(25);
  expect(buildEntries(names.map(n => group(n)))).toHaveLength(30);
  expect(profileOf('诺亚')?.name).toBe('诺娅');
  expect(profileOf('伊芙琳')?.id).not.toBe(profileOf('伊芙')?.id);
  expect(profileOf('神宫寺 命')?.id).toBe(98);
  expect(profileOf('伊芙的新搭档')).toBeUndefined();
});
it('全名、别名、序号合并，未知图组可手动关联和解除', () => {
  const groups = [
    group('爱丽丝', '爱丽丝-2'),
    group('爱丽丝·皮尔斯', '爱丽丝-1'),
    group('爱丽丝-2', '爱丽丝-2'),
    group('未知'),
  ];
  const entries = buildEntries(groups);
  expect(entries).toHaveLength(31);
  expect(entries.find(x => x.key === '49')?.images.map(x => x.title)).toEqual(['爱丽丝-1', '爱丽丝-2']);
  expect(buildEntries(groups, { 未知: 49 }).find(x => x.key === '49')?.images).toHaveLength(3);
  expect(buildEntries(groups, {}).find(x => x.name === '未知')?.profile).toBeUndefined();
});
