const $ = s => document.querySelector(s),
  v = $('#view'),
  base = $('#base'),
  pins = $('#pins'),
  shade = $('#shade'),
  sheet = $('article');
const city = [
  [
    '回廊广场',
    55,
    49,
    1,
    '按阶位隔离的公共空间。传送倒计时归零时，广场中央会出现副本门扉。',
    '集合传送|自由摆摊|物品面交',
  ],
  [
    '住宅区',
    14,
    31,
    4,
    '穿过连桥进入旋转的立方体。无数间房在内部移动，传送会把你直接送到自家门前。',
    '传送至门前|查看军衔房型',
  ],
  [
    '商业区',
    86,
    29,
    4,
    '跨过入口，固定店铺沿着无限延展的街道铺开。街边没有地摊。',
    '特管局后勤总署|天师阁|下行至猩红暗巷',
  ],
  [
    '世界调度室',
    50,
    6,
    2,
    '少校开放 · 必须在广场倒计时结束前完成调度。',
    '三选一调度　100 UP|列表刷新　100 UP|副本回归　500 × 阶位|指定调度　1000 × 阶位',
  ],
  ['回廊竞技场', 69, 12, 2, '登记后进入独立对战空间。虚拟死亡无损失，胜负无奖励。', '随机匹配|自由选择对手'],
  ['回廊密库', 40, 15, 2, '准将开放 · 每十个副本周期刷新一次。', '传说职业书|天赋试炼入场券|属性突破药剂'],
  ['排行榜石碑', 35, 38, 1, '契约者排行榜 · 五榜', '人榜|黄榜|玄榜|地榜|天榜'],
  ['悬赏板', 61, 32, 1, '休息周期接取，下一个常规副本中激活。', '定向清剿|素材收集'],
  ['基础商店', 35, 64, 1, '列兵开放 · 补给与低阶装备。', '基础治疗药剂　15 UP|强效治疗药剂　40 UP|急救包　80 UP'],
  ['高级市场', 70, 67, 1, '少尉开放 · 自选品质与阶位 · 不限次刷新。', '装备|战术道具|职业书|技能卷轴'],
  ['医疗中心', 27, 84, 3, '列兵开放 · 恢复肉体与精神状态。', '全 HP 治愈　30 UP|解除异常　20 UP|肢体修复　100 UP'],
  ['强化室', 42, 88, 3, '列兵开放 · 通用技能和职业技能均可强化。', '技能升级'],
  ['职业馆', 54, 86, 3, '列兵开放 · 转职凭证服务。', '白色基础职业|绿色基础职业|一转职业书'],
  ['回廊铸造室', 79, 80, 3, '上校开放 · 单次收取市场指导价的 30%，拒绝替换仍扣费。', '选择装备特效'],
  ['个人储藏室', 64, 84, 3, '免费无限存储。仅本人和固定小队契约角色可存取，不可放入活物。', '存入|取出'],
  ['军衔商店', 51, 31, 2, '按军衔查看开放的物资。', '军衔物资'],
  ['猩红暗巷', 87, 39, 4, '商业区裂谷底层。黑雾遮蔽身份，交易使用临时编号。', '血腥钥匙解封|红装交易|暗杀悬赏'],
];
[
  [53, 39, 1],
  [12, 17, 4],
  [90, 21, 4],
  [14, 72, 2],
  [78, 35, 2],
  [42, 29, 2],
  [56, 28, 1],
  [36, 30, 1],
  [26, 32, 1],
  [59, 31, 1],
  [68, 81, 3],
  [74, 58, 3],
  [21, 43, 3],
  [90, 38, 3],
  [8, 37, 3],
  [73, 29, 2],
  [62, 28, 4],
].forEach(([u, t, f], i) => {
  city[i][1] = u;
  city[i][2] = t;
  city[i][3] = f;
});
const groups = ['全景', '集会', '特许', '常用', '分区'];
const world = [
  ['特管局', 116.4, 39.9, '北京总局', '文职科负责情报与后勤，行动处统筹中央及各省特遣队。'],
  ['道宗', 116.98, 28.1, '龙虎山 · 折叠亚空间', '中华道法统御宗门，主修剑道、雷法与丹符。'],
  ['OETA', -99, 39, '美国 · 区域示意', '超常威胁评估办公室，依托星链量子卫星网进行监测与空投。'],
  ['零号局', 88, 60, '俄罗斯 · 区域示意', 'FSB 特殊状况管理总局，依托极寒铁幕雷达。'],
  ['EJSSA', 4.35, 50.85, '布鲁塞尔总部', '欧洲联合特殊安全局，依托泛欧灵脉网与奥术传送门。'],
  ['APJC', 77.2, 28.61, '新德里秘书处', '亚太特殊事务联合理事会，成员分布于南亚、东北亚和东南亚。'],
  ['非盟特委会', 22, 5, '非洲 · 区域示意', '非洲联合体，多个地区势力并存。'],
  ['方舟集团', 103.82, 1.35, '新加坡总部', '另有公海基地，世界书未标出坐标。专精生物基因科技。'],
  ['瑞辰基金会', 6.14, 46.2, '日内瓦总部', '西方黑暗生物联盟与神秘学财阀。'],
];
world.push(
  ['神圣教会', 12.453, 41.903, '梵蒂冈 · 地上天国', '教皇加百列执掌的超凡要塞。教会以圣光治愈和净化驱魔见长。'],
  ['恶魔旅团', 63, -17, '印度洋 · 海上示意', '无固定驻地，主要通过暗网活动。此处仅为地图入口，不能据此追踪旅团。'],
  ['深渊剧团', 10.45, 51.2, '德国 · 区域示意', '剧团首领瓦伦汀·冯·克莱斯特来自德国。剧团以戏剧传播认知污染。'],
  ['深渊剧团', 45, -76, '南极 · 区域示意', '南极活动区域。具体位置未定。'],
  [
    '深渊剧团',
    -126 - 43 / 60,
    -47 - 9 / 60,
    '南太平洋 · 拉莱耶',
    '南纬 47°09′　西经 126°43′。坐标取自洛夫克拉夫特《克苏鲁的呼唤》中的登陆记录。',
  ],
);

// 省局以省会、自治区首府或直辖市为示意点。全国总局与北京地方局分属不同图层。
const provinceGroups = [
  ['重点局', '北京116.4,39.9 上海121.47,31.23 广东113.26,23.13 江苏118.8,32.06 浙江120.16,30.27 四川104.07,30.57'],
  [
    '加强局',
    '天津117.2,39.12 河北114.51,38.04 辽宁123.43,41.8 山东117.12,36.65 河南113.62,34.75 湖北114.3,30.59 湖南112.94,28.23 福建119.3,26.08 陕西108.94,34.34 重庆106.55,29.56',
  ],
  [
    '常设局',
    '山西112.55,37.87 内蒙古111.75,40.84 吉林125.32,43.82 黑龙江126.63,45.75 安徽117.23,31.82 江西115.86,28.68 广西108.32,22.82 海南110.33,20.03 贵州106.63,26.65 云南102.83,24.88 西藏91.13,29.65 甘肃103.83,36.06 青海101.78,36.62 宁夏106.23,38.49 新疆87.62,43.83',
  ],
];
for (let [type, locations] of provinceGroups) {
  for (let location of locations.split(' ')) {
    const [, name, lon, lat] = location.match(/^(\D+)([\d.]+),([\d.]+)$/);
    world.push([name === '北京' ? '北京地方局' : name + '局', +lon, +lat, '特管局 · ' + type, type]);
  }
}

let earth = false,
  items = city,
  filter = 0,
  selected = -1,
  mapScale = 1,
  x = 0,
  y = 0,
  w,
  h,
  W,
  H;
function switchMap(n) {
  earth = !!n;
  v.classList.toggle('atlas', earth);
  items = earth ? world : city;
  base.classList.toggle('earth', earth);
  $('svg').style.display = earth ? 'block' : 'none';
  home();
}
function home(f = 0) {
  filter = f;
  selected = -1;
  W = v.clientWidth;
  H = v.clientHeight;
  w = earth ? Math.max(W * 2.12, H * 1.19) : W;
  h = earth ? Math.max(H, w * 0.79) : H;
  mapScale = earth ? [1, 2.3, 3.5, 1.8, 2.6][f] : [1, 2.1, 1.08, 1.04, 1][f];
  let center = earth
    ? [
        [0.68, 0.49],
        [0.75, 0.39],
        [0.54, 0.27],
        [0.23, 0.33],
        [0.79, 0.35],
      ][f]
    : [
        [0.5, 0.5],
        [0.52, 0.48],
        [0.56, 0.16],
        [0.53, 0.91],
        [0.5, 0.5],
      ][f];
  x = W / 2 - center[0] * w * mapScale;
  y = H / 2 - center[1] * h * mapScale;
  $('nav').innerHTML = (earth ? ['全球', '亚洲', '欧洲', '美洲', '省局'] : groups)
    .map((s, i) => '<button class="' + (i === f ? 'on' : '') + '" onclick="home(' + i + ')">' + s + '</button>')
    .join('');
  $('#c').className = earth ? '' : 'on';
  $('#e').className = earth ? 'on' : '';
  $('#hint').textContent = earth ? 'Natural Earth × AWS Terrain' : '';
  render();
}
function pos(a) {
  return earth
    ? [
        (180 + a[1]) / 360,
        (y => 90 - 41 * Math.asinh(Math.tan((Math.max(-85, Math.min(85, y)) * Math.PI) / 180)))(a[2]) / 180,
      ]
    : [a[1] / 100, a[2] / 100];
}
function render() {
  dirty = true;
  run();
  let a = w * mapScale,
    b = h * mapScale;
  function clamp(t, l, r) {
    return Math.min(r, Math.max(l, t));
  }
  x = clamp(x, W - a, 0);
  y = b < H ? (H - b) / 2 : clamp(y, H - b, 0);
  Object.assign(base.style, { width: a + 'px', height: b + 'px', left: x + 'px', top: y + 'px' });
  $('#quick').innerHTML =
    earth && filter === 0 && x + w * mapScale * 0.225 < 0
      ? '<button onclick="choose(2)">‹ OETA</button> <button onclick="choose(13)">‹ 拉莱耶</button>'
      : '';
  let busy = [],
    html = '';
  let order = earth
    ? [11, 9, 4, 8, 10, 12, 13, 0, 1, 2, 3, 5, 6, 7, ...items.slice(14).map((_, i) => i + 14)]
    : [0, 1, 2, 3, 4, 10, 13, 7, 8, 9, 6, 5, 11, 12, 14, 15, 16];
  for (let i of [selected, ...order.filter(j => j !== selected)]) {
    if (i < 0) continue;
    let d = items[i],
      [u, t] = pos(d),
      l = x + u * a,
      k = y + t * b;
    if (earth ? (filter === 4 ? i < 14 : i >= 14) : filter && d[3] !== filter) continue;
    if (l < 0 || l > W || k < 0 || k > H) continue;
    let full = i === selected || earth || filter || mapScale > 1.2 || [0, 1, 2, 3, 4, 10, 11, 12].includes(i);
    let r = 14 + d[0].length * 7;
    if (earth) {
      let U = l,
        T = k,
        offsets = [
          [-15, -68],
          [38, 32],
          [30, -42],
          [16, -62],
          [-9, -54],
          [-30, 40],
          [0, 52],
          [10, 65],
          [-10, 48],
          [47, 56],
          [12, 55],
          [70, -73],
          [0, -45],
          [20, -60],
        ];
      if (filter === 0 && mapScale < 1.25) {
        offsets[4] = [-22, -63];
        offsets[8] = [-20, 61];
        offsets[9] = [85, 38];
        offsets[11] = [89, -41];
        offsets[5] = [-15, 50];
        offsets[6] = [0, 61];
        offsets[12] = [31, -46];
      }
      let [dx, dy] = i >= 14 ? [0, -29] : offsets[i];
      if (i === selected) {
        dx = 0;
        dy = -40;
      }
      let opt = [
        [dx, dy],
        [70, 0],
        [86, 48],
        [90, -48],
        [0, 40],
        [0, -40],
        [42, 0],
        [-42, 0],
        [22, 78],
        [-30, -78],
        [32, -110],
        [-10, 112],
      ];
      full = false;
      for (let [dl, dt] of opt) {
        let m = clamp(U + dl, r + 4, W - r - 4),
          n = clamp(T + dt, 21, H - 54);
        if (Math.hypot(m - U, n - T) < 21 || busy.some(([j, g, q]) => Math.abs(m - j) < q + r && Math.abs(n - g) < 35))
          continue;
        l = m;
        k = n;
        full = true;
        busy.push([m, n, r]);
        break;
      }
      if (full)
        html +=
          '<i class="leader" style="left:' +
          U +
          'px;top:' +
          T +
          'px;width:' +
          Math.hypot(l - U, k - T) +
          'px;transform:rotate(' +
          Math.atan2(k - T, l - U) +
          'rad)"></i>';
      html +=
        '<button tabindex="-1" aria-label="' +
        d[0] +
        '" onclick="choose(' +
        i +
        ')" class="mark ' +
        (i >= 11 && i <= 13 ? 'abyss ' : i === 10 ? 'float ' : '') +
        (selected === i ? 'active' : '') +
        '" style="left:' +
        U +
        'px;top:' +
        T +
        'px"></button>';
    } else {
      let rawL = l,
        rawK = k;
      let span =
        (([3, 10, 11].includes(i) ? [0, 0, 0, 7, 0, 0, 0, 0, 0, 0, 11, 6][i] : [0, 1, 2].includes(i) ? 2 : 2.8) * b) /
        100;
      k -= span + 17;
      l = clamp(l, r, W - r);
      if (k < 18) k = rawK + span + 19;
      if (i === selected) k = clamp(k, 18, H - 58);
      {
        let width = Math.max(24, span * 0.86);
        html +=
          '<button class="door" style="left:' +
          rawL +
          'px;top:' +
          rawK +
          'px;width:' +
          width +
          'px;height:' +
          Math.max(22, 2 * span) +
          'px" title="' +
          d[0] +
          '" onclick="choose(' +
          i +
          ')"></button>';
      }

      if (
        l < r ||
        l > W - r ||
        k < 16 ||
        k > H - 18 ||
        busy.some(([m, n, q]) => Math.abs(l - m) < q + r && Math.abs(k - n) < 36)
      )
        full = false;
      if (full) busy.push([l, k, r]);
      else continue;
    }

    html +=
      '<button class="pin ' +
      (earth && i >= 11 && i <= 13 ? 'abyss ' : '') +
      (full ? '' : 'dot ') +
      (i === selected ? 'hot' : '') +
      '" style="left:' +
      l +
      'px;top:' +
      k +
      'px;z-index:' +
      (i === selected ? 3 : full ? 2 : 1) +
      '" title="' +
      d[0] +
      '" onclick="choose(' +
      i +
      ')">' +
      (full ? d[0] : '') +
      '</button>';
  }
  pins.innerHTML = html;
  let d = items[selected];
  $('#info').innerHTML =
    '<small>' +
    (d
      ? earth
        ? d[3]
        : groups[d[3]] + '　 /　 ' + String(selected + 1).padStart(2, '0')
      : earth
        ? 'EARTH　 /　 12'
        : 'CORRIDOR　 /　 17') +
    '</small><b>' +
    (d ? d[0] : earth ? '现实势力分布' : '无限广场 · 轻触门扉') +
    '</b>';
  $('#go').textContent = d ? (earth ? '查看档案' : '进入') : earth ? '势力目录' : '寻门';
  $('#go').onclick = d ? () => detail(selected) : directory;
}
function zoom(mult, l = W / 2, k = H / 2) {
  let old = mapScale;
  mapScale = Math.max(1, Math.min(earth ? 45 : 4, mapScale * mult));
  x = l - ((l - x) * mapScale) / old;
  y = k - ((k - y) * mapScale) / old;
  render();
}
function choose(i) {
  if (!earth) {
    detail(i);
    return;
  }
  if (selected === i) {
    detail(i);
    return;
  }
  shade.hidden = true;
  if (i >= 14 && filter !== 4) home(4);
  else if (i < 14 && filter === 4) home();
  selected = i;
  mapScale = Math.max(mapScale, i >= 14 ? 7 : 2.15);
  if (i >= 11 && i <= 13) mapScale = 2.2;
  let [u, t] = pos(items[i]);
  x = W / 2 - u * w * mapScale;
  y = H * 0.25 - t * h * mapScale;
  render();
  detail(i);
}
function modal(title, content) {
  sheet.classList.remove('archive');
  v.inert = true;
  shade.hidden = false;
  sheet.innerHTML =
    '<div class=line><small>无限回廊　/　地图</small><button onclick="shade.hidden=true">关闭 ×</button></div><h2>' +
    title +
    '</h2>' +
    content;
  sheet.scrollTop = 0;
}
function row(s, t, fn) {
  return '<button class=row onclick="' + fn + '"><span>' + s + '</span><em>' + t + '　›</em></button>';
}
function directory() {
  modal(
    earth ? '势力与驻地' : '主城设施',
    '<input placeholder="搜索地点" oninput="search(this.value)"><section></section>',
  );
  search('');
}
function search(s) {
  $('article section').innerHTML =
    items
      .map((d, i) =>
        (d[0] + (earth ? d[3] : groups[d[3]])).toLowerCase().includes(s.trim().toLowerCase())
          ? row(d[0], earth ? d[3] : groups[d[3]], 'shade.hidden=true;choose(' + i + ')')
          : '',
      )
      .join('') || '没有匹配地点';
}
const inside = $('#inside'),
  wall = $('#wall');
const sceneId = [-1, 12, 13, 4, 5, 6, 15, 11, 8, 9, 0, 1, 2, 3, 7, 10, 14];
function leave() {
  if (timer) {
    clearTimeout(timer);
    timer = 0;
    scan = 0;
    inside.inert = false;
  }
  dirty = true;
  run();
  inside.hidden = true;
  shade.hidden = true;
  $('header').inert = false;
  $('nav').inert = false;
  v.inert = false;
  $('footer').inert = false;
}
function enter(i) {
  shade.hidden = true;
  selected = i;
  render();
  const d = city[i],
    n = sceneId[i];
  inside.hidden = false;
  inside.scrollTop = 0;
  $('header').inert = true;
  $('nav').inert = true;
  v.inert = true;
  $('footer').inert = true;
  wall.className = 'scene s' + Math.floor(n / 4);
  wall.style.backgroundPosition = (n % 2 ? '99.6%' : '0.4%') + ' ' + (n % 4 > 1 ? '99.6%' : '0.4%');
  $('#roomName').textContent = d[0];
  $('#roomName').previousElementSibling.textContent=i===9?'无限回廊　 /　 交易终端':'无限回廊　 /　 点击服务填入正文 · 不发送';
  $('#roomNo').textContent = '∞　 /　 ' + String(i + 1).padStart(2, '0');
  $('#actions').innerHTML =
    '<p>' +
    d[4] +
    '</p>' +
    d[5]
      .split('|')
      .map((s, j) => row(s, i === 9 ? '打开市场' : '填入正文', 'service(' + i + ',' + j + ')'))
      .join('') +
    (i === 3 ? row('预览三选一', '模拟', 'dispatchDemo()') : '') +
    (i === 10 ? '<details><summary>模拟治疗</summary>' + d[5].split('|').map((s,j)=>row(s,'模拟','confirmCare('+j+')')).join('') + '</details>' : '') +
    (i === 16 ? row('返回商业区', '上行', 'enter(2)') : '');
  attachRoom(i);
  wall.getAnimations().forEach(a => a.cancel());
  if (motion)
    wall.animate(
      [
        { opacity: 0.25, transform: 'scale(1.08)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 440, easing: 'ease-out' },
    );
}

// 仅渲染随脚本提供的玩家可见条目。坐标和档案分开，三个剧团标记共用一份介绍。
function jump(i) {
  leave();
  choose(i);
}
function detail(i) {
  if (!earth && i !== 0) {
    enter(i);
    return;
  }
  const d = items[i];
  if (!earth) {
    leave();
    modal(
      d[0],
      '<p>' +
        d[4] +
        '</p>' +
        d[5]
          .split('|')
          .map((s, j) => row(s, '填入正文', 'service(0,' + j + ')'))
          .join(''),
    );
    return;
  }
  const local = i >= 14;
  const file = factions[local ? 0 : Math.min(i, 11)];
  const [intro, ...more] = file.sections;
  const force = more.find(s => s.title.startsWith('战力分布'));
  const safe = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const paragraph = s => {
    const cut = s.indexOf(': ');
    return '<p>' + (cut > 0 ? '<b>' + safe(s.slice(0, cut)) + '</b>　' + safe(s.slice(cut + 2)) : safe(s)) + '</p>';
  };
  let links = '';
  if (i === 0)
    links = row('省级机构', '31 局 · 查看分布', 'shade.hidden=true;home(4)') + row('北京地方局', '重点局', 'jump(14)');
  if (local) links = row('全国总局', '北京', 'jump(0)') + row('其他省局', '查看分布', 'shade.hidden=true;home(4)');
  if (i >= 11 && i <= 13) for (let j of [11, 12, 13]) if (j !== i) links += row(world[j][3], '定位', 'jump(' + j + ')');
  let place = i >= 10 && i <= 13 ? paragraph(d[4]) : '';
  const profile = local
    ? force.lines.filter(line => line.startsWith(d[4]) || line.startsWith('省级机构') || line.startsWith('省局辖'))
    : intro.lines;
  let sections = local ? [] : more;
  // 规模紧跟沿革，便于区分中国区总数与在编人数。
  if (!local && sections[0]?.title === '规模') {
    sections = more.slice(1);
  }
  const size = !local && more[0]?.title === '规模' ? more[0].lines.map(paragraph).join('') : '';
  const details = sections
    .map(section => {
      let [heading, caption] = section.title.split('（');
      return (
        '<details><summary>' +
        safe(heading) +
        '</summary>' +
        (caption ? '<small>' + safe(caption.replace(/）$/, '')) + '</small>' : '') +
        section.lines.map(paragraph).join('') +
        '</details>'
      );
    })
    .join('');
  modal(d[0], '<em>' + safe(d[3]) + '</em>' + place + profile.map(paragraph).join('') + size + links + details);
  sheet.classList.add('archive');
}

const rooms = [
  '上士 · 普通单间　基础起居',
  '少尉 · 标准套房　独立分区',
  '少校 · 高级公寓　训练室与工坊',
  '上校 · 豪华别墅　私人庭院',
  '准将 · 独立庄园　专属领土',
  '中将 · 微型位面　小队驻扎',
  '元帅 · 无限小世界　自定义法则',
];
function service(i, j) {
  parent.postMessage({ type: 'wxhl-003:map:action', room: i, action: j }, '*');
  if (i === 2 && j === 2) {
    detail(16);
    return;
  }
  let text = city[i][5].split('|')[j],
    back = row('返回', city[i][0], 'detail(' + i + ')');
  if (i === 1) {
    modal(
      j ? '军衔房型' : '已抵达私人门前',
      (j
        ? '<p>列兵暂无租购资格。租期为一个副本周期。</p>' + rooms.map(s => '<p>' + s + '</p>').join('')
        : '<p>门外的房间仍在移动。请选择军衔预览门内空间。</p>' +
          rooms
            .map((s, k) =>
              row(s.split('　')[0], '开门', 'modal(rooms[' + k + "].split('　')[0],rooms[" + k + "].split('　')[1]);"),
            )
            .join('')) + back,
    );
    return;
  }
  if (i === 2) modal(text, '<p>' + ['特管局驻地 · 炼丹与制符代工。', '道宗驻地 · 天师符箓与丹道。'][j] + '</p>' + back);
}
const feedback = document.createElement('output');
feedback.id = 'draft-feedback';
feedback.hidden = true;
document.body.append(feedback);
let feedbackTimer;
window.addEventListener('message', e => {
  if (e.source !== parent || e.data?.type !== 'wxhl-003:map:result') return;
  feedback.textContent = e.data.ok ? '已填入正文 · 未发送' : '未找到酒馆正文输入框';
  feedback.hidden = false;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { feedback.hidden = true; }, 1800);
});
shade.onclick = e => {
  if (e.target === shade) shade.hidden = true;
};
document.onkeydown = e => {
  if (e.key === 'Escape') {
    if (!shade.hidden) shade.hidden = true;
    else if (!inside.hidden) leave();
  }
};
new MutationObserver(() => (v.inert = !shade.hidden || !inside.hidden)).observe(shade, {
  attributes: true,
  attributeFilter: ['hidden'],
});
let pts = new Map(),
  moved = false,
  start;
v.onwheel = e => {
  e.preventDefault();
  let r = v.getBoundingClientRect();
  zoom(e.deltaY > 0 ? 0.84 : 1.18, e.clientX - r.left, e.clientY - r.top);
};
function dist() {
  let [a, b] = [...pts.values()];
  return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
}
v.onpointerdown = e => {
  if (e.target.closest('.tools,#quick')) return;
  if (!pts.size) {
    moved = false;
    start = [e.clientX, e.clientY];
  }
  pts.set(e.pointerId, [e.clientX, e.clientY]);
};
v.onpointermove = e => {
  let a = pts.get(e.pointerId);
  if (!a) return;
  if (!moved && pts.size === 1 && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 5) return;
  moved = true;
  v.setPointerCapture(e.pointerId);
  let old = pts.size === 2 ? dist() : 0;
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (old) {
    let [p, q] = [...pts.values()],
      r = v.getBoundingClientRect();
    zoom(dist() / old, (p[0] + q[0]) / 2 - r.left, (p[1] + q[1]) / 2 - r.top);
  } else {
    x += e.clientX - a[0];
    y += e.clientY - a[1];
    render();
  }
};
v.onpointerup = v.onpointercancel = e => pts.delete(e.pointerId);
v.addEventListener(
  'click',
  e => {
    if (moved && e.target.closest('.pin,.door,.mark') && e.detail) e.stopPropagation();
  },
  true,
);
let motion = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  frame = 0,
  last = 0,
  t = 0,
  dirty = true,
  room = -1,
  cube = false,
  scan = 0,
  scanStep = -1;
const tau = 2 * Math.PI,
  cos = Math.cos,
  sin = Math.sin;
const floorFX = $('#floorFX'),
  roomFX = $('#roomFX');
function settings() {
  document.querySelectorAll('.motion').forEach(el => {
    el.textContent = motion ? '动态 · 开' : '动态 · 关';
    el.setAttribute('aria-pressed', motion);
  });
  dirty = true;
  run();
}
function toggle() {
  motion = !motion;
  settings();
}
function run() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    last = 0;
    dirty = true;
    run();
  }
});
function paint(now) {
  frame = 0;
  if (document.hidden) return;
  if (!shade.hidden) {
    last = 0;
    return;
  }
  if (motion && (!inside.hidden || !earth || selected >= 0)) run();
  if (!dirty && now - last < 42) return;
  if (motion && last) t += Math.min(0.06, (now - last) / 1000);
  last = now;
  dirty = false;
  let canvas = inside.hidden ? floorFX : roomFX,
    C = canvas.getContext('2d');
  let width = canvas.clientWidth,
    height = canvas.clientHeight,
    d = Math.min(1.5, devicePixelRatio);
  if (!width || !height) return;
  if (canvas.width !== Math.round(width * d) || canvas.height !== Math.round(height * d)) {
    canvas.width = Math.round(width * d);
    canvas.height = Math.round(height * d);
  }
  C.setTransform(d, 0, 0, d, 0, 0);
  C.clearRect(0, 0, width, height);
  function glow(u, v, r, col, a = 1) {
    if (u < -r || v < -r || u > width + r || v > height + r) return;
    let g = C.createRadialGradient(u, v, 0, u, v, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    C.globalAlpha = a;
    C.fillStyle = g;
    C.fillRect(u - r, v - r, 2 * r, 2 * r);
    C.globalAlpha = 1;
  }
  function stroke(pts, color, l = 1) {
    C.beginPath();
    for (let [i, p] of pts.entries()) i ? C.lineTo(...p) : C.moveTo(...p);
    C.lineWidth = l;
    C.strokeStyle = color;
    C.stroke();
  }
  function orbit(u, v, rx, ry, tilt, pos, col) {
    C.save();
    C.translate(u, v);
    C.rotate(tilt);
    C.strokeStyle = col + '77';
    C.lineWidth = 0.7;
    C.beginPath();
    C.ellipse(0, 0, rx, ry, 0, 0, tau);
    C.stroke();
    let p = rx * cos(pos),
      q = ry * sin(pos);
    C.shadowColor = col;
    C.shadowBlur = 9;
    C.fillStyle = col;
    C.beginPath();
    C.arc(p, q, 2.2, 0, tau);
    C.fill();
    C.restore();
  }
  if (inside.hidden) {
    if (earth) {
      if (selected < 0) {
        return;
      }
      let [u, v] = pos(items[selected]),
        px = x + u * w * mapScale,
        py = y + v * h * mapScale;
      let color = selected >= 11 && selected <= 13 ? '#ff795b' : '#ffe297';
      for (let i = 0; i < 2; i++) {
        let phase = (t * 0.54 + i * 0.5) % 1;
        C.strokeStyle = color;
        C.globalAlpha = 1 - phase;
        C.beginPath();
        C.arc(px, py, 9 + phase * 25, 0, tau);
        C.stroke();
      }
      C.globalAlpha = 1;
      return;
    }
    let a = w * mapScale,
      b = h * mapScale;
    C.globalCompositeOperation = 'lighter';
    glow(x + 0.51 * a, y + 0.24 * b, 38 * mapScale, '#ffd3a0', 0.25 + 0.13 * sin(t * 1.4));
    let phase = t * 0.15;
    for (let j = 0; j < 2; j++) {
      let p = phase + j * Math.PI;
      let u = 0.51 + 0.14 * cos(p),
        v = 0.105 + 0.092 * sin(p);
      glow(x + a * u, y + b * v, 5 * mapScale, '#ffe5c8', 0.48);
    }
    for (let i = 0; i < 70; i++) {
      let u = (i * 0.618 + sin(t * 0.32 + i) * 0.015) % 1,
        v = 0.25 + ((i * 0.3819 + t * 0.024) % 1) * 0.73;
      glow(x + u * a, y + (1.23 - v) * b, 1.8 * mapScale, '#ffdfa6', 0.28 + 0.26 * cos(t + i));
    }
    for (let [i, u, v0, v1] of [
      [3, 0.173, 0.66, 0.778],
      [4, 0.785, 0.33, 0.365],
      [10, 0.728, 0.728, 0.95],
      [11, 0.767, 0.535, 0.636],
      [12, 0.226, 0.407, 0.464],
      [13, 0.916, 0.36, 0.402],
    ]) {
      let X = x + a * u,
        Y = y + b * v1,
        col = i === 3 || i === 4 ? '#fa2017' : '#ffc579';
      C.globalAlpha = 0.31 + 0.22 * sin(t * 1.4 + i);
      stroke(
        [
          [X, y + b * v0],
          [X, Y],
        ],
        col,
        0.9 * mapScale,
      );
      C.globalAlpha = 1;
      glow(X, Y, 9 * mapScale, col, 0.33 + 0.2 * sin(t * 1.4 + i));
    }
    C.globalCompositeOperation = 'source-over';
    return;
  }
  if (cube) {
    drawCube(C, width, height, t);
    return;
  }
  let a = width,
    b = height,
    c = sceneId[room],
    col = [
      '#61faff',
      '#ce85ff',
      '#ffcd75',
      '#ff862f',
      '#73d6ff',
      '#ff4935',
      '#ffc569',
      '#aaeaff',
      '#8fffc9',
      '#ffeea2',
      '#e9be77',
      '#ff9b46',
      '#ffe9ad',
      '#ffd683',
      '#ff3030',
      '#ffe2a7',
    ][c];
  C.globalCompositeOperation = 'lighter';
  if (c === 4 || c === 1) {
    for (let i = 0; i < 3; i++)
      orbit(
        a * 0.5,
        b * (c === 4 ? 0.43 : 0.46),
        a * (0.2 + i * 0.07),
        b * (0.08 + i * 0.04),
        c === 4 ? 0.32 * (i - 1) : i * 0.38 - 0.45,
        t * (0.6 + i * 0.24) + 2 * i,
        col,
      );
    if (c === 4 && target >= 0) {
      let [u, v] = [
        [0.208, 0.314],
        [0.701, 0.325],
        [0.782, 0.546],
      ][target];
      glow(u * a, v * b, 25, col, 0.7);
      orbit(u * a, v * b, 18, 18, 0, t * 1.5, '#eaffff');
    }
  } else if (c === 0) {
    let p = scan ? Math.min(1, (performance.now() - scan) / 1850) : 0.5 + 0.5 * sin(t * 0.83);
    let u = a * (0.23 + 0.55 * p);
    let g = C.createLinearGradient(u - 18, 0, u, 0);
    g.addColorStop(0, '#28dbff00');
    g.addColorStop(1, '#27eaff66');
    C.fillStyle = g;
    C.fillRect(u - 18, b * 0.19, 18, b * 0.55);
    stroke(
      [
        [u, b * 0.19],
        [u, b * 0.74],
      ],
      '#78faff',
      1.4,
    );
    glow(u, b * 0.45, 40, col, 0.35);
  } else if (c === 3 || c === 14 || c === 6 || c === 8 || c === 2) {
    for (let i = 0; i < 42; i++) {
      let p = (i * 0.417 + t * (0.14 + 0.07 * (i % 5))) % 1;
      glow(a * (0.5 + 0.22 * cos(i * 29 + p)), b * (0.78 - 0.64 * p), 2.8, col, sin(p * Math.PI) * 0.82);
    }
  } else if (c === 15) {
    for (let i = 0; i < 5; i++)
      glow(a * (0.259 + 0.12 * i), b * (0.43 + 0.08 * Math.abs(i - 2)), 21, col, 0.45 + 0.32 * sin(t * 1.5 - i));
  } else if (c === 12) {
    for (let i = 0; i < 9; i++)
      glow(a * (0.04 + 0.062 * (i % 5)), b * (0.15 + 0.28 * Math.floor(i / 3)), 12, col, 0.37 + 0.35 * sin(t + i * 32));
  } else {
    let p = 0.5 + 0.5 * sin(t * 0.8);
    stroke(
      [
        [a * 0.26, b * (0.27 + 0.42 * p)],
        [a * 0.74, b * (0.27 + 0.42 * p)],
      ],
      col + '66',
    );
  }
  glow(0.5 * a, 0.52 * b, a * 0.19, col, 0.12 + 0.09 * sin(t * 1.9));
  C.globalCompositeOperation = 'source-over';
}
new MutationObserver(() => {
  dirty = true;
  run();
}).observe(shade, { attributes: true, attributeFilter: ['hidden'] });
new ResizeObserver(() => {
  dirty = true;
  run();
}).observe(wall);
function showCube() {
  cube = !cube;
  $('#cubeButton').textContent = cube ? '返回房门' : '查看住宅区结构';
  dirty = true;
  run();
}
function drawCube(C, w, h, t) {
  C.fillStyle = '#080f1b';
  C.fillRect(0, 0, w, h);
  let cells = [],
    scale = h / 12.2,
    s = 0.448;
  for (let layer = -3; layer <= 3; layer++) {
    let theta = t * 0.15 + layer * 0.04 + (Math.PI / 4) * (1 + Math.tanh(3 * sin(t * 0.67 + layer * 1.27)));
    let a = cos(theta),
      b = sin(theta);
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        if (Math.max(Math.abs(layer), Math.abs(i), Math.abs(j)) < 3) continue;
        let X = i * a - j * b,
          Z = i * b + j * a;
        function project(u, v, k) {
          let x = X + u * a - v * b,
            z = Z + u * b + v * a,
            y = layer + k;
          return [w * 0.5 + scale * x, h * 0.5 + scale * (y * 0.86 + 0.51 * z)];
        }
        let P = [
            [-s, -s],
            [s, -s],
            [s, s],
            [-s, s],
          ],
          bottom = P.map(p => project(...p, s)),
          top = P.map(p => project(...p, -s));
        cells.push({
          depth: Z * 0.86 - layer * 0.51,
          bottom,
          top,
          lit: (i * 13 + j * 11 + layer * 3) % 5 === 0,
          theta,
        });
      }
  }
  for (let { top, bottom, lit, theta } of cells.sort((a, b) => a.depth - b.depth)) {
    function face(p, color) {
      C.beginPath();
      p.forEach(([x, y]) => C.lineTo(x, y));
      C.closePath();
      C.fillStyle = color;
      C.fill();
      C.strokeStyle = '#698699';
      C.lineWidth = 0.42;
      C.stroke();
    }
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4;
      if (top[i][0] < top[j][0]) continue;
      face([top[i], top[j], bottom[j], bottom[i]], lit ? '#d79c57' : i % 2 ? '#182739' : '#293d4c');
    }
    face(top, '#496075');
  }
  C.fillStyle = '#e3c28c';
  C.font = '11px monospace';
  C.fillText('住宅区  /  局部剖视', 12, h - 12);
}

let patient = { hp: 63, up: 200, poison: true, arm: true },
  timer = 0;
function health() {
  let p = patient;
  return (
    '<div class="line"><b>HP　' +
    p.hp +
    ' / 100</b><em>' +
    p.up +
    ' UP</em></div><div class=track><div style="width:' +
    p.hp +
    '%"></div></div><small>' +
    ([p.poison ? '中毒' : '', p.arm ? '左臂缺失' : ''].filter(Boolean).join('　·　') || '状态正常') +
    '</small>'
  );
}
function confirmCare(j) {
  let done = [patient.hp === 100, !patient.poison, !patient.arm][j];
  modal(
    city[10][5].split('|')[j],
    '<div class=status>' +
      health() +
      '</div>' +
      (done ? '<p>当前无需此项治疗。</p>' : '<button class=primary onclick="treat(' + j + ')">确认模拟治疗</button>'),
  );
}
function treat(j) {
  if (timer || [patient.hp === 100, !patient.poison, !patient.arm][j]) return;
  shade.hidden = true;
  scan = performance.now();
  $('#inside').inert = true;
  $('#vitals').innerHTML =
    '<div class=line>正在扫描 · ' +
    city[10][5].split('|')[j].split('　')[0] +
    '</div><div class=track><div class=progress></div></div>';
  dirty = true;
  run();
  timer = setTimeout(
    () => {
      timer = 0;
      scan = 0;
      patient.up -= [30, 20, 100][j];
      if (!j) patient.hp = 100;
      else if (j === 1) patient.poison = false;
      else patient.arm = false;
      $('#inside').inert = false;
      refreshHealth();
      dirty = true;
      run();
    },
    motion ? 1850 : 0,
  );
}
function refreshHealth() {
  $('#vitals').innerHTML =
    health() + '<button onclick="patient={hp:63,up:200,poison:true,arm:true};refreshHealth()">重置示例</button>';
}
function dispatchDemo() {
  modal(
    '三选一调度',
    '<p>模拟调度 · 点击候选世界，在星图上锁定目标。</p>' +
      ['潮汐档案馆', '白昼尽头', '失重列车'].map((s, i) => row(s, '模拟', 'lock(' + i + ')')).join(''),
  );
}
let target = -1;
function lock(n) {
  target = n;
  shade.hidden = true;
  $('#lock').textContent = '已锁定　/　' + ['潮汐档案馆', '白昼尽头', '失重列车'][n] + '　·　模拟';
  dirty = true;
  run();
}
function attachRoom(i) {
  room = i;
  cube = false;
  dirty = true;
  run();
  if (i === 10) {
    $('#actions p').insertAdjacentHTML('afterend', '<div id=vitals class=status></div>');
    refreshHealth();
  }
  if (i === 1)
    $('#actions p').insertAdjacentHTML(
      'afterend',
      '<button class=primary id=cubeButton onclick="showCube()">查看住宅区结构</button>',
    );
  if (i === 3) {
    $('#actions p').insertAdjacentHTML('afterend', '<small id=lock></small>');
    if (target >= 0) lock(target);
  }
}

window.onresize = () => {
  if (inside.hidden) home(filter);
};
switchMap(0);
settings();
