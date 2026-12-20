import { 位阶修正值系数, 位阶属性软上限, 位阶档位, 位阶等级上限 } from './tier';
import { 计算战斗衍生 } from './derivedCombat';
import { hasContractorData } from '../mvuRead';

/* ==================== 实体类型 / 位阶工具 ==================== */
export function getEntityMode(entity: any): 'enemy' | 'player' {
  const t = String(_.get(entity, '类型', ''));
  if (t.indexOf('杂兵') >= 0) return 'enemy';
  if (t.indexOf('精英') >= 0) return 'enemy';
  if (t.indexOf('BOSS') >= 0 || t.indexOf('boss') >= 0) return 'enemy';
  return 'player';
}

export function getHpFactor(entity: any): number {
  const t = String(_.get(entity, '类型', ''));
  if (t.indexOf('隐藏BOSS') >= 0 || t.indexOf('隐藏boss') >= 0) return 25;
  if (t.indexOf('BOSS') >= 0 || t.indexOf('boss') >= 0) return 20;
  if (t.indexOf('精英') >= 0) return 10;
  if (t.indexOf('杂兵') >= 0) return 8;
  return 15;
}

export function getRankMultiplier(rankStr: string): number {
  return 位阶修正值系数[位阶档位(rankStr) ?? 0];
}

export function softCapOf(rankStr: string): number {
  return 位阶属性软上限[位阶档位(rankStr) ?? 0];
}

/* ==================== 纯实体自动代算（无 DOM 依赖） ==================== */
export function applyAutoLevelAndDerivedStats(stat_data: any, basePath: string): boolean {
  const entity = _.get(stat_data, basePath);
  if (!entity) return false;

  const 衍生快照 = JSON.stringify([
    _.get(entity, '属性.属性修正值'),
    _.get(entity, '属性.加成'),
    _.get(entity, '衍生属性'),
    _.get(entity, '状态.生命状态'),
  ]);

  const isPlayerMode = getEntityMode(entity) === 'player';
  const hpFactor = getHpFactor(entity);
  const rankStr = _.get(entity, '头部.阶位', '一阶');
  let changed = false;

  if (isPlayerMode) {
    const 档 = 位阶档位(rankStr) ?? 0;
    const maxLv = 位阶等级上限[档];
    const softCap = 位阶属性软上限[档];

    _.set(entity, '头部.属性软上限', softCap);

    let exp = Number(_.get(entity, '头部.EXP_当前', 0)) || 0;
    let reqExp = Number(_.get(entity, '头部.EXP_升级所需', 50)) || 50;
    let level = Number(_.get(entity, '头部.等级', 1)) || 1;
    let freePoints = Number(_.get(entity, '属性.未分配属性点', 0)) || 0;

    while (exp >= reqExp && reqExp > 0 && level < maxLv) {
      exp -= reqExp;
      level += 1;
      reqExp = 50 * level;
      freePoints += 1;
      changed = true;
    }
    if (level >= maxLv && exp > 0) {
      exp = 0;
      changed = true;
    }

    if (changed) {
      _.set(entity, '头部.EXP_当前', exp);
      _.set(entity, '头部.EXP_升级所需', reqExp);
      _.set(entity, '头部.等级', level);
      _.set(entity, '属性.未分配属性点', freePoints);
    }

    const pexpThresholds = [0, 50, 80, 120, 170, 230, 300, 380, 470, 570, 99999];
    const job = _.get(entity, '职业');
    if (job && job.名称 && job.名称 !== '无') {
      const beforeLv = Number(_.get(job, '职业等级', 1)) || 1;
      const beforePexp = Number(_.get(job, 'PEXP_当前', 0)) || 0;
      const beforeReq = Number(_.get(job, 'PEXP_升级所需', 0)) || 0;
      let jobLv = beforeLv;
      let jobPexp = beforePexp;
      let jobReq = pexpThresholds[jobLv] ?? 99999;

      while (jobPexp >= jobReq && jobReq > 0 && jobLv < 10) {
        jobPexp -= jobReq;
        jobLv++;
        jobReq = pexpThresholds[jobLv] ?? 99999;
      }
      if (jobLv >= 10 && jobPexp > 0) {
        jobPexp = 0;
      }

      if (jobLv !== beforeLv || jobPexp !== beforePexp || jobReq !== beforeReq) {
        _.set(entity, '职业.职业等级', jobLv);
        _.set(entity, '职业.PEXP_当前', jobPexp);
        _.set(entity, '职业.PEXP_升级所需', jobReq);
        changed = true;
      }
    }
  }

  if (basePath === '契约者') {
    const rp = Number(_.get(entity, '头部.RP_当前', 0)) || 0;
    const currentArmy = _.get(entity, '头部.军衔', '列兵');
    const nextRp = Number(_.get(entity, '头部.RP_下一级', 15)) || 15;

    if (rp >= nextRp) {
      let newArmy = currentArmy;
      let newNextRp = nextRp;
      const ranks = ['列兵', '上士', '少尉', '少校', '上校', '准将', '中将', '元帅'];
      const rpThresholds = [0, 15, 35, 70, 120, 200, 350, 500];
      let currentIdx = ranks.indexOf(currentArmy);
      if (currentIdx === -1) currentIdx = 0;
      for (let i = currentIdx + 1; i < ranks.length; i++) {
        if (rp >= rpThresholds[i]) {
          newArmy = ranks[i];
          newNextRp = i + 1 < rpThresholds.length ? rpThresholds[i + 1] : 9999;
        } else {
          break;
        }
      }
      if (newArmy !== currentArmy) {
        _.set(entity, '头部.军衔', newArmy);
        _.set(entity, '头部.RP_下一级', newNextRp);
        changed = true;
      }
    }

    const cr = Number(_.get(entity, '头部.CR', 3.0)) || 3.0;
    const att =
      cr >= 10 ? '炼狱' : cr >= 9 ? '期待' : cr >= 7 ? '重视' : cr >= 5 ? '关注' : cr >= 3 ? '观察' : '漠视';
    if (att !== _.get(entity, '头部.回廊态度', '')) {
      _.set(entity, '头部.回廊态度', att);
      changed = true;
    }
  }

  const eqBonus: Record<string, number> = { STR: 0, AGI: 0, CON: 0, PER: 0 };
  let eqDef = 0;
  let eqDodge = 0;
  let eqWeight = 0;
  const slots = ['头部', '躯干', '手部', '下装', '饰品', '主武器', '副武器'];

  slots.forEach(slot => {
    const eq = _.get(entity, '装备.' + slot, {});
    const mAttr = _.get(eq, '主属性', '');
    const mVal = Number(_.get(eq, '主属性加成', 0)) || 0;
    const sAttr = _.get(eq, '副属性', '');
    const sVal = Number(_.get(eq, '副属性加成', 0)) || 0;
    const eqEnchant = Number(_.get(eq, '强化等级', 0)) || 0;
    if (eqBonus[mAttr] !== undefined) eqBonus[mAttr] += mVal;
    if (eqBonus[sAttr] !== undefined) eqBonus[sAttr] += sVal;
    if (slot !== '主武器' && slot !== '副武器' && slot !== '饰品') eqDef += eqEnchant;
    eqDef += Number(_.get(eq, '装备防御', 0)) || 0;
    eqDodge += Number(_.get(eq, '装备闪避', 0)) || 0;
    eqWeight += Number(_.get(eq, '负重', 0)) || 0;
  });

  const extraHp = Number(_.get(entity, '衍生属性.HP额外加成', 0)) || 0;
  const extraMp = Number(_.get(entity, '衍生属性.MP额外加成', 0)) || 0;
  const extraSp = Number(_.get(entity, '衍生属性.耐力额外加成', 0)) || 0;
  const extraDef = Number(_.get(entity, '衍生属性.防御额外加成', 0)) || 0;
  const extraDodge = Number(_.get(entity, '衍生属性.闪避额外加成', 0)) || 0;
  const extraMove = Number(_.get(entity, '衍生属性.移动距离额外加成', 0)) || 0;
  const extraLoad = Number(_.get(entity, '衍生属性.负重额外加成', 0)) || 0;
  const extraReduce = Number(_.get(entity, '衍生属性.减伤率额外加成', 0)) || 0;
  const extraCritRate = Number(_.get(entity, '衍生属性.暴击率额外加成', 0)) || 0;
  const extraCritMult = Number(_.get(entity, '衍生属性.暴击倍率额外加成', 0)) || 0;
  const extraActions = Number(_.get(entity, '衍生属性.行动次数额外加成', 0)) || 0;
  const extraTenacity = Number(_.get(entity, '衍生属性.韧性额外加成', 0)) || 0;
  const extraPierce = Number(_.get(entity, '衍生属性.穿甲率额外加成', 0)) || 0;
  const extraMomentum = Number(_.get(entity, '衍生属性.重装势能额外加成', 0)) || 0;
  const extraTrueDef = Number(_.get(entity, '衍生属性.常驻真实防御额外加成', 0)) || 0;

  const jobMAttr = _.get(entity, '职业.主属性加成.属性', '');
  const jobMVal = Number(_.get(entity, '职业.主属性加成.值', 0)) || 0;
  const jobSAttr = _.get(entity, '职业.副属性加成.属性', '');
  const jobSVal = Number(_.get(entity, '职业.副属性加成.值', 0)) || 0;
  const jobBonus: Record<string, number> = { STR: 0, AGI: 0, CON: 0, PER: 0 };
  if (jobBonus[jobMAttr] !== undefined) jobBonus[jobMAttr] += jobMVal;
  if (jobBonus[jobSAttr] !== undefined) jobBonus[jobSAttr] += jobSVal;

  const tBonusStr = String(_.get(entity, '头部.天赋.属性加成', ''));
  const tbVal: Record<string, number> = { STR: 0, AGI: 0, CON: 0, PER: 0 };
  const mAll = tBonusStr.match(/全属性\s*[+加]?\s*(\d+)/);
  if (mAll) {
    const v = parseInt(mAll[1]) || 0;
    tbVal.STR += v;
    tbVal.AGI += v;
    tbVal.CON += v;
    tbVal.PER += v;
  }
  const mStr = tBonusStr.match(/(?:力量|STR)\s*[+加]?\s*(\d+)/i);
  if (mStr) tbVal.STR += parseInt(mStr[1]) || 0;
  const mAgi = tBonusStr.match(/(?:敏捷|AGI)\s*[+加]?\s*(\d+)/i);
  if (mAgi) tbVal.AGI += parseInt(mAgi[1]) || 0;
  const mCon = tBonusStr.match(/(?:体质|体力|CON)\s*[+加]?\s*(\d+)/i);
  if (mCon) tbVal.CON += parseInt(mCon[1]) || 0;
  const mPer = tBonusStr.match(/(?:感知|PER)\s*[+加]?\s*(\d+)/i);
  if (mPer) tbVal.PER += parseInt(mPer[1]) || 0;

  const bloodBonusStr = String(_.get(entity, '头部.血统.属性加成', ''));
  const bloodVal: Record<string, number> = { STR: 0, AGI: 0, CON: 0, PER: 0 };
  const bmAll = bloodBonusStr.match(/全属性\s*[+加]?\s*(\d+)/);
  if (bmAll) {
    const v = parseInt(bmAll[1]) || 0;
    bloodVal.STR += v;
    bloodVal.AGI += v;
    bloodVal.CON += v;
    bloodVal.PER += v;
  }
  const bmStr = bloodBonusStr.match(/(?:力量|STR)\s*[+加]?\s*(\d+)/i);
  if (bmStr) bloodVal.STR += parseInt(bmStr[1]) || 0;
  const bmAgi = bloodBonusStr.match(/(?:敏捷|AGI)\s*[+加]?\s*(\d+)/i);
  if (bmAgi) bloodVal.AGI += parseInt(bmAgi[1]) || 0;
  const bmCon = bloodBonusStr.match(/(?:体质|体力|CON)\s*[+加]?\s*(\d+)/i);
  if (bmCon) bloodVal.CON += parseInt(bmCon[1]) || 0;
  const bmPer = bloodBonusStr.match(/(?:感知|PER)\s*[+加]?\s*(\d+)/i);
  if (bmPer) bloodVal.PER += parseInt(bmPer[1]) || 0;

  ['STR', 'AGI', 'CON', 'PER'].forEach(attr => {
    let base = Number(_.get(entity, '属性.基础.' + attr, 5)) || 5;
    if (isPlayerMode && base > softCapOf(rankStr)) {
      base = softCapOf(rankStr);
      _.set(entity, '属性.基础.' + attr, base);
    }
    const customBonus = Number(_.get(entity, '属性.自定义加成.' + attr, 0)) || 0;
    const 结构化加成 = eqBonus[attr] + jobBonus[attr] + tbVal[attr] + bloodVal[attr];
    _.set(entity, '属性.加成.' + attr, 结构化加成);
    _.set(entity, '属性.实际.' + attr, base + 结构化加成 + customBonus);
  });

  const aCon = Number(_.get(entity, '属性.实际.CON', 5)) || 5;
  const aPer = Number(_.get(entity, '属性.实际.PER', 5)) || 5;
  const aAgi = Number(_.get(entity, '属性.实际.AGI', 5)) || 5;
  const aStr = Number(_.get(entity, '属性.实际.STR', 5)) || 5;
  const bAgi = Number(_.get(entity, '属性.基础.AGI', 5)) || 5;
  const bCon = Number(_.get(entity, '属性.基础.CON', 5)) || 5;
  const bStr = Number(_.get(entity, '属性.基础.STR', 5)) || 5;
  const bPer = Number(_.get(entity, '属性.基础.PER', 5)) || 5;

  const oldHpMax = Number(_.get(entity, '衍生属性.HP_最大', 0)) || 0;
  const oldMpMax = Number(_.get(entity, '衍生属性.MP_最大', 0)) || 0;
  const oldSpMax = Number(_.get(entity, '衍生属性.耐力_最大', 0)) || 0;

  const rankMul = getRankMultiplier(rankStr);
  const conMod = (aCon - 5) * rankMul;
  const perMod = (aPer - 5) * rankMul;
  const agiMod = (aAgi - 5) * rankMul;
  const strMod = (aStr - 5) * rankMul;
  _.set(entity, '属性.属性修正值', { STR: strMod, AGI: agiMod, CON: conMod, PER: perMod });

  const hpMax = (conMod + 5) * hpFactor + extraHp;
  const mpMax = perMod * 10 + extraMp;
  const spMax = (conMod + 5) * 10 + extraSp;
  _.set(entity, '衍生属性.HP_最大', hpMax);
  _.set(entity, '衍生属性.MP_最大', mpMax);
  _.set(entity, '衍生属性.耐力_最大', spMax);

  const defBase = Math.floor((conMod + 5) * 0.2) + extraDef + eqDef;
  const dodge = Math.floor(10 + agiMod * 0.5 + extraDodge + eqDodge);
  const move = 5 + agiMod + extraMove;
  const maxLoad = aStr * 5 + extraLoad;

  _.set(entity, '衍生属性.闪避值', dodge);
  _.set(entity, '衍生属性.移动距离', move);
  _.set(entity, '衍生属性.负重_上限', maxLoad);
  _.set(entity, '衍生属性.负重_当前', eqWeight);

  const combat = 计算战斗衍生({
    实际AGI: aAgi,
    基础AGI: bAgi,
    基础CON: bCon,
    基础STR: bStr,
    基础PER: bPer,
    防御: defBase,
    负重kg: eqWeight,
    减伤率额外加成: extraReduce,
    暴击率额外加成: extraCritRate,
    暴击倍率额外加成: extraCritMult,
    行动次数额外加成: extraActions,
    韧性额外加成: extraTenacity,
    穿甲率额外加成: extraPierce,
    重装势能额外加成: extraMomentum,
    常驻真实防御额外加成: extraTrueDef,
  });
  _.set(entity, '衍生属性.防御', combat.防御);
  _.set(entity, '衍生属性.减伤率', combat.减伤率);
  _.set(entity, '衍生属性.暴击率', combat.暴击率);
  _.set(entity, '衍生属性.暴击倍率', combat.暴击倍率);
  _.set(entity, '衍生属性.行动次数', combat.行动次数);
  _.set(entity, '衍生属性.韧性', combat.韧性);
  _.set(entity, '衍生属性.穿甲率', combat.穿甲率);
  _.set(entity, '衍生属性.重装势能', combat.重装势能);
  _.set(entity, '衍生属性.常驻真实防御', combat.常驻真实防御);

  let hpc = Number(_.get(entity, '衍生属性.HP_当前', 0)) || 0;
  let mpc = Number(_.get(entity, '衍生属性.MP_当前', 0)) || 0;
  let spc = Number(_.get(entity, '衍生属性.耐力_当前', 0)) || 0;

  if (oldHpMax === 0 && hpMax > 0) hpc = hpMax;
  if (oldMpMax === 0 && mpMax > 0) mpc = mpMax;
  if (oldSpMax === 0 && spMax > 0) spc = spMax;

  if (hpMax > oldHpMax && oldHpMax > 0) hpc += hpMax - oldHpMax;
  if (mpMax > oldMpMax && oldMpMax > 0) mpc += mpMax - oldMpMax;
  if (spMax > oldSpMax && oldSpMax > 0) spc += spMax - oldSpMax;

  if (hpc > hpMax) hpc = hpMax;
  if (mpc > mpMax) mpc = mpMax;
  if (spc > spMax) spc = spMax;

  _.set(entity, '衍生属性.HP_当前', hpc);
  _.set(entity, '衍生属性.MP_当前', mpc);
  _.set(entity, '衍生属性.耐力_当前', spc);

  const ratio = hpc / Math.max(hpMax, 1);
  let lifeState = '健康';
  if (hpc <= 0) lifeState = '濒死';
  else if (ratio <= 0.3) lifeState = '重伤';
  else if (ratio <= 0.7) lifeState = '受伤';
  _.set(entity, '状态.生命状态', lifeState);

  if (
    JSON.stringify([
      _.get(entity, '属性.属性修正值'),
      _.get(entity, '属性.加成'),
      _.get(entity, '衍生属性'),
      _.get(entity, '状态.生命状态'),
    ]) !== 衍生快照
  ) {
    changed = true;
  }

  return changed;
}

export function recalcAllEntities(stat_data: any): boolean {
  if (!stat_data || !stat_data.契约者) return false;
  let changed = false;
  if (applyAutoLevelAndDerivedStats(stat_data, '契约者')) changed = true;
  ['小队.成员', '其他契约者', '副本角色'].forEach(container => {
    const obj = _.get(stat_data, '契约者.' + container, {});
    Object.keys(obj).forEach(k => {
      if (applyAutoLevelAndDerivedStats(stat_data, '契约者.' + container + '.' + k)) changed = true;
    });
  });
  return changed;
}

let autoCalcBusy = false;

/** 后台常驻 MVU 自动代算（带幂等检查与防重入锁） */
export async function syncMvuAutoCalc(vars?: any): Promise<boolean> {
  if (autoCalcBusy || typeof Mvu === 'undefined') return false;
  autoCalcBusy = true;
  try {
    const target = vars && vars.stat_data ? vars : Mvu.getMvuData({ type: 'message', message_id: 'latest' });
    if (hasContractorData(target) && recalcAllEntities(target.stat_data)) {
      await Mvu.replaceMvuData(target, { type: 'message', message_id: 'latest' });
      return true;
    }
    return false;
  } catch (e) {
    console.error('[wxhl-003] 后台自动代算失败:', e);
    return false;
  } finally {
    autoCalcBusy = false;
  }
}
