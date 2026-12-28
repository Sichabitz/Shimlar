"""What nobody may be able to do: 90 or so attacks on the game, and the pace of the fights. Run by run.py."""
import time
from concurrent.futures import ThreadPoolExecutor as Pool
from game import *

begin = now()
check = Checks()
Z, T = login("Zappa")
O, OT = login("Victor")
sql("""insert into Clans (cid,cname,cint) values (201,'Testers',0);
  insert into Kingdoms (kd_loc,kd_clan) values (1,201)""")


def status(path):
    return curl("-o", "/dev/null", "-w", "%{http_code}", "--path-as-is", BASE + path)


def chat(player, token, text):
    """one line, without the wait for who sends many"""
    forget_pace()
    return raw("scx.php", l=player, p=token, k=0, target=text)


def value(column, table, player):
    return sql(f"select {column} from {table} where Id={player}")


def ended(answer):
    """only 'your session has ended', nothing done"""
    last = answer[answer.rindex("<script"):]
    return "eX(92);" in last and "x1(" not in last


def enter(password, new=""):
    return raw("main2.php", l="Zappalogin", p=password, a="o", k=new, m="", n="")


IN = 'x0("'  # in the answer to a login that worked

# files that must not be there
for u in "login.htm toolz/modlist.php php_info.php zz_php.php !vitals.php q2.php error.php error2.php xbugz.php chat.php send.php test.php".split():
    check("gone: " + u, status(u) == "404", status(u))
for u in "updater.zip HostFileUpdater.zip logon.htm.save ChangeLog Thumbs.db donate/dxonaytorzz.inc .htaccess ../incz/auth.inc".split():
    check("blocked: " + u, status(u) in ("403", "404", "400"), status(u))

# playing as somebody else
for u, fields in (("main2.php", dict(a="b2", k=0, m=0, n=0)), ("battle4.php", dict(a="f", k=0, m=0)), ("cx.php", {}), ("scx.php", dict(k=0, target="hi"))):
    for what, l, p in (("no token", Z, ""), ("password as token", Z, PASSWORD), ("sql in token", Z, "' or 1=1 -- "),
                       ("someone else's id", O, T), ("sql in id", f"{Z} or 1=1", T), ("0x id", f"0x{Z}", T), ("random token", Z, "a" * 40)):
        t = raw(u, l=l, p=p, **fields)
        check(f"{u}: {what}", ended(t), t[-200:])
raw("battle4.php", referer=False, l=O, p="x", a="f", k=0, m=0)
check("a forged request does not ban", value("banned", "Players", O) == "0")
for l in ("' or 1=1 -- ", "Zappalogin' -- ", "\\", 'x" or "1"="1'):
    t = raw("main2.php", l=l, p=PASSWORD, a="o", k="", m="", n="")
    check("login injection " + l, IN not in t, t[-200:])
check("arrays as input", IN not in curl("-H", "Referer: " + BASE, "-d", "l[]=1&p[]=2&a[]=o", BASE + "main2.php"))

# injection in every field of every action
BAD = ["1 or 1=1", "sleep(3)", "1)or(sleep(3)", "(select password from Players limit 1)", "1 union select 1", "0,gold=999999999", "1;",
       "`x`", "1.5", "-1", "1e9", "99999999999999999999", "", "NaN"]
ACTIONS = "m t h1 h2 h3 h5 h6 h7 h8 b b2 w w2 x i r a v u s k1 k2 k3 e q1 q2 q he nc gp pr my ta c1 c2 c3 c4 c5 c6 c7 d1 d2 d3 d4 d5 d6 d7 rf zz".split()


def fuzz(job):
    a, field, x = job
    f = ["1", "1", "1"]
    f[field] = x
    start = time.time()
    return job, raw("main2.php", l=Z, p=T, a=a, k=f[0], m=f[1], n=f[2]), time.time() - start


with Pool(8) as pool:
    answers = list(pool.map(fuzz, [(a, i, x) for a in ACTIONS for i in (0, 1, 2) for x in BAD]))
cut = [job for job, t, s in answers if not t.rstrip().endswith("</script>")]
check(f"{len(answers)} bad requests: complete pages", not cut, cut[:5])
check("bad requests: no sleep() ran", max(s for j, t, s in answers) < 2.9)
check("bad requests: no password hash shown", not any("$2y" in t for j, t, s in answers))
check("bad requests: no gold made", int(value("gold", "Stats", Z)) < 999999999)
sql(f"update Players set banned=0 where Id={Z}")
for a in ("n", "d", "f", "c", "n'"):
    for x in ("1 or 1=1", "(select password from Players limit 1)"):
        forget_pace()
        t = raw("battle4.php", l=Z, p=T, a=a, k=x, m="h")
        check(f"battle {a} {x}", t.rstrip().endswith("</script>") and "$2y" not in t, t[-200:])
sql(f"update Players set banned=0 where Id={Z}")
for u in ("ranks2.php?toplist=exp'", "claninfo.php?id=2+or+1=1", "clans.php?cx=a'+or+'1", "validate.php?u=1+or+1=1&nr=1111111111&t=x",
          "recover.php?u=1&t=%22%3E%3Cscript%3E"):
    t = curl(BASE + u)
    check("link " + u, "$2y" not in t and '"><script>' not in t, t[:200])

# chat: every answer is valid javascript and text stays text
TEXTS = ["it's \"quoted\" \\ back", "'); drop table chat1; -- ", "\\\\", "\\'", "</script><script>alert(1)</script>",
         "<img src=x onerror=alert(1)>", "&#39;);alert(1)//", "a" * 49 + " " + "'" * 140, "%27 `x` ${1}", "caf\xe9 \xfc", "/e '\"\\",
         "/m Richie, ' or 1=1 -- \\", "/last O'x", "/zone Kalist' or '1", "/tele x' or '1:1 or 1,2", "/pktag :pk: '", "/id Richie' or '1",
         "/ignlvl 5 or 1", "/buddya Richie' or '1", "/wed '", "/clandonate 1 or 1", "/setign Richie: 5 or 1", "/promote Richie' or '1 chat", "/demote '", "/mute Richie: 5 or 1", "/r '\\"]


def broken(answer):
    code = "\n".join(re.findall(r'<script language="javascript">(.*?)</script>', answer, re.S))
    r = subprocess.run(["node", "-e", 'try{new Function(require("fs").readFileSync(0,"latin1"))}catch(e){console.log(e.message)}'],
                       input=code.encode("latin-1"), capture_output=True)
    return r.stdout.decode()


for channel in (0, 8, 20):  # player, moderator, archwizard
    sql(f"update Players set channels={channel} where Id={Z}")
    said = [(x, chat(Z, T, x)) for x in TEXTS]
    with Pool(4) as pool:
        wrong = list(pool.map(lambda s: broken(s[1]) or "<img" in s[1] or s[1].count("</script>") > 2, said))
    check(f"chat as {channel}: answers", not any(wrong), [s[0] for s, w in zip(said, wrong) if w])
    t = raw("cx.php", l=O, p=OT)
    check(f"chat as {channel}: what others get", not broken(t) and "<img" not in t, t[-300:])
sql(f"update Players set channels=0 where Id={Z}; update Players set channels=0,mhd=0,jhd=0,banned=0,loc_zone=0 where Id={O}")
t = curl("-H", "Referer: " + BASE, "-b", "pIgnore=');alert(1)//", "-d", f"l={Z}&p={T}&k=0&target=/pignore Richie", BASE + "scx.php")
check("script in a cookie", "alert(1)" not in t, t[-200:])
sql(f"update Players set name='J.NicoletteCanne' where Id={Z}")
raw("scx.php", l=Z, p=T, k=0, target="/jae")
check("the /jae backdoor is gone", value("channels", "Players", Z) == "0")
sql(f"update Players set name='Zappa' where Id={Z}")

# who makes moderators: archwizards only, and never another archwizard
def rank(text, start, own=20):
    """what Victor is after the command, and the answer"""
    sql(f"update Players set channels={own} where Id={Z}; update Players set channels={start} where Id={O}; delete from Modactions; delete from Messages")
    t = chat(Z, T, text)
    return int(value("channels", "Players", O)), t[t.rindex("xA("):], int(sql("select count(*) from Modactions where mfrom='Zappa' and mtarget='Victor'"))


for text, start, own, end in (
        ("/promote Victor chat", 0, 20, 10), ("/promote victor RP", 0, 12, 11), ("/promote Victor rp", 10, 20, 11), ("/demote Victor", 10, 20, 0), ("/demote Victor", 11, 12, 0),
        ("/promote Victor chat", 0, 0, 0), ("/promote Victor chat", 0, 10, 0), ("/promote Victor chat", 0, 11, 0), ("/demote Victor", 10, 10, 10), ("/demote Victor", 10, 0, 10),
        ("/promote Victor", 0, 20, 0), ("/promote Victor arch", 0, 20, 0), ("/promote Victor 20", 0, 20, 0), ("/promote", 0, 20, 0), ("/demote", 10, 20, 10),
        ("/promote Victor chat", 20, 20, 20), ("/demote Victor", 20, 20, 20), ("/demote Victor", 12, 20, 12), ("/promote Victor chat", 66, 20, 66), ("/demote Victor", 66, 20, 66),
        ("/promote Victor chat", 8, 20, 8), ("/promote Victor chat", 10, 20, 10), ("/demote Victor", 0, 20, 0), ("/promote Nobodyhere chat", 0, 20, 0)):
    is_now, said, logged = rank(text, start, own)
    check(f"{text} by {own}, was {start}", is_now == end and logged == (start != end) and 'xA("x")' not in said, (is_now, logged, said))
sql(f"update Players set banned=100 where Id={O}")
check("/promote: nobody who is banned", rank("/promote Victor chat", 0)[0] == 0)
sql(f"update Players set banned=0 where Id={O}")
rank("/promote Zappa chat", 0)
check("/promote: not oneself", value("channels", "Players", Z) == "20")
rank("/promote Victor chat", 0)
t = raw("cx.php", l=O, p=OT)
check("/promote: the player is told", "made you a chat moderator" in t, t[-400:])
sql(f"update Players set channels=0 where Id in ({Z},{O}); delete from Modactions; delete from Messages")

# the same gold given eight times at once
forget_pace()
sql(f"update Stats set clan=201,banked=1000 where Id={Z}; update Kingdoms set kd_gold=0")
with Pool(8) as pool:
    list(pool.map(lambda _: raw("scx.php", l=Z, p=T, k=0, target="/clandonate 1000"), range(8)))
check("gold is given once", (value("banked", "Stats", Z), sql("select kd_gold from Kingdoms")) == ("0", "1000"))
sql(f"update Stats set clan=0 where Id={Z}")

# gold and items when much happens at the same moment: nothing may be doubled, and nothing lost
C, CT = login("Chatty")
D, DT = login("Listen")
rich, names = [(Z, T), (O, OT), (C, CT), (D, DT)], ["Zappa", "Victor", "Chatty", "Listen"]
everybody = ",".join(str(i) for i, t in rich)
sql(f"""update Players set loc_zone=0,loc_x=2,loc_y=2,channels=0,banned=0 where Id in ({everybody});
  update Stats set gold=1000,banked=1000000,health=100,tstatus=0,clan=if(Id={Z},201,0) where Id in ({everybody}); update Kingdoms set kd_gold=0""")
gold_now = lambda: int(sql(f"select sum(gold+banked)+(select kd_gold from Kingdoms where kd_loc=1) from Stats where Id in ({everybody})"))
before, until = gold_now(), time.time() + 5


def trader(n):
    (i, t), k, busy = rich[n % 4], n, 0
    while time.time() < until:
        k += 1
        a, x, y = [("b2", 0, 0), ("x", 7, names[(n + k) % 4]), ("w", 50, 0), ("rf", 0, 0), ("b", 20, 0), ("w2", 0, 0), ("x", 3, names[(n + 1) % 4])][k % 7]
        busy += "too busy" in raw("main2.php", l=i, p=t, a=a, k=x, m=y, n=0)
        if n % 4 == 0:
            chat(i, t, "/clandonate 5")
    return k - n, busy


with Pool(12) as pool:
    done = list(pool.map(trader, range(12)))
check(f"{sum(k for k, b in done)} times bank and transfers at once: no gold made or lost", gold_now() == before, (before, gold_now()))
check("bank and transfers at once: nobody was refused", not sum(b for k, b in done), done)
check("bank and transfers at once: they did go through", int(sql("select kd_gold from Kingdoms where kd_loc=1")) > 0
      and int(sql(f"select count(*) from Messages where msgtype=21 and pto in ({everybody})")) > 0)
SWORD, wrong, ways = 1010000, [], set()
for turn in range(12):
    sql(f"""update Inventory set i1=0,i2=0,tradex=0,rhand=0,lhand=0,spellone=0,spelltwo=0,armor=0,accx=0,checked=0 where Id in ({Z},{O});
      update Inventory set i1={SWORD} where Id={Z}; update Stats set gold=0,banked=1000 where Id in ({Z},{O}); delete from Market""")
    raw("main2.php", l=Z, p=T, a="k2", k=0, m="Victor", n=100)
    offer = sql(f"select tid from Market where tfrom={Z}")
    jobs = [(O, OT, "k3", offer), (Z, T, "s", 0)] * 4
    with Pool(8) as pool:
        list(pool.map(lambda j: raw("main2.php", l=j[0], p=j[1], a=j[2], k=j[3], m=0, n=0), jobs if turn % 2 else jobs[::-1]))
    swords = int(sql(f"select sum((i1={SWORD})+(i2={SWORD})) from Inventory where Id in ({Z},{O})"))
    # sold to the shop, or traded for 100
    sold, paid = int(value("gold", "Stats", Z)), 1000 - int(value("banked", "Stats", O))
    ways.add("sold" if sold else "traded")
    if (swords, sold > 0, paid) not in ((1, False, 100), (0, True, 0)) or sold > 100 or int(value("banked", "Stats", Z)) != 1000 + paid:
        wrong.append((swords, sold, paid))
check(f"an item sold and traded at once goes one way ({' and '.join(sorted(ways))})", not wrong, wrong)
sql(f"update Stats set clan=0 where Id={Z}; delete from Messages; delete from Market")

# pace of the fights: one player cannot get ahead by sending many at once, and nobody else waits for it
forget_pace()
sql("update Players set loc_zone=0,loc_x=5,loc_y=3 where name in ('Walka','Walkd')")
A, B = login("Walka"), login("Walkd")


def hit(player):
    t = raw("battle4.php", l=player[0], p=player[1], a="f", k=0, m="")
    return time.time(), 'xX("' in t.split("<script")[-1]


start = time.time()
with Pool(14) as pool:
    many = [pool.submit(hit, A) for _ in range(12)]
    other = pool.submit(hit, B)
    many = sorted(t for t, done in (m.result() for m in many) if done)
gaps = [b - a for a, b in zip(many, many[1:])]
check("12 attacks at once: those of the next 3 seconds go through", 1 <= len(many) <= 5, len(many))
check("12 attacks at once: 1 second between them", all(0.85 < g < 1.5 for g in gaps), gaps)
check("nobody else waits", other.result()[0] - start < 1, other.result()[0] - start)

# passwords
check("a short new password is refused", "eX(5)" in enter(PASSWORD, "short"))
NEW = "n'ew \"pw\\ 9"
t = enter(PASSWORD, NEW)
check("change password", "mX(12)" in t and IN in t, t[-300:])
check("the old session has ended", ended(raw("cx.php", l=Z, p=T)))
check("the old password is refused", "eX(0)" in enter(PASSWORD))
check("the new password works", IN in enter(NEW))
k = php(f'print mailToken({Z},"recover",1);')
check("reset link: form", "newpw2" in raw("recover.php", u=Z, t=k))
check("reset link: only for its player", "not valid" in raw("recover.php", u=O, t=k, newpw="hacked-pass", newpw2="hacked-pass"))
check("reset link: works", "was changed" in raw("recover.php", u=Z, t=k, newpw=PASSWORD, newpw2=PASSWORD) and IN in enter(PASSWORD))
check("reset link: once", "not valid" in raw("recover.php", u=Z, t=k, newpw=PASSWORD, newpw2=PASSWORD))
check("reset does not tell who exists", raw("recover.php", cn="Zappa") == raw("recover.php", cn="Nobodyhere"))
sql(f"update Players set pstatus=0 where Id={Z}")
check("not validated: no login", "eX(68)" in enter(PASSWORD))
k = php(f'print mailToken({Z},"validate",1);')
raw(f"validate.php?u={Z}&t={'0' * 40}")
check("a wrong validation link does not ban", value("banned", "Players", Z) == "0")
check("the right one validates", "was validated" in raw(f"validate.php?u={Z}&t={k}") and IN in enter(PASSWORD))
t = inside("web", "php", "/var/www/shimlar/incz/setpassword.php", "Zappa").stdout
check("setpassword.php", IN in enter(t.split("password: ")[1].strip()), t)
with Pool(8) as pool:
    guesses = list(pool.map(lambda i: enter(f"wrong{i}"), range(16)))
check("guessing stops after 10", sum("eX(0)" in g for g in guesses) <= 10 and any("eX(93)" in g for g in guesses))
check("the victim plays on", value("banned", "Players", Z) == "0" and sql("select count(*) from Ipban") == "0" and not ended(raw("cx.php", l=O, p=OT)))
sql("delete from LoginFail")
r = inside("web", "sh", "-c", f"grep -rl '{PASSWORD}' /var/www/shimlar.com/logs | wc -l")
check("no passwords in the log files", r.stdout.strip() == "0", r.stdout)

# two creature hunts: the end of one is not the end of the other
reset_players()
sql("""delete from Hunts; insert into Hunts (bzone,bname,health,eq) values (0,'Testbeast',1,11100000),(1,'Otherbeast',9000000,11100000);
  update Zones set zhunt=1 where znum in (0,1);
  update Players set loc_zone=0,loc_x=5,loc_y=3 where name in ('Walka','Walkd'); update Players set loc_zone=1 where name='Richie';
  update Stats set status=999,e_health=1 where name in ('Walka','Walkd','Richie','Victor');
  update Players set loc_zone=2 where name='Victor'""")
A = login("Walka")
for _ in range(20):
    if sql("select zhunt from Zones where znum=0") == "0":
        break
    forget_pace()
    raw("battle4.php", l=A[0], p=A[1], a="f", k=0, m="")
check("the creature dies", sql("select zhunt from Zones where znum=0") == "0")
paid = lambda: sql("select concat_ws(' ',name,banked,status) from Stats where name in ('Walka','Walkd','Richie') order by name").split("\n")
check("only who fought this creature is paid", paid() == ["Richie 0 999", "Walka 100000 0", "Walkd 100000 0"], paid())
check("who is in a zone without a creature fights none, though there is another hunt", value("status", "Stats", O) == "0")
check("the other hunt goes on", sql("select zhunt from Zones where znum=1") == "1")
# the fight ends for who leaves the zone, or the creature of the next zone would pay them
C = login("Walkc")
way = sql("select concat_ws(' ',zone_p,zone_x,zone_y,zexit div 10,zexit mod 10) from Zones where znum=1").split()
gate = f"update Players set loc_zone=1,loc_x={way[3]},loc_y={way[4]} where Id={C[0]}; update Stats set status=999,gold=100000 where Id={C[0]}"
def go(a, k):
    raw("main2.php", l=C[0], p=C[1], a=a, k=k, m="", n="")
    return value("loc_zone", "Players", C[0]), value("status", "Stats", C[0])
sql(gate)
check("walking out of the zone ends the fight", go("m", 5) == (way[0], "0"))
sql(f"update Stats set status=999 where Id={C[0]}")
check("walking into a zone too", go("m", 6) == ("1", "0"))
sql(gate + f"; update Players set loc_x=(select zshrine div 10 from Zones where znum=1),loc_y=(select zshrine mod 10 from Zones where znum=1) where Id={C[0]}")
check("teleporting too", go("t", 2) == ("2", "0"))
sql(gate + f"; update Players set loc_x=2,loc_y=3 where Id={C[0]}")
check("walking inside the zone does not", go("m", 1) == ("1", "999"))

# many starts at the same time
most = "0"
for _ in range(5):
    sql("update Zones set zhunt=0")
    inside("web", "sh", "-c", "cd /var/www/shimlar/incz; for i in 1 2 3 4 5 6 7 8; do php huntgen.php now & done; wait")
    most = max(most, sql("select count(*) from Zones where zhunt>0"))
check("eight at once start one hunt", most == "1", most)

# new characters: a name and a login belong to one, however many ask for it at the same moment
def create(name, login_name, password=PASSWORD):
    return raw("create.php", newlogin=login_name, newpw=password, newpw2=password, newpl=name, maili="a@example.com", icanread="1", statusType="0")


# the characters made so far do not count for the limit per address
forget_new = lambda: sql("update Players set act_time=now()-interval 2 day; delete from LoginFail")
total = lambda where="1": int(sql(f"select count(*) from Players where {where}"))
forget_new()
with Pool(12) as pool:
    said = list(pool.map(lambda i: create("Twice", "Twicelogin"), range(12)))
check("a name is given once", total("name='Twice'") == 1 and sum('crp("' in t for t in said) == 1, total("name='Twice'"))
with Pool(12) as pool:
    list(pool.map(lambda n: create("Same" + n, "Samelogin"), "abcdefghijkl"))
check("a login name is given once", total("login='Samelogin'") == 1, total("login='Samelogin'"))
check("every character has its stats and inventory", sql("select count(*) from Players P left join Stats S on S.Id=P.Id left join Inventory I on I.Id=P.Id where S.Id is null or I.Id is null") == "0"
      and sql("select count(*) from Stats where Id=0") == "0")
forget_new()
had = total()
with Pool(12) as pool:
    said = list(pool.map(lambda i: create("Many" + chr(97 + i), f"Manylogin{i}"), range(26)))
check("20 new characters a day for one address", total() - had == 20 and sum("eX(94)" in t for t in said) == 6, total() - had)
forget_new()
check("and more the next day", 'crp("' in create("Nextday", "Nextdaylogin"))

# a reserved name is for who knows its password, which cannot be guessed
def reserve(name, password):
    hashed = php(f'print hashPassword("{password}");')
    sql(f"insert into Reservation values ('{name}','{hashed}','{name}login',10)")



reserve("Keeper", "right-one")
check("a reserved name: not with a wrong password", "eX(74)" in create("Keeper", "Keeperlogin", "wrong-one") and total("name='Keeper'") == 0)
check("a reserved name: not with another login", "eX(74)" in create("Keeper", "Otherlogin", "right-one") and total("name='Keeper'") == 0)
create("Keeper", "Keeperlogin", "right-one")
check("a reserved name: with the right one, and its rank", sql("select channels from Players where name='Keeper'") == "10")
forget_new()
reserve("Locked", "right-one")
with Pool(8) as pool:
    said = list(pool.map(lambda i: create("Locked", "Lockedlogin", f"wrong-one-{i}"), range(16)))
check("guessing for a reserved name stops after 10", sum("eX(74)" in t for t in said) <= 10 and any("eX(93)" in t for t in said), sum("eX(74)" in t for t in said))
create("Locked", "Lockedlogin", "right-one")
check("and then the right one does not help either", total("name='Locked'") == 0)
forget_new()
reserve("Mine", "right-one")
with Pool(8) as pool:  # the right password for one's own name, but no character made: the second one differs
    said = [raw("create.php", newlogin="Minelogin", newpw="right-one", newpw2="other-one", newpl="Mine", maili="a@example.com") if i % 5 == 4
            else create("Locked", "Lockedlogin", f"wrong-one-{i}") for i in range(20)]
check("knowing one reserved password does not allow more guesses", sum("eX(74)" in t for t in said) <= 10, sum("eX(74)" in t for t in said))
forget_new()
# from four addresses, as one address waits for itself
r = inside("web", "sh", "-c", f"""for n in a b c d e f; do for i in 1 2 3 4; do
  curl -s --interface 127.0.0.$i -d "newlogin=Race${{n}}login&newpw={PASSWORD}&newpw2={PASSWORD}&newpl=Race$n$n$i&maili=a@example.com" http://127.0.0.1/create.php & done; wait; done""".replace("$n$n$i", "$n$(echo $i | tr 1234 wxyz)"))
answers = re.findall(r'crp\("|eX\(\d+\)', r.stdout)
check("the same login from four addresses at once: one gets it, the others hear why", sorted(answers) == ['crp("'] * 6 + ["eX(73)"] * 18, answers)
forget_new()
# when it does not work, the reason is not that somebody was first
mine = sql("select last_ip from Players where name='Twice'")
sql(f"do get_lock(concat('shimlar_new_',md5('{mine}')),1)")
t = create("Waiting", "Waitinglogin")
sql(f"do release_lock(concat('shimlar_new_',md5('{mine}')))")
check("sign up while the address is busy: try again", "eX(95)" in t and "eX(94)" not in t and total("name='Waiting'") == 0, t[-200:])
sql("alter table Players add column extra int")
t = create("Broken", "Brokenlogin")
sql("alter table Players drop column extra")
check("sign up when the database refuses: try again", "eX(95)" in t and "eX(73)" not in t, t[-200:])
r = inside("web", "sh", "-c", "cd /tmp && php -d error_log= -d log_errors=1 -d display_errors=0 -r 'include \"/var/www/shimlar/incz/scripts.inc\"; scriptFiles(\"game\");'")
check("a script that is missing is in the error log", "inter8" in r.stderr + r.stdout, r.stderr[:200])
forget_new()

# an older database gets the same protection, but nobody loses a character for it
keys = "select index_name from information_schema.statistics where table_schema=database() and table_name='Players' and non_unique=0 and index_name<>'PRIMARY'"
for key in sql(keys).split():
    sql(f"alter table Players drop key `{key}`")
sql("update Players set name='Twice' where name='Nextday'")
ranks = lambda: sql("select group_concat(distinct index_name order by index_name) from information_schema.statistics where table_schema=database() and table_name='Stats' and index_name like 'rank%'")
check("a new database has the indexes of the top lists", ranks() == "rank_align,rank_gold,rank_lvl", ranks())
for key in ranks().split(",") if ranks() != "NULL" else []:
    sql(f"alter table Stats drop key {key}")
upgrade = lambda: inside("web", "php", "/var/www/shimlar/incz/upgrade.php", "apply")
unique = lambda: sql(keys.replace("index_name", "group_concat(column_name order by column_name)", 1))
r = inside("web", "php", "/var/www/shimlar/incz/upgrade.php")
check("upgrade.php without apply: tells about double names, changes nothing", "Twice" in r.stdout and unique() == "NULL", r.stdout)
r = upgrade()
check("upgrade.php: tells about double names and changes none", r.returncode == 0 and "Twice" in r.stdout and total("name='Twice'") == 2, r.stdout)
check("upgrade.php: does not call that up to date", "Up to date." not in r.stdout, r.stdout)
check("upgrade.php: the login is unique already", unique() == "login", unique())
create("Twice", "Thirdlogin")
check("a double name is not given a third time", total("name='Twice'") == 2, total("name='Twice'"))
sql("update Players set name='Nextday' where login='Nextdaylogin'")
r = [upgrade(), upgrade()]
check("upgrade.php: the indexes of the top lists", ranks() == "rank_align,rank_gold,rank_lvl", ranks())
check("upgrade.php: makes names unique, once", unique() == "login,name" and all(x.returncode == 0 and "Up to date." in x.stdout for x in r), (unique(), r[0].stdout, r[1].stderr))
sql("delete from Reservation")

# a moderator is not above an archwizard
php(f'setPassword({Z},"{PASSWORD}");setPassword({O},"{PASSWORD}");')  # the tests of the passwords changed them
Z, T = login("Zappa")
O, OT = login("Victor")
forget_pace()
check("/perma by a moderator does not ban an archwizard", [rank("/perma Victor", 20, own)[0] for own in (10, 11)] == [20, 20] and value("banned", "Players", O) == "0", value("banned", "Players", O))
check("and the moderator stays one", value("channels", "Players", Z) == "11")
check("/perma by a moderator does not ban a moderator", rank("/perma Victor", 10, 10)[0] == 10 and value("banned", "Players", O) == "0")
check("/perma by a moderator still mutes a player", rank("/perma Victor", 0, 10)[0] == 66)
sql(f"update Players set banned=0,channels=0,mhd=0,jhd=0,loc_zone=0 where Id in ({Z},{O}); delete from Messages; delete from Modactions")

# many messages at once
for what, line, count in (("chat lines", "hello", "select count(*) from chat1"), ("private messages", "/m Victor: hello", f"select count(*) from Messages where pto={O}")):
    forget_pace()
    sql("delete from chat1; delete from Messages")
    with Pool(8) as pool:
        said = list(pool.map(lambda i: raw("scx.php", l=Z, p=T, k=0, target=f"{line} {i}"), range(60)))
    check(f"60 {what} at once: about 10 get through", 8 <= int(sql(count)) <= 13, sql(count))
    check(f"60 {what} at once: the others are told", sum("Not so fast" in t for t in said) >= 45)
check("somebody else can talk meanwhile", "Not so fast" not in raw("scx.php", l=O, p=OT, k=0, target="me too"))
time.sleep(2.2)
check("and the same player a moment later", "Not so fast" not in raw("scx.php", l=Z, p=T, k=0, target="again"))
# no place to remember what somebody sent: slower for everybody, and not without any limit
forget_pace()
blocked = php(f'print sys_get_temp_dir()."/shimlar_chat_".md5(getcwd())."_{Z}";')
inside("web", "mkdir", blocked)
start = time.time()
t = raw("scx.php", l=Z, p=T, k=0, target="slowly")
check("chat without the file of the limit: it waits, and works", time.time() - start > 1.8 and "Not so fast" not in t, time.time() - start)
inside("web", "rmdir", blocked)
# /tmp is for everybody on the server: a link there must not make the game write in another file
for kind in ("chat", "fight"):
    forget_pace()
    inside("web", "sh", "-c", f"echo precious > /tmp/precious; chmod 666 /tmp/precious; ln -s /tmp/precious {blocked.replace('_chat_', f'_{kind}_')}")
    raw("scx.php", l=Z, p=T, k=0, target="linked") if kind == "chat" else raw("main2.php", l=Z, p=T, a="m", k=1, m=0, n=0)
    if kind == "fight":
        php(f'include "batx4.inc"; fightTurn({Z});')
    kept = inside("web", "cat", "/tmp/precious").stdout
    check(f"a link in the place of the {kind} file: nothing is written through it", kept == "precious\n", kept)
    inside("web", "rm", "-f", "/tmp/precious")
forget_pace()
sql("delete from chat1; delete from Messages")

# log out: the session is over on the server too
Z2, T2 = login("Zappa")
status_of = lambda t: ended(raw("cx.php", l=Z, p=t))
try:
    raw("logout.php", l=O, p=T2)
    check("nobody ends the session of somebody else", not status_of(T2))
    raw("logout.php", l=Z, p=T2)
except OSError as e:
    check("logout.php", False, e)
check("after Log out the token is worthless", status_of(T2))
check("another login of the same player goes on", not status_of(T))

# who is online, just after the hour
online = lambda ax: php(f"""mysql_query("set timestamp=unix_timestamp('2026-12-28 15:00:05')");
  mysql_query("start transaction"); mysql_query("update Players set ax_time='2026-01-01'");
  mysql_query("update Players set ax_time='{ax}' where Id={Z}"); print playersOnline(); mysql_query("rollback");""")
check("online: who did something a minute ago, across the hour", online("2026-12-28 14:59:05") == "1", online("2026-12-28 14:59:05"))
check("online: not who did something 3 minutes ago", online("2026-12-28 14:57:05") == "0")
r = inside("web", "sh", "-c", r"grep -rniE 'now\(\) *- *[a-z.]*ax_time' /var/www/shimlar")
check("no other list of online players subtracts times as numbers", not r.stdout, r.stdout)

# what the web server says and hides
root = os.path.dirname(HERE)
policy = lambda f: re.findall(r'Content-Security-Policy "(.*)"', open(os.path.join(root, f), encoding="latin-1").read())
check("the same script policy with and without Docker", policy("docker/apache.conf") and policy("docker/apache.conf") == policy("httpdocs/.htaccess"), policy("httpdocs/.htaccess"))
check("HTTPS is not demanded where there is none", "strict-transport" not in curl("-I", BASE + "index.htm").lower())
inside("web", "sh", "-c", "cd /var/www/shimlar/httpdocs && mkdir -p CVS .git && echo x > CVS/Root && echo x > .git/config")
for u in ("evil100_files/ranks2_files/CVS/Root", "CVS/Root", "CVS/", ".git/config"):
    check("blocked: " + u, status(u) == "404", status(u))
# what a browser keeps: a script for a year, as its address changes with what is in it
head = lambda path, *more: curl("-D", "-", "-o", "/dev/null", *more, BASE + path).lower()
SCRIPTS = {"game.php": "bg1 lnames2 cookies inter8 fdelay2", "gamenobg.php": "bg0 lnames2 cookies inter8 fdelay2", "justchat.php": "bg0 lnamesc interc cookies"}
for page, names in SCRIPTS.items():
    pages = [curl(BASE + page) for _ in range(60)]  # until 2026 one in 13 was different
    check(f"{page} is always the same", len(set(pages)) == 1, len(set(pages)))
    link = re.search(r'src="(script\.php\?[^"]+)"', pages[0])
    link = link[1].replace("&amp;", "&") if link else "script.php"
    files = [open(os.path.join(root, "httpdocs", n + ".js"), encoding="latin-1", newline="").read() for n in names.split()]
    text = curl(BASE + link)
    at = [text.find(f) for f in files]
    check(f"{page}: its scripts are all there, in order", -1 not in at and at == sorted(at), at)
    h = head(link, "--compressed")
    check(f"{page}: kept for a year, and compressed", "max-age=31536000" in h and "immutable" in h and "content-encoding: gzip" in h and "javascript" in h, h)
    h = head(link[:-1] + ("0" if link[-1] != "0" else "1"))
    check(f"{page}: another version is not kept", " 200 " in h and "no-cache" in h and "max-age=31536000" not in h, h)
for u in ("script.php", "script.php?g=../../incz/auth.inc", "script.php?g[]=game", "script.php?g=auth"):
    check("no script: " + u, status(u) == "404" and "function" not in curl("-g", BASE + u), status(u))
for u, age in (("phone.js?7", "max-age=31536000, immutable"), ("phone.css?5", "max-age=31536000, immutable"), ("12.css", "max-age=3600"), ("loginPage.js", "max-age=3600"), ("Shimlar1.jpg", "max-age=604800"), ("picz/snow.jpg", "max-age=604800")):
    check(f"kept: {u}", age in head(u), head(u))
check("pages are not kept", "max-age" not in head("game.php") + head("index.htm"))

check("nothing else is blocked", status("evil100_files/ranks2.htm") == "200")

# the scheduled tasks
for job in ("questgen", "huntgen", "mutegen", "clanfix", "db_stats"):
    r = inside("web", "sh", "-c", f"cd /var/www/shimlar/incz && php {job}.php")
    check(f"task {job}.php", r.returncode == 0 and "SQL error" not in r.stderr and "Fatal" not in r.stderr + r.stdout, r.stderr[-300:])
sql("update Zones set zhunt=0")
sql("delete from chat1")
for _ in range(2):  # the second time there already is one
    inside("web", "sh", "-c", "cd /var/www/shimlar/incz && php huntgen.php now")
check("huntgen.php starts one hunt", sql("select count(*) from Hunts H join Zones Z on Z.znum=H.bzone where Z.zhunt=1 and H.health>0") == "1")
check("and says so in the chat", sql("select count(*) from chat1 where msgtxt like 'warns:%'") == "1")
sql(f"update Stats set status=999,e_health=5 where Id={Z}")
hour = lambda: inside("web", "sh", "-c", "cd /var/www/shimlar/incz && php huntgen.php").stdout
early = "".join(hour() for _ in range(11))
check("the creature stays 11 hours", "has left" not in early and sql("select max(zhunt) from Zones") == "12", early)
check("and leaves after 12", "has left" in hour() and value("status", "Stats", Z) == "0"
      and sql("select count(*) from chat1 where msgtxt like 'reports:%has left%'") == "1")
found = [e for e in errors(begin) if "Column count doesn't match" not in e]  # that one was made above, on purpose
check("no SQL or PHP errors in the log", not found, found)
check.end("security")
