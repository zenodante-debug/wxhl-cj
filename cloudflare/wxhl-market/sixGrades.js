// 小手机与 Worker 共用。仅对有合法六档标记、已写入终值的面板修正上限，旧货走原基准。
/**
 * @param {Record<string, unknown>} item
 * @param {string} quality
 * @param {string} category
 */
export function gradeAllowance(item, quality, category) {
  const text = String(item.描述 ?? '');
  const mark = text.match(/【模板[：:]([^】]+)】/)?.[1];
  const current = text.match(/【当前[：:]([^】]+)】/)?.[1] ?? mark;
  const kind = current?.match(/^(微|轻|中|大|重|超重)型(近战|魔法|弓|弩|盾牌|防具)$/);
  const none = { main: 0, defence: 0, dodge: 0 };
  if (!mark || !kind || (kind[2] === '防具' ? category !== '防具' : category !== '武器')) return none;
  const q = ['白色', '绿色', '蓝色', '金色', '紫色', '黑色'].indexOf(
    quality === '红封' ? '绿色' : ['银色','红解'].includes(quality) ? '紫色' : quality,
  );
  const level = Number(item.强化等级 ?? 0);
  if (q < 0 || !Number.isSafeInteger(level) || level < 0 || (quality !== '银色' && level > [5,15,30,50,70,70][q])) return none;
  const main = Math.floor(level / 5);
  if (kind[2] === '盾牌') {
    if (item.主属性 !== 'CON' || item.伤害骰 !== '无' || Number(item.倍率) !== 0) return none;
    const i = ['微','轻','中','大','重','超重'].indexOf(kind[1]);
    return { main, defence: [1,2,6,12,18,24][i] + [0,1,3,5,8,12][q] + level, dodge: 0 };
  }
  if (kind[2] !== '防具') return { main, defence: 0, dodge: 0 };
  const offset = (['微','轻','中','大','重','超重'].indexOf(kind[1])-2) * [1,1,2,2,3,5][q];
  return {
    main,
    defence: Math.abs([2,3,5,8,11,17][q] + offset - (kind[1] === '微' ? 1 : 0)) + (offset >= 0 ? level : 0),
    dodge: Math.abs([1,1,1,2,3,5][q] - offset) + (offset <= 0 ? level : 0),
  };
}
