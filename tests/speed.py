"""How much work each action is for the server: time, database queries and size of the answer.
Run by run.py, alone: other visitors would count too."""
import re, statistics, time
from game import *

ROUNDS = 12
COUNTED = "'Com_select','Com_insert','Com_update','Com_delete','Com_replace','Com_lock_tables'"


def queries():
    return int(float(sql(f"select sum(variable_value) from information_schema.global_status where variable_name in ({COUNTED})")))


results = {}


def measure(name, action, before=None):
    action()  # warm up
    times, sizes, count = [], [], 0
    own = queries()
    own = queries() - own  # what the counting itself costs
    for _ in range(ROUNDS):
        if before:
            before()
        start = queries()
        t = time.perf_counter()
        answer = action()
        times.append((time.perf_counter() - t) * 1000)
        count += queries() - start - own
        sizes.append(len(answer))
        if "Fatal" in answer or "eX(" in answer.split("<script")[-1]:
            raise SystemExit(f"FAIL speed: {name} was refused: {answer[-200:]}")
    results[name] = {"ms": round(statistics.median(times), 1), "queries": round(count / ROUNDS, 1),
                     "bytes": round(statistics.median(sizes))}


walk, fight = login("Walkc"), login("Walkd")


def main(player, a, k=0, m=0, n=0):
    return raw("main2.php", l=player[0], p=player[1], a=a, k=k, m=m, n=n)


def battle(a):
    # the sign that proves New Fight came from the page
    m = "http://www.shimlar.org/"[int(sql(f"select fmt from Stats where Id={fight[0]}"))]
    return lambda: raw("battle4.php", l=fight[0], p=fight[1], a=a, k=0, m=m)


def place(x, y):
    sql(f"update Players set loc_zone=0,loc_x={x},loc_y={y} where Id={walk[0]}")


measure("page: game.php", lambda: http.open(BASE + "game.php").read().decode("latin-1"))
measure("log in", lambda: raw("main2.php", l="Walkclogin", p=PASSWORD, a="o", k="", m="", n=""))
walk = login("Walkc")
turn = [0]
def step():
    turn[0] += 1
    return main(walk, "m", 4 if turn[0] % 2 else 3)
measure("walk", step)
measure("refresh", lambda: main(walk, "rf"))
place(1, 3)
measure("shop", lambda: main(walk, "rf"))
place(2, 2)
measure("bank", lambda: main(walk, "b2"))
measure("read chat", lambda: raw("cx.php", l=walk[0], p=walk[1]))
measure("say", lambda: raw("scx.php", l=walk[0], p=walk[1], k=0, target="hello there"), forget_pace)
hit, new = battle("f"), battle("n")
def fresh_enemy():
    forget_pace(); new(); forget_pace()
def dead_enemy():
    forget_pace(); sql(f"update Stats set e_health=0 where Id={fight[0]}")
measure("new fight", new, dead_enemy)
measure("attack", hit, fresh_enemy)
measure("cast", battle("c"), fresh_enemy)
save("speed", results)
