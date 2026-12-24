<?php
// docker compose exec web php /var/www/shimlar/incz/setpassword.php "Character Name"
if (PHP_SAPI != "cli") exit;
chdir(__DIR__);
include 'constvars.inc';
init_dbx();
$row = sqlRow("select Id, name, login from Players where name = ?", array(isset($argv[1]) ? $argv[1] : ""));
if ($row) {
  $password = bin2hex(random_bytes(6));
  setPassword($row["Id"], $password);
  print "Character: $row[name]\nLogin name: $row[login]\nNew password: $password\n";
} else {
  print "Usage: setpassword.php \"Character Name\"  (no such character)\n";
}
close_dbx();
?>
