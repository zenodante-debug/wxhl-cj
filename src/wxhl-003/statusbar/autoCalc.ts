import { 位阶修正值系数, 位阶属性软上限, 位阶档位, 位阶等级上限 } from './tier';
import { 计算战斗衍生 } from './derivedCombat';
import { hasContractorData } from '../mvuRead';
import { 回廊态度, 解析成长场次 } from '../crTable';
import { 清理离本 } from '../sessionLock';

/* ==================== 05 成长生命与新手折半 ==================== */
/** 契约者职业主属性为 CON 时，按位阶乘以 1.10 / 1.20 / 1.30 / 1.40 / 1.50（超脱同 1.50） */
export function 计算主CON生命倍率后上限(entity: any, hp: number): number {
  const jobName = entity?.职业?.名称;
  if (!jobName || jobName === '无' || entity?.职业?.主属性加成?.属性 !== 'CON') return hp;
  const tierIdx = Math.min(4, 位阶档位(entity?.头部?.阶位) ?? 0);
  return Math.floor((hp * (11 + tierIdx)) / 10);
}

/** 最终最大 HP：契约者套主 CON 职业倍率；S49 C1 新手主线敌人单管折半（【新手保护豁免】除外） */
export function 计算最终HP上限(entity: any, contractor: any, rawHpMax: number, isContractor: boolean): number {
  if (isContractor) return 计算主CON生命倍率后上限(entity, rawHpMax);
  const kind = String(_.get(entity, '类型', ''));
  if (
    ['杂兵', '精英', 'BOSS'].includes(kind) &&
    解析成长场次(contractor).新手 &&
    !String(_.get(entity, '构筑', '')).includes('【新手保护豁免】')
  ) {
    return Math.max(1, Math.floor(rawHpMax / 2));
  }
  return rawHpMax;
}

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
const 已补差 = new WeakMap<object, { old: object; value: number }>();

function 已倒下(e: any): boolean {
  return ['死亡', '稳定', '濒死'].includes(e?.状态?.生命状态) || !!e?.状态?.特殊状态?.濒死判定;
}

/** 特质名和描述按条判断，避免无关特质或构筑中的属性名改变破限范围。 */
function 破限属性(entity: any) {
  const traits = entity.特殊资源?.特质;
  const texts = traits && typeof traits === 'object'
    ? Object.entries(traits).map(([key, value]) => key + ' ' + (typeof value === 'string' ? value : JSON.stringify(value)))
    : [String(traits ?? '')];
  texts.push(String(entity.构筑 ?? ''));
  const attrs = { STR: /STR|力量/i, AGI: /AGI|敏捷/i, CON: /CON|体质|体力/i, PER: /PER|感知/i };
  const exempt = new Set<string>();
  for (const text of texts) {
    if (!/破限|(?:无视|突破)(?:各阶位)?(?:裸)?(?:基础)?(?:属性)?软上限|凌驾规则/.test(text)) continue;
    const matches = Object.entries(attrs).filter(([, pattern]) => pattern.test(text));
    if (matches.length !== 1 || /全属性|全四维|所有属性/.test(text)) return new Set(Object.keys(attrs));
    exempt.add(matches[0][0]);
  }
  return exempt;
}

const 位阶机动 = [0, 5, 15, 30, 50] as const;
const 灵魂绑定原重 = /【灵魂绑定[·•.\s]*原重\s*(\d+(?:\.\d+)?)\s*kg】/i;

function 势能负重(eq: any, weight: number): number {
  const effect = eq?.效果;
  const effects = effect && typeof effect === 'object' ? Object.entries(effect).flat().join(' ') : String(effect ?? '');
  const match = 灵魂绑定原重.exec(String(eq?.描述 ?? '')) ?? 灵魂绑定原重.exec(effects);
  const original = Number(match?.[1]);
  return Number.isFinite(original) && weight < original ? original : weight;
}

function 世界敌意(c: any): number {
  return Math.min(100, Math.max(0, Number(c?.特殊资源?.其他?.世界敌意?.当前 ?? 0)));
}

export function applyAutoLevelAndDerivedStats(stat_data: any, basePath: string, oldData?: any): boolean {
  const enemyRoot = '契约者.副本角色.';
  const path = basePath.startsWith(enemyRoot) ? ['契约者', '副本角色', basePath.slice(enemyRoot.length)] : basePath;
  const entity = _.get(stat_data, path);
  const oldEntity = _.get(oldData, path);
  if (!entity) return false;

  const 衍生快照 = JSON.stringify([
    _.get(entity, '属性.属性修正值'),
    _.get(entity, '属性.加成'),
    _.get(entity, '衍生属性'),
    _.get(entity, '状态.生命状态'),
  ]);

  const isPlayerMode = !basePath.startsWith('契约者.副本角色.') && getEntityMode(entity) === 'player';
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
    const att = 回廊态度(cr);
    if (att !== _.get(entity, '头部.回廊态度', '')) {
      _.set(entity, '头部.回廊态度', att);
      changed = true;
    }
  }

  const eqBonus: Record<string, number> = { STR: 0, AGI: 0, CON: 0, PER: 0 };
  let eqDef = 0;
  let eqDodge = 0;
  let eqWeight = 0;
  let momentumWeight = 0;
  const slots = ['头部', '躯干', '手部', '下装', '饰品', '主武器', '副武器'];

  slots.forEach(slot => {
    const eq = _.get(entity, '装备.' + slot, {});
    const mAttr = _.get(eq, '主属性', '');
    const mVal = Number(_.get(eq, '主属性加成', 0)) || 0;
    const sAttr = _.get(eq, '副属性', '');
    const sVal = Number(_.get(eq, '副属性加成', 0)) || 0;
    if (eqBonus[mAttr] !== undefined) eqBonus[mAttr] += mVal;
    if (eqBonus[sAttr] !== undefined) eqBonus[sAttr] += sVal;
    eqDef += Number(_.get(eq, '装备防御', 0)) || 0;
    eqDodge += Number(_.get(eq, '装备闪避', 0)) || 0;
    const weight = Number(eq?.负重) || 0;
    eqWeight += weight;
    momentumWeight += 势能负重(eq, weight);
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

  const exempt = isPlayerMode ? 破限属性(entity) : undefined;
  const cap = softCapOf(rankStr);
  ['STR', 'AGI', 'CON', 'PER'].forEach(attr => {
    const raw = Number(_.get(entity, '属性.基础.' + attr, 5));
    // AGI、STR 的 0 是有效值，移动和零负重上限都必须按实际数值计算。
    let base = raw === 0 && (attr === 'STR' || attr === 'AGI') ? 0 : raw || 5;
    if (isPlayerMode && base > cap && !exempt?.has(attr)) {
      base = cap;
      _.set(entity, '属性.基础.' + attr, base);
      changed = true;
    }
    const customBonus = Number(_.get(entity, '属性.自定义加成.' + attr, 0)) || 0;
    const 结构化加成 = eqBonus[attr] + jobBonus[attr] + tbVal[attr] + bloodVal[attr];
    _.set(entity, '属性.加成.' + attr, 结构化加成);
    _.set(entity, '属性.实际.' + attr, base + 结构化加成 + customBonus);
  });

  const aCon = Number(_.get(entity, '属性.实际.CON', 5)) || 5;
  const aPer = Number(_.get(entity, '属性.实际.PER', 5)) || 5;
  const aAgi = Number(_.get(entity, '属性.实际.AGI', 5));
  const aStr = Number(_.get(entity, '属性.实际.STR', 5));
  const bAgi = Number(_.get(entity, '属性.基础.AGI', 5)) || 5;
  const bCon = Number(_.get(entity, '属性.基础.CON', 5)) || 5;
  const bStr = Number(_.get(entity, '属性.基础.STR', 5)) || 5;
  const bPer = Number(_.get(entity, '属性.基础.PER', 5)) || 5;

  const oldHpMax = Number(_.get(entity, '衍生属性.HP_最大', 0)) || 0;
  const rankMul = getRankMultiplier(rankStr);
  const conMod = Math.max(0, aCon - 5) * rankMul;
  const perMod = Math.max(0, aPer - 5) * rankMul;
  const agiMod = Math.max(0, aAgi - 5) * rankMul;
  const strMod = Math.max(0, aStr - 5) * rankMul;
  _.set(entity, '属性.属性修正值', { STR: strMod, AGI: agiMod, CON: conMod, PER: perMod });

  // 两次投影共用当前职业、装备、状态和额外加成，只有敌意裸值不同。
  function 上限(con: number, per: number) {
    return {
      hp: 计算最终HP上限(entity, stat_data.契约者, (con + 5) * hpFactor + extraHp, isPlayerMode),
      mp: per * 10 + extraMp,
      sp: (con + 5) * 10 + extraSp,
    };
  }
  const { hp: hpMax, mp: mpMax, sp: spMax } = 上限(conMod, perMod);
  _.set(entity, '衍生属性.HP_最大', hpMax);
  _.set(entity, '衍生属性.MP_最大', mpMax);
  _.set(entity, '衍生属性.耐力_最大', spMax);

  const defBase = Math.floor((conMod + 5) * 0.2) + extraDef + eqDef;
  const maxLoad = aStr * 5 + extraLoad;
  const overSteps = eqWeight > maxLoad ? Math.ceil((eqWeight - maxLoad) / Math.max(maxLoad * 0.1, 1)) : 0;
  const over = Math.max(0, 1 - 0.15 * overSteps);
  const mobility = 位阶机动[Math.min(4, 位阶档位(rankStr) ?? 0)];
  // 只削减守方的闪避贡献。命中、先攻、反应等仍取原属性修正。
  const dodgePercent = [35, 40][位阶档位(rankStr) ?? 0] ?? 50;
  const dodgeBase = 10 + (agiMod * dodgePercent) / 100 + extraDodge + eqDodge;
  const dodge = eqWeight > 1.5 * maxLoad ? 0 : Number((dodgeBase * over).toFixed(8));
  const move = eqWeight > 1.5 * maxLoad ? 1 : (5 + Math.floor(aAgi / 5) + mobility + extraMove) * over;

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
    CON修正: conMod,
    重装资格: jobMAttr === 'STR' || String(_.get(entity, '构筑', '')).includes('【重装资格】'),
    清空防御: Object.prototype.hasOwnProperty.call(_.get(entity, '状态.特殊状态', {}) || {}, '无暇赴死'),
    负重kg: momentumWeight,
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

  const prevLifeState = String(entity.状态?.生命状态 ?? '');
  const 首次建档 = oldHpMax === 0 && !已倒下(entity) && !oldEntity && hpc === 0;
  if (prevLifeState === '死亡') hpc = 0;
  else if (首次建档 && hpMax > 0) {
    hpc = hpMax;
    if (!mpc) mpc = mpMax;
    if (!spc) spc = spMax;
  }

  const before = 世界敌意(oldData?.契约者);
  const after = 世界敌意(stat_data.契约者);
  const last = 已补差.get(entity);
  if (
    basePath.startsWith(enemyRoot) && after > before &&
    oldEntity?.衍生属性?.HP_当前 > 0 && hpc > 0 && !已倒下(oldEntity) && !已倒下(entity) &&
    !(last?.old === oldEntity && last?.value === after)
  ) {
    const 基值 = /\[敌意基值\s+STR\/AGI\/CON\/PER=\d+\/\d+\/(\d+)\/(\d+)\]/.exec(String(entity.构筑));
    if (基值) {
      const 投影 = (w: number) => 上限(
        Math.max(0, Math.floor(+基值[1] * (100 + w) / 100) + aCon - bCon - 5) * rankMul,
        Math.max(0, Math.floor(+基值[2] * (100 + w) / 100) + aPer - bPer - 5) * rankMul,
      );
      const 上次 = 投影(before), 本次 = 投影(after);
      hpc += Math.max(0, 本次.hp - 上次.hp);
      mpc += Math.max(0, 本次.mp - 上次.mp);
      spc += Math.max(0, 本次.sp - 上次.sp);
      已补差.set(entity, { old: oldEntity, value: after });
    }
  }

  if (hpc > hpMax) hpc = hpMax;
  if (mpc > mpMax) mpc = mpMax;
  if (spc > spMax) spc = spMax;

  _.set(entity, '衍生属性.HP_当前', hpc);
  _.set(entity, '衍生属性.MP_当前', mpc);
  _.set(entity, '衍生属性.耐力_当前', spc);

  const ratio = hpc / Math.max(hpMax, 1);
  let lifeState = '健康';
  if (prevLifeState === '死亡') lifeState = '死亡';
  else if (hpc <= 0) lifeState = '濒死';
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

export function recalcAllEntities(stat_data: any, oldData?: any): boolean {
  if (!stat_data?.契约者) return false;
  const old = oldData?.契约者;
  let changed = 清理离本(stat_data.契约者, old?.当前世界, old?.当前副本任务?.主线任务?.说明);
  if (applyAutoLevelAndDerivedStats(stat_data, '契约者', oldData)) changed = true;
  ['小队.成员', '其他契约者', '副本角色'].forEach(container => {
    const obj = _.get(stat_data, '契约者.' + container, {});
    Object.keys(obj).forEach(k => {
      if (applyAutoLevelAndDerivedStats(stat_data, '契约者.' + container + '.' + k, oldData)) changed = true;
    });
  });
  return changed;
}

let autoCalcBusy = false;

/** 后台常驻 MVU 自动代算（带幂等检查与防重入锁） */
export async function syncMvuAutoCalc(vars?: any, oldVars?: any): Promise<boolean> {
  if (autoCalcBusy || typeof Mvu === 'undefined') return false;
  autoCalcBusy = true;
  try {
    const target = vars && vars.stat_data ? vars : Mvu.getMvuData({ type: 'message', message_id: 'latest' });
    if (hasContractorData(target) && recalcAllEntities(target.stat_data, oldVars?.stat_data)) {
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

const observers = new Set<(vars: any) => void>();
let subscription: EventOnReturn | undefined;

/** 外壳与状态栏共用一个 MVU 更新入口，先代算再刷新两个视图。 */
export function subscribeAutoCalc(refresh: (vars: any) => void) {
  subscription ??= eventOn(Mvu.events.VARIABLE_UPDATE_ENDED, async (vars, oldVars) => {
    await syncMvuAutoCalc(vars, oldVars);
    for (const render of observers) render(vars);
  });
  observers.add(refresh);
  return {
    stop() {
      observers.delete(refresh);
      if (!observers.size) {
        subscription?.stop();
        subscription = undefined;
      }
    },
  };
}
