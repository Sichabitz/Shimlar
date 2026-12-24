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
$needed = array("Players","Stats","Inventory","Races","Zones","Names","Quests","Hunts","Housing","Clans","Kingdoms",
  "Messages","Market","Transfers","Modactions","Ipban","Login","Reservation","Buddy","Wedding","PKLog","PKTag","Fame",
  "Funds","db_stats","chat1","chat2","chat3","chat4");
$missing = array_diff($needed, array_filter($needed, function($t) use ($tables) { return in_array(strtolower($t), $tables); }));
$isgame = !array_intersect(array("Players", "Stats"), $missing);

echo "Database: $shim_name on $shim_host, ".count($tables)." tables\n";
if ($missing) echo "Missing game tables: ".implode(", ", $missing)."\n";
if (!$isgame) {
  echo "This is not a Shimlar database. Nothing was changed.\n";
  exit(1);
}
$plain = array("Players" => "Id", "Reservation" => "Name");
if (in_array("Reservation", $missing)) unset($plain["Reservation"]);
echo "Characters: ".sqlRow("select count(*) as n from Players")["n"]."\n";
foreach ($plain as $table => $key) {
  echo "Plain text passwords in $table: ".sqlRow("select count(*) as n from $table where password not like '$2y$%'")["n"]."\n";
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
  $result = mysql_query("select $key as k, password as p from $table where password not like '$2y$%'");
  while ($row = mysql_fetch_array($result)) {
    sqlRun("update $table set password = ? where $key = ?", array(hashPassword($row["p"]), $row["k"]));
  }
}
echo "Up to date.\n";
close_dbx();
?>
