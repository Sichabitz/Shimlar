# Shimlar
Source code of Shimlar.org as it was in 2007
This game was conceived when www.racewarkingdoms.com went to a pay to play model.
The two top players at the time, Toshax and Lord ArPharazon, recreated their world in a new and totally free online game, Shimlar.
It ran from 2000 to 2007 and resulted in a lot of copies/spin-offs.

The code is a complex interaction between code in the webserver (Apache - the httpdocs folder) and php code (in the /incz). 
A command resulted in a php file being executed with the result printed into a javascript function call. 
The jscripts are on the client side to draw the required lay-out on the screen.

RUN IT TODAY
------------
You need [Docker](https://docs.docker.com/get-docker/). In this folder:

    docker compose up -d --build

Wait until it finishes, open http://localhost:8080/game.php, create a character and log in.
There is no mail server, so characters are activated immediately.
If port 8080 is taken: `SHIMLAR_PORT=8090 docker compose up -d`.

| | |
|---|---|
| Stop, keep characters | `docker compose down` |
| Wipe everything and start over | `docker compose down -v` |
| See errors | `docker compose logs web` |
| Database prompt | `docker compose exec db mariadb -ushimlar -pshimlar shimlar_game` |
| Forgot a password | `docker compose exec web php /var/www/shimlar/incz/setpassword.php "Character Name"` |

The last one shows the login name and sets a new random password. If you have a mail server, "Forgot Password?"
on the login page does the same with a link (set `SHIMLAR_URL` to the address of your game).

Useful at the database prompt:

    -- make yourself an archwizard (log in again afterwards; chat also needs level 5)
    update Players set channels=20 where name='Yourname';
    -- (moderators need no database: an archwizard types /promote Name chat, /promote Name rp or /demote Name in the chat)
    -- undo a ban, and an IP ban (in Docker all players share one IP: /sban locks everybody out)
    update Players set banned=0 where name='Yourname';
    delete from Ipban;

An existing database is brought up to date when the web container starts. Passwords in it that were still plain
text are replaced by hashes. Make a copy first if you care about it: this cannot be undone.

### On Plesk or another web host
1. **Make a copy of the database first** (Plesk: Databases, Export Dump) and work with the copy until all is well.
2. Put `httpdocs/` in the website's folder and `incz/` next to it, not inside it. Leave the `db/` folder off the
   server: it is only for creating an empty game. Use PHP 8.2 or newer, on Apache (`.htaccess` is needed).
3. Copy `incz/config.example.php` to `incz/config.local.php` and fill in the database name, user and password.
   The game only uses the database named there, and does not start without a name.
   Without a 2007 database: make a new, empty one and import `db/01-schema.sql`, then `db/02-data.sql`, with
   `SET SESSION sql_mode='';` in front. Databases of later versions of Shimlar do not work and are refused.
4. Look, without changing anything: `php incz/upgrade.php`. It shows which database it found, how many characters
   are in it, and what is missing.
5. If that is the right one: `php incz/upgrade.php apply`. It adds three tables and replaces plain text passwords
   by hashes (cannot be undone). It also makes sure that a name and a login name belong to one character. If two have
   the same, it lists them and changes nothing about that: rename or delete one, then run it again. It deletes nothing.
   Run it again after an update of the game.
6. Scheduled tasks, run from the `incz` folder: `questgen.php`, `huntgen.php` then `mutegen.php` every hour,
   `clanfix.php` then `db_stats.php` once a day. As in the original they tidy up: old messages, market offers, transfers, quests, chat
   and never-activated characters are deleted. Do not schedule them on a database you only want to look at.
7. Switch on HTTPS.
8. In Plesk: Apache & nginx Settings, switch off "Smart static files processing" and "Serve static files directly by nginx".
   Otherwise nginx sends pages like `index.htm`, scripts and pictures itself, without what `.htaccess` says: no
   security headers, not compressed, and not kept by the browser. `python3 tests/live.py` tells.

### Tests
`python3 tests/run.py` plays and attacks a copy of the game and compares it with a saved baseline, in about a
minute and a half. `python3 tests/live.py` looks at the live site. See `tests/README.md`.

### Security
What was wrong with the 2007 code, and what happens now:

| Then | Now |
|---|---|
| Passwords stored, emailed, logged and sent with every click as plain text | Stored as hashes; the browser gets a random session token that ends after 12 idle hours |
| SQL injection and script injection through form fields, chat, cookies and links | Input is checked in one place (`incz/auth.inc`) before it reaches a query or a page |
| Two characters could get the same name, by asking for it at the same moment | Names and login names are unique in the database |
| Any moderator could ban an archwizard with `/perma` | Only archwizards can |
| No limit on chat lines, private messages and new characters | 10 lines at once and then one every 2 seconds; 20 new characters a day per address |
| Log out only happened in the browser | It ends the session on the server too |
| `/jae` in chat made a character with one particular name administrator | Removed |
| Anybody could get another player banned, or banned by guessing their password | Wrong passwords only make you wait 15 minutes; forged requests are just refused |
| PHP 5.6 and MariaDB 10.6, without security updates | PHP 8.4 and MariaDB 11.4 |
| Player deletion, phpinfo, quest generator and a fake eBay sign-in redirect on the website | Deleted (they are still in the git history) |

It still only listens on 127.0.0.1, and that is the best place for it. Before you open it to others:

* put it behind a web server with HTTPS, because passwords are typed into a plain HTTP page here;
* let that server pass on the visitor's address (mod_remoteip), or all players count as one IP;
* choose a database password: `SHIMLAR_DB_PASS=... docker compose up -d` before the first start;
* set `SHIMLAR_AUTOVALIDATE` to "" and configure mail, or anybody can make any number of characters.

Houses and kingdoms can show an image from any web address, as in the original. The owner of that address
can see the IP address of whoever looks at it.

### What is original and what is not
The database was never published, so `db/` was rebuilt:

* **Original:** the game code, race table, monster names, special squares (temples, academy, quest
  board...), outworld and dimension maps, and the level limits the manual mentions.
* **Reconstructed:** table definitions (derived from the queries in the code), monster stats, exp and gold per
  zone, zone sizes, shop/bank/shrine squares, shop stock, some level limits and monster lists.
  See the notes in `db/02-data.sql`. If you have an old dump, its `Zones` table is what you want.

Changes in `db/` only take effect on a fresh database (`docker compose down -v`).

The game rules were left alone, except that leaving an enemy (New Fight, or walking away) no longer costs gold or is
refused ("the chicken run"), and that chat opens at level 5. What changed in the code: links and checks tied to www.shimlar.org and to
Internet Explorer, database settings from the environment, registration switched back on, the security fixes
above, support for PHP 8, and a few bugs.

HOW TO RESET / INSTALL
----------------------
! optional ! If name reservation was used
Clean table Reservation.
Fill it with charnames from Players as follows
"insert into Reservation (select p.Name, p.Password, p.Login, p.Channels from Players p, Stats s where p.Id = s.Id and (s.Lvl>49 or s.banked > 999999))"

Other commands required to clean the database:
delete from Players;
delete from Stats;
delete from Inventory;
delete from Transfers;
delete from Buddy;
delete from Wedding;
delete from Clans;
delete from Housing;
delete from Kingdoms;
delete from Login;
delete from Market;
delete from Messages;
delete from PKLog;
delete from PKTag;
delete from Quests;
delete from Wedding;
delete from chat1;
delete from chat2;
delete from chat3;
delete from chat4;

Finally truncate the tables mentioned above to reset the auto_increment to 0
Create a fake clan with cid 200 and you're ready to go!
