#!/usr/bin/env python3
"""Looks at the live site without logging in or changing anything: is it the version in git, whole, private and quick?

  python3 tests/live.py                      https://old.shimlar.org against origin/master
  python3 tests/live.py https://... branch   another address or version
"""
import os, re, statistics, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = (sys.argv[1] if len(sys.argv) > 1 else "https://old.shimlar.org").rstrip("/")
VERSION = sys.argv[2] if len(sys.argv) > 2 else "origin/master"
FILES = "_index.htm help.htm lnames2.js inter8.js interc.js fdelay2.js upd8.js upd5.js upd.js phone.js phone.css s.css logon.htm cookies.js bg1.js".split()
PAGES = "game.php gamenobg.php justchat.php".split()
PRIVATE = [".git/config", ".git/HEAD", "../.git/config", "../incz/config.local.php", "../incz/constvars.inc", "../tests/run.py", "incz/config.local.php", "evil100_files/ranks2_files/CVS/Root"]
SLOW = 1000  # ms for the server to answer, on a connection that is already open
bad = 0


def curl(*args):
    return subprocess.run(["curl", "-s", "-m", "20", "--path-as-is", *args], capture_output=True).stdout


def say(ok, text):
    global bad
    bad += not ok
    print("ok  " if ok else "FAIL", text)


if VERSION.startswith("origin/"):
    subprocess.run(["git", "fetch", "-q", "origin", VERSION[7:]], cwd=ROOT)
for f in FILES:
    wanted = subprocess.run(["git", "show", f"{VERSION}:httpdocs/{f}"], cwd=ROOT, capture_output=True)
    if wanted.returncode:
        raise SystemExit(f"No {f} in {VERSION}")
    if curl(f"{SITE}/{f}?t={os.getpid()}") != wanted.stdout:
        say(False, f"{f} is not the one of {VERSION}. Pulled and deployed in Plesk?")
if not bad:
    say(True, f"{len(FILES)} files are those of {VERSION}")
for p in PAGES:
    text = curl("-w", "\n%{http_code}", f"{SITE}/{p}").decode("latin-1")
    broken = re.search(r"<b>(Fatal|Parse) error|Fatal error:|not available\. Please try", text)
    say(text.endswith("\n200") and "f_chat" in text and not broken, p)
for p in PRIVATE:
    code = curl("-o", os.devnull, "-w", "%{http_code}", f"{SITE}/{p}").decode()
    say(code in ("400", "403", "404"), f"private: {p} ({code})")
# a page of PHP, and pages that some web servers send without all that .htaccess says
for p in ("game.php", "index.htm", "logon.htm"):
    headers = curl("-D", "-", "-o", os.devnull, f"{SITE}/{p}").decode("latin-1").lower()
    missing = [h for h in ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy"]
               + ["strict-transport-security"] * SITE.startswith("https:") if h + ":" not in headers]
    hint = "" if p.endswith(".php") else ". Plesk, Apache & nginx Settings: switch off Smart static files processing"
    say(not missing, f"security headers: {p}" + (f" has no {', '.join(missing)}{hint}" if missing else ""))
link = re.search(r'src="(script\.php\?[^"]+)"', curl(f"{SITE}/game.php").decode("latin-1"))
sent = curl("-D", "-", "-o", os.devnull, "--compressed", f"{SITE}/{link[1].replace('&amp;', '&')}").decode("latin-1").lower() if link else ""
say("immutable" in sent and "content-encoding:" in sent, "the scripts of the game are compressed, and kept by the browser")
# some web servers send files like this themselves, without looking at .htaccess
sent = curl("-D", "-", "-o", os.devnull, "--compressed", f"{SITE}/phone.js?{os.getpid()}").decode("latin-1").lower()
say("max-age=" in sent and "content-encoding:" in sent, "so are other scripts (if not: Plesk, Apache & nginx Settings, switch off that nginx sends static files)")
# the first request opens the connection, the others show the server
urls = [x for _ in range(6) for x in ("-o", os.devnull, f"{SITE}/game.php")]
times = [float(t) * 1000 for t in curl("-w", "%{time_starttransfer}\n", *urls).decode().split()]
if len(times) < 6:
    say(False, "game.php: no answer")
else:
    ms = statistics.median(times[1:])
    say(ms < SLOW, f"game.php answers in {ms:.0f} ms, {times[0]:.0f} with the connection")
raise SystemExit(1 if bad else 0)
