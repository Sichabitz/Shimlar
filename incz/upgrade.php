<?php
// php upgrade.php         only looks at the database and reports; changes nothing
// php upgrade.php apply   brings it up to date; safe to repeat (the web container does this at every start)
if (PHP_SAPI != "cli") exit;
chdir(__DIR__);
include 'constvars.inc';
$apply = isset($argv[1]) && $argv[1] == "apply";
init_dbx();

$tables = array();
$result = mysql_query("show tables");
while ($row = mysql_fetch_row($result)) $tables[] = strtolower($row[0]);
// every table and column the game uses
$needed = array(
  "Players" => "Id name password email surname loc_x loc_y loc_zone channels banned wrong_pw qnum qhd quests
    mhd jhd fire_m cold_m air_m arcane_m sword_m axe_m staff_m mace_m armor_m double_m ax_time lastaction
    act_time lastchat lastrole lastsale lastclan last_ip ign pstatus login",
  "Stats" => "Id name clan race str dex vit ntl wis health exp gold banked lvl freelvl status e_health fmt
    align tef fight_time opponent tfc pk_time stopRP stopSales PKill turns tstatus fame",
  "Inventory" => "Id pname i1 i2 i3 i4 i5 i6 i7 i8 i9 i10 i11 i12 i13 i14 i15 i16 i17 i18 i19 i20 i21 i22
    i23 i24 i25 i26 i27 i28 i29 i30 lhand rhand spellone spelltwo armor accx tradex checked",
  "Races" => "rid r_str r_dex r_vit r_ntl r_wis fire_max cold_max air_max arcane_max sword_max axe_max
    staff_max mace_max armor_max fire_bonus cold_bonus air_bonus arcane_bonus sword_bonus axe_bonus
    staff_bonus mace_bonus armor_bonus",
  "Zones" => "znum zone_p zone_x zone_y zlevel zkoko zexit zshop zshrine zmage zbank max_wep max_eq
    max_spells zmonsters mlist zbase_stats zbase_eq zbase_exp zbase_gold tbfactor max_gem zhunt isqzone
    minqlvl qincrement qrange expFactor goldFactor",
  "Names" => "Nnum Nname",
  "Quests" => "qmon qmlist qzone qexp qgold qitem qstatus qnum qlevel qlife qminlvl",
  "Hunts" => "bzone bname health eq",
  "Housing" => "hint hint2 pname pname2 h_loc h1 h2 h3 h4 h5 h6 h7 h8 h9 h10 h11 h12 h13 h14 h15 h16 h17 h18
    h19 h20 h21 h22 h23 h24 h25 h26 h27 h28 h29 h30 h31 h32 h33 h34 h35 h36 h37 h38 h39 h40 h41 h42 h43 h44
    h45 h46 h47 h48 h49 h50 h_status h_desc h_flag",
  "Clans" => "cid cname cint cint2 cleader cleader2 cpower cbonus cduels cturn",
  "Kingdoms" => "kd_loc kd_clan kd_desc kd_flag kd_def kd_mine kd_misc kd_gold kd_tax kd_health",
  "Messages" => "pto pfrom msgtxt msgtype msgwhen",
  "Market" => "tid tto tfrom titem tprice",
  "Transfers" => "tfrom tto titem twhen ttype",
  "Modactions" => "mfrom mtarget maction mwhen",
  "Ipban" => "banned_ip ban_time name",
  "Login" => "name log_time",
  "Reservation" => "Name Password Login Channels",
  "Buddy" => "Id BuddyId Status Ts",
  "Wedding" => "pId1 pId2 Status Ts",
  "PKLog" => "Id PlayerId KilledId TS",
  "PKTag" => "Id pktag",
  "Fame" => "Id Name Fame Lvl",
  "Funds" => "fundnimi fundexp",
  "db_stats" => "stat_name stat_value date_modified",
  "chat1" => "msgnum msgname msgtxt msgtype",
  "chat2" => "msgnum msgname msgtxt msgtype",
  "chat3" => "msgnum msgname msgtxt msgtype",
  "chat4" => "msgnum msgname msgtxt msgtype",
);
$missing = array();
$missingcolumns = array();
foreach ($needed as $table => $columns) {
  if (!in_array(strtolower($table), $tables)) {
    $missing[] = $table;
    continue;
  }
  $has = array();
  $result = mysql_query("show columns from $table");
  while ($row = mysql_fetch_row($result)) $has[] = strtolower($row[0]);
  foreach (preg_split('/\s+/', $columns) as $column) {
    if (!in_array(strtolower($column), $has)) $missingcolumns[] = "$table.$column";
  }
}

echo "Database: $shim_name on $shim_host, ".count($tables)." tables\n";
if ($missing) echo "Missing game tables: ".implode(", ", $missing)."\n";
if ($missingcolumns) echo "Missing columns: ".implode(", ", $missingcolumns)."\n";
if (!in_array("Players", $missing)) echo "Characters: ".sqlRow("select count(*) as n from Players")["n"]."\n";
if ($missing || $missingcolumns) {
  echo "This is not a database of this version of Shimlar. Nothing was changed.\n";
  exit(1);
}
$result = mysql_query("select engine, count(*) as n from information_schema.tables where table_schema=database() and lower(table_name) in ('players','stats','inventory') group by engine");
$engines = array();
while ($row = mysql_fetch_array($result)) $engines[] = $row["engine"];
echo $engines == array("InnoDB") ? "Locking: one player at a time (InnoDB)\n"
  : "Locking: all players at once, as Players, Stats and Inventory are not all InnoDB (".implode(", ", $engines).")\n";
$plain = array("Players" => "Id", "Reservation" => "Name");
foreach ($plain as $table => $key) {
  echo "Plain text passwords in $table: ".sqlRow("select count(*) as n from $table where password not like '$%'")["n"]."\n";
}
// One character for a name and for a login name. Which one of two may keep it is not for a program to decide.
$double = array(); // the columns that are not unique yet, and whether something is in the way
foreach (array("name", "login") as $column) {
  if (sqlRow("select index_name from information_schema.statistics where table_schema = database() and lower(table_name) = 'players'
    and non_unique = 0 and index_name in (select index_name from information_schema.statistics where table_schema = database()
    and lower(table_name) = 'players' group by index_name having count(*) = 1) and lower(column_name) = ?", array($column))) continue;
  $result = mysql_query("select min($column) as twice, group_concat(Id order by Id) as ids from Players group by $column having count(*) > 1");
  if (!$result) {
    echo "Could not look for characters with the same $column. Nothing was changed.\n";
    exit(1);
  }
  $double[$column] = mysql_num_rows($result) > 0;
  if ($double[$column]) echo "WARNING: these characters have the same $column. Rename or delete the wrong ones, then: php upgrade.php apply\n";
  while ($row = mysql_fetch_array($result)) echo "  $column '$row[twice]': Id $row[ids]\n";
}
if (!$apply) {
  echo "Nothing was changed. To update this database: php upgrade.php apply\n";
  exit;
}

sqlRun("create table if not exists Sessions (
  token CHAR(64) NOT NULL PRIMARY KEY COMMENT 'sha256 of what the browser has',
  Id INT NOT NULL, seen INT NOT NULL, KEY Id (Id))");
sqlRun("create table if not exists MailTokens (
  token CHAR(64) NOT NULL PRIMARY KEY COMMENT 'sha256 of what was emailed',
  Id INT NOT NULL, kind VARCHAR(10) NOT NULL, expires INT NOT NULL, KEY Id (Id))");
sqlRun("create table if not exists LoginFail (
  Id INT NOT NULL, ip VARCHAR(45) NOT NULL, failed INT NOT NULL, KEY ip (ip))");

// Passwords used to be stored as plain text.
foreach ($plain as $table => $key) {
  // a hash that does not fit would be cut off, and the password lost
  if (sqlRun("alter table $table modify password VARCHAR(255) NOT NULL") === false) {
    echo "Could not widen the password column of $table. Its passwords were not changed.\n";
    exit(1);
  }
  $result = mysql_query("select $key as k, password as p from $table where password not like '$%'");
  while ($row = mysql_fetch_array($result)) {
    sqlRun("update $table set password = ? where $key = ?", array(hashPassword($row["p"]), $row["k"]));
  }
}

foreach ($double as $column => $found) {
  if (!$found && mysql_query("alter table Players add unique key one_$column ($column)")) {
    echo "Every $column can be used once now.\n";
    unset($double[$column]);
  } else if (!$found) {
    echo "WARNING: could not make $column unique: ".mysql_error()."\n";
  }
}

// For the top lists
foreach (array("rank_lvl" => "tstatus, lvl, exp", "rank_gold" => "tstatus, banked", "rank_align" => "align") as $key => $columns) {
  if (sqlRow("select index_name from information_schema.statistics where table_schema = database() and lower(table_name) = 'stats'
    and index_name = ?", array($key))) continue;
  if (!mysql_query("alter table Stats add key $key ($columns)")) echo "Could not add the index $key. The game works without it.\n";
}

// The Lair of Temptation was rebuilt without its double chance of shadow items (max_gem 7, see battle/pvm4.inc).
sqlRun("update Zones set max_gem=7 where znum=34 and max_gem=3");
// not an error for the container: the game works without the unique keys
echo $double ? "Done, except for the WARNING above.\n" : "Up to date.\n";
close_dbx();
?>
