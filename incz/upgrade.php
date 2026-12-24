<?php
// Brings the database up to date. Runs whenever the web container starts; safe to repeat.
if (PHP_SAPI != "cli") exit;
chdir(__DIR__);
include 'constvars.inc';
init_dbx();

sqlRun("create table if not exists Sessions (
  token CHAR(64) NOT NULL PRIMARY KEY COMMENT 'sha256 of what the browser has',
  Id INT NOT NULL, seen INT NOT NULL, KEY Id (Id))");
sqlRun("create table if not exists MailTokens (
  token CHAR(64) NOT NULL PRIMARY KEY COMMENT 'sha256 of what was emailed',
  Id INT NOT NULL, kind VARCHAR(10) NOT NULL, expires INT NOT NULL, KEY Id (Id))");
sqlRun("create table if not exists LoginFail (
  Id INT NOT NULL, ip VARCHAR(45) NOT NULL, failed INT NOT NULL, KEY ip (ip))");

// Passwords used to be stored as plain text.
foreach (array("Players" => "Id", "Reservation" => "Name") as $table => $key) {
  sqlRun("alter table $table modify password VARCHAR(255) NOT NULL");
  $result = mysql_query("select $key as k, password as p from $table where password not like '$2y$%'");
  while ($row = mysql_fetch_array($result)) {
    sqlRun("update $table set password = ? where $key = ?", array(hashPassword($row["p"]), $row["k"]));
  }
}
close_dbx();
?>
