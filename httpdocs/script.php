<?php
// The scripts of game.php, gamenobg.php and justchat.php (see incz/scripts.inc).
require '../incz/scripts.inc';
$page = isset($_GET["g"]) && is_string($_GET["g"]) ? $_GET["g"] : "";
$text = scriptFiles($page);
if ($text == "") {
  http_response_code(404);
  exit;
}
ini_set("zlib.output_compression", "1");
header("Content-Type: application/javascript; charset=windows-1252");
header("X-Content-Type-Options: nosniff");
// another number: a page from before or after an update of the game. Then this is not what belongs to it.
$same = isset($_GET["v"]) && $_GET["v"] === scriptVersion($text);
header("Cache-Control: ".($same ? "public, max-age=31536000, immutable" : "no-cache"));
print $text;
?>
