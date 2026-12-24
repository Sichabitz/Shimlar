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
| Database prompt | `docker compose exec db mysql -ushimlar -pshimlar shimlar_game` |

Useful at the database prompt:

    -- make yourself an archwizard (log in again afterwards; chat also needs level 25)
    update Players set channels=20 where name='Yourname';
    -- forgot a password (recovery needs mail)
    select login, password from Players where name='Yourname';
    -- "banned" after 10 wrong passwords (in Docker all players share one IP)
    delete from Ipban;

### Do not put this on the internet
It is 2007 code: plain text passwords, SQL injection, `eval`-style page updates, and PHP 5.6, which no
longer gets security fixes. That is why docker-compose.yml only listens on 127.0.0.1.
The container also refuses to serve `httpdocs/toolz/` (player deletion with no login), the phpinfo
pages, `!vitals.php` (hangs the browser) and `login.htm`, which redirects to a fake eBay sign-in page
and looks like the leftovers of a break-in.

### What is original and what is not
The database was never published, so `db/` was rebuilt:

* **Original:** the game code, race table, monster names, special squares (temples, academy, quest
  board...), outworld and dimension maps, and the level limits the manual mentions.
* **Reconstructed:** table definitions (derived from the queries in the code), monster stats, exp and gold per
  zone, zone sizes, shop/bank/shrine squares, shop stock, some level limits and monster lists.
  See the notes in `db/02-data.sql`. If you have an old dump, its `Zones` table is what you want.

Changes in `db/` only take effect on a fresh database (`docker compose down -v`).

The code itself was changed as little as possible: links and checks tied to www.shimlar.org and to
Internet Explorer, database settings from the environment, registration switched back on, and a few bugs.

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
