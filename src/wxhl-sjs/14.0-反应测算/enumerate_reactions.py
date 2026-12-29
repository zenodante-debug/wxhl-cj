"""无限回廊 14.0 单段反应。Python 3.10+，不读取或修改存档。"""
from csv import DictWriter
from dataclasses import dataclass, replace
from itertools import product
from pathlib import Path

# UID 189 巅峰档区间中点（.5 向上），UID 360058，UID 76。
K = [0, 1, 2, 4, 7, 11]
MAIN = [0, 113, 163, 210, 330, 610]
SUB = [0, 60, 98, 143, 210, 350]
EVADE = [0, 135, 210, 530, 1125, 3000]
BONUS = [0, 5, 8, 11, 14, 18]
D20 = range(1, 21)
M = [0] + [50 + round(100*(d-1)/19) for d in D20]  # m × 100


@dataclass(frozen=True)
class Case:
    a: int  # 攻方人物阶
    d: int  # 守方人物阶
    atk: int  # 攻击属性修正
    agi: int  # 攻方 AGI 修正
    guard: int  # 防御属性修正
    ev: float
    skill: int  # 0 为普攻
    defense: int
    bonus: int
    faces: int  # 暴击骰面数
    crit: float
    buff: int = 100  # 防御专属检定百分数
    hit_buff: int = 100


def sample(d, a, secondary=False):
    return Case(a, d, (MAIN[a]-5)*K[a], (SUB[a]-5)*K[a],
                ((SUB if secondary else MAIN)[d]-5)*K[d], EVADE[d],
                a, d, BONUS[d], 6, [0, 1.5, 2, 2, 2.5, 2.5][a])


def evaluate(c, *, soften=False, target=85, interrupt_natural=False):
    # A B I 放大五倍，m 与百分比用整数，边界不使用浮点比较。
    A = 50 + c.atk*(5+c.skill)
    I = 50 + c.guard*(5+c.defense) + 5*c.bonus
    B = I + 25*c.defense
    # 备选规则只对防御生效，越阶至多消去一档位阶系数差。
    scale = K[c.a-1] if soften and c.a > c.d else K[c.a]
    full = half = n = oncrit = critfull = 0
    damage = saved = w_full = w_half = 0
    stop = useful = punish = 0
    normal_after = ult_after = cancelled = 0
    for x in D20:
        hit = x == 20 or (x != 1 and M[x]*(A+c.agi)*c.hit_buff >= c.ev*50000)
        weight = c.crit if x > 20-c.faces else 1
        G = target * M[x] * A
        # 防御仅统计已命中，攻击原骰同时决定暴击。
        if hit:
            for y in D20:
                n += 1
                damage += weight
                val = M[y]*B*c.buff*K[c.a]
                goal = G*scale
                success = y == 20 or (y != 1 and val >= goal)
                partial = not success and y != 1 and 10*val >= 7*goal
                full += success
                half += partial
                w_full += weight*success
                w_half += weight*partial
                saved += success + 0.5*partial
                if x > 20-c.faces:
                    oncrit += 1
                    critfull += success

        # 命中前声明打断。对每个攻骰等权枚举 400 对劣势骰。
        if c.skill:
            for u, v in product(D20, repeat=2):
                y = min(u, v)
                ok = M[y]*I*c.buff >= G
                if interrupt_natural and y in (1, 20):
                    ok = y == 20
                if ok:
                    stop += 1
                    useful += hit
                    cancelled += weight*hit
                    ult_after += 0.5*weight*hit
                elif x != 1:
                    punish += y == 1
                    take = weight*(1.30 if y == 1 else 1)
                    normal_after += take
                    ult_after += take

    assert 0 <= full+half <= n <= 380
    assert 0 <= useful <= stop <= 8000
    eff = (w_full + 0.5*w_half)/damage
    # 分母 = 未使用反应时的总量。防御枚举每个攻骰20次，打断400次。
    return dict(命中=n/400, 全效=full/n, 半效=half/n, 失败=(n-full-half)/n,
                暴击时全效=critfull/oncrit if oncrit else None,
                等伤兑现=saved/n, 伤害加权兑现=eff,
                招架格挡=0.5*eff, 卸力=0.4*eff, 闪烁=0.3*eff,
                试案保底格挡=0.25*(0.95+eff),
                打断成功=stop/8000 if c.skill else None,
                打断且原会命中=useful/8000 if c.skill else None,
                打断罚伤=punish/8000 if c.skill else None,
                断普通净减伤=1-normal_after/(20*damage) if c.skill else None,
                断大招净减伤=1-ult_after/(20*damage) if c.skill else None,
                试案取消失败惩罚断普通=cancelled/(20*damage) if c.skill else None,
                **{'全效组数': full, '半效组数': half, '命中组数': n})


def boss_cases():
    # Lv.60进本，常规主线首领，裸值按 UID 14。未强化银武、金防具4、金饰品2。
    for cr, offset, cap, pct in [(7,8,60,120),(8.5,12,70,125),(9.5,20,80,130)]:
        lv = min(round(60*1.2)+offset, cap)
        a = (lv+19)//20
        q = (lv-1)//5
        strength = (20+lv-1-q)*pct//100
        agility = (5+2*q)*pct//100
        gear = [11,4,4,4,4,5,5] if a == 3 else [17,7,7,7,7,8,8]
        job = 24 if a == 3 else 60
        atk = (strength+30+job+sum(gear)-5)*K[a]
        agi = (agility+10+job//2+sum(i//2 for i in gear)-5)*K[a]
        for mod in (572,820):
            c = replace(sample(3,a), atk=atk, agi=agi, guard=mod,
                        crit=1.5+0.5*(agility//20))
            yield f'常规首领CR{cr}', c, {}


def scenarios():
    yield from boss_cases()
    for d in range(1, 6):
        for a in range(1, 6):
            for side in (False, True):
                c = sample(d, a, side)
                for skill in (0, a):
                    yield ('副属性' if side else '主属性'), replace(c, skill=skill), {}
    for d, main in enumerate([58, 100, 148, 225], 1):
        # 精锐档主属性中点。为隔离主属性差固定 AGI 修正为主修正的约一半，低闪。
        for a, atk in [(d, main), (d+1, [0, 100, 148, 225, None][d])]:
            if atk:
                mod = (atk-5)*K[a]
                yield '精锐低闪', replace(sample(d,a), atk=mod, agi=mod//2,
                                          guard=(main-5)*K[d], ev=10), {}
    for d in range(1, 5):
        c = sample(d, d+1)
        yield '越阶只降G至70%', c, dict(target=70)
        yield '越阶防御消一档', c, dict(soften=True)
        yield '越阶打断自然骰', c, dict(interrupt_natural=True)
        yield '越阶只换技能阶', replace(c, skill=d), {}
        if d < 4:
            atk = ([0,100,148,225][d]-5)*K[d+1]
            yield '越阶顶配守精锐攻', replace(c, atk=atk, agi=atk//2), {}
    c = sample(3,3)
    yield '同阶只降G至70%', c, dict(target=70)
    yield '同阶打断自然骰', c, dict(interrupt_natural=True)
    for ev in (10, 900, 1300, 1800, 2200):
        yield '三阶改闪避', replace(c, ev=ev), {}
    for b in (6,16):
        yield '三阶改补正', replace(c, bonus=b), {}
    for t in (1,2):
        yield '三阶旧防技', replace(c, defense=t, bonus=BONUS[t]), {}
    for mod in (410, 615, 820, 1025):
        yield '三阶改守修正', replace(c, guard=mod), {}
    yield '娜塔莎对燕琉璃', Case(5,5,18524,4785,18480,7035.5,5,5,25,19,5.5,100,130), {}
    yield '娜塔莎对洛希尔', Case(5,5,18524,4785,16698,6851.5,5,5,25,19,5.5,100,130), {}
    for guard in (102, 294):
        for buff in (100,110):
            yield '伊芙琳对缇娅', Case(2,2,254,300,guard,235,2,2,8,8,3.2,buff), {}


def check():
    same = evaluate(sample(3,3))
    assert (same['全效组数'], same['半效组数'], same['命中组数']) == (240,81,380)
    assert abs(same['招架格挡']-0.344) < 1e-10
    up = evaluate(sample(3,4))
    assert (up['全效组数'], up['半效组数'], up['命中组数']) == (20,26,380)
    assert up['打断且原会命中'] == 4/8000
    # 极端高闪只中自然20。极端属性差仅守方自然20有效。
    edge = evaluate(replace(sample(3,5), ev=10**8))
    assert edge['命中'] == edge['全效'] == 0.05 and edge['半效'] == 0
    assert all(M[d]+M[21-d] == 200 for d in D20)


def main():
    check()
    rows = []
    for label,c,options in scenarios():
        r = evaluate(c, **options)
        if label == '娜塔莎对燕琉璃':
            assert (r['全效组数'],r['半效组数'],r['命中组数']) == (235,82,380)
        row = dict(样本=label, 守阶=c.d, 攻阶=c.a, 攻技阶普攻为0=c.skill, 防技阶=c.defense,
                   攻修正=c.atk, 攻敏修正=c.agi, 守修正=c.guard, 闪避=c.ev, 补正=c.bonus,
                   暴击率=f'{5*c.faces}%', 暴倍=c.crit, 守检定百分数=c.buff, 命中百分数=c.hit_buff)
        row.update({k: (v if k.endswith('组数') else f'{v:.4%}' if v is not None else '')
                    for k,v in r.items()})
        if label in ('娜塔莎对燕琉璃','娜塔莎对洛希尔','伊芙琳对缇娅'):
            # 只测指定攻击的防御窗口，不假设可以打断。
            for k in ('打断成功','打断且原会命中','打断罚伤','断普通净减伤','断大招净减伤',
                      '试案取消失败惩罚断普通'):
                row[k] = ''
        rows.append(row)
    out = Path(__file__).with_name('反应枚举明细.csv')
    with out.open('w', encoding='utf-8-sig', newline='') as f:
        writer = DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)
    print(f"{len(rows)} cases verified and exported")


if __name__ == '__main__':
    main()
