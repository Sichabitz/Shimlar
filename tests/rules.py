"""The rules of the game that were broken once: trades, items, duels, turns and bonuses. Run by run.py."""
from game import *

begin = now()
check = Checks()
A, AT = login("Walkc")
B, BT = login("Walkd")
PAIR = f"({A},{B})"
SWORD = 11200000


def act(who, action, k=0, m=0, n=0):
    i, t = who
    return raw("main2.php", l=i, p=t, a=action, k=k, m=m, n=n)


def fight(who, action, k=0, m=""):
    forget_pace()
    return raw("battle4.php", l=who[0], p=who[1], a=action, k=k, m=m)


def get(table, columns, player):
    return sql(f"select concat_ws(' ',{columns}) from {table} where Id={player}")


def place(player, zone, x, y):
    sql(f"update Players set loc_zone={zone},loc_x={x},loc_y={y} where Id={player}")


def bag(player, *items, worn=""):
    """only these items, nothing worn but what is said, like 'rhand=1'"""
    slots = ",".join(f"i{n + 1}={items[n] if n < len(items) else 0}" for n in range(30))
    sql(f"update Inventory set {slots},rhand=0,lhand=0,spellone=0,spelltwo=0,armor=0,accx=0,tradex=0,checked=0 where Id={player}")
    if worn:
        sql(f"update Inventory set {worn} where Id={player}")


def swords():
    return int(sql("select " + "+".join(f"sum(i{n}={SWORD})" for n in range(1, 31)) + f" from Inventory where Id in {PAIR}"))


SELLER, BUYER = (A, AT), (B, BT)


def offer():
    """Walkc offers a sword to Walkd for 100"""
    bag(A, SWORD)
    bag(B)
    sql(f"delete from Market; update Stats set lvl=1000,gold=1000000,banked=1000,tstatus=0,clan=0 where Id in {PAIR}")
    act(SELLER, "k2", 0, "Walkd", 100)
    return sql(f"select tid from Market where tfrom={A}")


# trades
tid = offer()
check("trade: the offer is there", tid and get("Inventory", "tradex", A) == "1", tid)
act(BUYER, "k3", tid)
check("trade: the item and the gold change hands", (swords(), get("Inventory", "i1", A), get("Inventory", "i1", B), get("Stats", "banked", A),
      get("Stats", "banked", B)) == (1, "0", str(SWORD), "1100", "900"))
check("trade: the offer is gone", sql("select count(*) from Market") == "0" and get("Inventory", "tradex", A) == "0")
tid = offer()
place(A, 16, 2, 1)
act(SELLER, "nc", 0)
check("reincarnation happened", get("Stats", "lvl", A) == "1")
check("reincarnation ends the offer", sql("select count(*) from Market") == "0")
act(BUYER, "k3", tid)
check("reincarnation: the item is not doubled", swords() == 1 and get("Stats", "banked", B) == "1000", swords())
for what, change in (("without its place", "tradex=0"), ("sold meanwhile", "i1=0"), ("another item there", "i1=1010000")):
    tid = offer()
    sql(f"update Inventory set {change} where Id={A}")
    had = swords()
    t = act(BUYER, "k3", tid)
    check(f"old offer, {what}: refused", "eX(27)" in t and swords() == had and get("Stats", "banked", A) == get("Stats", "banked", B) == "1000", t[-200:])
    check(f"old offer, {what}: removed", sql("select count(*) from Market") == "0")

# the house
reset_players()
sql(f"insert into Housing (hint,hint2,pname,h_loc) values ({A},null,'Walkc',11)")
place(A, 32, 1, 1)
bag(A, 1050000, 1060000, worn="rhand=1")
act(SELLER, "h2", 0)
check("house: what is worn stays", get("Inventory", "i1,rhand", A) == "1050000 1" and sql("select h1 from Housing where h_loc=11") == "0")
act(SELLER, "h2", 1)
check("house: other things can be stored", get("Inventory", "i2", A) == "0" and sql("select h1 from Housing where h_loc=11") == "1060000")
sql("delete from Housing where h_loc=11")

# taking off and putting on
WEAK = f"update Stats set lvl=1,str=20,dex=20,vit=20,ntl=20,wis=20,health=20 where Id={A}"
sql(WEAK)
for item, where in ((1360000, "rhand"), (1360000, "lhand"), (5360000, "spellone"), (5360000, "spelltwo"), (9360000, "armor"), (41000000, "accx")):
    bag(A, item, worn=where + "=1")
    t = act(SELLER, "q", 0)
    check(f"too weak for it: can be taken off, {where}", get("Inventory", where, A) == "0" and not re.search(r"eX\(\d", t), t[-200:])
    if where != "accx":
        t = act(SELLER, "q", 0)
        check(f"too weak for it: cannot be put on, {where}", get("Inventory", "rhand+lhand+spellone+spelltwo+armor", A) == "0" and "eX(47)" in t, t[-200:])
reset_players()
bag(A, 1010000, 1010000, 5010000, 5010000, 9010000, 41000000)
for n in range(6):
    act(SELLER, "q", n)
check("everything can be put on", get("Inventory", "rhand,lhand,spellone,spelltwo,armor,accx", A) == "1 2 3 4 5 6")
for n in range(6):
    act(SELLER, "q", n)
check("and taken off", get("Inventory", "rhand+lhand+spellone+spelltwo+armor+accx", A) == "0")

# the shop is at 1,3 and the magic tower at 4,4 in zone 17, which also sells accessories
sql(f"update Stats set gold=99999999999 where Id={A}")
for what, k, m, item in (("a sword", 1, 3, 1030000), ("armor", 9, 3, 9030000), ("an accessory", 41, 0, 41000000), ("a spell", 5, 3, 5030000)):
    for where, x, y in (("shop", 1, 3), ("tower", 4, 4), ("neither", 2, 3)):
        bag(A)
        place(A, 17, x, y)
        act(SELLER, "u", k, m)
        sells = where == ("tower" if k == 5 else "shop")
        check(f"{what} at {where}: {'sold' if sells else 'not sold'}", get("Inventory", "i1", A) == str(item if sells else 0), get("Inventory", "i1", A))

# duels
reset_players()
sql(f"update Stats set freelvl=1 where Id={A}; update Players set banned=0 where Id={A}; delete from Modactions")
answers = [fight(SELLER, "d", B) for _ in range(11)]
check("a duel with a level to take: only told so", all("eX(23)" in t for t in answers), answers[-1][-200:])
check("and no ban", get("Players", "banned", A) == "0" and sql("select count(*) from Modactions") == "0")


def duel(level, loser_level):
    """fame that Walkc wins and Walkd gets, both turn based"""
    reset_players()
    sql(f"""update Stats set tstatus=1,turns=500,fame=0,clan=0,pk_time='2020-01-01' where Id in {PAIR}; update Stats set lvl={level} where Id={A};
      update Stats set lvl={loser_level},str=1,dex=1,vit=1,ntl=1,wis=1,health=1 where Id={B}; delete from PKLog""")
    bag(A, 1010000, worn="rhand=1")
    bag(B)
    fight(SELLER, "d", B)
    for _ in range(20):
        fight(SELLER, "f")
        if get("Stats", "health", B) == "0":
            break
    return get("Stats", "fame", A), get("Stats", "fame", B)


fame = duel(1000, 1200)
check("turn based duel, winner of lower level: fame", fame == ("21000", "-15000"), fame)
fame = duel(1200, 1000)
check("turn based duel, winner of higher level: fame", fame == ("-1000", "2000"), fame)

# turns
reset_players()
sql(f"update Stats set tstatus=1,turns=500,fmt=0 where Id={A}")
t = fight(SELLER, "n", 0, "h")
check("turns: the screen shows what is left", "x10(499)" in t and get("Stats", "turns", A) == "499", t[-200:])

# clans
sql(f"""delete from Clans where cid=300; insert into Clans (cid,cname,cint,cleader,cpower) values (300,'Eagles',{A},'Walkc',10);
  update Stats set clan=300,tstatus=0 where Id in {PAIR}; delete from Messages""")
place(A, 16, 2, 2)
act(SELLER, "c2", "Walkd")
said = sql(f"select msgtxt from Messages where pto={B}")
check("the second leader is told of which clan", said.endswith("second leader of clan Eagles"), said)
sql(f"update Stats set clan=0 where Id in {PAIR}; delete from Clans where cid=300; delete from Messages")


def bonus(clan, kingdom):
    """what is added to the class of both weapons and both spells"""
    return php(f"""$cbonus={clan};$kd_misc={kingdom};$kd_tax=0;$clx=1;$dex=1;$wis=2;$wep_num=$wep2_num=$spell_num=$spell2_num=10;
      $chance_hit=$chance_hit2=$chance_spell=$chance_spell2=$tgt_chance_spell=$tgt_chance_spell2=50;
      include "battle/pvm3.inc"; print "$wep_num $wep2_num $spell_num $spell2_num";""")


for what, clan, kingdom, want in (("clan", 5, 0, "12 12 12 12"), ("weapons of the kingdom", 0, 2, "11 11 10 10"),
                                  ("spells of the kingdom", 0, 3, "10 10 11 11"), ("both of the kingdom", 0, 4, "11 11 11 11"), ("none", 0, 0, "10 10 10 10")):
    check(f"bonus, {what}: also for the second ones", bonus(clan, kingdom) == want, bonus(clan, kingdom))

# gems of turn based players: one of those they wear, a star better. Only the second gem of the left hand is one here
found = set(php("""ob_start();$tstatus=1;$max_gem=1;$Id=0;$pname="x";$rhand=1;$lhand=2;$spellone=$spelltwo=$armor=0;$all=array();
  for($turn=0;$turn<150;++$turn){$invlist=array_fill(0,30,0);$invlist[0]=1010000;$invlist[1]=1010500;$btlstr="";include "battle/gem.inc";$all[]=$gem_num;}
  ob_end_clean();print implode(" ",$all);""").split())
check("a gem of the left hand can be found again", "30" in found, sorted(found))


def gems(file, mine, tstatus, item):
    """what 300 gem drops say, how many gave no real gem, and whether the bag changed: it is full of this item"""
    return php(f"""ob_start();$tstatus={tstatus};$kd_mine={mine};$max_gem=1;$turns=5400;$Id=0;$pname="x";$rhand=$lhand=$spellone=$spelltwo=$armor=0;$said=array();$bad=0;$same=1;
      for($turn=0;$turn<300;++$turn){{unset($gem_num);$old=$invlist=array_fill(0,30,{item});$btlstr="";include "battle/{file}.inc";
      $said[$btlstr]=1;$kind=$invlist[0]%25;if($invlist[0]>=100||$kind<1||$kind>21)++$bad;if($invlist!==$old)$same=0;}}
      ob_end_clean();print implode("",array_keys($said))." $bad $same";""")


for who in (0, 1):
    for file, mine, says in [("gem", 0, "sd,")] + [("kdgem", n, "sm,") for n in range(1, 7)]:
        got = gems(file, mine, who, 0)
        check(f"{file}, mine {mine}, tstatus {who}: always a real gem", got == f"{says} 0 0", got)
        got = gems(file, mine, who, 1010000)
        check(f"{file}, mine {mine}, tstatus {who}: a full bag stays as it is and no gem is announced", got == "s, 300 1", got)
    # the Rare Elements Facility: any gem, with three or four stars
    low, high, other, kinds = map(int, php(f"""ob_start();$tstatus={who};$kd_mine=6;$turns=5400;$Id=0;$pname="x";$n=array(0,0,0);$kinds=array();
      for($turn=0;$turn<1500;++$turn){{$invlist=array_fill(0,30,0);$btlstr="";include "battle/kdgem.inc";
      $stars=intdiv($gem_num,25)+1;++$n[$stars==3 ? 0 : ($stars==4 ? 1 : 2)];$kinds[$gem_num%25]=1;}}
      ob_end_clean();print implode(" ",$n)." ".count($kinds);""").split())
    check(f"mine 6, tstatus {who}: all 21 gems, of three or four stars", other == 0 and kinds == 21 and 640 <= low <= 860, (low, high, other, kinds))


# the Zone Map tells the stars of the gems
shown = json.loads(re.search(r"gem_stars=(.*?);", open(os.path.join(HERE, "..", "httpdocs", "inter8.js"), encoding="latin-1").read())[1])
for zone in range(1, 8):
    found = list(map(int, php(f"""ob_start();$tstatus=0;$max_gem={zone};$Id=0;$pname="x";$n=array(0,0,0,0);
      for($turn=0;$turn<10000;++$turn){{$invlist=array_fill(0,30,0);$btlstr="";include "battle/gem.inc";++$n[intdiv($gem_num,25)];}}
      ob_end_clean();print implode(" ",$n);""").split()))
    want = shown[zone] + [0] * (4 - len(shown[zone]))
    check(f"max_gem {zone}: the Zone Map tells the right stars", sum(want) == 100 and all(abs(f / 100 - w) < 2.5 and (f > 0) == (w > 0) for f, w in zip(found, want)), (found, want))


def drops(times, tstatus, bag):
    """how many of these shadow drops are The One Ring, and whether each got a place and the message for it"""
    return php(f"""ob_start();$tstatus={tstatus};$Id=0;$pname="x";$spec_axx=1;$rhand=1;$lhand=2;$spellone=3;$spelltwo=4;$armor=5;$rings=0;$good=1;
      for($turn=0;$turn<{times};++$turn){{$invlist=array_fill(0,30,{bag});$invlist[0]=$invlist[1]=1050000;$invlist[2]=$invlist[3]=5050000;$invlist[4]=9050000;
      $btlstr="";include "battle/shadow.inc";
      if(in_array(41250000,$invlist)){{++$rings;$good=$good&&$btlstr=="sa,"&&$invlist[5]==41250000&&$invlist[0]==1050000;}}}}
      ob_end_clean();print $rings." ".(int)$good;""").split()


for who in (0, 1):
    rings, good = drops(16000, who, 0)
    check(f"The One Ring is 1 in 400 shadow drops, tstatus {who}", 20 <= int(rings) <= 60 and good == "1", (rings, good))
check("a full bag never loses it", drops(3000, 0, 1010000) == ["0", "1"])


def shadows(max_gem, tstatus, kills=2000, bonus=500):
    """shadow drops in so many kills, with a high bonus as they are rare"""
    return int(php(f"""ob_start();$tstatus={tstatus};$max_gem={max_gem};$Id=0;$pname="x";$lvl=30;$lastmon=3;$lastmonx=3;$loc_zone=12;$spec_exp=$spec_gold=1;$tbfactor=1;$found=0;
      $spec_axx=1;$rhand=1;$lhand=2;$spellone=3;$spelltwo=4;$armor=5;
      for($turn=0;$turn<{kills};++$turn){{$invlist=array_fill(0,30,0);$invlist[0]=$invlist[1]=1050000;$invlist[2]=$invlist[3]=5050000;$invlist[4]=9050000;
      $drop_bonus={bonus};$e_health=0;$btlstr="";include "battle/pvm4.inc";if(preg_match("/^s[iaurp],/",$btlstr))++$found;}}
      ob_end_clean();print $found;"""))


for who in (0, 1):
    found = [shadows(gem, who) for gem in (1, 2, 3)]
    check(f"shadow drops from max_gem 2, tstatus {who}", found[0] == 0 and found[1] > 0 and found[2] > 0, found)
# (3+72)/7500 is 1 in 100, less the 1 in 20 kills that give a gem instead: about 190 in both
for what, gem, kills in (("3 in 7500", 3, 20000), ("twice that in the Lair", 7, 10000)):
    found = shadows(gem, 0, kills, 72)
    check(f"shadow drop rate, {what}", 135 <= found <= 245, found)
lists = [re.search(r"acc_list=new Array\((.*?)\);", open(os.path.join(HERE, "..", "httpdocs", f), encoding="latin-1").read())[1]
         for f in ("lnames2.js", "lnamesc.js", "statcalc.htm")]
check("the same accessory names everywhere", len(set(lists)) == 1 and lists[0].split(",")[24:] == ['"Huggle"', '"The One Ring"'], lists)

# what is new in the game
t = raw("scx.php", l=A, p=AT, k=0, target="/updates")
check("/updates gives the link", "<a href='/updates.php' target='_blank'>" in t[t.rindex("xA("):], t[-200:])
page = curl(BASE + "updates.php")
days = [datetime.datetime.strptime(d, "%d %B %Y") for d in re.findall(r"<h3>(.*?)</h3>", page)]
check("updates.php: the newest day first, and something for each", days and days == sorted(set(days), reverse=True)
      and all("<li>" in d for d in page.split("<h3>")[1:]) and page.rstrip().endswith("</html>"), page[-300:])

reset_players()
sql(f"delete from Messages; delete from Market; delete from Modactions; update Stats set turns=1080,fame=0,clan=0 where Id in {PAIR}")
wrong = errors(begin)
check("no SQL or PHP errors in the log", not wrong, wrong)
check.end("rules")
