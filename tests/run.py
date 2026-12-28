#!/usr/bin/env python3
"""Tests the game and compares it with the saved baseline.

  python3 tests/run.py            all tests, about a minute and a half
  python3 tests/run.py speed      only some of: speed play rules security
  python3 tests/run.py --update   save the results as the new baseline
  python3 tests/run.py --elsewhere  not the computer of the baseline: do not compare times and places on the page
  python3 tests/run.py --keep     leave the test game running on http://localhost:8099/game.php
"""
import sys, time, urllib.error
from game import *

BASELINE = os.path.join(HERE, "baseline.json")
# How much worse is still the same. Queries, requests and bytes hardly depend on the computer; times do.
LIMITS = {
    "ms": lambda old: old * 1.5 + 20,
    "queries": lambda old: old + 1.5,
    "requests": lambda old: old + 0.4,
    "bytes": lambda old: old * 1.1 + 200,
}
PIXELS = 8


def start():
    compose("down", "-v", "--remove-orphans", capture_output=True)  # what an interrupted run left
    r = compose("up", "-d", "--build", "--quiet-pull", "web", "db", capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("The test game does not start:\n" + r.stderr[-2000:])
    for _ in range(60):
        try:
            http.open(BASE + "game.php", timeout=5).read()
            return
        except (OSError, urllib.error.URLError):
            time.sleep(0.5)
    raise SystemExit("The test game does not answer on " + BASE)


def run(*command):
    env = dict(os.environ, SHIMLAR_TEST_PORT=str(PORT), PYTHONDONTWRITEBYTECODE="1")
    if command[0] == "node" and "NODE_PATH" not in env:
        env["NODE_PATH"] = subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()
    begin = time.time()
    ok = subprocess.run(command, cwd=HERE, env=env).returncode == 0
    print(f"  {' '.join(os.path.basename(c) for c in command)}: {time.time() - begin:.0f} seconds")
    return ok


def compare(kind, old, new):
    """prints a table, returns what got worse"""
    worse = []
    units = [u for u in LIMITS if any(u in v for v in new.values())]
    print(f"\n{kind:<18}" + "".join(f"{u + ' (was)':>20}" for u in units))
    for name, values in new.items():
        before, line, mark = old.get(name, {}), f"  {name:<16}", ""
        for u in units:
            line += f"{values[u]:>12g}" + (f" ({before[u]:g})" if u in before else " (new)").rjust(8)
            if u in before and values[u] > LIMITS[u](before[u]):
                mark = "  WORSE"
                worse.append(f"{kind} {name}: {u} {before[u]:g} -> {values[u]:g}")
        print(line + mark)
    return worse + [f"{kind} {name}: not measured any more" for name in old if name not in new]


def moved(old, new):
    out = []
    for device, pages in new.items():
        for page, things in pages.items():
            for name, box in things.items():
                was = old.get(device, {}).get(page, {}).get(name)
                if was and (not box or any(abs(a - b) > PIXELS for a, b in zip(was, box))):
                    out.append(f"{device}, {page}: {name} was at {was}, is at {box}")
    return out


def load(name):
    with open(os.path.join(OUT, name + ".json")) as f:
        return json.load(f)


def main():
    options = [a for a in sys.argv[1:] if a.startswith("-")]
    chosen = [a for a in sys.argv[1:] if not a.startswith("-")] or ["speed", "play", "rules", "security"]
    if set(options) - {"--update", "--keep", "--elsewhere"} or set(chosen) - {"speed", "play", "rules", "security"}:
        raise SystemExit(__doc__)
    elsewhere = "--elsewhere" in options
    if elsewhere:
        if "--update" in options:
            raise SystemExit("A baseline is made on one computer, not with --elsewhere.")
        LIMITS["ms"] = lambda old: float("inf")
    begin, ok, worse, results = time.time(), True, [], {}
    baseline = json.load(open(BASELINE)) if os.path.exists(BASELINE) else {}
    for name in ("speed", "browser", "layout"):
        if os.path.exists(os.path.join(OUT, name + ".json")):
            os.remove(os.path.join(OUT, name + ".json"))
    try:
        start()
        create_players()
        print(f"test game ready after {time.time() - begin:.0f} seconds")
        # one after the other: they would disturb each other's times, chat and login attempts
        if "speed" in chosen:
            reset_players()
            for command, name in (([sys.executable, "speed.py"], "speed"), (["node", "play.js", "speed"], "browser")):
                if name == "browser":
                    reset_players()
                if run(*command):
                    results[name] = load(name)
                else:
                    ok = False
        if "play" in chosen:
            reset_players()
            ok &= run("node", "play.js", "play")
            if os.path.exists(os.path.join(OUT, "layout.json")):
                results["layout"] = load("layout")
        if "rules" in chosen:
            reset_players()
            ok &= run(sys.executable, "rules.py")
        if "security" in chosen:
            reset_players()
            ok &= run(sys.executable, "security.py")
    finally:
        if "--keep" in options:
            print(f"\nStill running: {BASE}game.php, for example login Walkclogin, password {PASSWORD}")
        else:
            compose("down", "-v", "--remove-orphans", capture_output=True)

    for name, title in (("speed", "server"), ("browser", "phone")):
        if name in results:
            worse += compare(title, baseline.get(name, {}), results[name])
    if "layout" in results and not elsewhere:
        worse += ["moved: " + m for m in moved(baseline.get("layout", {}), results["layout"])]
    print(f"\n{time.time() - begin:.0f} seconds. Screenshots: tests/out")
    if "--update" in options:
        if not ok:
            raise SystemExit("Something failed, so the baseline was not changed.")
        with open(BASELINE, "w") as f:
            json.dump({**baseline, **results}, f, indent=1)
            f.write("\n")
        print("Saved as the new baseline: tests/baseline.json")
        return
    for w in worse:
        print("NOT AS IN THE BASELINE:", w)
    if not ok or worse:
        raise SystemExit("NOT OK" + (". If a change was meant to be: python3 tests/run.py --update" if ok else ""))
    print("OK")


if __name__ == "__main__":
    main()
