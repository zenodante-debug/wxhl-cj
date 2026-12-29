/**
 * 解析「开场捏人特质与专长系统」文本（世界观_id1.txt）为结构化特质/专长数据。
 * 纯函数、无 fs 依赖，可被 vitest 直接 import；build-traits.mjs 负责读写文件。
 *
 * 缩进律：根=0、顶级段=2、组/阶头=4、条目/专长组行=6、字段=8；字段分隔是 ASCII ':'
 */

export const BASE_POINTS = 5;
export const UP_PER_POINT = 100;
export const UP_CAP = 300;
export const FEAT_LIMIT = 2;
export const FEAT_T2_LIMIT = 1;

/** 真实目录的默认硬校验（防数据漂移）；测试用小夹具时经 options.expect 覆盖 */
export const DEFAULT_EXPECT = {
  positive: 362,
  negative: 132,
  featsT1: 64,
  featsT2: 64,
  positiveGroups: 18,
  negativeGroups: 8,
  featGroups: 10,
};

/**
 * 悬空互斥引用的推断别名（源里引用了不存在的条目/链）。
 * 这些映射待用户确认；未列入的悬空 token 只 warn、不映射（解析结果为空互斥）。
 */
export const ALIASES = {
  迟钝僵硬链: '步履沉重',
  笨重迟缓链: '步履沉重',
  和平主义者: '不杀誓约_极端和平主义',
  空间眩晕症: '晕车晕船空间吐',
  回廊黑户: '回廊公证黑户',
  机械白痴: '机械电子盲',
  精神涣散: '精神枯萎',
  基因排斥体: '基因道基排斥体',
  基因崩溃体: '基因道基排斥体',
};

/**
 * 一期遗留的悬空互斥 token：跳过启发式近似匹配，避免新增条目后因前缀巧合被误绑
 */
const LEGACY_NO_LOOSE = new Set(["脆皮游侠","魔力绝缘","瘾君子","显眼包体质","滴酒不沾","残忍嗜杀","欺软怕硬","圣洁之躯","口吃哑疾","痴情种","正道君子","阳火过盛","惊弓之鸟","背信弃义","屠龙诅咒","瘦弱无力","魔力枯竭","深渊堕落者","渎神者","卑鄙偷袭者","孤僻厌世","机械飞升狂","心如止水","畏光症","厨房杀手","信仰动摇","赛博精神病前兆","弹药节省强迫症","哮喘气短","重度洁癖","唯唯诺诺","厌食挑食","散漫随意","杀气外露","社交狂人","利己背刺狂","独狼死硬派","保守羞怯","严肃死板","凶神恶煞","面目可憎","轻信他人","情绪外露","情感绝缘体","心慈手软","粗鄙俚俗","摆烂混子","清心寡欲"]);

function indentOf(line) {
  const match = line.match(/^ */);
  return match ? match[0].length : 0;
}

function shortName(name) {
  return name.split('_')[0];
}

/**
 * @param {string} text 源文本
 * @param {{expect?: Record<string, number>}} [options]
 * @returns {{data: object, unresolved: Array<{trait:string, token:string}>, warnings: string[]}}
 */
export function parseTraitsSource(text, options = {}) {
  const expectTotals = options.expect ?? DEFAULT_EXPECT;
  const warnings = [];
  const unresolved = [];
  const lines = String(text).split(/\r?\n/);

  let section = 'meta'; // 'feats' | 'positive' | 'negative' | 'rules' | 'meta'
  let tier = 0;
  let featGroup = null;

  let traitGroup = null;
  let traitGroupExpect = 0;
  let traitGroupCount = 0;

  let current = null;
  const positive = [];
  const negative = [];
  const feats = [];
  const chains = [];
  const tierNotes = {};
  const groupNames = { positive: [], negative: [], feats: [] };
  let basePoints = BASE_POINTS;

  /** 关闭当前特质组：校验组头声明数 == 实解析数 */
  function finishTraitGroup() {
    if (traitGroup !== null && traitGroupExpect !== traitGroupCount) {
      throw new Error(`组「${traitGroup}」声明 ${traitGroupExpect} 项，实际解析 ${traitGroupCount} 项`);
    }
    traitGroup = null;
  }

  for (const raw of lines) {
    if (!raw.trim()) continue;
    const trimmed = raw.trim();
    if (trimmed === '<世界观_id1>' || trimmed === '</世界观_id1>') continue;
    const indent = indentOf(raw);

    if (indent === 2) {
      finishTraitGroup();
      current = null;
      if (/^万界开局专长购买目录:$/.test(trimmed)) section = 'feats';
      else if (/^正面特质池_/.test(trimmed)) section = 'positive';
      else if (/^负面特质池_/.test(trimmed)) section = 'negative';
      else if (/^创角点数配平/.test(trimmed)) section = 'rules';
      else section = 'meta';
      continue;
    }

    if (section === 'rules') {
      const m = trimmed.match(/^初始赠送点数:\s*(\d+)点$/);
      if (m) basePoints = Number(m[1]);
      continue;
    }

    if (section === 'feats') {
      if (indent === 4) {
        if (/^一阶基础专长/.test(trimmed)) tier = 1;
        else if (/^二阶进阶专长/.test(trimmed)) tier = 2;
        featGroup = null;
        continue;
      }
      if (indent === 6 && tier) {
        const idx = trimmed.indexOf(':');
        const head = trimmed.slice(0, idx).trim();
        const rest = trimmed.slice(idx + 1).trim();
        if (head === '统一基准效果') {
          tierNotes[tier] = rest;
          continue;
        }
        featGroup = head;
        if (!groupNames.feats.includes(head)) groupNames.feats.push(head);
        const items = rest
          .split('、')
          .map(s => s.trim())
          .filter(Boolean);
        for (const item of items) {
          if (tier === 2) {
            const m = item.match(/^(.+?)（(.+?)进阶）$/);
            if (!m) throw new Error(`二阶专长缺少（X进阶）标注：${item}`);
            feats.push({
              id: `x${feats.filter(f => f.tier === 2).length + 1}`,
              name: m[1].trim(),
              tier: 2,
              group: head,
              cost: 5,
              advancesFrom: m[2].split('/').map(s => s.trim()),
            });
          } else {
            feats.push({
              id: `f${feats.filter(f => f.tier === 1).length + 1}`,
              name: item,
              tier: 1,
              group: head,
              cost: 2,
              advancesFrom: [],
            });
          }
        }
        continue;
      }
      continue;
    }

    if (section === 'positive' || section === 'negative') {
      if (indent === 4) {
        finishTraitGroup();
        const m = trimmed.match(/^(第[一二三四五六七八九十]+(?:维度|组)_.+?)_(\d+)项:$/);
        if (m) {
          traitGroup = m[1];
          traitGroupExpect = Number(m[2]);
          traitGroupCount = 0;
          if (!groupNames[section].includes(traitGroup)) groupNames[section].push(traitGroup);
        }
        current = null;
        continue;
      }
      if (indent === 6) {
        const m = trimmed.match(/^(\d+)_(.+?):$/);
        if (m) {
          const num = Number(m[1]);
          const name = m[2].trim();
          current = {
            id: `${section === 'positive' ? 'p' : 'n'}${num}`,
            num,
            name,
            short: shortName(name),
            kind: section,
            group: traitGroup,
            points: 0,
            priceLabel: '',
            effect: '',
            chainLine: null,
            exclusiveRaw: [],
            blocksFeatsRaw: [],
          };
          (section === 'positive' ? positive : negative).push(current);
          traitGroupCount++;
          continue;
        }
      }
      if (indent === 8 && current) {
        const idx = trimmed.indexOf(':');
        const key = trimmed.slice(0, idx).trim();
        const value = trimmed.slice(idx + 1).trim();
        if (key === '价格') {
          current.points = Number(value);
          if (!(current.points < 0)) throw new Error(`正面特质「${current.name}」价格应为负：${value}`);
          current.priceLabel = value;
        } else if (key === '点数') {
          current.points = Number(value.replace(/^\+/, ''));
          if (!(current.points > 0)) throw new Error(`负面特质「${current.name}」点数应为正：${value}`);
          current.priceLabel = value;
        } else if (key === '进阶链' || key === '退化链') {
          current.chainLine = value;
        } else if (key === '同链') {
          /* 冗余声明，链一律由进阶链/退化链重建 */
        } else if (key === '互斥') {
          for (const token of value
            .split('、')
            .map(s => s.trim())
            .filter(Boolean)) {
            const clean = token.replace(/（.*?）/g, '').trim();
            if (!clean) continue;
            if (clean.startsWith('开局购买')) current.blocksFeatsRaw.push(clean);
            else current.exclusiveRaw.push(clean);
          }
        } else if (key === '效果') {
          current.effect = value;
        } else if (key === '适配构筑' || key === '适配流派' || key === '适配定位') {
          current.fit = value;
        } else {
          warnings.push(`未知字段 ${key}（${current.name}）`);
        }
        continue;
      }
      continue;
    }
    // meta / 根：忽略
  }
  finishTraitGroup();

  // —— 建链（仅由进阶链/退化链字段定义，链首为根）——
  const allTraits = [...positive, ...negative];
  const idByName = new Map(allTraits.map(t => [t.name, t.id]));
  for (const t of allTraits) {
    if (!t.chainLine) continue;
    const memberNames = t.chainLine.split('→').map(seg => {
      const m = seg.trim().match(/^(.+?)\(([+-]?\d+)\)$/);
      return (m ? m[1] : seg).trim();
    });
    chains.push({
      id: `c-${t.kind === 'positive' ? 'p' : 'n'}-${memberNames[0]}`,
      kind: t.kind,
      root: memberNames[0],
      memberNames,
      members: [],
    });
  }
  for (const chain of chains) {
    chain.members = chain.memberNames
      .map(name => {
        const id = idByName.get(name);
        if (!id) warnings.push(`链「${chain.id}」成员「${name}」未解析`);
        return id ?? null;
      })
      .filter(Boolean);
    for (const id of chain.members) {
      const t = allTraits.find(x => x.id === id);
      if (t) t.chainId = chain.id;
    }
  }

  // —— 互斥解析：token → 已展开 trait id ——
  const nameIndex = new Map();
  for (const t of allTraits) {
    nameIndex.set(t.name, t.id);
    if (!nameIndex.has(t.short)) nameIndex.set(t.short, t.id);
  }

  function resolveChain(base) {
    for (const chain of chains) {
      if (chain.memberNames.some(nm => nm === base || nm.startsWith(base) || base.startsWith(nm))) {
        return chain.members;
      }
    }
    return null;
  }

  /** 最长公共前缀 */
  function lcp(a, b) {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return i;
  }

  /** 保守近似匹配：公共前缀≥2 且唯一最佳才自动对应，否则留空（避免误配） */
  function resolveLoose(token) {
    if (token.length < 2) return null;
    let best = null;
    let bestLen = 0;
    let tie = false;
    for (const t of allTraits) {
      const n = Math.max(lcp(token, t.name), lcp(token, t.short));
      if (n >= 2) {
        if (n > bestLen) {
          bestLen = n;
          best = t;
          tie = false;
        } else if (n === bestLen) {
          tie = true;
        }
      }
    }
    return best && !tie ? best.id : null;
  }

  /** 唯一子串匹配：token 是某条目名的子串且无歧义（如 电子盲→机械电子盲） */
  function resolveContains(token) {
    if (token.length < 3) return null;
    const hits = allTraits.filter(t => t.name.includes(token));
    return hits.length === 1 ? hits[0].id : null;
  }

  const looseMatches = [];

  function resolveToken(traitId, rawToken) {
    let token = rawToken;
    if (ALIASES[token]) token = ALIASES[token];
    if (token.endsWith('链')) {
      let base = token.slice(0, -1);
      if (ALIASES[base]) base = ALIASES[base];
      const members = resolveChain(base);
      if (members) return members;
      unresolved.push({ trait: traitId, token: rawToken });
      return [];
    }
    if (nameIndex.has(token)) return [nameIndex.get(token)];
    if (LEGACY_NO_LOOSE.has(token)) {
      unresolved.push({ trait: traitId, token: rawToken });
      return [];
    }
    const prefixHit = allTraits.find(t => t.name.startsWith(token));
    if (prefixHit) return [prefixHit.id];
    const loose = resolveLoose(token) ?? resolveContains(token);
    if (loose) {
      looseMatches.push({ trait: traitId, token: rawToken, resolvedTo: loose });
      return [loose];
    }
    unresolved.push({ trait: traitId, token: rawToken });
    return [];
  }

  for (const t of allTraits) {
    const ids = [];
    for (const rawToken of t.exclusiveRaw) {
      for (const id of resolveToken(t.id, rawToken)) {
        if (id !== t.id && !ids.includes(id)) ids.push(id);
      }
    }
    t.exclusive = ids;
    delete t.chainLine;
  }

  // —— 每条必有效果与点数 ——
  for (const t of allTraits) {
    if (!t.effect) throw new Error(`特质「${t.name}」缺少效果`);
    if (!t.priceLabel) throw new Error(`特质「${t.name}」缺少价格/点数`);
  }

  // —— 总数硬校验 ——
  const totals = {
    positive: positive.length,
    negative: negative.length,
    featsT1: feats.filter(f => f.tier === 1).length,
    featsT2: feats.filter(f => f.tier === 2).length,
    positiveGroups: groupNames.positive.length,
    negativeGroups: groupNames.negative.length,
    featGroups: groupNames.feats.length,
  };
  for (const [key, want] of Object.entries(expectTotals)) {
    if (totals[key] !== want) {
      throw new Error(
        `总数校验失败 ${key}: 期望 ${want}，实际 ${totals[key]}（正面 ${totals.positive} / 负面 ${totals.negative}）`,
      );
    }
  }

  const data = {
    positive,
    negative,
    feats,
    chains,
    tierNotes,
    basePoints,
    groups: groupNames,
  };
  return { data, unresolved, warnings, looseMatches };
}
