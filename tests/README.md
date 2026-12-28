# Tests and baselines

    python3 tests/run.py            # everything, about a minute and a half
    python3 tests/run.py speed      # only some of it: speed play rules security
    python3 tests/run.py --update   # the results become the new baseline
    python3 tests/run.py --keep     # leaves the test game on http://localhost:8099/game.php
    python3 tests/run.py --elsewhere  # does not compare times and positions: for another computer than that of the baseline
    python3 tests/live.py           # the live site, after a deploy

You need Docker, Python 3.8, Node, curl, and Playwright (`npm install -g playwright && npx playwright install chromium`).
The last line is `OK` or `NOT OK`, and the exit code is 0 or 1.

`run.py` starts a game of its own (Docker project `shimlar-test`) with an empty database in memory, and removes it
afterwards. It cannot be pointed at another game, as it breaks things on purpose. `live.py` only looks: it does not
log in and changes nothing.

| | What | Fails when |
|---|---|---|
| `speed.py` | Server: time, database queries and answer size of each action | see below |
| `play.js speed` | Phone with 60 ms of network delay: from a tap until the answer shows, and the requests it took | see below |
| `play.js play` | Pixel 7 upright and sideways, iPhone SE, computer: login, fights, Settings, items, chat, walking, a new character; where everything is on the page | something does not work, does not fit, or moved more than 8 pixels |
| `rules.py` | Trades, the shop, wearing and storing items, duels, turns, clan bonuses, gem and ring drops | an item is doubled, or a rule of the game does not hold |
| `security.py` | Forged requests, injection, scripts in chat, password links, guessing, the pace of the fights, the scheduled tasks, errors in the log | anything gets through |
| `live.py` | Is the live site the version in git, are private files private, how fast is it | any of these |

GitHub runs all of it with `--elsewhere` for every pull request and every change of master (`.github/workflows/tests.yml`).

## The baseline
`baseline.json` has the results of a version that was good. Worse than this counts as a failure:

| | Limit |
|---|---|
| Queries for an action | 1.5 more |
| Requests for a tap | any more |
| Size of an answer | 10% + 200 bytes more |
| Time | 1.5 times + 20 ms |

Queries, requests and sizes are the same on every computer. Times and positions (fonts) are not: on another
computer first run `git stash`, `python3 tests/run.py --update`, `git stash pop`, and do not commit that baseline.

If a change is meant to move or cost something, run `--update` and commit `baseline.json` with it. The diff then
shows what the change costs. Screenshots of the last run are in `tests/out` (not in git).

The version (mobile or computer) is chosen by the screen, or on the welcome page; the tests cover both.

It uses Chromium also for the iPhone, so Safari itself is not tested.
