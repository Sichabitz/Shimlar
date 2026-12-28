"""What the tests share: the test stack, its database, and requests to the game like the browser makes them.

Everything here goes to the stack that run.py starts on this computer. No address can be given on purpose:
these tests change and break things, so they must never reach a real game."""
import datetime, json, os, re, subprocess, threading, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
PROJECT = "shimlar-test"
PORT = int(os.environ.get("SHIMLAR_TEST_PORT", "8099"))
BASE = f"http://localhost:{PORT}/"
PASSWORD = "secret-pass"
# name: zone, x, y. Names without digits, as the game wants them.
PLAYERS = {"Walka": (0, 5, 3), "Walkb": (38, 2, 3), "Walkc": (10, 6, 9), "Walkd": (10, 6, 9),
           "Zappa": (16, 2, 2), "Victor": (0, 1, 1), "Richie": (0, 1, 1),
           "Chatty": (10, 6, 9), "Listen": (10, 6, 9)}
http = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def compose(*args, **kw):
    env = dict(os.environ, SHIMLAR_PORT=str(PORT))
    return subprocess.run(["docker", "compose", "-p", PROJECT, "-f", "docker-compose.yml", "-f", "tests/compose.yml", *args],
                          cwd=os.path.dirname(HERE), env=env, **kw)


def inside(service, *command):
    return subprocess.run(["docker", "exec", f"{PROJECT}-{service}-1", *command], capture_output=True, text=True)


_db = None


def sql(query):
    """The answer as text. One connection for all, as starting the client each time takes long."""
    global _db
    if not _db:
        _db = subprocess.Popen(["docker", "exec", "-i", f"{PROJECT}-db-1", "mariadb", "-ushimlar", "-pshimlar", "shimlar_game", "-N", "-n", "--force"],
                               stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="latin-1")
    _db.stdin.write(query.rstrip().rstrip(";") + ";\nselect 'end of answer';\n")
    _db.stdin.flush()
    lines = []
    while (line := _db.stdout.readline()) not in ("end of answer\n", ""):
        lines.append(line)
    answer = "".join(lines).strip()
    if not line or re.search(r"^ERROR \d+", answer, re.M):
        raise RuntimeError(f"{answer}\nin: {query}")
    return answer


def php(code):
    return inside("web", "php", "-r", 'chdir("/var/www/shimlar/incz");include "constvars.inc";init_dbx();' + code).stdout


def raw(path, referer=True, **fields):
    data = urllib.parse.urlencode(fields, encoding="latin-1").encode()
    r = urllib.request.Request(BASE + path, data, {"Referer": BASE + "game.php"} if referer else {})
    return http.open(r, timeout=30).read().decode("latin-1")


def curl(*args):
    return subprocess.run(["curl", "-s", "--noproxy", "*", *args], capture_output=True).stdout.decode("latin-1")


def login(name, password=PASSWORD):
    """(Id, session token) of a character"""
    t = raw("main2.php", l=name + "login", p=password, a="o", k="", m="", n="")
    m = re.search(r'x0\("[^"]*","([0-9a-f]{40})"', t)
    if not m:
        raise RuntimeError(f"{name} cannot log in: {t[-200:]}")
    return int(sql(f"select Id from Players where name='{name}'")), m[1]


def create_players():
    """Through the form of the game"""
    for name in PLAYERS:
        raw("create.php", newlogin=name + "login", newpw=PASSWORD, newpw2=PASSWORD, newpl=name, maili="a@example.com",
            icanread="1", statusType="0")
    have = sql("select count(*) from Players")
    if have != str(len(PLAYERS)):
        raise RuntimeError(f"{len(PLAYERS)} characters created, {have} in the database")


def reset_players():
    """Strong enough to win every fight, in their places, nothing said, nothing earned"""
    for name, (zone, x, y) in PLAYERS.items():
        sql(f"""update Players set loc_zone={zone},loc_x={x},loc_y={y} where name='{name}';
          update Stats set lvl=1000,str=9000000,dex=9000000,vit=9000000,ntl=9000000,wis=9000000,health=9000000,
          exp=0,gold=0,banked=0,freelvl=0,tstatus=0,e_health=0,status=0 where name='{name}'""")
    sql("delete from chat1; delete from chat2; delete from chat3; delete from LoginFail")
    forget_pace()


_web = None
_one = threading.Lock()


def forget_pace():
    """The next fight action or chat line does not wait for the previous ones"""
    global _web
    if not _web:
        _web = subprocess.Popen(["docker", "exec", "-i", f"{PROJECT}-web-1", "sh"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    with _one:  # several threads may ask
        _web.stdin.write("rm -f /tmp/shimlar_fight_* /tmp/shimlar_chat_*; echo done\n")
        _web.stdin.flush()
        _web.stdout.readline()


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")


def errors(since):
    """SQL and PHP errors in the web log"""
    r = subprocess.run(["docker", "logs", "--since", since, f"{PROJECT}-web-1"], capture_output=True, text=True)
    lines = {re.sub(r"^\[.*?\] ", "", l)[:300] for l in (r.stdout + r.stderr).splitlines()
             if re.search("SQL error|PHP Fatal|PHP Parse", l)}
    return sorted(lines)


class Checks:
    def __init__(self):
        self.bad = 0
        self.good = 0

    def __call__(self, name, ok, detail=""):
        if ok:
            self.good += 1
        else:
            self.bad += 1
            print("FAIL", name, "|", str(detail)[:300])

    def end(self, what):
        print(f"{what}: {self.good} checks passed, {self.bad} failed")
        raise SystemExit(1 if self.bad else 0)


def save(name, results):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + ".json"), "w") as f:
        json.dump(results, f, indent=1)
