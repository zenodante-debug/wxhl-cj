"""只读试算。用 Python 3.10+ 运行，无外部依赖。假设见同版《战斗修订说明》。"""
import json
import re
from collections import Counter
from math import ceil, floor
from pathlib import Path
from random import Random

BOOK = Path(__file__).resolve().parents[1] / "13.1-战斗修订版.json"
ENTRIES = json.loads(BOOK.read_text(encoding="utf-8"))["entries"]
RANK = (151, 152, 155, 60, 67, 154, 153, 82, 143, 144)
PRIORITY = (153, 152, 60, 155, 154, 143, 67, 144, 82)
PASSES = (1, .7, .5, .35, .35, .35, .35, .35)
LIMIT = .30


def card(uid):
    entry = ENTRIES[str(uid)]
    text = entry["content"]
    panel = next(line for line in text.splitlines() if "面板终值" in line)
    mods = next(line for line in text.splitlines() if "实际与修正" in line)

    def stat(name):
        return int(re.search(r"\b" + name + r": (\d+)", panel)[1])

    strength, agi, con, per = map(int, re.findall(r"修正(\d+)\)", mods))
    return dict(name=entry["comment"].removesuffix("角色构筑"), hp=stat("HP"),
                turns=stat("行动次数"), defense=stat("防御"), td=stat("常驻真实防御"),
                extra=float(re.search(r"减伤率额外加成: (.*?)%", text)[1]) / 100,
                strength=strength, agi=agi, con=con, per=per)


C = {k: card(k) for k in RANK}
H = {k: C[k]["hp"] for k in RANK}


def m(face):
    return round(.5 + (face - 1) / 19, 2)


def armor(k, old=False, pierce=0, physical=1):
    b = C[k]
    ordinary = (b["defense"] - b["td"]) * physical
    # 这两组试算的穿甲都已到70%。
    defense = max(0, ordinary - pierce) * .30 + b["td"]
    return max(.10 if old else .01, 100 / (100 + defense) * (1 - b["extra"]))


def damage(k, normal, ps=1, q=1, shield=0, true=0):
    """单段，normal 已含被动防御。本脚本中的分剑不带碎盾或穿盾。"""
    impact = max(0, ceil((normal * q + true) * ps) - C[k]["td"])
    absorbed = min(shield, impact)
    spill = impact - absorbed
    if not spill:
        return 0, absorbed
    x = spill * (normal + true) / (normal * q + true)
    b = LIMIT * H[k] * ps
    return floor(spill * b / (b + x)), absorbed


def guard(face, value, target):
    if face == 1:
        return 1
    if face == 20 or value >= target:
        return .5
    return .75 if value >= target * .70 else 1


def hammer(index):
    strength = C[144]["strength"]
    weapon = ceil(((615 + 100 * 20) * 3 + strength) * 9.5)
    active = ceil(5.8 * strength * 3) if index == 0 else 0
    passive = ceil(3.2 * strength)
    stacks = min(5, (40 + 15 * index) // 20)
    buff = 2 + (.35 + .52 + .60 + .80 + .15 * stacks - 1) * .25
    return (weapon + active + passive) * 6 * buff


def duel():
    print("娜塔莎对其余九人，隔离护盾、代伤、特殊抗性与后续保护")
    for k in RANK[:-1]:
        raw = hammer(0)
        old = ceil(raw * armor(k, old=True)) - C[k]["td"]
        hits = [damage(k, raw * armor(k), q=q)[0] for q in (1, .8, .5)]
        total = sum(damage(k, hammer(i) * armor(k), p, .5 if not i else .8)[0]
                    for i, p in enumerate(PASSES[:7]))
        print(C[k]["name"], "旧", old, "新/抱架/减半", hits, "首防后抱架七击", total)

    a, b = C[144], C[151]
    outcome = Counter()
    old_count = 0
    for roll in range(2, 21):
        j = m(roll) * (10 + 2 * a["strength"])
        before = (j + m(roll) * .2 * a["agi"]) * 1.30
        for face in range(1, 21):
            value = m(face) * (60 + 2 * b["per"])
            old_count += value >= before
            outcome[guard(face, value, .85 * j)] += 1
    print("剑三·无我，旧版按原数值式成功", old_count, "新版全效/半效/失败",
          outcome[.5], outcome[.75], outcome[1])


def trial(seed, lock=True, cost=6, share=98):
    """每个对手每个Turn施加一笔直伤上界，替代完整选招。只随机先攻与出剑相关检定。"""
    rng = Random(seed)

    def die():
        return rng.randint(1, 20)

    hp = H.copy()
    shields = dict.fromkeys(RANK, 0)
    protected = dict.fromkeys(RANK, 0)
    lives = {k: 1 for k in (152, 60, 154, 155)}
    rescue = {67, 143, 153}
    river = 2
    steel = -2
    mana = 337419
    source = 3000
    per = C[151]["per"]
    capacity = floor(per * .10)
    sword = (ceil(((1025 + 2000) * 3 + per) * 15) + 6 * per)
    raw = sword * 5.5 * (2 + (.4 + .28 + .6 + .3 + .8 - 1) * .25)

    def live():
        return [k for k in PRIORITY if hp[k] > 0]

    def hurt(x, count):
        nonlocal source
        taken = min(x * (share if count >= 2 else 50) // 100, source * capacity)
        source -= ceil(taken / capacity)
        hp[151] = max(0, hp[151] - (x - taken))

    def heal(k, amount):
        if hp[k] > 0:
            hp[k] = min(H[k], hp[k] + floor(amount))

    def shield(k, amount):
        if hp[k] > 0:
            shields[k] += floor(amount)

    def save(k):
        nonlocal river
        if hp[k] > 0:
            return
        if k in rescue:
            rescue.remove(k)
            protected[k] = rd
            hp[k] = 1
            if k == 153:
                heal(k, H[k] * .25)
        elif k == 155 and river:
            river -= 1
            hp[k] = floor(H[k] * .30)
        elif lives.get(k, 0) > 0:
            lives[k] -= 1
            hp[k] = 1

    order = sorted(RANK, key=lambda k: (m(die()) * (C[k]["agi"] + 10), C[k]["agi"]),
                   reverse=True)
    shield(152, 2 * H[152])
    shield(67, H[67] * .40 * 1.30)
    for rd in range(1, 8):
        locked = lock and rd == 2
        if rd == 4:
            shields[152] = max(shields[152], 2 * H[152])
        shield(152, .05 * H[152])
        shield(60, 1.2 * C[60]["per"])
        shield(155, .1 * H[155])
        for k, fraction in [(155, .10), (154, .08), (153, .05), (143, .30)]:
            heal(k, H[k] * fraction)
        for k, fraction in [(67, .25), (143, .35)]:
            if hp[k] == 1 and protected[k] == rd - 1:
                heal(k, H[k] * fraction)

        reacted = set()
        for pidx, ps in enumerate(PASSES, 1):
            for k in order:
                if not hp[k] or pidx > C[k]["turns"]:
                    continue
                if k != 151:
                    # 加百列按首轮免死、次轮全回复、第三轮群疗的固定顺序出手。
                    if pidx == 1:
                        if k == 153:
                            for t in live():
                                if rd == 1:
                                    lives[t] = lives.get(t, 0) + 1
                                if rd == 2:
                                    heal(t, H[t])
                                    shield(t, H[153] * 1.25)
                                if rd == 3:
                                    heal(t, 5 * C[153]["per"] * 1.25)
                        if k == 67 and rd <= 4:
                            shield(k, H[k] * .30 * 1.30)
                        if k == 154 and rd == 1:
                            shield(k, 5.5 * C[k]["per"])
                        if k in (82, 144, 154) and rd == 2:
                            protected[k] = rd
                    if not locked:
                        hurt(ceil(H[151] * LIMIT * ps), len(live()))
                    if not hp[151]:
                        return rd, pidx, 0, source, len(live())
                    continue

                targets = [t for t in live() if protected[t] < rd][:1 + source // cost]
                if not targets:
                    continue
                source -= (len(targets) - 1) * cost
                for t in targets:
                    b = C[t]
                    bypass = m(die()) * (10 + floor(b["con"] * .85)) < per + 110
                    roll = die()
                    if roll == 1 or (t == 152 and rd in (2, 3) and roll != 20):
                        continue
                    ratio = 1 if bypass else armor(t, pierce=80, physical=.7 if t == 60 else 1)
                    q = .80
                    if t not in reacted:
                        reacted.add(t)
                        if t in (67, 144, 154, 155):
                            target = .85 * m(roll) * (10 + per)
                            face = die()
                            mod = b["con" if t in (67, 144) else "per"]
                            q = guard(face, m(face) * (60 + 2 * mod), target)
                        elif t in (60, 152, 143):
                            shield(t, {60: 6 * b["per"], 152: 5.8 * b["per"],
                                       143: 5.8 * b["con"]}[t])
                            q = 1
                        elif t == 82:
                            q = .6
                    n, absorbed = damage(t, raw * ratio, ps, q, shields[t])
                    shields[t] -= absorbed
                    if t == 60:
                        offset = min(mana // 2, floor(n * .35))
                        mana -= 2 * offset
                        n -= offset
                    if t == 143:
                        n = min(n, floor(.2 * H[t]))
                    if t == 144 and n > H[t] * .1 and rd >= steel + 2:
                        shield(t, 2 * b["con"])
                        steel = rd
                    n = min(hp[t], n)
                    count = len(live())
                    hp[t] -= n
                    if not locked and ((t == 82 and q == .6) or (t == 155 and rd <= 2)):
                        hurt(n // 2, count)
                    save(t)
                    if not hp[151]:
                        return rd, pidx, 0, source, len(live())
                if not live():
                    return rd, pidx, hp[151], source, 0

        if rd == 2:
            for t in PRIORITY:
                lives[t] = min(lives.get(t, 0), int(t in (152, 60, 154)))
    return rd, pidx, hp[151], source, len(live())


def main():
    assert set(PRIORITY) == set(RANK[1:])
    assert sum(C[k]["turns"] for k in PRIORITY) == 61
    assert damage(151, 0, true=300000) == damage(151, 0, true=300000, q=.5)
    assert damage(151, 0, true=300000)[0] == 22669
    assert damage(151, 0, true=350)[0] == 0
    assert damage(151, 0, true=1350, shield=1000) == (0, 1000)
    assert 0 < damage(151, 100000, q=.5)[0] < damage(151, 100000)[0]
    duel()
    print("种子13，第几回合、第几Pass、燕剩余HP、剩余本源、剩余敌人数", trial(13))
    for label, options in [("初稿", dict(cost=8, share=95)), ("修订", {}),
                           ("修订且燕不用锁血", dict(lock=False))]:
        data = [trial(seed, **options) for seed in range(300)]
        wins = [rd for rd, _, health, _, enemies in data if not enemies and health > 0]
        print(label, "通过", len(wins), "/ 300，结束大回合分布", dict(sorted(Counter(wins).items())))


if __name__ == "__main__":
    main()
