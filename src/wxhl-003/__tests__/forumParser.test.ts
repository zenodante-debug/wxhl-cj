import { describe, expect, it } from 'vitest';
import { parseForumSlots, parseForumThreads } from '../forumParser';
import { extractJSON } from '../store';

describe('论坛专用列表解析', () => {
  it.each(['', '不是 JSON', 'null', '[]', '{"threads":[]}', '{"unknown":[{"title":"题","preview":"文"}]}'])(
    '空或无效回包 %s 不生成占位帖', raw => expect(parseForumThreads(raw)).toEqual([]),
  );

  it.each(['threads', 'posts', 'list', '帖子'])('接受 %s 和中英字段', key => {
    const row = { title: '哪位认识这把剑', summary: '剑身有星纹', author: '寻剑人', replyCount: '17', tag: '求助' };
    expect(parseForumThreads({ [key]: [row] })[0]).toMatchObject({
      title: row.title, preview: row.summary, author: row.author, replies: 17, tag: row.tag,
    });
  });

  it('纯中文、围栏、数值与热评', () => {
    const row = { 标题: '九号门之谜', 作者: '乌鸦', 摘要: '谁开的门', 时间: '昨天', 标签: '考据',
      热评: '我也想问', 热评作者: '月亮', 热评点赞数: 7, 回复数: 12 };
    const raw = '```json\n' + JSON.stringify({ 帖子: [row] }) + '\n```';
    expect(parseForumThreads(raw)).toEqual([{
      title: row.标题, author: row.作者, preview: row.摘要, time: row.时间, tag: row.标签,
      replies: 12, hotComment: row.热评, hotAuthor: row.热评作者, hotLikes: 7,
    }]);
  });

  it.each(['正文', '摘要', '内容', 'preview', 'summary', 'content'])('从 %s 首句提取缺失标题', key => {
    expect(parseForumThreads([{ [key]: '找到钥匙了！谁来开门？' }])[0].title).toBe('找到钥匙了');
  });

  it('占位标题可用有效正文救回，只有标题和纯占位内容一律剔除', () => {
    const bad = ['无标题', '待定', '空白', '...', '  ', '——', '…', 'null', '暂无内容'];
    expect(parseForumThreads([null, {}, { title: '只有标题' }, ...bad.map(preview => ({ preview }))])).toEqual([]);
    expect(parseForumThreads([{ title: '无标题', preview: '...', content: '过关了。多谢各位' }])[0].title).toBe('过关了');
  });

  it('按标题去重，保留第一条，AI 不得冒用玩家保留昵称', () => {
    const row = { title: '有人吗？', preview: '天亮了', author: '我', replies: -9 };
    const rows = parseForumThreads([row, { ...row, title: ' 有人吗 ' }]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ author: '匿名', replies: 0, title: '有人吗？' });
  });

  it('列表尾部截断时保留完整项与槽位，正确处理带引号、逗号和括号的正文', () => {
    const row = { title: '第一条', content: '他说“结束”，写下了 "]", 又补了个 }' };
    const raw = '以下是结果：{"list":[null,' + JSON.stringify(row) + ',{"title":"半句';
    expect(parseForumSlots(raw)).toEqual([null, expect.objectContaining({ preview: row.content })]);
    expect(() => extractJSON(raw)).toThrow('未找到有效 JSON');
    expect(extractJSON('[]')).toEqual([]);
  });
});
